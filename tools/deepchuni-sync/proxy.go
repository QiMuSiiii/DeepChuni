package main

import (
	"bytes"
	"crypto/rand"
	"crypto/tls"
	_ "embed"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"regexp"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/elazarl/goproxy"
)

//go:embed prompt.html
var promptHTML []byte

//go:embed collector.js
var collector []byte

func replaceHTMLResponse(resp *http.Response, body []byte) {
	resp.Body = io.NopCloser(bytes.NewReader(body))
	resp.ContentLength = int64(len(body))
	resp.Header.Set("Content-Type", "text/html; charset=utf-8")
	resp.Header.Set("Content-Length", strconv.Itoa(len(body)))
	resp.Header.Del("Content-Encoding")
	resp.Header.Del("Content-Security-Policy")
	resp.Header.Del("Content-Security-Policy-Report-Only")
	resp.Header.Set("Cache-Control", "no-store")
}

func buildProxyServer(client *syncClient, signer *localMITMSigner, verbose bool) *goproxy.ProxyHttpServer {
	proxy := goproxy.NewProxyHttpServer()
	tr := http.DefaultTransport.(*http.Transport).Clone()
	// Prevent proxy loops if HTTP_PROXY/HTTPS_PROXY environment variables point back to localhost.
	tr.Proxy = nil
	proxy.Tr = tr
	if !verbose {
		proxy.Verbose = false
	}

	// Only the user-selected local HTTPS origin can submit a sync. No game credentials are copied.
	const host = "chunithm.wahlap.com"
	match := goproxy.ReqHostMatches(regexp.MustCompile("^chunithm\\.wahlap\\.com(:443)?$"))
	mitmAction := &goproxy.ConnectAction{
		Action: goproxy.ConnectMitm,
		TLSConfig: func(targetHost string, ctx *goproxy.ProxyCtx) (*tls.Config, error) {
			cert, err := signer.certForHost(targetHost)
			if err != nil {
				return nil, err
			}
			return &tls.Config{
				Certificates: []tls.Certificate{*cert},
				MinVersion:   tls.VersionTLS12,
			}, nil
		},
	}
	proxy.OnRequest(goproxy.ReqHostMatches(regexp.MustCompile("^chunithm\\.wahlap\\.com:443$"))).HandleConnect(goproxy.FuncHttpsHandler(func(targetHost string, ctx *goproxy.ProxyCtx) (*goproxy.ConnectAction, string) {
		return mitmAction, targetHost
	}))

	var seed [32]byte
	if _, err := rand.Read(seed[:]); err != nil {
		panic(err)
	}
	nonce := hex.EncodeToString(seed[:])
	options, _ := json.Marshal(map[string]interface{}{"check": client.cfg.Check, "nonce": nonce, "timeout": client.cfg.TimeoutSec * 1000})
	progress := bytes.Replace(promptHTML, []byte("/*READER*/"), collector, 1)
	progress = bytes.Replace(progress, []byte("/*OPTIONS*/{}"), options, 1)

	var homeMu sync.RWMutex
	var cachedHomeHTML []byte

	// Browser requests advertise gzip/br. The proxy must ask the upstream for
	// identity so the HTML marker scan and the injected collector work.
	proxy.OnRequest(match).DoFunc(func(req *http.Request, ctx *goproxy.ProxyCtx) (*http.Request, *http.Response) {
		if req.URL.Path != "/_deepchuni_result" && req.URL.Path != "/_deepchuni_home" {
			req.Header.Del("Accept-Encoding")
		}
		return req, nil
	})

	// Return the already-captured initial /mobile/home/ HTML to collector.js so homepage parsing never fails on re-fetch.
	proxy.OnRequest(match).DoFunc(func(req *http.Request, ctx *goproxy.ProxyCtx) (*http.Request, *http.Response) {
		if req.URL.Path != "/_deepchuni_home" {
			return req, nil
		}
		if req.Header.Get("X-DeepChuni") != nonce {
			return req, goproxy.NewResponse(req, "text/plain; charset=utf-8", 403, "forbidden")
		}
		homeMu.RLock()
		snapshot := append([]byte(nil), cachedHomeHTML...)
		homeMu.RUnlock()
		resp := goproxy.NewResponse(req, "text/html; charset=utf-8", 200, string(snapshot))
		resp.Header.Set("Cache-Control", "no-store")
		return req, resp
	})

	proxy.OnRequest(match).DoFunc(func(req *http.Request, ctx *goproxy.ProxyCtx) (*http.Request, *http.Response) {
		if req.URL.Path != "/_deepchuni_result" {
			return req, nil
		}
		reply := func(code int, message string) (*http.Request, *http.Response) {
			resp := goproxy.NewResponse(req, "text/plain; charset=utf-8", code, message)
			resp.Header.Set("Cache-Control", "no-store")
			return req, resp
		}
		if req.Method != "POST" || (req.URL.Scheme != "" && req.URL.Scheme != "https" && req.URL.Scheme != "http") || req.Header.Get("Origin") != "https://"+host || req.Header.Get("X-DeepChuni") != nonce {
			return reply(403, "无效的本机请求")
		}
		if !client.running.CompareAndSwap(false, true) {
			return reply(409, "已有同步正在进行")
		}
		defer client.running.Store(false)
		b, err := io.ReadAll(io.LimitReader(req.Body, (18<<20)+1))
		if err != nil || len(b) > 18<<20 {
			return reply(413, "本机数据超过上限或读取失败")
		}
		msg, err := client.receive(b)
		if err != nil {
			fmt.Println("[错误]", err)
			return reply(400, err.Error())
		}
		fmt.Println(msg)
		// A completed sync should close the local proxy and restore the system
		// proxy automatically. Rerun the tool for another sync.
		time.AfterFunc(2*time.Second, func() {
			select {
			case client.done <- struct{}{}:
			default:
			}
		})
		return reply(200, msg)
	})

	proxy.OnResponse(match).DoFunc(func(resp *http.Response, ctx *goproxy.ProxyCtx) *http.Response {
		if resp == nil || resp.Request == nil {
			return resp
		}
		req := resp.Request
		path := strings.TrimSuffix(req.URL.Path, "/")
		if (req.URL.Scheme == "" || req.URL.Scheme == "https") && req.Method == "GET" && (path == "/mobile/home" || path == "/mobile/home/playerData") &&
			req.Header.Get("Sec-Fetch-Dest") != "empty" && !strings.Contains(req.Header.Get("Accept"), "deepchuni") && resp.StatusCode == 200 {
			body, err := io.ReadAll(resp.Body)
			resp.Body.Close()
			resp.Body = io.NopCloser(bytes.NewReader(body))
			if err == nil && (bytes.Contains(body, []byte("player_name")) || bytes.Contains(body, []byte("player_name_in")) || bytes.Contains(body, []byte("player_rating_num_block")) || bytes.Contains(body, []byte("player_data_right")) || bytes.Contains(body, []byte("player_chara")) || bytes.Contains(body, []byte("user_data_friend_code"))) {
				homeMu.Lock()
				cachedHomeHTML = append([]byte(nil), body...)
				homeMu.Unlock()
				fmt.Println("[读取] 已识别国服个人主页，正在自动读取主页资料与全量记录...")
				replaceHTMLResponse(resp, progress)
			} else if verbose || client.cfg.Check {
				fmt.Println("[主页] 未识别到玩家信息，保留原页面")
			}
		}
		return resp
	})
	return proxy
}

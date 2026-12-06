package main

import (
	"bytes"
	_ "embed"
	"encoding/json"
	"io"
	"net/http"
	"regexp"
	"strconv"
	"strings"
	"sync"

	"github.com/elazarl/goproxy"
)

//go:embed prompt.html
var promptHTML []byte

const progressEndpointPath = "/_deepchuni_sync_progress"

type ProgressState struct {
	mu      sync.RWMutex
	Status  string `json:"status"`
	Stage   string `json:"stage"`
	Step    int    `json:"step"`
	Total   int    `json:"total"`
	Summary string `json:"summary"`
	Error   string `json:"error,omitempty"`
}

func (p *ProgressState) set(status, stage string, step, total int, summary, errMsg string) {
	p.mu.Lock()
	defer p.mu.Unlock()
	p.Status = status
	p.Stage = stage
	p.Step = step
	p.Total = total
	p.Summary = summary
	p.Error = errMsg
}

func (p *ProgressState) snapshotJSON() []byte {
	p.mu.RLock()
	defer p.mu.RUnlock()
	b, _ := json.Marshal(struct {
		Status  string `json:"status"`
		Stage   string `json:"stage"`
		Step    int    `json:"step"`
		Total   int    `json:"total"`
		Summary string `json:"summary"`
		Error   string `json:"error,omitempty"`
	}{
		Status:  p.Status,
		Stage:   p.Stage,
		Step:    p.Step,
		Total:   p.Total,
		Summary: p.Summary,
		Error:   p.Error,
	})
	return b
}

func replaceHTMLResponse(resp *http.Response, body []byte) {
	resp.Body = io.NopCloser(bytes.NewReader(body))
	resp.ContentLength = int64(len(body))
	resp.Header.Set("Content-Type", "text/html; charset=utf-8")
	resp.Header.Set("Content-Length", strconv.Itoa(len(body)))
	resp.Header.Del("Content-Encoding")
	resp.Header.Set("Cache-Control", "no-store")
}

func buildProxyServer(client *syncClient, verbose bool) *goproxy.ProxyHttpServer {
	proxy := goproxy.NewProxyHttpServer()
	proxy.Verbose = verbose

	// ONLY MITM chunithm.wahlap.com:443 — never decrypt WeChat chat, payment, or any other HTTPS traffic!
	proxy.OnRequest(goproxy.ReqHostMatches(regexp.MustCompile(`^chunithm\.wahlap\.com:443$`))).
		HandleConnect(goproxy.AlwaysMitm)

	// Serve local live sync progress polling JSON directly inside the WeChat browser
	proxy.OnRequest(goproxy.ReqHostMatches(regexp.MustCompile(`^chunithm\.wahlap\.com$`))).DoFunc(
		func(req *http.Request, ctx *goproxy.ProxyCtx) (*http.Request, *http.Response) {
			if req.URL.Path == progressEndpointPath {
				b := client.progress.snapshotJSON()
				resp := goproxy.NewResponse(req, "application/json; charset=utf-8", http.StatusOK, string(b))
				resp.Header.Set("Cache-Control", "no-store")
				return req, resp
			}
			return req, nil
		},
	)

	// Intercept CHUNITHM-NET home response (WeChat has already passed OAuth & Tencent EdgeOne!)
	proxy.OnResponse(goproxy.ReqHostMatches(regexp.MustCompile(`^chunithm\.wahlap\.com$`))).DoFunc(
		func(resp *http.Response, ctx *goproxy.ProxyCtx) *http.Response {
			if resp == nil || resp.Request == nil || resp.Request.URL == nil {
				return resp
			}
			path := resp.Request.URL.Path
			if strings.HasPrefix(path, "/mobile/home") && resp.StatusCode == http.StatusOK {
				var homeBody []byte
				if resp.Body != nil {
					homeBody, _ = io.ReadAll(resp.Body)
					_ = resp.Body.Close()
				}
				replaceHTMLResponse(resp, promptHTML)
				reqClone := resp.Request.Clone(resp.Request.Context())
				respCookies := resp.Cookies()
				go client.runFullSync(reqClone, respCookies, string(homeBody))
			}
			return resp
		},
	)

	return proxy
}

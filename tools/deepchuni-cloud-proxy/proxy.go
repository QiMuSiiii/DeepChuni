package main

import (
	"bytes"
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net"
	"net/http"
	"net/url"
	"strings"
	"sync"
	"time"
)

const (
	wahlapAuthHost = "tgk-wcaime.wahlap.com"
	wahlapGameHost = "chunithm.wahlap.com"
	wechatUA       = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 MicroMessenger/8.0.50(0x18003237) NetType/WIFI Language/zh_CN"
)

type pendingAuth struct {
	PushToken         string
	DisplayName       string
	SyncPenguinOutfit bool
	CreatedAt         time.Time
}

type syncJob struct {
	mu          sync.RWMutex
	ID          string      `json:"id"`
	DisplayName string      `json:"displayName"`
	Stage       string      `json:"stage"`
	Percent     int         `json:"percent"`
	Done        bool        `json:"done"`
	OK          bool        `json:"ok"`
	Summary     string      `json:"summary,omitempty"`
	Error       string      `json:"error,omitempty"`
	Pages       []PageCount `json:"pages,omitempty"`
	CreatedAt   time.Time   `json:"-"`
}

func (j *syncJob) setProgress(stage string, pct int) {
	j.mu.Lock()
	j.Stage = stage
	j.Percent = pct
	j.mu.Unlock()
}

func (j *syncJob) finishOK(summary string, pages []PageCount) {
	j.mu.Lock()
	j.Stage = "同步完成"
	j.Percent = 100
	j.Done = true
	j.OK = true
	j.Summary = summary
	j.Pages = pages
	j.mu.Unlock()
}

func (j *syncJob) finishErr(errMsg string, pages []PageCount) {
	j.mu.Lock()
	j.Stage = "同步未完成"
	j.Percent = 100
	j.Done = true
	j.OK = false
	j.Error = errMsg
	j.Pages = pages
	j.mu.Unlock()
}

func (j *syncJob) snapshot() map[string]any {
	j.mu.RLock()
	defer j.mu.RUnlock()
	return map[string]any{
		"id":          j.ID,
		"displayName": j.DisplayName,
		"stage":       j.Stage,
		"percent":     j.Percent,
		"done":        j.Done,
		"ok":          j.OK,
		"summary":     j.Summary,
		"error":       j.Error,
		"pages":       j.Pages,
	}
}

type cachedStart struct {
	Location  string
	CreatedAt time.Time
}

type cloudProxyServer struct {
	endpoint    string
	sem         chan struct{}
	mu          sync.Mutex
	byR         map[string]*pendingAuth
	byState     map[string]*pendingAuth
	jobByR      map[string]string
	jobs        map[string]*syncJob
	ticketCache map[string]cachedStart
}

func newCloudProxyServer(endpoint string, maxJobs int) *cloudProxyServer {
	if maxJobs < 1 {
		maxJobs = 8
	}
	return &cloudProxyServer{
		endpoint:    endpoint,
		sem:         make(chan struct{}, maxJobs),
		byR:         make(map[string]*pendingAuth),
		byState:     make(map[string]*pendingAuth),
		jobByR:      make(map[string]string),
		jobs:        make(map[string]*syncJob),
		ticketCache: make(map[string]cachedStart),
	}
}

func (s *cloudProxyServer) janitorLoop(stop <-chan struct{}) {
	ticker := time.NewTicker(30 * time.Second)
	defer ticker.Stop()
	for {
		select {
		case <-stop:
			return
		case <-ticker.C:
			now := time.Now()
			s.mu.Lock()
			for k, v := range s.byR {
				if now.Sub(v.CreatedAt) > 6*time.Minute {
					delete(s.byR, k)
				}
			}
			for k, v := range s.byState {
				if now.Sub(v.CreatedAt) > 6*time.Minute {
					delete(s.byState, k)
				}
			}
			for id, j := range s.jobs {
				if now.Sub(j.CreatedAt) > 12*time.Minute {
					delete(s.jobs, id)
				}
			}
			for rKey, jid := range s.jobByR {
				if _, exists := s.jobs[jid]; !exists {
					delete(s.jobByR, rKey)
				}
			}
			for tk, c := range s.ticketCache {
				if now.Sub(c.CreatedAt) > 90*time.Second {
					delete(s.ticketCache, tk)
				}
			}
			s.mu.Unlock()
		}
	}
}

func randomHex(nBytes int) string {
	b := make([]byte, nBytes)
	_, _ = rand.Read(b)
	return hex.EncodeToString(b)
}

func hostOnly(h string) string {
	h = strings.TrimSpace(strings.ToLower(h))
	if host, _, err := net.SplitHostPort(h); err == nil {
		return host
	}
	return h
}

func isAllowedConnectHost(host string) bool {
	h := strings.ToLower(strings.TrimSpace(host))
	exact := map[string]bool{
		"open.weixin.qq.com":    true,
		"weixin.qq.com":         true,
		"res.wx.qq.com":         true,
		"deepchuni.xyz":         true,
		"tgk-wcaime.wahlap.com": true,
		"chunithm.wahlap.com":   true,
	}
	if exact[h] {
		return true
	}
	suffixes := []string{
		".weixin.qq.com",
		".qlogo.cn",
		".gtimg.cn",
		".deepchuni.xyz",
	}
	for _, sfx := range suffixes {
		if strings.HasSuffix(h, sfx) {
			return true
		}
	}
	return false
}

func isSafePublicIP(ip net.IP) bool {
	if ip == nil {
		return false
	}
	if ip.IsLoopback() || ip.IsPrivate() || ip.IsLinkLocalUnicast() || ip.IsLinkLocalMulticast() || ip.IsMulticast() || ip.IsUnspecified() {
		return false
	}
	return true
}

func (s *cloudProxyServer) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	if r.Method == http.MethodConnect {
		s.handleConnect(w, r)
		return
	}

	reqHost := hostOnly(r.Host)
	if r.URL.Host != "" {
		reqHost = hostOnly(r.URL.Host)
	}

	// 1. Wahlap plaintext HTTP interception (zero-CA phone flow)
	if reqHost == wahlapAuthHost {
		switch {
		case r.URL.Path == "/dc":
			s.handleStartAuth(w, r)
			return
		case r.URL.Path == "/dc_status":
			s.handleJobStatus(w, r)
			return
		case strings.HasPrefix(r.URL.Path, "/wc_auth/oauth/callback/chunithm"):
			s.handleOAuthCallback(w, r)
			return
		default:
			renderNoticePage(w, http.StatusBadRequest, "无效的直连路径", "请回到 DeepChuni 网页端重新生成手机直连同步链接。")
			return
		}
	}

	// 2. Direct non-proxy requests to proxy.deepchuni.xyz:8080 (healthz, rules, landing page)
	if !r.URL.IsAbs() || reqHost == "proxy.deepchuni.xyz" || reqHost == "127.0.0.1" || reqHost == "localhost" || net.ParseIP(reqHost) != nil {
		switch r.URL.Path {
		case "/internal/rinnet/read":
			s.handleRinnetRead(w, r)
			return
		case "/healthz":
			s.mu.Lock()
			active := len(s.jobs)
			s.mu.Unlock()
			w.Header().Set("Content-Type", "application/json; charset=utf-8")
			w.Header().Set("Cache-Control", "no-store")
			_ = json.NewEncoder(w).Encode(map[string]any{
				"ok":         true,
				"service":    "deepchuni-cloud-proxy",
				"version":    "v226",
				"activeJobs": active,
			})
			return
		case "/rules", "/clash.yaml":
			w.Header().Set("Content-Type", "text/yaml; charset=utf-8")
			w.Header().Set("Content-Disposition", "attachment; filename=\"DeepChuni.yaml\"")
			w.Header().Set("Cache-Control", "public, max-age=300")
			_, _ = io.WriteString(w, "mixed-port: 7890\nallow-lan: false\nmode: rule\nlog-level: info\nipv6: false\nproxies:\n  - name: \"DeepChuni代理\"\n    type: http\n    server: proxy.deepchuni.xyz\n    port: 8080\nproxy-groups:\n  - name: \"DeepChuni直连\"\n    type: select\n    proxies:\n      - DeepChuni代理\nrules:\n  - DOMAIN,tgk-wcaime.wahlap.com,DeepChuni直连\n  - MATCH,DIRECT\n")
			return
		case "/":
			renderNoticePage(w, http.StatusOK, "DeepChuni 手机免证书直连代理", "服务运行正常。请在 https://deepchuni.xyz → 绑定数据源 → DeepChuni 原生直连扒分 中生成微信同步链接，并将手机 Wi-Fi 代理指向 proxy.deepchuni.xyz:8080（或导入 Clash/小火箭分流规则）。")
			return
		}
	}

	// 3. Reject arbitrary HTTP proxy traffic to prevent open-proxy abuse
	w.Header().Set("Content-Type", "text/plain; charset=utf-8")
	w.WriteHeader(http.StatusForbidden)
	_, _ = io.WriteString(w, "DeepChuni proxy only serves CHUNITHM WeChat OAuth sync and does not act as a general open proxy.\n")
}

type singleConnListener struct {
	ch     chan net.Conn
	closed chan struct{}
	once   sync.Once
	addr   net.Addr
}

func newSingleConnListener(conn net.Conn) *singleConnListener {
	l := &singleConnListener{
		ch:     make(chan net.Conn, 1),
		closed: make(chan struct{}),
		addr:   conn.LocalAddr(),
	}
	l.ch <- conn
	return l
}

func (l *singleConnListener) Accept() (net.Conn, error) {
	select {
	case c := <-l.ch:
		return c, nil
	case <-l.closed:
		return nil, net.ErrClosed
	}
}

func (l *singleConnListener) Close() error {
	l.once.Do(func() { close(l.closed) })
	return nil
}

func (l *singleConnListener) Addr() net.Addr { return l.addr }

func (s *cloudProxyServer) serveConnectPlainHTTP(w http.ResponseWriter) {
	hijacker, ok := w.(http.Hijacker)
	if !ok {
		http.Error(w, "hijack unsupported", http.StatusInternalServerError)
		return
	}
	clientConn, _, err := hijacker.Hijack()
	if err != nil {
		return
	}
	_, _ = io.WriteString(clientConn, "HTTP/1.1 200 Connection Established\r\n\r\n")
	ln := newSingleConnListener(clientConn)
	srv := &http.Server{
		Handler:           s,
		ReadHeaderTimeout: 15 * time.Second,
		IdleTimeout:       30 * time.Second,
		ConnState: func(_ net.Conn, st http.ConnState) {
			if st == http.StateClosed || st == http.StateHijacked {
				_ = ln.Close()
			}
		},
	}
	_ = srv.Serve(ln)
}

func (s *cloudProxyServer) handleConnect(w http.ResponseWriter, r *http.Request) {
	host, port, err := net.SplitHostPort(r.Host)
	if err != nil {
		http.Error(w, "bad host", http.StatusBadRequest)
		return
	}
	// Clash / Mihomo / Shadowrocket / Surge use CONNECT host:80 even for plaintext HTTP over an HTTP proxy.
	// Intercept CONNECT tgk-wcaime.wahlap.com:80 and route its inner HTTP stream into ServeHTTP.
	if strings.EqualFold(host, wahlapAuthHost) && port == "80" {
		s.serveConnectPlainHTTP(w)
		return
	}
	if port != "443" || !isAllowedConnectHost(host) {
		http.Error(w, "host not allowed by DeepChuni proxy", http.StatusForbidden)
		return
	}

	ctx, cancel := context.WithTimeout(r.Context(), 8*time.Second)
	ips, err := net.DefaultResolver.LookupIPAddr(ctx, host)
	cancel()
	if err != nil || len(ips) == 0 {
		http.Error(w, "resolve failed", http.StatusBadGateway)
		return
	}
	var dialIP net.IP
	for _, ip := range ips {
		if isSafePublicIP(ip.IP) {
			dialIP = ip.IP
			break
		}
	}
	if dialIP == nil {
		http.Error(w, "destination ip blocked", http.StatusForbidden)
		return
	}

	targetConn, err := net.DialTimeout("tcp", net.JoinHostPort(dialIP.String(), port), 8*time.Second)
	if err != nil {
		http.Error(w, "upstream connect failed", http.StatusBadGateway)
		return
	}

	hijacker, ok := w.(http.Hijacker)
	if !ok {
		targetConn.Close()
		http.Error(w, "hijack unsupported", http.StatusInternalServerError)
		return
	}
	clientConn, _, err := hijacker.Hijack()
	if err != nil {
		targetConn.Close()
		return
	}

	_, _ = io.WriteString(clientConn, "HTTP/1.1 200 Connection Established\r\n\r\n")
	var wg sync.WaitGroup
	wg.Add(2)
	copyPipe := func(dst, src net.Conn) {
		defer wg.Done()
		_, _ = io.Copy(dst, src)
		if tc, ok := dst.(*net.TCPConn); ok {
			_ = tc.CloseWrite()
		}
	}
	go copyPipe(targetConn, clientConn)
	go copyPipe(clientConn, targetConn)
	wg.Wait()
	_ = targetConn.Close()
	_ = clientConn.Close()
}

func (s *cloudProxyServer) redeemTicket(ticket string) (string, string, bool, error) {
	body, _ := json.Marshal(map[string]string{"ticket": ticket})
	req, err := http.NewRequest(http.MethodPost, s.endpoint+"/api/direct-sync/cloud-redeem", bytes.NewReader(body))
	if err != nil {
		return "", "", true, err
	}
	req.Header.Set("Content-Type", "application/json")
	cl := &http.Client{Timeout: 15 * time.Second}
	resp, err := cl.Do(req)
	if err != nil {
		return "", "", true, fmt.Errorf("无法连接 DeepChuni 主站：%v", err)
	}
	defer resp.Body.Close()
	var out struct {
		OK                bool   `json:"ok"`
		Error             string `json:"error"`
		PushToken         string `json:"pushToken"`
		SyncPenguinOutfit *bool  `json:"syncPenguinOutfit"`
		User              struct {
			DisplayName string `json:"displayName"`
			Username    string `json:"username"`
		} `json:"user"`
	}
	_ = json.NewDecoder(io.LimitReader(resp.Body, 64<<10)).Decode(&out)
	if resp.StatusCode != 200 || !out.OK || out.PushToken == "" {
		if out.Error != "" {
			return "", "", true, fmt.Errorf("%s", out.Error)
		}
		return "", "", true, fmt.Errorf("同步链接已失效（HTTP %d），请返回 DeepChuni 重新生成", resp.StatusCode)
	}
	name := out.User.DisplayName
	if name == "" {
		name = out.User.Username
	}
	syncPg := true
	if out.SyncPenguinOutfit != nil {
		syncPg = *out.SyncPenguinOutfit
	}
	return out.PushToken, name, syncPg, nil
}

func (s *cloudProxyServer) handleStartAuth(w http.ResponseWriter, r *http.Request) {
	if r.Method == http.MethodHead {
		w.WriteHeader(http.StatusOK)
		return
	}
	ticket := strings.TrimSpace(r.URL.Query().Get("k"))
	if len(ticket) < 16 || len(ticket) > 40 {
		renderNoticePage(w, http.StatusBadRequest, "同步链接无效", "请回到 https://deepchuni.xyz 重新生成微信直连同步链接。")
		return
	}

	s.mu.Lock()
	if cached, ok := s.ticketCache[ticket]; ok && time.Since(cached.CreatedAt) < 90*time.Second {
		s.mu.Unlock()
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("Location", cached.Location)
		w.WriteHeader(http.StatusFound)
		return
	}
	s.mu.Unlock()

	pushToken, displayName, syncPenguin, err := s.redeemTicket(ticket)
	if err != nil {
		renderNoticePage(w, http.StatusUnauthorized, "同步链接已失效", err.Error())
		return
	}

	// Ask Wahlap for a fresh WeChat OAuth authorize redirect URL.
	authReq, err := http.NewRequest(http.MethodGet, "https://"+wahlapAuthHost+"/wc_auth/oauth/authorize/chunithm", nil)
	if err != nil {
		renderNoticePage(w, http.StatusInternalServerError, "发起授权失败", err.Error())
		return
	}
	authReq.Header.Set("User-Agent", wechatUA)
	cl := &http.Client{
		Timeout: 15 * time.Second,
		CheckRedirect: func(*http.Request, []*http.Request) error {
			return http.ErrUseLastResponse
		},
	}
	authResp, err := cl.Do(authReq)
	if err != nil {
		renderNoticePage(w, http.StatusBadGateway, "连接华立授权服务失败", "华立服务器暂时响应超时，请稍后再试。")
		return
	}
	_ = authResp.Body.Close()

	loc := strings.TrimSpace(authResp.Header.Get("Location"))
	if authResp.StatusCode < 300 || authResp.StatusCode >= 400 || !strings.Contains(loc, "open.weixin.qq.com") {
		renderNoticePage(w, http.StatusBadGateway, "华立授权地址异常", fmt.Sprintf("华立返回 HTTP %d，暂无法跳转到微信授权。", authResp.StatusCode))
		return
	}

	// Extract r and state to bind this user's one-time pushToken to the upcoming plaintext callback.
	parsedLoc, err := url.Parse(loc)
	if err != nil {
		renderNoticePage(w, http.StatusBadGateway, "授权链接解析失败", err.Error())
		return
	}
	q := parsedLoc.Query()
	stateVal := q.Get("state")
	redirRaw := q.Get("redirect_uri")
	rVal := ""
	if parsedRedir, err := url.Parse(redirRaw); err == nil {
		rVal = parsedRedir.Query().Get("r")
	}

	// Rewrite redirect_uri scheme from https to http so WeChat sends the callback over plaintext HTTP through our proxy without needing any CA certificate.
	rewritten := loc
	for _, pair := range [][2]string{
		{"redirect_uri=https%3A%2F%2F", "redirect_uri=http%3A%2F%2F"},
		{"redirect_uri=https%3a%2f%2f", "redirect_uri=http%3a%2f%2f"},
		{"redirect_uri=https://", "redirect_uri=http://"},
	} {
		if strings.Contains(rewritten, pair[0]) {
			rewritten = strings.Replace(rewritten, pair[0], pair[1], 1)
			break
		}
	}

	entry := &pendingAuth{
		PushToken:         pushToken,
		DisplayName:       displayName,
		SyncPenguinOutfit: syncPenguin,
		CreatedAt:         time.Now(),
	}
	s.mu.Lock()
	if rVal != "" {
		s.byR[rVal] = entry
	}
	if stateVal != "" {
		s.byState[stateVal] = entry
	}
	s.ticketCache[ticket] = cachedStart{Location: rewritten, CreatedAt: time.Now()}
	s.mu.Unlock()

	log.Printf("[cloud-proxy] auth started for user=%q r=%s", displayName, maskShort(rVal))
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("Location", rewritten)
	w.WriteHeader(http.StatusFound)
}

func (s *cloudProxyServer) handleOAuthCallback(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	rVal := q.Get("r")
	stateVal := q.Get("state")
	codeVal := q.Get("code")
	if codeVal == "" {
		renderNoticePage(w, http.StatusBadRequest, "微信授权未完成", "未收到微信授权码，请在微信内置浏览器中打开同步链接。")
		return
	}

	s.mu.Lock()
	var auth *pendingAuth
	if rVal != "" {
		auth = s.byR[rVal]
	}
	if auth == nil && stateVal != "" {
		auth = s.byState[stateVal]
	}
	if auth != nil {
		if rVal != "" {
			delete(s.byR, rVal)
		}
		if stateVal != "" {
			delete(s.byState, stateVal)
		}
	} else if rVal != "" {
		if existingJobID, ok := s.jobByR[rVal]; ok {
			if existingJob, ok2 := s.jobs[existingJobID]; ok2 {
				s.mu.Unlock()
				renderProgressPage(w, existingJob.ID, existingJob.DisplayName)
				return
			}
		}
	}
	if auth == nil {
		s.mu.Unlock()
		renderNoticePage(w, http.StatusUnauthorized, "本次授权已失效", "授权记录不存在或已完成，请回到 https://deepchuni.xyz 重新生成直连链接。")
		return
	}

	job := &syncJob{
		ID:          randomHex(10),
		DisplayName: auth.DisplayName,
		Stage:       "已拦截微信回调，正在换取华立登录态…",
		Percent:     8,
		CreatedAt:   time.Now(),
	}
	s.jobs[job.ID] = job
	if rVal != "" {
		s.jobByR[rVal] = job.ID
	}
	s.mu.Unlock()

	rawQuery := r.URL.RawQuery
	pushToken := auth.PushToken
	syncPenguin := auth.SyncPenguinOutfit
	go func() {
		s.sem <- struct{}{}
		defer func() { <-s.sem }()
		s.runCloudSyncJob(job, rawQuery, pushToken, syncPenguin)
	}()

	renderProgressPage(w, job.ID, job.DisplayName)
}

func (s *cloudProxyServer) handleJobStatus(w http.ResponseWriter, r *http.Request) {
	jid := strings.TrimSpace(r.URL.Query().Get("j"))
	s.mu.Lock()
	job := s.jobs[jid]
	s.mu.Unlock()
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	if job == nil {
		w.WriteHeader(http.StatusNotFound)
		_ = json.NewEncoder(w).Encode(map[string]any{"done": true, "ok": false, "error": "同步任务已过期，请返回 DeepChuni 查看成绩"})
		return
	}
	_ = json.NewEncoder(w).Encode(job.snapshot())
}

func maskShort(v string) string {
	if len(v) <= 4 {
		return "****"
	}
	return v[:2] + "***" + v[len(v)-2:]
}

func renderNoticePage(w http.ResponseWriter, status int, title, body string) {
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	fmt.Fprintf(w, `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>%s · DeepChuni</title><style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;background:linear-gradient(145deg,#0c1729,#152a49,#1d1b3f);color:#f8fafc}.card{width:100%%;max-width:440px;border-radius:18px;background:rgba(15,23,42,.92);border:1px solid rgba(56,189,248,.35);padding:22px 20px;box-shadow:0 20px 50px rgba(0,0,0,.45)}h1{margin:0 0 10px;font-size:19px}p{margin:0;font-size:14px;line-height:1.7;color:#cbd5e1}</style></head><body><div class="card"><h1>%s</h1><p>%s</p></div></body></html>`, htmlEsc(title), htmlEsc(title), htmlEsc(body))
}

func renderProgressPage(w http.ResponseWriter, jobID, displayName string) {
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(http.StatusOK)
	fmt.Fprintf(w, `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>DeepChuni 手机直连同步中</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:18px;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;background:linear-gradient(145deg,#0c1729 0%%,#132744 55%%,#1b193c 100%%);color:#f8fafc}
  .card{width:100%%;max-width:440px;border-radius:18px;background:rgba(15,23,42,.94);border:1px solid rgba(56,189,248,.38);box-shadow:0 24px 60px rgba(0,0,0,.45);overflow:hidden}
  .prism{height:4px;background:linear-gradient(90deg,#10e8a8,#22d3ee,#0ea5e9,#6366f1)}
  .inner{padding:22px 20px}
  h1{margin:0 0 6px;font-size:19px;font-weight:900}
  .sub{margin:0 0 16px;font-size:12.5px;color:#94a3b8}
  .bar{height:10px;border-radius:999px;background:rgba(148,163,184,.2);overflow:hidden;margin-bottom:12px}
  .bar i{display:block;height:100%%;width:10%%;border-radius:999px;background:linear-gradient(90deg,#10e8a8,#0ea5e9);transition:width .3s ease}
  .stage{font-size:14px;font-weight:700;color:#e2e8f0;margin-bottom:10px}
  .ok{display:none;font-size:13px;line-height:1.65;color:#6ee7b7;background:rgba(16,185,129,.12);border:1px solid rgba(16,185,129,.35);border-radius:10px;padding:11px 12px;margin-top:8px}
  .err{display:none;font-size:13px;line-height:1.65;color:#fda4af;background:rgba(244,63,94,.12);border:1px solid rgba(244,63,94,.35);border-radius:10px;padding:11px 12px;margin-top:8px}
  .tip{margin-top:14px;font-size:12px;line-height:1.6;color:#94a3b8}
</style>
</head>
<body>
<div class="card">
  <div class="prism"></div>
  <div class="inner">
    <h1>DeepChuni 手机直连同步</h1>
    <p class="sub">目标账号：%s · 仅在内存处理，用完即焚</p>
    <div class="bar"><i id="fill"></i></div>
    <div class="stage" id="stage">正在连接华立 CHUNITHM-NET…</div>
    <div class="ok" id="ok"></div>
    <div class="err" id="err"></div>
    <div class="tip">同步期间请保持本页面打开（约 6–12 秒）。完成后请记得关闭手机 Wi-Fi 代理，然后返回 deepchuni.xyz 查看全部成绩、角色真实等级与已拥有称号。</div>
  </div>
</div>
<script>
(function(){
  var jid = %q;
  function poll(){
    fetch('/dc_status?j=' + encodeURIComponent(jid), {cache:'no-store'})
      .then(function(r){ return r.json(); })
      .then(function(d){
        document.getElementById('stage').textContent = d.stage || '同步中…';
        document.getElementById('fill').style.width = Math.max(8, Math.min(100, d.percent || 10)) + '%%';
        if (d.done) {
          if (d.ok) {
            var ok = document.getElementById('ok');
            ok.style.display = 'block';
            ok.textContent = (d.summary || '同步成功！') + ' 现在可以关闭手机代理，返回 deepchuni.xyz 刷新查看。';
          } else {
            var er = document.getElementById('err');
            er.style.display = 'block';
            er.textContent = d.error || '同步失败，请稍后重试。';
          }
          return;
        }
        setTimeout(poll, 1000);
      })
      .catch(function(){ setTimeout(poll, 1500); });
  }
  poll();
})();
</script>
</body>
</html>`, htmlEsc(displayName), jobID)
}

func htmlEsc(s string) string {
	r := strings.NewReplacer("&", "&amp;", "<", "&lt;", ">", "&gt;", "\"", "&quot;", "'", "&#39;")
	return r.Replace(s)
}

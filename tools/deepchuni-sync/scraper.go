package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/http/cookiejar"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"sync/atomic"
	"time"
)

type syncClient struct {
	cfg      Config
	baseDir  string
	progress *ProgressState
	running  atomic.Bool
}

func newSyncClient(cfg Config, baseDir string) *syncClient {
	return &syncClient{
		cfg:      cfg,
		baseDir:  baseDir,
		progress: &ProgressState{Status: "idle", Stage: "等待在微信打开中二节奏主页...", Total: 10},
	}
}

func (c *syncClient) verifyToken() (string, error) {
	cl := &http.Client{Timeout: 15 * time.Second}
	req, err := http.NewRequest(http.MethodGet, c.cfg.Endpoint+"/api/direct-sync/verify", nil)
	if err != nil {
		return "", err
	}
	req.Header.Set("Authorization", "Bearer "+c.cfg.Token)
	resp, err := cl.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()
	var out struct {
		OK    bool   `json:"ok"`
		Error string `json:"error"`
		User  struct {
			DisplayName string `json:"displayName"`
			Username    string `json:"username"`
		} `json:"user"`
	}
	_ = json.NewDecoder(resp.Body).Decode(&out)
	if resp.StatusCode != 200 || !out.OK {
		if out.Error != "" {
			return "", fmt.Errorf("%s (HTTP %d)", out.Error, resp.StatusCode)
		}
		return "", fmt.Errorf("HTTP %d", resp.StatusCode)
	}
	if out.User.DisplayName != "" {
		return out.User.DisplayName, nil
	}
	return out.User.Username, nil
}

func seedCookieJar(u *url.URL, reqCookies, respCookies []*http.Cookie) http.CookieJar {
	jar, _ := cookiejar.New(nil)
	merged := make([]*http.Cookie, 0, len(reqCookies)+len(respCookies))
	merged = append(merged, reqCookies...)
	merged = append(merged, respCookies...)
	jar.SetCookies(u, merged)
	return jar
}

func copyBrowserHeaders(dst, src http.Header) {
	for _, k := range []string{"User-Agent", "Accept", "Accept-Language", "Sec-Fetch-Site", "Sec-Fetch-Mode", "Sec-Fetch-Dest"} {
		if v := src.Get(k); v != "" {
			dst.Set(k, v)
		}
	}
	if dst.Get("User-Agent") == "" {
		dst.Set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 MicroMessenger/7.0.20")
	}
}

func (c *syncClient) runFullSync(req0 *http.Request, respCookies []*http.Cookie, homeHTML string) {
	if !c.running.CompareAndSwap(false, true) {
		return
	}
	defer c.running.Store(false)

	const totalSteps = 10
	c.progress.set("running", "正在初始化微信会话...", 1, totalSteps, "", "")

	cl := &http.Client{
		Timeout: time.Duration(c.cfg.TimeoutSec) * time.Second,
		Jar:     seedCookieJar(req0.URL, req0.Cookies(), respCookies),
	}

	var csrfToken string
	for _, ck := range append(append([]*http.Cookie{}, respCookies...), req0.Cookies()...) {
		if ck.Name == "_t" && ck.Value != "" {
			csrfToken = ck.Value
			break
		}
	}

	doGet := func(relPath, referer string) (string, error) {
		req, err := http.NewRequest(http.MethodGet, "https://chunithm.wahlap.com/mobile"+relPath, nil)
		if err != nil {
			return "", err
		}
		copyBrowserHeaders(req.Header, req0.Header)
		req.Header.Set("Referer", referer)
		resp, err := cl.Do(req)
		if err != nil {
			return "", err
		}
		defer resp.Body.Close()
		b, err := io.ReadAll(resp.Body)
		if err != nil {
			return "", err
		}
		return string(b), nil
	}

	doPostForm := func(relPath string, form url.Values, referer string) error {
		req, err := http.NewRequest(http.MethodPost, "https://chunithm.wahlap.com/mobile"+relPath, strings.NewReader(form.Encode()))
		if err != nil {
			return err
		}
		copyBrowserHeaders(req.Header, req0.Header)
		req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
		req.Header.Set("Referer", referer)
		resp, err := cl.Do(req)
		if err != nil {
			return err
		}
		_, _ = io.Copy(io.Discard, resp.Body)
		_ = resp.Body.Close()
		return nil
	}

	htmlMap := map[string]string{}
	if strings.TrimSpace(homeHTML) != "" {
		htmlMap["home"] = homeHTML
	} else {
		if h, err := doGet("/home/", "https://chunithm.wahlap.com/mobile/"); err == nil {
			htmlMap["home"] = h
		}
	}

	// Step 2: Friend code
	c.progress.set("running", "正在读取好友码与个人资料...", 2, totalSteps, "", "")
	fmt.Println("[同步 2/10] 读取好友码...")
	if fc, err := doGet("/friend/userFriendCode/", "https://chunithm.wahlap.com/mobile/home/"); err == nil {
		htmlMap["friendCode"] = fc
	}

	// Steps 3-7: 5 standard difficulties
	diffs := []struct {
		key      string
		label    string
		postPath string
		getPath  string
	}{
		{"basic", "BASIC 难度", "/record/musicGenre/sendBasic", "/record/musicGenre/basic"},
		{"advanced", "ADVANCED 难度", "/record/musicGenre/sendAdvanced", "/record/musicGenre/advanced"},
		{"expert", "EXPERT 难度", "/record/musicGenre/sendExpert", "/record/musicGenre/expert"},
		{"master", "MASTER 难度", "/record/musicGenre/sendMaster", "/record/musicGenre/master"},
		{"ultima", "ULTIMA 难度", "/record/musicGenre/sendUltima", "/record/musicGenre/ultima"},
	}

	for idx, d := range diffs {
		step := 3 + idx
		c.progress.set("running", "正在抓取 "+d.label+"...", step, totalSteps, "", "")
		fmt.Printf("[同步 %d/10] 抓取 %s...\n", step, d.label)
		var pageHTML string
		var err error
		for attempt := 0; attempt < 3; attempt++ {
			form := url.Values{"genre": {"99"}, "token": {csrfToken}}
			if err = doPostForm(d.postPath, form, "https://chunithm.wahlap.com/mobile/record/musicGenre/"); err == nil {
				pageHTML, err = doGet(d.getPath, "https://chunithm.wahlap.com/mobile/record/musicGenre/")
				if err == nil && len(pageHTML) > 200 {
					break
				}
			}
			time.Sleep(600 * time.Millisecond)
		}
		if err != nil {
			fmt.Printf("[警告] %s 抓取失败：%v\n", d.label, err)
		} else {
			htmlMap[d.key] = pageHTML
		}
		time.Sleep(220 * time.Millisecond)
	}

	// Step 8: WORLD'S END
	c.progress.set("running", "正在抓取 WORLD'S END 谱面...", 8, totalSteps, "", "")
	fmt.Println("[同步 8/10] 抓取 WORLD'S END...")
	if we, err := doGet("/record/worldsEndList/", "https://chunithm.wahlap.com/mobile/record/"); err == nil {
		htmlMap["worldsEnd"] = we
	}

	// Step 9: All owned characters WITH genuine per-character ranks + All owned trophies!
	c.progress.set("running", "正在抓取全部已拥有角色（含真实等级）与全部称号...", 9, totalSteps, "", "")
	fmt.Println("[同步 9/10] 抓取全量角色列表（含真实等级）与全量称号清单...")
	if ch, err := doGet("/collection/characterList/", "https://chunithm.wahlap.com/mobile/collection/"); err == nil {
		htmlMap["characters"] = ch
	}
	time.Sleep(220 * time.Millisecond)
	if tr, err := doGet("/collection/trophy/", "https://chunithm.wahlap.com/mobile/collection/"); err == nil {
		htmlMap["trophies"] = tr
	}

	if c.cfg.ExportHTML {
		dumpDir := filepath.Join(c.baseDir, "export-html")
		_ = os.MkdirAll(dumpDir, 0755)
		for k, v := range htmlMap {
			_ = os.WriteFile(filepath.Join(dumpDir, "chuni-"+k+".html"), []byte(v), 0644)
		}
		fmt.Println("[导出] 原始 HTML 已保存到:", dumpDir)
	}

	// Step 10: Push everything directly to DeepChuni!
	c.progress.set("running", "正在推送到 DeepChuni 解析入库...", 10, totalSteps, "", "")
	fmt.Println("[同步 10/10] 推送至 DeepChuni 服务端解析入库...")
	payload := map[string]any{
		"mode":   "direct-proxy",
		"region": "cn",
		"html":   htmlMap,
	}
	bodyBytes, _ := json.Marshal(payload)
	pushReq, err := http.NewRequest(http.MethodPost, c.cfg.Endpoint+"/api/direct-sync/push", bytes.NewReader(bodyBytes))
	if err != nil {
		c.progress.set("error", "构造上传请求失败", 10, totalSteps, "", err.Error())
		return
	}
	pushReq.Header.Set("Content-Type", "application/json; charset=utf-8")
	pushReq.Header.Set("Authorization", "Bearer "+c.cfg.Token)

	pushClient := &http.Client{Timeout: 60 * time.Second}
	pushResp, err := pushClient.Do(pushReq)
	if err != nil {
		fmt.Println("[错误] 推送到 DeepChuni 失败:", err)
		c.progress.set("error", "上传失败", 10, totalSteps, "", err.Error())
		return
	}
	defer pushResp.Body.Close()

	var result struct {
		OK              bool   `json:"ok"`
		Error           string `json:"error"`
		PlayerName      string `json:"playerName"`
		TotalCharts     int    `json:"totalCharts"`
		Created         int    `json:"created"`
		Updated         int    `json:"updated"`
		CharactersCount int    `json:"charactersCount"`
		TrophiesCount   int    `json:"trophiesCount"`
	}
	_ = json.NewDecoder(pushResp.Body).Decode(&result)
	if pushResp.StatusCode != 200 || !result.OK {
		msg := result.Error
		if msg == "" {
			msg = fmt.Sprintf("HTTP %d", pushResp.StatusCode)
		}
		fmt.Println("[错误] DeepChuni 服务端返回失败:", msg)
		c.progress.set("error", "服务端入库失败", 10, totalSteps, "", msg)
		return
	}

	summary := fmt.Sprintf("玩家 %s 同步完成：共 %d 条成绩（新增 %d / 更新 %d）· %d 名角色（含真实等级）· %d 个已拥有称号",
		result.PlayerName, result.TotalCharts, result.Created, result.Updated, result.CharactersCount, result.TrophiesCount)
	fmt.Println("[成功]", summary)
	c.progress.set("done", "全部同步完成！可返回 DeepChuni 查看", 10, totalSteps, summary, "")
}

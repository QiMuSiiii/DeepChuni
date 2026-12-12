package main

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"net/http/cookiejar"
	"net/url"
	"strings"
	"sync"
	"time"

	"golang.org/x/net/html"
)

func (s *cloudProxyServer) runCloudSyncJob(job *syncJob, callbackRawQuery, pushToken string, syncPenguin bool) {
	jar, _ := cookiejar.New(nil)
	defer func() {
		// Ensure all ephemeral session cookies and tokens are wiped immediately from memory.
		jar = nil
		pushToken = ""
	}()

	tr := http.DefaultTransport.(*http.Transport).Clone()
	tr.Proxy = nil
	cl := &http.Client{
		Jar:       jar,
		Transport: tr,
		Timeout:   25 * time.Second,
	}

	syncPgFlag := syncPenguin
	packet := SyncPacket{
		Mode:              "direct-cloud226",
		Region:            "cn",
		SyncPenguinOutfit: &syncPgFlag,
		Scores:            []ScoreItem{},
		Characters:        []CharItem{},
		Trophies:          []TrophyItem{},
		Collections:       map[string][]CollectionItem{},
		Pages:             []PageCount{},
	}

	doFetch := func(method, targetURL string, form url.Values, referer string) (*html.Node, string, *url.URL, int, error) {
		var bodyReader io.Reader
		if form != nil {
			bodyReader = strings.NewReader(form.Encode())
		}
		req, err := http.NewRequest(method, targetURL, bodyReader)
		if err != nil {
			return nil, "", nil, 0, err
		}
		req.Header.Set("User-Agent", wechatUA)
		req.Header.Set("Accept", "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8")
		req.Header.Set("Accept-Language", "zh-CN,zh;q=0.9")
		if referer != "" {
			req.Header.Set("Referer", referer)
		}
		if form != nil {
			req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
		}
		resp, err := cl.Do(req)
		if err != nil {
			return nil, "", nil, 0, err
		}
		defer resp.Body.Close()
		b, err := io.ReadAll(io.LimitReader(resp.Body, 8<<20))
		if err != nil {
			return nil, "", resp.Request.URL, resp.StatusCode, err
		}
		raw := string(b)
		if resp.StatusCode != 200 || !strings.Contains(strings.ToLower(resp.Header.Get("Content-Type")), "html") {
			return nil, raw, resp.Request.URL, resp.StatusCode, nil
		}
		doc, err := html.Parse(strings.NewReader(raw))
		if err != nil {
			return nil, raw, resp.Request.URL, resp.StatusCode, err
		}
		return doc, raw, resp.Request.URL, resp.StatusCode, nil
	}

	cookieToken := func() string {
		u, _ := url.Parse("https://" + wahlapGameHost + "/mobile/")
		for _, c := range jar.Cookies(u) {
			if c.Name == "_t" && c.Value != "" {
				return c.Value
			}
		}
		return ""
	}

	// Step 1: Exchange WeChat OAuth callback on Wahlap HTTPS to establish CHUNITHM-NET session cookies.
	job.setProgress("正在向华立换取登录态…", 12)
	cbURL := "https://" + wahlapAuthHost + "/wc_auth/oauth/callback/chunithm?" + callbackRawQuery
	homeDoc, homeRaw, finalURL, status, err := doFetch(http.MethodGet, cbURL, nil, "https://open.weixin.qq.com/")
	if err != nil {
		job.finishErr("换取华立登录态失败："+err.Error(), packet.Pages)
		return
	}
	if status != 200 || homeDoc == nil || finalURL == nil || !strings.EqualFold(finalURL.Host, wahlapGameHost) || strings.Contains(finalURL.Path, "/error") {
		job.finishErr(fmt.Sprintf("华立登录态建立失败（HTTP %d，可能授权码已过期或触发风控），请重新生成链接再试", status), packet.Pages)
		return
	}
	if parsePlayerDoc(homeDoc, homeRaw, &packet.Player) {
		packet.HTML = map[string]string{"home": homeHTMLForSite(homeRaw)}
		if syncPenguin {
			parsePenguinAvatarDoc(homeDoc, "home", &packet.Penguin)
		}
		packet.Pages = append(packet.Pages, PageCount{Kind: "home", Status: 200, Rows: 1, Read: 1})
	} else {
		// Fetch /mobile/home/ explicitly if callback landed on an intermediate page.
		time.Sleep(220 * time.Millisecond)
		if d2, raw2, _, st2, err2 := doFetch(http.MethodGet, "https://"+wahlapGameHost+"/mobile/home/", nil, finalURL.String()); err2 == nil && st2 == 200 && d2 != nil {
			ok := parsePlayerDoc(d2, raw2, &packet.Player)
			if ok {
				packet.HTML = map[string]string{"home": homeHTMLForSite(raw2)}
			}
			if syncPenguin {
				parsePenguinAvatarDoc(d2, "home", &packet.Penguin)
			}
			rd := 0
			if ok {
				rd = 1
			}
			packet.Pages = append(packet.Pages, PageCount{Kind: "home", Status: st2, Rows: rd, Read: rd})
		}
	}

	// Step 2: Player Data & Friend Code
	job.setProgress("正在读取个人主页资料与好友码…", 20)
	time.Sleep(220 * time.Millisecond)
	if pdDoc, pdRaw, _, pdSt, err := doFetch(http.MethodGet, "https://"+wahlapGameHost+"/mobile/home/playerData/", nil, "https://"+wahlapGameHost+"/mobile/home/"); err == nil && pdSt == 200 && pdDoc != nil {
		ok := parsePlayerDoc(pdDoc, pdRaw, &packet.Player)
		if packet.HTML == nil {
			packet.HTML = map[string]string{}
		}
		packet.HTML["playerData"] = homeHTMLForSite(pdRaw)
		rd := 0
		if ok {
			rd = 1
		}
		packet.Pages = append(packet.Pages, PageCount{Kind: "player", Status: pdSt, Rows: rd, Read: rd})
	}
	if packet.Player.FriendCode == "" {
		time.Sleep(220 * time.Millisecond)
		if fcDoc, fcRaw, _, fcSt, err := doFetch(http.MethodGet, "https://"+wahlapGameHost+"/mobile/friend/userFriendCode/", nil, "https://"+wahlapGameHost+"/mobile/home/"); err == nil && fcSt == 200 && fcDoc != nil {
			parsePlayerDoc(fcDoc, fcRaw, &packet.Player)
			rd := 0
			if packet.Player.FriendCode != "" {
				rd = 1
			}
			packet.Pages = append(packet.Pages, PageCount{Kind: "friend", Status: fcSt, Rows: rd, Read: rd})
		}
	}

	// Step 3: Standard 5 difficulties (POST send<Diff> then GET <diff>)
	time.Sleep(220 * time.Millisecond)
	genreURL := "https://" + wahlapGameHost + "/mobile/record/musicGenre/"
	formsDoc, _, _, _, _ := doFetch(http.MethodGet, genreURL, nil, "https://"+wahlapGameHost+"/mobile/home/")

	diffs := []struct {
		kind   string
		action string
		label  string
		pct    int
	}{
		{"basic", "sendBasic", "BASIC", 30},
		{"advanced", "sendAdvanced", "ADVANCED", 38},
		{"expert", "sendExpert", "EXPERT", 46},
		{"master", "sendMaster", "MASTER", 56},
		{"ultima", "sendUltima", "ULTIMA", 64},
	}

	for _, d := range diffs {
		job.setProgress("正在读取 "+d.label+" 成绩…", d.pct)
		time.Sleep(220 * time.Millisecond)
		tok := findCSRFToken(formsDoc, d.action)
		if tok == "" {
			tok = cookieToken()
		}
		form := url.Values{"genre": {"99"}}
		if tok != "" {
			form.Set("token", tok)
		}
		if swDoc, _, _, swSt, _ := doFetch(http.MethodPost, genreURL+d.action, form, genreURL); swSt == 200 && swDoc != nil {
			if findCSRFToken(swDoc, "") != "" {
				formsDoc = swDoc
			}
		}
		time.Sleep(220 * time.Millisecond)
		listDoc, _, _, listSt, err := doFetch(http.MethodGet, genreURL+d.kind, nil, genreURL)
		if err != nil || listSt != 200 || listDoc == nil {
			packet.Pages = append(packet.Pages, PageCount{Kind: d.kind, Status: listSt, Errors: 1})
			continue
		}
		if findCSRFToken(listDoc, "") != "" {
			formsDoc = listDoc
		}
		packet.Pages = append(packet.Pages, parseScoresDoc(listDoc, d.kind, &packet.Scores))
	}

	// Step 4: WORLD'S END
	job.setProgress("正在读取 WORLD'S END 成绩…", 70)
	time.Sleep(220 * time.Millisecond)
	if weDoc, _, _, weSt, err := doFetch(http.MethodGet, "https://"+wahlapGameHost+"/mobile/record/worldsEndList/", nil, genreURL); err == nil && weSt == 200 && weDoc != nil {
		packet.Pages = append(packet.Pages, parseScoresDoc(weDoc, "worldsEnd", &packet.Scores))
	} else {
		packet.Pages = append(packet.Pages, PageCount{Kind: "worldsEnd", Status: weSt, Errors: 1})
	}

	// Step 4.5: Recent Playlog (up to 50 recent plays, preserving duplicate charts)
	job.setProgress("正在读取最近游玩记录…", 74)
	time.Sleep(220 * time.Millisecond)
	if plDoc, plRaw, _, plSt, err := doFetch(http.MethodGet, "https://"+wahlapGameHost+"/mobile/record/playlog/", nil, "https://"+wahlapGameHost+"/mobile/record/"); err == nil && plSt == 200 && plDoc != nil {
		packet.Pages = append(packet.Pages, parsePlaylogDoc(plDoc, &packet.Recents))
		if packet.HTML == nil {
			packet.HTML = map[string]string{}
		}
		packet.HTML["playlog"] = homeHTMLForSite(plRaw)
	} else {
		packet.Pages = append(packet.Pages, PageCount{Kind: "playlog", Status: plSt, Errors: 1})
	}

	// Helper to read paginated collection lists safely (up to 100 pages)
	fetchPaginated := func(kind, startPath string, handler func(*html.Node) PageCount) *html.Node {
		nextURL := "https://" + wahlapGameHost + "/mobile/" + startPath
		visited := map[string]bool{}
		var firstDoc *html.Node
		for pageNum := 0; pageNum < 100 && nextURL != ""; pageNum++ {
			if visited[nextURL] {
				break
			}
			visited[nextURL] = true
			time.Sleep(220 * time.Millisecond)
			doc, _, curURL, st, err := doFetch(http.MethodGet, nextURL, nil, "https://"+wahlapGameHost+"/mobile/collection/")
			if err != nil || st != 200 || doc == nil {
				packet.Pages = append(packet.Pages, PageCount{Kind: kind, Status: st, Errors: 1})
				break
			}
			if firstDoc == nil {
				firstDoc = doc
			}
			packet.Pages = append(packet.Pages, handler(doc))
			href := findNextPageHref(doc)
			if href == "" || curURL == nil {
				break
			}
			resolved, err := curURL.Parse(href)
			if err != nil || !strings.EqualFold(resolved.Host, wahlapGameHost) || resolved.Path != curURL.Path {
				break
			}
			nextURL = resolved.String()
		}
		return firstDoc
	}

	// Step 5: Equipped Character, Full Character List (real per-character ranks), Full Trophies & Collections
	job.setProgress("正在读取全部角色真实等级…", 78)
	collDoc := fetchPaginated("equipped", "collection/", func(doc *html.Node) PageCount {
		if packet.Player.Trophy == nil || packet.Player.Trophy.Name == "" {
			extractEquippedTrophyFromDoc(doc, &packet.Player)
		}
		return parseCharactersDoc(doc, "equipped", &packet.Player, &packet.Characters)
	})
	fetchPaginated("characters", "collection/characterList/", func(doc *html.Node) PageCount {
		return parseCharactersDoc(doc, "characters", &packet.Player, &packet.Characters)
	})

	job.setProgress("正在读取全部已拥有称号…", 86)
	fetchPaginated("trophies", "collection/trophy/", func(doc *html.Node) PageCount {
		return parseTrophiesDoc(doc, &packet.Player, &packet.Trophies)
	})
	// Read-only fallback: if equipped trophy is still missing (e.g. image trophy with hashed filename), inspect setMain page header (GET only, never POST).
	if packet.Player.Trophy == nil || packet.Player.Trophy.Name == "" {
		time.Sleep(220 * time.Millisecond)
		if smDoc, _, _, smSt, err := doFetch(http.MethodGet, "https://"+wahlapGameHost+"/mobile/collection/trophy/setMain/", nil, "https://"+wahlapGameHost+"/mobile/collection/trophy/"); err == nil && smSt == 200 && smDoc != nil {
			extractEquippedTrophyFromDoc(smDoc, &packet.Player)
		}
	}

	job.setProgress("正在读取名牌版与地图头像…", 91)
	fetchPaginated("plates", "collection/nameplate/", func(doc *html.Node) PageCount {
		return parseCollectionsDoc(doc, "plates", packet.Collections)
	})
	fetchPaginated("icons", "collection/mapIcon/", func(doc *html.Node) PageCount {
		return parseCollectionsDoc(doc, "icons", packet.Collections)
	})
	if collDoc != nil {
		hasVoices := findFirst(collDoc, func(n *html.Node) bool {
			return n.Type == html.ElementNode && n.Data == "a" && strings.Contains(strings.ToLower(attr(n, "href")), "/collection/systemvoice")
		}) != nil
		if hasVoices {
			fetchPaginated("voices", "collection/systemVoice/", func(doc *html.Node) PageCount {
				return parseCollectionsDoc(doc, "voices", packet.Collections)
			})
		}
	}
	if syncPenguin {
		job.setProgress("正在读取企鹅装扮…", 94)
		var candidatePaths []string
		seenPath := map[string]bool{}
		addCand := func(p string) {
			p = strings.TrimPrefix(strings.TrimSpace(p), "/")
			if p != "" && !seenPath[p] {
				seenPath[p] = true
				candidatePaths = append(candidatePaths, p)
			}
		}
		if collDoc != nil {
			for _, link := range findAll(collDoc, func(n *html.Node) bool {
				return n.Type == html.ElementNode && (n.Data == "a" || n.Data == "form")
			}) {
				raw := attr(link, "href")
				if raw == "" {
					raw = attr(link, "action")
				}
				low := strings.ToLower(raw)
				if strings.Contains(low, "avatar") || strings.Contains(low, "customis") || strings.Contains(low, "customiz") {
					if idx := strings.Index(raw, "/mobile/"); idx >= 0 {
						addCand(raw[idx+len("/mobile/"):])
					}
				}
			}
		}
		addCand("collection/avatarCustomise/")
		addCand("collection/avatarCustom/")
		addCand("collection/customise/")
		addCand("collection/avatar/")
		for _, candPath := range candidatePaths {
			time.Sleep(180 * time.Millisecond)
			if avDoc, _, _, avSt, err := doFetch(http.MethodGet, "https://"+wahlapGameHost+"/mobile/"+candPath, nil, "https://"+wahlapGameHost+"/mobile/collection/"); err == nil && avSt == 200 && avDoc != nil {
				packet.Pages = append(packet.Pages, parsePenguinAvatarDoc(avDoc, "avatarCustom", &packet.Penguin))
				if packet.Penguin != nil && len(packet.Penguin.Parts) > 0 {
					break
				}
			}
		}
		// Compute language-independent 8x8 Box-Average RGBA fingerprints from the live .avatar_group layer PNGs!
		if packet.Penguin != nil && len(packet.Penguin.Layers) > 0 {
			if packet.Penguin.Fingerprints == nil {
				packet.Penguin.Fingerprints = map[string]string{}
			}
			slotLayerURL := map[string]string{}
			for _, sk := range []string{"back", "skin", "wear", "face", "head", "front"} {
				if u := strings.TrimSpace(packet.Penguin.Layers[sk]); u != "" {
					slotLayerURL[sk] = u
				}
			}
			if u := strings.TrimSpace(packet.Penguin.Layers["itemR"]); u != "" {
				slotLayerURL["item"] = u
			} else if u := strings.TrimSpace(packet.Penguin.Layers["itemL"]); u != "" {
				slotLayerURL["item"] = u
			}
			baseRef, _ := url.Parse("https://" + wahlapGameHost + "/mobile/home/")
			var fpMu sync.Mutex
			var fpWg sync.WaitGroup
			for sk, rawU := range slotLayerURL {
				resolvedURL := rawU
				if baseRef != nil {
					if pu, err := baseRef.Parse(rawU); err == nil {
						resolvedURL = pu.String()
					}
				}
				if !strings.HasPrefix(resolvedURL, "https://") && !strings.HasPrefix(resolvedURL, "http://") {
					continue
				}
				fpWg.Add(1)
				go func(slotKey, imgURL string) {
					defer fpWg.Done()
					req, err := http.NewRequest(http.MethodGet, imgURL, nil)
					if err != nil {
						return
					}
					req.Header.Set("User-Agent", wechatUA)
					req.Header.Set("Referer", "https://"+wahlapGameHost+"/mobile/home/")
					resp, err := cl.Do(req)
					if err != nil {
						return
					}
					defer resp.Body.Close()
					if resp.StatusCode != 200 {
						return
					}
					imgBytes, err := io.ReadAll(io.LimitReader(resp.Body, 2<<20))
					if err != nil || len(imgBytes) < 16 {
						return
					}
					if fp := computeBoxAvg8x8Base64(imgBytes); fp != "" {
						fpMu.Lock()
						packet.Penguin.Fingerprints[slotKey] = fp
						fpMu.Unlock()
					}
				}(sk, resolvedURL)
			}
			fpWg.Wait()
		}
	}

	if len(packet.Scores) == 0 {
		job.finishErr("未读取到任何有效成绩（可能未注册国服 CHUNITHM-NET 或触发华立限流），已取消入库。", packet.Pages)
		return
	}

	// Step 6: Push to DeepChuni Worker over HTTPS
	job.setProgress(fmt.Sprintf("正在上传 %d 条成绩 · %d 名角色 · %d 个称号到 DeepChuni…", len(packet.Scores), len(packet.Characters), len(packet.Trophies)), 96)
	summary, err := s.pushToDeepChuni(&packet, pushToken)
	if err != nil {
		log.Printf("[cloud-proxy] push failed user=%q err=%v", job.DisplayName, err)
		job.finishErr("推送到 DeepChuni 失败："+err.Error(), packet.Pages)
		return
	}
	fmtT := func(t *TrophyItem) string {
		if t == nil {
			return "none"
		}
		return fmt.Sprintf("%q(%s)", t.Name, t.Color)
	}
	eqTrophyLog := fmt.Sprintf("[%s, %s, %s]", fmtT(packet.Player.Trophy), fmtT(packet.Player.TrophySub1), fmtT(packet.Player.TrophySub2))
	if packet.Player.Trophy == nil || packet.Player.TrophySub1 == nil {
		log.Printf("[cloud-proxy] diag honor classes user=%q imgKeys=%v homeHonorClasses=[%s] collHonorClasses=[%s]",
			job.DisplayName, packet.Player.EquippedTrophyImgKeys, diagHonorClasses(homeDoc), diagHonorClasses(collDoc))
	}
	pgParts, pgLayers, pgFps := 0, 0, 0
	if packet.Penguin != nil {
		pgParts = len(packet.Penguin.Parts)
		pgLayers = len(packet.Penguin.Layers)
		pgFps = len(packet.Penguin.Fingerprints)
	}
	log.Printf("[cloud-proxy] sync success user=%q scores=%d recents=%d chars=%d trophies=%d penguinParts=%d penguinLayers=%d penguinFps=%d equippedTrophy=%s", job.DisplayName, len(packet.Scores), len(packet.Recents), len(packet.Characters), len(packet.Trophies), pgParts, pgLayers, pgFps, eqTrophyLog)
	job.finishOK(summary, packet.Pages)
}

func (s *cloudProxyServer) pushToDeepChuni(packet *SyncPacket, pushToken string) (string, error) {
	payloadBytes, err := json.Marshal(packet)
	if err != nil {
		return "", err
	}
	req, err := http.NewRequest(http.MethodPost, s.endpoint+"/api/direct-sync/push", bytes.NewReader(payloadBytes))
	if err != nil {
		return "", err
	}
	req.Header.Set("Authorization", "Bearer "+pushToken)
	req.Header.Set("Content-Type", "application/json")
	cl := &http.Client{Timeout: 90 * time.Second}
	resp, err := cl.Do(req)
	if err != nil {
		return "", errors.New("连接 DeepChuni 主站超时")
	}
	defer resp.Body.Close()
	var res struct {
		OK              bool   `json:"ok"`
		Error           string `json:"error"`
		TotalCharts     int    `json:"totalCharts"`
		CharactersCount int    `json:"charactersCount"`
		TrophiesCount   int    `json:"trophiesCount"`
		SyncSummary     string `json:"syncSummary"`
	}
	if err := json.NewDecoder(io.LimitReader(resp.Body, 4<<20)).Decode(&res); err != nil || resp.StatusCode != 200 || !res.OK {
		if res.Error != "" {
			return "", fmt.Errorf("HTTP %d：%s", resp.StatusCode, res.Error)
		}
		return "", fmt.Errorf("HTTP %d", resp.StatusCode)
	}
	if res.SyncSummary != "" {
		return res.SyncSummary, nil
	}
	return fmt.Sprintf("同步完成：%d 条成绩 · %d 名角色 · %d 个称号", res.TotalCharts, res.CharactersCount, res.TrophiesCount), nil
}

package main

import (
	"bytes"
	"compress/gzip"
	"compress/zlib"
	"context"
	"crypto/aes"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/binary"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"math"
	"net"
	"net/http"
	"net/url"
	"os"
	"strconv"
	"strings"
	"sync"
	"time"
)

var (
	rinAimeAESKey = []byte("Copyright(C)SEGA")

	rinPowerOnMu      sync.Mutex
	rinPowerOnCache   string
	rinPowerOnHost    string
	rinPowerOnKey     string
	rinPowerOnExpires time.Time

	rinHTTPClient = &http.Client{
		Timeout: 16 * time.Second,
		Transport: &http.Transport{
			Proxy:                 http.ProxyFromEnvironment,
			DialContext:           (&net.Dialer{Timeout: 8 * time.Second, KeepAlive: 45 * time.Second}).DialContext,
			MaxIdleConns:          32,
			MaxIdleConnsPerHost:   16,
			IdleConnTimeout:       90 * time.Second,
			TLSHandshakeTimeout:   8 * time.Second,
			ExpectContinueTimeout: 1 * time.Second,
		},
	}
)

type rinReadRequest struct {
	AccessCode string `json:"accessCode"`
}

type rinCompactScore struct {
	MusicID       int  `json:"musicId"`
	Level         int  `json:"level"`
	ScoreMax      int  `json:"scoreMax"`
	PlayCount     int  `json:"playCount,omitempty"`
	MissCount     int  `json:"missCount,omitempty"`
	MaxComboCount int  `json:"maxComboCount,omitempty"`
	IsFullCombo   bool `json:"isFullCombo,omitempty"`
	IsAllJustice  bool `json:"isAllJustice,omitempty"`
	IsSuccess     int  `json:"isSuccess,omitempty"`
	FullChain     int  `json:"fullChain,omitempty"`
	TheoryCount   int  `json:"theoryCount,omitempty"`
	ScoreRank     int  `json:"scoreRank,omitempty"`
	IsLock        bool `json:"isLock,omitempty"`
}

type rinCompactChar struct {
	ID           int `json:"id"`
	Level        int `json:"level"`
	PlayCount    int `json:"playCount,omitempty"`
	AssignIllust int `json:"assignIllust,omitempty"`
	ExMaxLv      int `json:"exMaxLv,omitempty"`
}

type rinCompactRecent struct {
	MusicID int `json:"musicId"`
	Level   int `json:"level"`
	Score   int `json:"score"`
}

type rinReadResponse struct {
	OK           bool               `json:"ok"`
	Error        string             `json:"error,omitempty"`
	UserID       string             `json:"userId,omitempty"`
	UserData     map[string]any     `json:"userData,omitempty"`
	Scores       []rinCompactScore  `json:"scores,omitempty"`
	Characters   []rinCompactChar   `json:"characters,omitempty"`
	TrophyIDs    []int              `json:"trophyIds,omitempty"`
	NameplateIDs []int              `json:"nameplateIds,omitempty"`
	MapIconIDs   []int              `json:"mapIconIds,omitempty"`
	VoiceIDs     []int              `json:"voiceIds,omitempty"`
	Recents      []rinCompactRecent `json:"recents,omitempty"`
	Courses      []map[string]any   `json:"courses,omitempty"`
}

func rinAnyInt(v any) int {
	switch x := v.(type) {
	case float64:
		return int(x)
	case int:
		return x
	case string:
		n, _ := strconv.Atoi(strings.TrimSpace(x))
		return n
	case json.Number:
		n, _ := x.Int64()
		return int(n)
	default:
		return 0
	}
}

func rinAnyBool(v any) bool {
	switch x := v.(type) {
	case bool:
		return x
	case string:
		return strings.EqualFold(strings.TrimSpace(x), "true") || strings.TrimSpace(x) == "1"
	case float64:
		return x != 0
	default:
		return false
	}
}

func rinAESEncryptECB(plain []byte) ([]byte, error) {
	block, err := aes.NewCipher(rinAimeAESKey)
	if err != nil {
		return nil, err
	}
	if len(plain)%aes.BlockSize != 0 {
		pad := aes.BlockSize - (len(plain) % aes.BlockSize)
		plain = append(append([]byte{}, plain...), make([]byte, pad)...)
	}
	out := make([]byte, len(plain))
	for i := 0; i < len(plain); i += aes.BlockSize {
		block.Encrypt(out[i:i+aes.BlockSize], plain[i:i+aes.BlockSize])
	}
	return out, nil
}

func rinAESDecryptECB(cipherText []byte) ([]byte, error) {
	block, err := aes.NewCipher(rinAimeAESKey)
	if err != nil {
		return nil, err
	}
	if len(cipherText) == 0 || len(cipherText)%aes.BlockSize != 0 {
		return nil, errors.New("invalid aes block size")
	}
	out := make([]byte, len(cipherText))
	for i := 0; i < len(cipherText); i += aes.BlockSize {
		block.Decrypt(out[i:i+aes.BlockSize], cipherText[i:i+aes.BlockSize])
	}
	return out, nil
}

func rinResolveServerURI(ctx context.Context, host, keychip string) (string, string, error) {
	cacheKey := host + "|" + keychip
	rinPowerOnMu.Lock()
	if rinPowerOnKey == cacheKey && rinPowerOnCache != "" && time.Now().Before(rinPowerOnExpires) {
		u, h := rinPowerOnCache, rinPowerOnHost
		rinPowerOnMu.Unlock()
		return u, h, nil
	}
	rinPowerOnMu.Unlock()

	var zb bytes.Buffer
	zw := zlib.NewWriter(&zb)
	_, _ = zw.Write([]byte("game_id=SDHD&ver=2.20&serial=" + keychip))
	_ = zw.Close()
	bodyB64 := base64.StdEncoding.EncodeToString(zb.Bytes())

	baseURL := host
	if !strings.Contains(baseURL, "://") {
		baseURL = "http://" + baseURL
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, strings.TrimRight(baseURL, "/")+"/sys/servlet/PowerOn", strings.NewReader(bodyB64))
	if err != nil {
		return "", "", err
	}
	req.Header.Set("Content-Type", "text/plain")
	resp, err := rinHTTPClient.Do(req)
	if err != nil {
		return "", "", fmt.Errorf("RinNET PowerOn 连接失败: %w", err)
	}
	defer resp.Body.Close()
	raw, err := io.ReadAll(io.LimitReader(resp.Body, 32<<10))
	if err != nil || resp.StatusCode != 200 {
		return "", "", fmt.Errorf("RinNET PowerOn 返回 HTTP %d", resp.StatusCode)
	}
	vals, err := url.ParseQuery(strings.TrimSpace(string(raw)))
	if err != nil {
		return "", "", errors.New("RinNET PowerOn 响应解析失败")
	}
	uriStr := strings.TrimSpace(vals.Get("uri"))
	parsed, err := url.Parse(uriStr)
	if err != nil || (parsed.Scheme != "http" && parsed.Scheme != "https") || parsed.Hostname() == "" {
		return "", "", errors.New("RinNET PowerOn 未返回有效游戏接口地址")
	}
	serverURI := strings.TrimRight(uriStr, "/") + "/"
	tcpHost := parsed.Hostname()

	rinPowerOnMu.Lock()
	rinPowerOnKey = cacheKey
	rinPowerOnCache = serverURI
	rinPowerOnHost = tcpHost
	rinPowerOnExpires = time.Now().Add(5 * time.Minute)
	rinPowerOnMu.Unlock()
	return serverURI, tcpHost, nil
}

func rinLookupUserID(ctx context.Context, tcpHost, keychip, accessCode string) (uint64, error) {
	cleanKC := strings.ReplaceAll(keychip, "-", "")
	kcHex := hex.EncodeToString([]byte(cleanKC))
	if len(kcHex) < 30 {
		kcHex = strings.Repeat("0", 30-len(kcHex)) + kcHex
	}
	reqHex := "3ea1ab150f003000000153444844000005" + kcHex + accessCode + "000000000000"
	rawBytes, err := hex.DecodeString(reqHex)
	if err != nil {
		return 0, errors.New("Aime 请求构造失败")
	}
	padded := make([]byte, 48)
	copy(padded, rawBytes)
	enc, err := rinAESEncryptECB(padded)
	if err != nil {
		return 0, err
	}

	dialer := &net.Dialer{Timeout: 10 * time.Second}
	conn, err := dialer.DialContext(ctx, "tcp", net.JoinHostPort(tcpHost, "22345"))
	if err != nil {
		return 0, fmt.Errorf("连接 RinNET AimeDB 失败: %w", err)
	}
	defer conn.Close()
	_ = conn.SetDeadline(time.Now().Add(10 * time.Second))
	if _, err := conn.Write(enc); err != nil {
		return 0, err
	}
	buf := make([]byte, 8192)
	n, err := conn.Read(buf)
	if err != nil && n == 0 {
		return 0, fmt.Errorf("读取 RinNET AimeDB 响应失败: %w", err)
	}
	dec, err := rinAESDecryptECB(buf[:n])
	if err != nil || len(dec) < 36 {
		return 0, errors.New("RinNET AimeDB 响应无效")
	}
	uid32 := binary.LittleEndian.Uint32(dec[32:36])
	if uid32 == 0 || uid32 == 0xffffffff {
		return 0, errors.New("RinNET 未找到该卡号，请确认 20 位卡号正确且已在 RinNET 游玩过")
	}
	return uint64(uid32), nil
}

func rinPostChuniAPI(ctx context.Context, cl *http.Client, serverURI, endpoint string, payload map[string]any) (map[string]any, int, error) {
	b, err := json.Marshal(payload)
	if err != nil {
		return nil, 0, err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, serverURI+"ChuniServlet/"+endpoint, bytes.NewReader(b))
	if err != nil {
		return nil, 0, err
	}
	req.Header.Set("Content-Type", "application/json")
	resp, err := cl.Do(req)
	if err != nil {
		return nil, 0, err
	}
	defer resp.Body.Close()
	raw, err := io.ReadAll(io.LimitReader(resp.Body, 24<<20))
	if err != nil {
		return nil, resp.StatusCode, err
	}
	if resp.StatusCode != 200 {
		return nil, resp.StatusCode, fmt.Errorf("%s HTTP %d", endpoint, resp.StatusCode)
	}
	if len(raw) >= 2 && raw[0] == 0x78 && (raw[1] == 0x01 || raw[1] == 0x5e || raw[1] == 0x9c || raw[1] == 0xda) {
		zr, zerr := zlib.NewReader(bytes.NewReader(raw))
		if zerr != nil {
			return nil, resp.StatusCode, zerr
		}
		decompressed, derr := io.ReadAll(io.LimitReader(zr, 32<<20))
		_ = zr.Close()
		if derr != nil {
			return nil, resp.StatusCode, derr
		}
		raw = decompressed
	}
	var out map[string]any
	if err := json.Unmarshal(raw, &out); err != nil {
		return nil, resp.StatusCode, err
	}
	return out, resp.StatusCode, nil
}

func verifyRinBridgeSignature(secret, tsHeader, sigHeader, accessCode string) bool {
	if secret == "" || tsHeader == "" || sigHeader == "" {
		return false
	}
	tsMs, err := strconv.ParseInt(strings.TrimSpace(tsHeader), 10, 64)
	if err != nil {
		return false
	}
	nowMs := time.Now().UnixMilli()
	if math.Abs(float64(nowMs-tsMs)) > 120000 {
		return false
	}
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(strings.TrimSpace(tsHeader) + "." + accessCode))
	expected := hex.EncodeToString(mac.Sum(nil))
	return hmac.Equal([]byte(strings.ToLower(strings.TrimSpace(sigHeader))), []byte(expected))
}

func writeRinJSON(w http.ResponseWriter, r *http.Request, status int, data rinReadResponse) {
	b, _ := json.Marshal(data)
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	if len(b) > 1024 && r != nil && strings.Contains(strings.ToLower(r.Header.Get("Accept-Encoding")), "gzip") {
		var gb bytes.Buffer
		gw, _ := gzip.NewWriterLevel(&gb, gzip.BestSpeed)
		_, _ = gw.Write(b)
		_ = gw.Close()
		out := gb.Bytes()
		w.Header().Set("Content-Encoding", "gzip")
		w.Header().Set("Content-Length", strconv.Itoa(len(out)))
		w.WriteHeader(status)
		_, _ = w.Write(out)
		return
	}
	w.Header().Set("Content-Length", strconv.Itoa(len(b)))
	w.WriteHeader(status)
	_, _ = w.Write(b)
}

func (s *cloudProxyServer) handleRinnetRead(w http.ResponseWriter, r *http.Request) {
	started := time.Now()
	if r.Method != http.MethodPost {
		writeRinJSON(w, r, http.StatusMethodNotAllowed, rinReadResponse{OK: false, Error: "method not allowed"})
		return
	}
	keychip := strings.TrimSpace(os.Getenv("RINNET_KEYCHIP"))
	bridgeSecret := strings.TrimSpace(os.Getenv("RINNET_BRIDGE_SECRET"))
	rinHost := strings.TrimSpace(os.Getenv("RINNET_HOST"))
	if rinHost == "" {
		rinHost = "ea.naominet.live"
	}
	if keychip == "" || bridgeSecret == "" {
		writeRinJSON(w, r, http.StatusServiceUnavailable, rinReadResponse{OK: false, Error: "RinNET 中转服务尚未配置"})
		return
	}

	var reqBody rinReadRequest
	if err := json.NewDecoder(io.LimitReader(r.Body, 4096)).Decode(&reqBody); err != nil {
		writeRinJSON(w, r, http.StatusBadRequest, rinReadResponse{OK: false, Error: "请求格式无效"})
		return
	}
	code := reDigitsOnly.ReplaceAllString(strings.TrimSpace(reqBody.AccessCode), "")
	if len(code) != 20 {
		writeRinJSON(w, r, http.StatusBadRequest, rinReadResponse{OK: false, Error: "请填写有效的 20 位 RinNET 卡号"})
		return
	}
	if !verifyRinBridgeSignature(bridgeSecret, r.Header.Get("X-DeepChuni-Timestamp"), r.Header.Get("X-DeepChuni-Signature"), code) {
		writeRinJSON(w, r, http.StatusUnauthorized, rinReadResponse{OK: false, Error: "签名校验失败"})
		return
	}

	select {
	case s.sem <- struct{}{}:
		defer func() { <-s.sem }()
	case <-time.After(8 * time.Second):
		writeRinJSON(w, r, http.StatusTooManyRequests, rinReadResponse{OK: false, Error: "RinNET 同步队列繁忙，请稍后重试"})
		return
	}

	ctx, cancel := context.WithTimeout(r.Context(), 24*time.Second)
	defer cancel()

	serverURI, tcpHost, err := rinResolveServerURI(ctx, rinHost, keychip)
	if err != nil {
		log.Printf("[rinnet-bridge] PowerOn failed (%dms): %v", time.Since(started).Milliseconds(), err)
		writeRinJSON(w, r, http.StatusBadGateway, rinReadResponse{OK: false, Error: err.Error()})
		return
	}
	uid, err := rinLookupUserID(ctx, tcpHost, keychip, code)
	if err != nil {
		status := http.StatusBadGateway
		if strings.Contains(err.Error(), "未找到该卡号") {
			status = http.StatusNotFound
		} else {
			log.Printf("[rinnet-bridge] AimeDB failed (%dms): %v", time.Since(started).Milliseconds(), err)
		}
		writeRinJSON(w, r, status, rinReadResponse{OK: false, Error: err.Error()})
		return
	}
	uidStr := strconv.FormatUint(uid, 10)
	cl := rinHTTPClient

	var (
		wg       sync.WaitGroup
		mu       sync.Mutex
		udMap    map[string]any
		udErr    error
		musicErr error
		scores   []rinCompactScore
		chars    []rinCompactChar
		trophies []int
		recents  []rinCompactRecent
	)

	wg.Add(1)
	go func() {
		defer wg.Done()
		res, _, err := rinPostChuniAPI(ctx, cl, serverURI, "GetUserDataApi", map[string]any{"userId": uidStr})
		if err != nil {
			udErr = err
			return
		}
		if rawUD, ok := res["userData"].(map[string]any); ok {
			// Strip sensitive accessCode before returning
			delete(rawUD, "accessCode")
			mu.Lock()
			udMap = rawUD
			mu.Unlock()
		} else {
			udErr = errors.New("RinNET 未返回玩家资料")
		}
	}()

	wg.Add(1)
	go func() {
		defer wg.Done()
		res, _, err := rinPostChuniAPI(ctx, cl, serverURI, "GetUserMusicApi", map[string]any{
			"userId":    uidStr,
			"nextIndex": "0",
			"maxCount":  "2147483647",
		})
		if err != nil {
			musicErr = err
			return
		}
		rawList, _ := res["userMusicList"].([]any)
		local := make([]rinCompactScore, 0, len(rawList)*2)
		for _, item := range rawList {
			m, ok := item.(map[string]any)
			if !ok {
				continue
			}
			details, _ := m["userMusicDetailList"].([]any)
			for _, dRaw := range details {
				d, ok := dRaw.(map[string]any)
				if !ok {
					continue
				}
				sc := rinAnyInt(d["scoreMax"])
				lv := rinAnyInt(d["level"])
				pc := rinAnyInt(d["playCount"])
				succ := rinAnyInt(d["isSuccess"])
				if lv < 0 || lv > 5 || sc < 0 || sc > 1010000 {
					continue
				}
				if sc == 0 && pc <= 0 && succ <= 0 {
					continue
				}
				local = append(local, rinCompactScore{
					MusicID:       rinAnyInt(d["musicId"]),
					Level:         lv,
					ScoreMax:      sc,
					PlayCount:     pc,
					MissCount:     rinAnyInt(d["missCount"]),
					MaxComboCount: rinAnyInt(d["maxComboCount"]),
					IsFullCombo:   rinAnyBool(d["isFullCombo"]) && sc > 0,
					IsAllJustice:  rinAnyBool(d["isAllJustice"]) && sc >= 1000000,
					IsSuccess:     succ,
					FullChain:     rinAnyInt(d["fullChain"]),
					TheoryCount:   rinAnyInt(d["theoryCount"]),
					ScoreRank:     rinAnyInt(d["scoreRank"]),
					IsLock:        rinAnyBool(d["isLock"]),
				})
			}
		}
		mu.Lock()
		scores = local
		mu.Unlock()
	}()

	wg.Add(1)
	go func() {
		defer wg.Done()
		res, _, err := rinPostChuniAPI(ctx, cl, serverURI, "GetUserCharacterApi", map[string]any{
			"userId":    uidStr,
			"nextIndex": "0",
			"maxCount":  "2147483647",
		})
		if err != nil {
			return
		}
		rawList, _ := res["userCharacterList"].([]any)
		local := make([]rinCompactChar, 0, len(rawList))
		for _, item := range rawList {
			c, ok := item.(map[string]any)
			if !ok {
				continue
			}
			local = append(local, rinCompactChar{
				ID:           rinAnyInt(c["characterId"]),
				Level:        rinAnyInt(c["level"]),
				PlayCount:    rinAnyInt(c["playCount"]),
				AssignIllust: rinAnyInt(c["assignIllust"]),
				ExMaxLv:      rinAnyInt(c["exMaxLv"]),
			})
		}
		mu.Lock()
		chars = local
		mu.Unlock()
	}()

	fetchItemIDs := func(kind int64, dst *[]int) {
		defer wg.Done()
		res, _, err := rinPostChuniAPI(ctx, cl, serverURI, "GetUserItemApi", map[string]any{
			"userId":    uidStr,
			"nextIndex": strconv.FormatInt(kind*10000000000, 10),
			"maxCount":  "2147483647",
		})
		if err != nil {
			return
		}
		rawList, _ := res["userItemList"].([]any)
		ids := make([]int, 0, len(rawList))
		for _, item := range rawList {
			m, ok := item.(map[string]any)
			if !ok {
				continue
			}
			if !rinAnyBool(m["isValid"]) {
				continue
			}
			ids = append(ids, rinAnyInt(m["itemId"]))
		}
		mu.Lock()
		*dst = ids
		mu.Unlock()
	}
	wg.Add(1)
	go fetchItemIDs(3, &trophies)

	wg.Add(1)
	go func() {
		defer wg.Done()
		res, _, err := rinPostChuniAPI(ctx, cl, serverURI, "GetUserRecentRatingApi", map[string]any{"userId": uidStr})
		if err != nil {
			return
		}
		rawList, _ := res["userRecentRatingList"].([]any)
		local := make([]rinCompactRecent, 0, len(rawList))
		for _, item := range rawList {
			m, ok := item.(map[string]any)
			if !ok {
				continue
			}
			sc := rinAnyInt(m["score"])
			lv := rinAnyInt(m["difficultId"])
			if lv < 0 || lv > 5 || sc < 0 || sc > 1010000 {
				continue
			}
			local = append(local, rinCompactRecent{
				MusicID: rinAnyInt(m["musicId"]),
				Level:   lv,
				Score:   sc,
			})
		}
		mu.Lock()
		recents = local
		mu.Unlock()
	}()

	wg.Wait()

	if udErr != nil {
		log.Printf("[rinnet-bridge] GetUserDataApi failed userId=%s (%dms): %v", uidStr, time.Since(started).Milliseconds(), udErr)
		writeRinJSON(w, r, http.StatusBadGateway, rinReadResponse{OK: false, Error: "读取 RinNET 玩家资料失败：" + udErr.Error()})
		return
	}
	if musicErr != nil {
		log.Printf("[rinnet-bridge] GetUserMusicApi failed userId=%s (%dms): %v", uidStr, time.Since(started).Milliseconds(), musicErr)
		writeRinJSON(w, r, http.StatusBadGateway, rinReadResponse{OK: false, Error: "读取 RinNET 成绩失败：" + musicErr.Error()})
		return
	}

	log.Printf("[rinnet-bridge] read ok userId=%s scores=%d chars=%d trophies=%d recents=%d (%dms)", uidStr, len(scores), len(chars), len(trophies), len(recents), time.Since(started).Milliseconds())
	writeRinJSON(w, r, http.StatusOK, rinReadResponse{
		OK:         true,
		UserID:     uidStr,
		UserData:   udMap,
		Scores:     scores,
		Characters: chars,
		TrophyIDs:  trophies,
		Recents:    recents,
	})
}

package main

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"sync/atomic"
	"time"
)

type syncClient struct {
	cfg     Config
	baseDir string
	done    chan struct{}
	running atomic.Bool
}

func newSyncClient(cfg Config, baseDir string) *syncClient {
	return &syncClient{
		cfg:     cfg,
		baseDir: baseDir,
		done:    make(chan struct{}, 1),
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

type PageCount struct {
	Kind                                            string
	Status, Rows, Read, Errors, MissingRanks, Forms int
	Fields                                          map[string]int
	ErrorItems                                      []map[string]any `json:"errorItems,omitempty"`
}

func (c *syncClient) receive(b []byte) (string, error) {
	var packet struct {
		Pages  []PageCount
		Error  string
		Scores []json.RawMessage
	}
	if err := json.Unmarshal(b, &packet); err != nil {
		return "", errors.New("本机读取结果格式错误")
	}
	if packet.Error != "" {
		return "", errors.New(packet.Error)
	}
	if len(packet.Pages) == 0 {
		return "", errors.New("没有页面读取记录")
	}
	total := 0
	for _, p := range packet.Pages {
		fmt.Printf("[%s] HTTP %d · 行 %d · 读取 %d · 异常 %d · 等级未知 %d\n", p.Kind, p.Status, p.Rows, p.Read, p.Errors, p.MissingRanks)
		if c.cfg.Check && (p.Rows == 0 || p.Errors > 0 || p.MissingRanks > 0 || p.Kind == "characters" || p.Kind == "trophies" || p.Kind == "player") {
			fmt.Printf("  forms=%d fields=%v\n", p.Forms, p.Fields)
		}
		if c.cfg.Check && len(p.ErrorItems) > 0 {
			sample := p.ErrorItems
			if len(sample) > 12 {
				sample = sample[:12]
			}
			if raw, err := json.Marshal(sample); err == nil {
				fmt.Printf("  errors=%s\n", raw)
			}
		}
		switch p.Kind {
		case "basic", "advanced", "expert", "master", "ultima", "worldsEnd":
			total += p.Read
		}
	}
	if c.cfg.Check {
		return fmt.Sprintf("本地检查完成，识别 %d 条成绩。各页计数见下方。", total), nil
	}
	if len(packet.Scores) == 0 {
		return "", errors.New("未取得有效的成绩列表，本次未上传。请核对各难度的读取结果")
	}
	if total != len(packet.Scores) {
		// Keep the upload: the server de-duplicates by chart key and reports the
		// per-difficulty read counts. A strict equality here would reject a valid
		// page that contains a repeated title or a harmless extra row marker.
		fmt.Printf("[提示] 页面读取 %d 条，上传成绩 %d 条，服务端将按谱面去重\n", total, len(packet.Scores))
	}
	if c.cfg.ExportJSON {
		path := filepath.Join(c.baseDir, "deepchuni-records-"+time.Now().Format("20060102-150405.000")+".json")
		if err := os.WriteFile(path, b, 0600); err != nil {
			return "", err
		}
		fmt.Println("已在同步器目录保存本次读取的 JSON 档案。")
	}
	req, err := http.NewRequest(http.MethodPost, strings.TrimRight(c.cfg.Endpoint, "/")+"/api/direct-sync/push", bytes.NewReader(b))
	if err != nil {
		return "", err
	}
	req.Header.Set("Authorization", "Bearer "+c.cfg.Token)
	req.Header.Set("Content-Type", "application/json")
	cl := &http.Client{Timeout: 90 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	resp, err := cl.Do(req)
	if err != nil {
		return "", errors.New("与 DeepChuni 的上传连接中断，请检查网络后重试")
	}
	defer resp.Body.Close()
	var result struct {
		OK                                                          bool
		Error                                                       string
		TotalCharts, CharactersCount, TrophiesCount, UnmatchedCount int
		SyncSummary                                                 string
	}
	if err = json.NewDecoder(io.LimitReader(resp.Body, 16<<20)).Decode(&result); err != nil || resp.StatusCode != 200 || !result.OK {
		return "", fmt.Errorf("DeepChuni 返回 HTTP %d %s", resp.StatusCode, result.Error)
	}
	if result.SyncSummary != "" {
		return result.SyncSummary, nil
	}
	return fmt.Sprintf("旧版服务器仅返回档案计数，完整性未核验。成绩 %d · 角色 %d · 称号 %d · 未匹配 %d", result.TotalCharts, result.CharactersCount, result.TrophiesCount, result.UnmatchedCount), nil
}

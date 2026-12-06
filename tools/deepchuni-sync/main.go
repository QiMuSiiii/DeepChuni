package main

import (
	"bufio"
	"encoding/json"
	"flag"
	"fmt"
	"net/http"
	"os"
	"os/signal"
	"path/filepath"
	"strings"
	"syscall"
)

type Config struct {
	Endpoint          string `json:"endpoint"`
	Token             string `json:"token"`
	Addr              string `json:"addr"`
	NoEditGlobalProxy bool   `json:"no_edit_global_proxy"`
	TimeoutSec        int    `json:"timeout_sec"`
	ExportHTML        bool   `json:"export_html"`
}

func defaultConfig() Config {
	return Config{
		Endpoint:   "https://deepchuni.xyz",
		Addr:       "127.0.0.1:8033",
		TimeoutSec: 35,
	}
}

func loadOrInitConfig(path string) (Config, error) {
	cfg := defaultConfig()
	if b, err := os.ReadFile(path); err == nil {
		_ = json.Unmarshal(b, &cfg)
	}
	if cfg.Endpoint == "" {
		cfg.Endpoint = "https://deepchuni.xyz"
	}
	if cfg.Addr == "" {
		cfg.Addr = "127.0.0.1:8033"
	}
	if cfg.TimeoutSec <= 0 {
		cfg.TimeoutSec = 35
	}
	return cfg, nil
}

func saveConfig(path string, cfg Config) {
	b, err := json.MarshalIndent(cfg, "", "  ")
	if err != nil {
		return
	}
	_ = os.WriteFile(path, b, 0600)
}

func pauseExit(code int) {
	fmt.Print("\n按 Enter 键退出...")
	_, _ = bufio.NewReader(os.Stdin).ReadString('\n')
	os.Exit(code)
}

func main() {
	ex, _ := os.Executable()
	exDir := filepath.Dir(ex)

	addrFlag := flag.String("addr", "", "本地代理监听地址（默认 127.0.0.1:8033）")
	tokenFlag := flag.String("token", "", "DeepChuni 直连同步密钥（dc_sync_...）")
	endpointFlag := flag.String("endpoint", "", "DeepChuni 站点地址（默认 https://deepchuni.xyz）")
	cfgPath := flag.String("config", filepath.Join(exDir, "deepchuni-sync.json"), "配置文件路径")
	noProxy := flag.Bool("no-edit-global-proxy", false, "不自动修改系统代理（仅手动配置代理时使用）")
	exportHTML := flag.Bool("export-html", false, "同时将抓到的原始 HTML 导出到本地目录")
	timeoutFlag := flag.Int("timeout", 0, "单次请求超时秒数（默认 35）")
	doInstallCert := flag.Bool("install-cert", false, "仅生成并安装本地 CA 根证书到系统信任库")
	doUninstallCert := flag.Bool("uninstall-cert", false, "从系统信任库卸载本地 CA 根证书")
	verbose := flag.Bool("v", false, "输出详细代理日志")
	flag.Parse()

	fmt.Println("====================================================")
	fmt.Println("  DeepChuni 原生直连同步器 (deepchuni-sync v224)")
	fmt.Println("  免落雪/水鱼 · 全难度成绩 + 全角色真实等级 + 全称号")
	fmt.Println("====================================================")

	if *doInstallCert || *doUninstallCert {
		cp, _, err := ensureLocalCA(exDir)
		if err != nil {
			fmt.Println("[错误] 证书准备失败:", err)
			pauseExit(1)
		}
		if *doInstallCert {
			err = installSystemCert(cp)
		} else {
			err = uninstallSystemCert(cp)
		}
		if err != nil {
			fmt.Println("[错误] 证书操作失败:", err)
			pauseExit(1)
		}
		fmt.Println("[完成] 证书操作成功")
		pauseExit(0)
	}

	cfg, err := loadOrInitConfig(*cfgPath)
	if err != nil {
		fmt.Println("[错误] 读取配置失败:", err)
		pauseExit(1)
	}
	if *addrFlag != "" {
		cfg.Addr = *addrFlag
	}
	if *endpointFlag != "" {
		cfg.Endpoint = strings.TrimRight(*endpointFlag, "/")
	}
	if *tokenFlag != "" {
		cfg.Token = strings.TrimSpace(*tokenFlag)
	}
	if *noProxy {
		cfg.NoEditGlobalProxy = true
	}
	if *exportHTML {
		cfg.ExportHTML = true
	}
	if *timeoutFlag > 0 {
		cfg.TimeoutSec = *timeoutFlag
	}

	// 1. Ensure & install per-machine self-signed CA certificate (only MITMs chunithm.wahlap.com:443)
	certPath, keyPath, err := ensureLocalCA(exDir)
	if err != nil {
		fmt.Println("[错误] 生成本地证书失败:", err)
		pauseExit(1)
	}
	if err := installSystemCert(certPath); err != nil {
		fmt.Printf("[提示] 自动安装证书未完成（%v），请右键以管理员身份运行或手动安装 %s\n", err, certPath)
	}
	if err := loadGoproxyCA(certPath, keyPath); err != nil {
		fmt.Println("[错误] 加载本地 CA 证书失败:", err)
		pauseExit(1)
	}

	// 2. Prompt for DeepChuni sync token if missing, then verify connectivity with DeepChuni
	if cfg.Token == "" {
		fmt.Printf("\n请先打开 %s → 绑定数据源 → DeepChuni 原生直连扒分 → 生成密钥\n", cfg.Endpoint)
		fmt.Print("粘贴你的 DeepChuni 直连同步密钥 (dc_sync_...): ")
		line, _ := bufio.NewReader(os.Stdin).ReadString('\n')
		cfg.Token = strings.TrimSpace(line)
	}
	if cfg.Token == "" {
		fmt.Println("[错误] 未填写同步密钥")
		pauseExit(1)
	}

	client := newSyncClient(cfg, exDir)
	userName, err := client.verifyToken()
	if err != nil {
		fmt.Println("[错误] 密钥校验失败:", err)
		fmt.Println("提示：若已在网页刷新密钥，请删除 deepchuni-sync.json 或使用 -token 参数传入新密钥。")
		pauseExit(1)
	}
	saveConfig(*cfgPath, cfg)
	fmt.Printf("[OK] 已连接到 %s，当前账号：%s\n", cfg.Endpoint, userName)

	// 3. Apply system proxy (with guaranteed rollback on Ctrl+C / exit)
	var spm *sysProxyManager
	if !cfg.NoEditGlobalProxy {
		spm = newSysProxyManager(cfg.Addr)
		spm.apply()
		defer spm.rollback()
	}

	sigCh := make(chan os.Signal, 1)
	signal.Notify(sigCh, os.Interrupt, syscall.SIGTERM)
	go func() {
		<-sigCh
		fmt.Println("\n[退出] 正在恢复系统代理设置...")
		if spm != nil {
			spm.rollback()
		}
		os.Exit(0)
	}()

	proxySrv := buildProxyServer(client, *verbose)
	fmt.Printf("\n[就绪] 本地代理已启动：%s（仅解密 chunithm.wahlap.com，其余流量全部透传）\n", cfg.Addr)
	fmt.Println("👉 现在请打开 PC 版微信 → 进入华立「中二节奏」公众号 → 点击任意个人主页链接，程序将自动全量抓取并推送到 DeepChuni！")
	fmt.Println("👉 同步完成后按 Ctrl+C 即可安全关闭并自动恢复系统代理。")

	if err := http.ListenAndServe(cfg.Addr, proxySrv); err != nil {
		fmt.Println("[错误] 代理启动失败:", err)
		if spm != nil {
			spm.rollback()
		}
		pauseExit(1)
	}
}

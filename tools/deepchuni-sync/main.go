package main

import (
	"bufio"
	"encoding/json"
	"flag"
	"fmt"
	"net"
	"net/http"
	"os"
	"os/signal"
	"path/filepath"
	"strings"
	"syscall"
	"time"
)

type Config struct {
	Endpoint          string `json:"endpoint"`
	Token             string `json:"token"`
	Addr              string `json:"addr"`
	NoEditGlobalProxy bool   `json:"no_edit_global_proxy"`
	TimeoutSec        int    `json:"timeout_sec"`
	ExportJSON        bool   `json:"-"`
	Check             bool   `json:"-"`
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
	check := flag.Bool("check", false, "只统计各页条数，跳过上传、存盘及证书安装，并自动恢复代理")
	certDir := flag.String("cert-dir", exDir, "本机证书所在目录")
	exportJSON := flag.Bool("export-json", false, "将本次读取的结构化数据另存为本地 JSON")
	timeoutFlag := flag.Int("timeout", 0, "单次请求超时秒数（默认 35）")
	doInstallCert := flag.Bool("install-cert", false, "仅生成并安装本地 CA 根证书到系统信任库")
	doUninstallCert := flag.Bool("uninstall-cert", false, "从系统信任库卸载本地 CA 根证书")
	verbose := flag.Bool("v", false, "输出详细代理日志")
	flag.Parse()

	fmt.Println("====================================================")
	fmt.Println("  DeepChuni 原生直连同步器 (deepchuni-sync v225)")
	fmt.Println("  逐页检查六难度成绩、角色等级与收藏品")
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

	cfg := defaultConfig()
	if !*check {
		var err error
		cfg, err = loadOrInitConfig(*cfgPath)
		if err != nil {
			fmt.Println("[错误] 读取配置失败:", err)
			pauseExit(1)
		}
	}
	cfg.Check = *check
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
	cfg.ExportJSON = *exportJSON && !*check
	if *timeoutFlag > 0 {
		cfg.TimeoutSec = *timeoutFlag
	}

	// 1. Ensure & install per-machine self-signed CA certificate (only MITMs chunithm.wahlap.com:443)
	host, _, addrErr := net.SplitHostPort(cfg.Addr)
	if addrErr != nil || !net.ParseIP(host).IsLoopback() {
		fmt.Println("只支持本机回环地址")
		return
	}
	certPath, keyPath := filepath.Join(*certDir, "deepchuni-local-ca.crt"), filepath.Join(*certDir, "deepchuni-local-ca.key")
	if !*check {
		var err error
		certPath, keyPath, err = ensureLocalCA(*certDir)
		if err != nil {
			fmt.Println("[错误] 生成本地证书失败:", err)
			pauseExit(1)
		}
		if err := installSystemCert(certPath); err != nil {
			fmt.Printf("[提示] 自动安装证书未完成（%v），请右键以管理员身份运行或手动安装 %s\n", err, certPath)
		}
	}
	if err := loadGoproxyCA(certPath, keyPath); err != nil {
		fmt.Println("[错误] 加载本地 CA 证书失败:", err)
		pauseExit(1)
	}

	// 2. Prompt for DeepChuni sync token if missing, then verify connectivity with DeepChuni
	if !*check && cfg.Token == "" {
		fmt.Printf("\n请先打开 %s → 绑定数据源 → DeepChuni 原生直连扒分 → 生成密钥\n", cfg.Endpoint)
		fmt.Print("粘贴你的 DeepChuni 直连同步密钥 (dc_sync_...): ")
		line, _ := bufio.NewReader(os.Stdin).ReadString('\n')
		cfg.Token = strings.TrimSpace(line)
	}
	if !*check && cfg.Token == "" {
		fmt.Println("[错误] 未填写同步密钥")
		pauseExit(1)
	}

	client := newSyncClient(cfg, exDir)
	if !*check {
		userName, err := client.verifyToken()
		if err != nil {
			fmt.Println("[错误] 密钥校验失败:", err)
			fmt.Println("提示：若已在网页刷新密钥，请删除 deepchuni-sync.json 或使用 -token 参数传入新密钥。")
			pauseExit(1)
		}
		saveConfig(*cfgPath, cfg)
		fmt.Printf("[OK] 已连接到 %s，当前账号：%s\n", cfg.Endpoint, userName)

	}
	proxySrv := buildProxyServer(client, *verbose)
	listener, err := net.Listen("tcp", cfg.Addr)
	if err != nil {
		fmt.Println("[错误] 监听失败:", err)
		return
	}
	defer listener.Close()
	sigCh := make(chan os.Signal, 1)
	signal.Notify(sigCh, os.Interrupt, syscall.SIGTERM)
	defer signal.Stop(sigCh)
	errors := make(chan error, 1)
	go func() { errors <- http.Serve(listener, proxySrv) }()
	if !cfg.NoEditGlobalProxy {
		spm := newSysProxyManager(cfg.Addr)
		spm.apply()
		defer spm.rollback()
	}
	var deadline <-chan time.Time
	if *check {
		deadline = time.After(8 * time.Minute)
		fmt.Println("[检查] 仅本地统计。完成或超时后自动恢复代理。")
	}
	fmt.Println("[就绪] 请在电脑微信打开中二节奏的「我的记录」。按 Ctrl+C 退出并恢复代理。")
	select {
	case <-sigCh:
	case <-client.done:
	case <-deadline:
		fmt.Println("[超时] 等待本机检查超时")
	case err := <-errors:
		fmt.Println("[错误]", err)
	}
}

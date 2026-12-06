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
	fmt.Println("  DeepChuni 原生直连同步器 (deepchuni-sync v226)")
	fmt.Println("  逐页检查主页资料、六难度成绩、角色等级与收藏品")
	fmt.Println("====================================================")

	if *doInstallCert || *doUninstallCert {
		cp, _, err := ensureLocalCA(exDir)
		if err != nil {
			fmt.Println("[错误] 证书准备失败:", err)
			pauseExit(1)
		}
		if *doInstallCert {
			_, err = installSystemCert(cp)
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
	newlyInstalledCert := false
	if !*check {
		var err error
		certPath, keyPath, err = ensureLocalCA(*certDir)
		if err != nil {
			fmt.Println("[错误] 生成本地证书失败:", err)
			pauseExit(1)
		}
		newlyInstalledCert, err = installSystemCert(certPath)
		if err != nil || !isSystemCertTrusted(certPath) {
			fmt.Println("\n[重要] 本地根证书尚未写入系统「受信任的根证书颁发机构」，继续同步会被微信拦截（NET::ERR_CERT_AUTHORITY_INVALID）！")
			if err != nil {
				fmt.Println("  原因：", err)
			}
			fmt.Println("  请按以下任一方式完成安装：")
			fmt.Println("  1) 若 Windows 弹出「安全警告：您要安装此证书吗？」，务必点击【是】；")
			fmt.Printf("  2) 已尝试为你打开证书安装窗口，也可手动双击：%s\n", certPath)
			fmt.Println("     → 安装证书 → 当前用户 → 将所有的证书都放入下列存储 → 浏览 → 选择「受信任的根证书颁发机构」→ 确定。")
			openCertInstallUI(certPath)
			fmt.Print("\n完成证书安装后请按 Enter 键重新检测（输入 s 跳过检测强制启动）：")
			ans, _ := bufio.NewReader(os.Stdin).ReadString('\n')
			if strings.ToLower(strings.TrimSpace(ans)) != "s" && !isSystemCertTrusted(certPath) {
				newlyInstalledCert, _ = installSystemCert(certPath)
			}
			if !isSystemCertTrusted(certPath) {
				fmt.Println("[警告] 仍未检测到受信任根证书。若微信提示“您的连接不是私密连接”，请先完成上述证书安装，再彻底重启电脑微信！")
			} else {
				newlyInstalledCert = true
			}
		}
	}
	signer, err := loadLocalMITMSigner(certPath, keyPath)
	if err != nil {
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
	proxySrv := buildProxyServer(client, signer, *verbose)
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
	if newlyInstalledCert {
		fmt.Println("\n★ [首次安装证书提醒] 如果电脑微信刚才已经打开，请先【完全退出并重新打开电脑微信】，否则可能出现“您的连接不是私密连接”。")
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

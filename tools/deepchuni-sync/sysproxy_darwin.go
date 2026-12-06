//go:build darwin

package main

import (
	"fmt"
	"net"
	"os/exec"
)

type sysProxyManager struct {
	addr    string
	applied bool
}

func newSysProxyManager(addr string) *sysProxyManager {
	return &sysProxyManager{addr: addr}
}

func (s *sysProxyManager) apply() {
	host, port, err := net.SplitHostPort(s.addr)
	if err != nil {
		return
	}
	if host == "" || host == "0.0.0.0" {
		host = "127.0.0.1"
	}
	for _, flag := range []string{"-setwebproxy", "-setsecurewebproxy"} {
		if err := exec.Command("networksetup", flag, "Wi-Fi", host, port).Run(); err != nil {
			fmt.Println("[警告] 自动设置 macOS Wi-Fi 代理失败，请手动指向", host+":"+port)
			return
		}
	}
	s.applied = true
	fmt.Printf("[代理] 已自动开启 macOS Wi-Fi 代理：%s:%s\n", host, port)
}

func (s *sysProxyManager) rollback() {
	if !s.applied {
		return
	}
	for _, flag := range []string{"-setwebproxystate", "-setsecurewebproxystate"} {
		_ = exec.Command("networksetup", flag, "Wi-Fi", "off").Run()
	}
	s.applied = false
	fmt.Println("[代理] 已自动关闭 macOS Wi-Fi 代理")
}

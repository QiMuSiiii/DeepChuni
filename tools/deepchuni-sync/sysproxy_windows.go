//go:build windows

package main

import (
	"fmt"
	"net"
	"syscall"

	"golang.org/x/sys/windows/registry"
)

var (
	wininetDLL        = syscall.NewLazyDLL("wininet.dll")
	internetSetOption = wininetDLL.NewProc("InternetSetOptionW")
)

const (
	internetOptionSettingsChanged = 39
	internetOptionRefresh         = 37
)

func notifyInternetSettingsChanged() {
	_, _, _ = internetSetOption.Call(0, internetOptionSettingsChanged, 0, 0)
	_, _, _ = internetSetOption.Call(0, internetOptionRefresh, 0, 0)
}

type sysProxyManager struct {
	addr                          string
	saved                         bool
	proxyEnable                   uint64
	proxyServer                   string
	autoConfigURL                 string
	hadServer, hadAuto, hadEnable bool
}

func newSysProxyManager(addr string) *sysProxyManager {
	return &sysProxyManager{addr: addr}
}

func (s *sysProxyManager) apply() {
	host, port, err := net.SplitHostPort(s.addr)
	if err != nil {
		fmt.Println("[警告] 代理地址格式无效，请手动设置代理")
		return
	}
	if host == "" || host == "0.0.0.0" {
		host = "127.0.0.1"
	}
	key, _, err := registry.CreateKey(registry.CURRENT_USER, `SOFTWARE\Microsoft\Windows\CurrentVersion\Internet Settings`, registry.ALL_ACCESS)
	if err != nil {
		fmt.Println("[警告] 无法写入 Windows 代理设置，请手动将代理指向", host+":"+port)
		return
	}
	defer key.Close()

	s.proxyEnable, _, err = key.GetIntegerValue("ProxyEnable")
	s.hadEnable = err == nil
	s.proxyServer, _, err = key.GetStringValue("ProxyServer")
	s.hadServer = err == nil
	s.autoConfigURL, _, err = key.GetStringValue("AutoConfigURL")
	s.hadAuto = err == nil
	s.saved = true

	_ = key.SetDWordValue("ProxyEnable", 1)
	_ = key.SetStringValue("ProxyServer", host+":"+port)
	_ = key.DeleteValue("AutoConfigURL")
	notifyInternetSettingsChanged()
	fmt.Printf("[代理] 已自动开启 Windows 系统代理：%s:%s\n", host, port)
}

func (s *sysProxyManager) rollback() {
	if !s.saved {
		return
	}
	key, _, err := registry.CreateKey(registry.CURRENT_USER, `SOFTWARE\Microsoft\Windows\CurrentVersion\Internet Settings`, registry.ALL_ACCESS)
	if err != nil {
		return
	}
	defer key.Close()
	if s.hadEnable {
		_ = key.SetDWordValue("ProxyEnable", uint32(s.proxyEnable))
	} else {
		_ = key.DeleteValue("ProxyEnable")
	}
	if s.hadServer {
		_ = key.SetStringValue("ProxyServer", s.proxyServer)
	} else {
		_ = key.DeleteValue("ProxyServer")
	}
	if s.hadAuto {
		_ = key.SetStringValue("AutoConfigURL", s.autoConfigURL)
	}
	notifyInternetSettingsChanged()
	s.saved = false
	fmt.Println("[代理] 已自动恢复原 Windows 系统代理设置")
}

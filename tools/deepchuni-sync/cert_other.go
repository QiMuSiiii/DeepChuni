//go:build !windows && !darwin

package main

import "fmt"

func installSystemCert(certPath string) error {
	fmt.Printf("[提示] 当前系统请手动信任证书：%s\n", certPath)
	return nil
}

func uninstallSystemCert(_ string) error { return nil }

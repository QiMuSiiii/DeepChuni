//go:build !windows && !darwin

package main

import "fmt"

func isSystemCertTrusted(_ string) bool { return true }

func installSystemCert(certPath string) (bool, error) {
	fmt.Printf("[提示] 当前系统请手动信任证书：%s\n", certPath)
	return false, nil
}

func openCertInstallUI(_ string) {}

func uninstallSystemCert(_ string) error { return nil }

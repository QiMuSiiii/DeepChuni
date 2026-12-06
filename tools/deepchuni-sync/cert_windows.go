//go:build windows

package main

import (
	"fmt"
	"os/exec"
	"strings"
)

func isSystemCertTrusted(certPath string) bool {
	sha1Hex, err := certSHA1Hex(certPath)
	if err != nil || sha1Hex == "" {
		return false
	}
	for _, args := range [][]string{
		{"-user", "-verifystore", "Root", sha1Hex},
		{"-verifystore", "Root", sha1Hex},
	} {
		out, err := exec.Command("certutil", args...).CombinedOutput()
		if err == nil && strings.Contains(strings.ToLower(strings.ReplaceAll(string(out), " ", "")), sha1Hex) {
			return true
		}
	}
	return false
}

func installSystemCert(certPath string) (bool, error) {
	if isSystemCertTrusted(certPath) {
		fmt.Println("[证书] 本地 CA 根证书已在 Windows 受信任根目录中，无需重复安装")
		return false, nil
	}
	// Remove stale old DeepChuni CA entries with a different key/thumbprint so Windows never gets confused.
	_ = exec.Command("certutil", "-user", "-delstore", "Root", localCACommonName).Run()
	fmt.Println("[证书] 正在向 Windows「受信任的根证书颁发机构」安装本地 CA（若弹出「安全警告」窗口，请务必点击【是】）...")
	cmd := exec.Command("certutil", "-user", "-addstore", "-f", "Root", certPath)
	out, err := cmd.CombinedOutput()
	if err != nil || !isSystemCertTrusted(certPath) {
		detail := strings.TrimSpace(string(out))
		if err != nil {
			return false, fmt.Errorf("证书未写入受信任根目录（%v：%s）", err, detail)
		}
		return false, fmt.Errorf("证书安装似乎被取消或拦截（%s）", detail)
	}
	fmt.Println("[证书] 已成功安装并验证本地 CA 根证书！")
	return true, nil
}

func openCertInstallUI(certPath string) {
	_ = exec.Command("rundll32.exe", "cryptext.dll,CryptUIViewCert", certPath).Start()
}

func uninstallSystemCert(_ string) error {
	cmd := exec.Command("certutil", "-user", "-delstore", "Root", localCACommonName)
	if out, err := cmd.CombinedOutput(); err != nil {
		return fmt.Errorf("%w (%s)", err, string(out))
	}
	return nil
}

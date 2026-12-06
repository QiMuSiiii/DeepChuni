//go:build darwin

package main

import (
	"fmt"
	"os/exec"
)

func isSystemCertTrusted(_ string) bool { return true }

func installSystemCert(certPath string) (bool, error) {
	cmd := exec.Command("security", "add-trusted-cert", "-d", "-r", "trustRoot", "-k", "/Library/Keychains/System.keychain", certPath)
	if out, err := cmd.CombinedOutput(); err != nil {
		return false, fmt.Errorf("%w (%s)", err, string(out))
	}
	return true, nil
}

func openCertInstallUI(_ string) {}

func uninstallSystemCert(_ string) error {
	cmd := exec.Command("security", "delete-certificate", "-c", localCACommonName)
	if out, err := cmd.CombinedOutput(); err != nil {
		return fmt.Errorf("%w (%s)", err, string(out))
	}
	return nil
}

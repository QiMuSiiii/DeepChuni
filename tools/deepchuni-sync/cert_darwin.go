//go:build darwin

package main

import (
	"fmt"
	"os/exec"
)

func installSystemCert(certPath string) error {
	cmd := exec.Command("security", "add-trusted-cert", "-d", "-r", "trustRoot", "-k", "/Library/Keychains/System.keychain", certPath)
	if out, err := cmd.CombinedOutput(); err != nil {
		return fmt.Errorf("%w (%s)", err, string(out))
	}
	return nil
}

func uninstallSystemCert(_ string) error {
	cmd := exec.Command("security", "delete-certificate", "-c", "DeepChuni Local Sync CA")
	if out, err := cmd.CombinedOutput(); err != nil {
		return fmt.Errorf("%w (%s)", err, string(out))
	}
	return nil
}

//go:build windows

package main

import (
	"fmt"
	"os/exec"
)

func installSystemCert(certPath string) error {
	cmd := exec.Command("certutil", "-user", "-addstore", "-f", "Root", certPath)
	if out, err := cmd.CombinedOutput(); err != nil {
		return fmt.Errorf("%w (%s)", err, string(out))
	}
	return nil
}

func uninstallSystemCert(_ string) error {
	cmd := exec.Command("certutil", "-user", "-delstore", "Root", "DeepChuni Local Sync CA")
	if out, err := cmd.CombinedOutput(); err != nil {
		return fmt.Errorf("%w (%s)", err, string(out))
	}
	return nil
}

//go:build !windows && !darwin

package main

type sysProxyManager struct{}

func newSysProxyManager(_ string) *sysProxyManager { return &sysProxyManager{} }
func (*sysProxyManager) apply()                    {}
func (*sysProxyManager) rollback()                 {}

package main

import (
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"crypto/tls"
	"crypto/x509"
	"crypto/x509/pkix"
	"encoding/pem"
	"fmt"
	"math/big"
	"os"
	"path/filepath"
	"time"

	"github.com/elazarl/goproxy"
)

func ensureLocalCA(dir string) (string, string, error) {
	cp := filepath.Join(dir, "deepchuni-local-ca.crt")
	kp := filepath.Join(dir, "deepchuni-local-ca.key")
	if _, err1 := os.Stat(cp); err1 == nil {
		if _, err2 := os.Stat(kp); err2 == nil {
			return cp, kp, nil
		}
	}
	priv, err := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	if err != nil {
		return "", "", err
	}
	serial, err := rand.Int(rand.Reader, new(big.Int).Lsh(big.NewInt(1), 128))
	if err != nil {
		return "", "", err
	}
	tmpl := x509.Certificate{
		SerialNumber: serial,
		Subject: pkix.Name{
			CommonName:   "DeepChuni Local Sync CA",
			Organization: []string{"DeepChuni Local Sync"},
		},
		NotBefore:             time.Now().Add(-24 * time.Hour),
		NotAfter:              time.Now().AddDate(5, 0, 0),
		KeyUsage:              x509.KeyUsageCertSign | x509.KeyUsageCRLSign | x509.KeyUsageDigitalSignature,
		BasicConstraintsValid: true,
		IsCA:                  true,
		MaxPathLen:            1,
	}
	der, err := x509.CreateCertificate(rand.Reader, &tmpl, &tmpl, &priv.PublicKey, priv)
	if err != nil {
		return "", "", err
	}
	certPEM := pem.EncodeToMemory(&pem.Block{Type: "CERTIFICATE", Bytes: der})
	keyDER, err := x509.MarshalECPrivateKey(priv)
	if err != nil {
		return "", "", err
	}
	keyPEM := pem.EncodeToMemory(&pem.Block{Type: "EC PRIVATE KEY", Bytes: keyDER})
	if err := os.WriteFile(cp, certPEM, 0644); err != nil {
		return "", "", err
	}
	if err := os.WriteFile(kp, keyPEM, 0600); err != nil {
		return "", "", err
	}
	fmt.Printf("[证书] 已为本机生成独立 CA 根证书：%s\n", cp)
	return cp, kp, nil
}

func loadGoproxyCA(certPath, keyPath string) error {
	crt, err := os.ReadFile(certPath)
	if err != nil {
		return err
	}
	key, err := os.ReadFile(keyPath)
	if err != nil {
		return err
	}
	pair, err := tls.X509KeyPair(crt, key)
	if err != nil {
		return err
	}
	goproxy.GoproxyCa = pair
	return nil
}

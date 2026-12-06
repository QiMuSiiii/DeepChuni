package main

import (
	"crypto"
	"crypto/rand"
	"crypto/rsa"
	"crypto/sha1"
	"crypto/tls"
	"crypto/x509"
	"crypto/x509/pkix"
	"encoding/hex"
	"encoding/pem"
	"errors"
	"fmt"
	"math/big"
	"net"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"
)

const localCACommonName = "DeepChuni Local Sync CA"

func ensureLocalCA(dir string) (string, string, error) {
	cp := filepath.Join(dir, "deepchuni-local-ca.crt")
	kp := filepath.Join(dir, "deepchuni-local-ca.key")
	// Reuse existing CA only if it is valid and has SubjectKeyId + RSA key (v226 standard).
	if crtPEM, err1 := os.ReadFile(cp); err1 == nil {
		if keyPEM, err2 := os.ReadFile(kp); err2 == nil {
			if pair, err3 := tls.X509KeyPair(crtPEM, keyPEM); err3 == nil {
				if leaf, err4 := x509.ParseCertificate(pair.Certificate[0]); err4 == nil {
					if _, isRSA := pair.PrivateKey.(*rsa.PrivateKey); isRSA && len(leaf.SubjectKeyId) > 0 && time.Now().Add(30*24*time.Hour).Before(leaf.NotAfter) {
						return cp, kp, nil
					}
				}
			}
		}
	}

	priv, err := rsa.GenerateKey(rand.Reader, 2048)
	if err != nil {
		return "", "", err
	}
	serial, err := rand.Int(rand.Reader, new(big.Int).Lsh(big.NewInt(1), 128))
	if err != nil {
		return "", "", err
	}
	pubDER := x509.MarshalPKCS1PublicKey(&priv.PublicKey)
	ski := sha1.Sum(pubDER)

	tmpl := x509.Certificate{
		SerialNumber: serial,
		Subject: pkix.Name{
			CommonName:   localCACommonName,
			Organization: []string{"DeepChuni Local Sync"},
		},
		NotBefore:             time.Now().Add(-24 * time.Hour),
		NotAfter:              time.Now().AddDate(5, 0, 0),
		KeyUsage:              x509.KeyUsageCertSign | x509.KeyUsageCRLSign | x509.KeyUsageDigitalSignature,
		ExtKeyUsage:           []x509.ExtKeyUsage{x509.ExtKeyUsageServerAuth},
		BasicConstraintsValid: true,
		IsCA:                  true,
		MaxPathLen:            1,
		SubjectKeyId:          ski[:],
	}
	der, err := x509.CreateCertificate(rand.Reader, &tmpl, &tmpl, &priv.PublicKey, priv)
	if err != nil {
		return "", "", err
	}
	certPEM := pem.EncodeToMemory(&pem.Block{Type: "CERTIFICATE", Bytes: der})
	keyPEM := pem.EncodeToMemory(&pem.Block{Type: "RSA PRIVATE KEY", Bytes: x509.MarshalPKCS1PrivateKey(priv)})
	if err := os.WriteFile(cp, certPEM, 0644); err != nil {
		return "", "", err
	}
	if err := os.WriteFile(kp, keyPEM, 0600); err != nil {
		return "", "", err
	}
	fmt.Printf("[证书] 已为本机生成独立 CA 根证书（RSA-2048）：%s\n", cp)
	return cp, kp, nil
}

func certSHA1Hex(certPath string) (string, error) {
	b, err := os.ReadFile(certPath)
	if err != nil {
		return "", err
	}
	blk, _ := pem.Decode(b)
	if blk == nil {
		return "", errors.New("无效 PEM 证书")
	}
	sum := sha1.Sum(blk.Bytes)
	return strings.ToLower(hex.EncodeToString(sum[:])), nil
}

type localMITMSigner struct {
	caCert *x509.Certificate
	caKey  crypto.Signer
	mu     sync.Mutex
	cache  map[string]*tls.Certificate
}

func loadLocalMITMSigner(certPath, keyPath string) (*localMITMSigner, error) {
	crt, err := os.ReadFile(certPath)
	if err != nil {
		return nil, err
	}
	key, err := os.ReadFile(keyPath)
	if err != nil {
		return nil, err
	}
	pair, err := tls.X509KeyPair(crt, key)
	if err != nil {
		return nil, err
	}
	leaf, err := x509.ParseCertificate(pair.Certificate[0])
	if err != nil {
		return nil, err
	}
	signer, ok := pair.PrivateKey.(crypto.Signer)
	if !ok {
		return nil, errors.New("CA 私钥不支持签名")
	}
	return &localMITMSigner{
		caCert: leaf,
		caKey:  signer,
		cache:  make(map[string]*tls.Certificate),
	}, nil
}

func (s *localMITMSigner) certForHost(hostport string) (*tls.Certificate, error) {
	host := hostport
	if h, _, err := net.SplitHostPort(hostport); err == nil {
		host = h
	}
	host = strings.ToLower(strings.TrimSpace(host))

	s.mu.Lock()
	if cached, ok := s.cache[host]; ok {
		s.mu.Unlock()
		return cached, nil
	}
	s.mu.Unlock()

	priv, err := rsa.GenerateKey(rand.Reader, 2048)
	if err != nil {
		return nil, err
	}
	serial, err := rand.Int(rand.Reader, new(big.Int).Lsh(big.NewInt(1), 128))
	if err != nil {
		return nil, err
	}
	pubDER := x509.MarshalPKCS1PublicKey(&priv.PublicKey)
	ski := sha1.Sum(pubDER)

	// 90-day leaf validity strictly satisfies Chromium/XWeb HSTS <= 398-day policy.
	tmpl := x509.Certificate{
		SerialNumber: serial,
		Subject: pkix.Name{
			CommonName:   host,
			Organization: []string{"DeepChuni Local Sync"},
		},
		NotBefore:      time.Now().Add(-1 * time.Hour),
		NotAfter:       time.Now().AddDate(0, 0, 90),
		KeyUsage:       x509.KeyUsageDigitalSignature | x509.KeyUsageKeyEncipherment,
		ExtKeyUsage:    []x509.ExtKeyUsage{x509.ExtKeyUsageServerAuth},
		SubjectKeyId:   ski[:],
		AuthorityKeyId: s.caCert.SubjectKeyId,
		DNSNames:       []string{host},
	}
	if ip := net.ParseIP(host); ip != nil {
		tmpl.DNSNames = nil
		tmpl.IPAddresses = []net.IP{ip}
	}
	der, err := x509.CreateCertificate(rand.Reader, &tmpl, s.caCert, &priv.PublicKey, s.caKey)
	if err != nil {
		return nil, err
	}
	leafParsed, _ := x509.ParseCertificate(der)
	tlsCert := &tls.Certificate{
		Certificate: [][]byte{der, s.caCert.Raw},
		PrivateKey:  priv,
		Leaf:        leafParsed,
	}

	s.mu.Lock()
	s.cache[host] = tlsCert
	s.mu.Unlock()
	return tlsCert, nil
}

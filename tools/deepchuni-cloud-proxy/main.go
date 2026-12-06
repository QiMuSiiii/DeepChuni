package main

import (
	"context"
	"flag"
	"log"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"
)

func main() {
	addr := flag.String("addr", envOr("DC_PROXY_ADDR", ":8080"), "HTTP proxy listen address")
	endpoint := flag.String("endpoint", envOr("DC_ENDPOINT", "https://deepchuni.xyz"), "DeepChuni API origin")
	maxJobs := flag.Int("max-jobs", 12, "Maximum concurrent cloud sync jobs")
	flag.Parse()

	ep := strings.TrimRight(strings.TrimSpace(*endpoint), "/")
	srv := newCloudProxyServer(ep, *maxJobs)

	httpServer := &http.Server{
		Addr:              *addr,
		Handler:           srv,
		ReadHeaderTimeout: 15 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	stopJanitor := make(chan struct{})
	go srv.janitorLoop(stopJanitor)

	go func() {
		log.Printf("[deepchuni-cloud-proxy v226] listening on %s -> endpoint %s (maxJobs=%d)", *addr, ep, *maxJobs)
		if err := httpServer.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("server failed: %v", err)
		}
	}()

	sigCh := make(chan os.Signal, 1)
	signal.Notify(sigCh, os.Interrupt, syscall.SIGTERM)
	<-sigCh
	close(stopJanitor)

	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	_ = httpServer.Shutdown(ctx)
	log.Println("[deepchuni-cloud-proxy] shutdown complete")
}

func envOr(k, fallback string) string {
	if v := strings.TrimSpace(os.Getenv(k)); v != "" {
		return v
	}
	return fallback
}

package middleware

import (
	"net"
	"net/http"
	"strings"
	"sync"
	"time"
)

type visitorBucket struct {
	tokens     float64
	lastRefill time.Time
}

// RateLimiter implementa un limitador de tasa Token Bucket en memoria por IP
type RateLimiter struct {
	mu           sync.Mutex
	visitors     map[string]*visitorBucket
	ratePerSec   float64
	burstMax     float64
	cleanupAfter time.Duration
}

// NewRateLimiter crea un limitador de tasa seguro por dirección IP
func NewRateLimiter(requestsPerMinute int, burst int) *RateLimiter {
	rl := &RateLimiter{
		visitors:     make(map[string]*visitorBucket),
		ratePerSec:   float64(requestsPerMinute) / 60.0,
		burstMax:     float64(burst),
		cleanupAfter: 5 * time.Minute,
	}

	go rl.cleanupLoop()
	return rl
}

func (rl *RateLimiter) cleanupLoop() {
	ticker := time.NewTicker(2 * time.Minute)
	defer ticker.Stop()

	for range ticker.C {
		rl.mu.Lock()
		now := time.Now()
		for ip, v := range rl.visitors {
			if now.Sub(v.lastRefill) > rl.cleanupAfter {
				delete(rl.visitors, ip)
			}
		}
		rl.mu.Unlock()
	}
}

func (rl *RateLimiter) allow(ip string) bool {
	rl.mu.Lock()
	defer rl.mu.Unlock()

	now := time.Now()
	bucket, exists := rl.visitors[ip]
	if !exists {
		rl.visitors[ip] = &visitorBucket{
			tokens:     rl.burstMax - 1,
			lastRefill: now,
		}
		return true
	}

	elapsed := now.Sub(bucket.lastRefill).Seconds()
	bucket.tokens += elapsed * rl.ratePerSec
	if bucket.tokens > rl.burstMax {
		bucket.tokens = rl.burstMax
	}
	bucket.lastRefill = now

	if bucket.tokens < 1.0 {
		return false
	}

	bucket.tokens -= 1.0
	return true
}

// Limit envuelve un HandlerFunc aplicando el límite por IP
func (rl *RateLimiter) Limit(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if r.Method == http.MethodOptions {
			next(w, r)
			return
		}

		ip := extractClientIP(r)
		if !rl.allow(ip) {
			w.Header().Set("Content-Type", "application/json")
			w.Header().Set("Retry-After", "15")
			w.WriteHeader(http.StatusTooManyRequests)
			_, _ = w.Write([]byte(`{"error":"Demasiadas solicitudes. Por favor espera unos segundos antes de intentar nuevamente."}`))
			return
		}

		next(w, r)
	}
}

func extractClientIP(r *http.Request) string {
	// Railway / Proxies inversos confiables envían X-Forwarded-For
	if xff := r.Header.Get("X-Forwarded-For"); xff != "" {
		parts := strings.Split(xff, ",")
		if len(parts) > 0 {
			candidate := strings.TrimSpace(parts[0])
			if candidate != "" {
				return candidate
			}
		}
	}

	if xrip := strings.TrimSpace(r.Header.Get("X-Real-IP")); xrip != "" {
		return xrip
	}

	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return r.RemoteAddr
	}
	return host
}

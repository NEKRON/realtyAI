package infrastructure

import (
	"encoding/json"
	"log"
	"os"
	"path/filepath"
	"sync"
	"time"
)

// DeviceRecord almacena los créditos y estadísticas de uso de cada dispositivo
type DeviceRecord struct {
	DeviceID         string    `json:"device_id"`
	RemainingCredits int       `json:"remaining_credits"`
	TotalGenerations int       `json:"total_generations"`
	IsPremium        bool      `json:"is_premium"`
	CreatedAt        time.Time `json:"created_at"`
	UpdatedAt        time.Time `json:"updated_at"`
}

// QuotaStore gestiona la cuota freemium de forma persistente y thread-safe
type QuotaStore struct {
	mu       sync.RWMutex
	filePath string
	records  map[string]DeviceRecord
}

// NewQuotaStore inicializa el almacén cargando los datos persistidos en disco
func NewQuotaStore() *QuotaStore {
	storePath := os.Getenv("STORAGE_PATH")
	if storePath == "" {
		storePath = "data/ledger.json"
	}

	qs := &QuotaStore{
		filePath: storePath,
		records:  make(map[string]DeviceRecord),
	}

	if err := qs.loadFromDisk(); err != nil {
		log.Printf("[QuotaStore] Iniciando nuevo archivo de persistencia en %s", storePath)
	} else {
		log.Printf("[QuotaStore] %d dispositivos cargados con éxito desde %s", len(qs.records), storePath)
	}

	return qs
}

// loadFromDisk lee el archivo JSON de disco de forma segura
func (q *QuotaStore) loadFromDisk() error {
	data, err := os.ReadFile(q.filePath)
	if err != nil {
		return err
	}

	var loaded map[string]DeviceRecord
	if err := json.Unmarshal(data, &loaded); err != nil {
		return err
	}

	q.records = loaded
	return nil
}

// saveToDisk persiste el estado actual en disco usando escritura atómica
func (q *QuotaStore) saveToDisk() error {
	dir := filepath.Dir(q.filePath)
	if err := os.MkdirAll(dir, 0755); err != nil {
		return err
	}

	data, err := json.MarshalIndent(q.records, "", "  ")
	if err != nil {
		return err
	}

	// Escritura atómica a archivo temporal y rename
	tmpPath := q.filePath + ".tmp"
	if err := os.WriteFile(tmpPath, data, 0644); err != nil {
		return err
	}

	return os.Rename(tmpPath, q.filePath)
}

// GetCredits retorna los créditos restantes para un dispositivo (5 por defecto para nuevos)
func (q *QuotaStore) GetCredits(deviceID string) int {
	q.mu.Lock()
	defer q.mu.Unlock()

	rec, exists := q.records[deviceID]
	if !exists {
		now := time.Now()
		rec = DeviceRecord{
			DeviceID:         deviceID,
			RemainingCredits: 5,
			TotalGenerations: 0,
			IsPremium:        false,
			CreatedAt:        now,
			UpdatedAt:        now,
		}
		q.records[deviceID] = rec
		_ = q.saveToDisk()
		return 5
	}
	if rec.IsPremium {
		return 999
	}
	return rec.RemainingCredits
}

// IsPremium retorna si el dispositivo tiene suscripción Pro activa
func (q *QuotaStore) IsPremium(deviceID string) bool {
	q.mu.RLock()
	defer q.mu.RUnlock()

	rec, exists := q.records[deviceID]
	if !exists {
		return false
	}
	return rec.IsPremium
}

// SetPremium activa o desactiva la suscripción Pro ilimitada
func (q *QuotaStore) SetPremium(deviceID string, isPremium bool) {
	q.mu.Lock()
	defer q.mu.Unlock()

	rec, exists := q.records[deviceID]
	now := time.Now()
	if !exists {
		rec = DeviceRecord{
			DeviceID:         deviceID,
			RemainingCredits: 999,
			TotalGenerations: 0,
			IsPremium:        isPremium,
			CreatedAt:        now,
			UpdatedAt:        now,
		}
	} else {
		rec.IsPremium = isPremium
		if isPremium {
			rec.RemainingCredits = 999
		}
		rec.UpdatedAt = now
	}
	q.records[deviceID] = rec
	_ = q.saveToDisk()
}

// DeductCredit resta un crédito si el usuario aún tiene balance disponible (los Pro no consumen)
func (q *QuotaStore) DeductCredit(deviceID string) (int, bool) {
	q.mu.Lock()
	defer q.mu.Unlock()

	rec, exists := q.records[deviceID]
	if !exists {
		now := time.Now()
		rec = DeviceRecord{
			DeviceID:         deviceID,
			RemainingCredits: 5,
			TotalGenerations: 0,
			IsPremium:        false,
			CreatedAt:        now,
			UpdatedAt:        now,
		}
	}

	if rec.IsPremium {
		rec.TotalGenerations++
		rec.UpdatedAt = time.Now()
		q.records[deviceID] = rec
		_ = q.saveToDisk()
		return 999, true
	}

	if rec.RemainingCredits <= 0 {
		return 0, false
	}

	rec.RemainingCredits--
	rec.TotalGenerations++
	rec.UpdatedAt = time.Now()
	q.records[deviceID] = rec

	_ = q.saveToDisk()
	return rec.RemainingCredits, true
}

// DeleteAccount elimina todos los datos y registros asociados a un dispositivo/usuario (Apple 5.1.1(v))
func (q *QuotaStore) DeleteAccount(deviceID string) {
	q.mu.Lock()
	defer q.mu.Unlock()

	if deviceID == "" || deviceID == "all" {
		q.records = make(map[string]DeviceRecord)
	} else {
		delete(q.records, deviceID)
	}

	_ = q.saveToDisk()
}

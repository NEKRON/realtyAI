package infrastructure

import (
	"os"
	"path/filepath"
	"testing"
)

func TestQuotaStore_Persistence(t *testing.T) {
	tempDir := t.TempDir()
	testPath := filepath.Join(tempDir, "test_ledger.json")
	t.Setenv("STORAGE_PATH", testPath)

	// 1. Inicializar y asignar créditos
	qs1 := NewQuotaStore()
	credits := qs1.GetCredits("device-abc")
	if credits != 5 {
		t.Fatalf("expected 5 credits for new device, got %d", credits)
	}

	// 2. Deducir crédito
	remaining, ok := qs1.DeductCredit("device-abc")
	if !ok || remaining != 4 {
		t.Fatalf("expected 4 remaining credits, got %d (ok=%v)", remaining, ok)
	}

	// 3. Simular reinicio del servidor inicializando una nueva instancia sobre el mismo archivo
	qs2 := NewQuotaStore()
	reloadedCredits := qs2.GetCredits("device-abc")
	if reloadedCredits != 4 {
		t.Fatalf("expected 4 credits after restart/reload, got %d", reloadedCredits)
	}

	// 4. Probar borrado de cuenta (Apple 5.1.1(v))
	qs2.DeleteAccount("device-abc")

	// 5. Verificar que el dispositivo fue borrado y si regresa recibe 5 nuevos
	qs3 := NewQuotaStore()
	freshCredits := qs3.GetCredits("device-abc")
	if freshCredits != 5 {
		t.Fatalf("expected 5 fresh credits after deletion, got %d", freshCredits)
	}

	// Limpieza
	_ = os.Remove(testPath)
}

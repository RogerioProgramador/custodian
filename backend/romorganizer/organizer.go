package romorganizer

import (
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strings"
)

const regionUnknown = "Região Desconhecida"
const destConsoleUnknown = "Console Desconhecido"

// destPathFor calcula o caminho de destino para uma ROM:
//
//	{destFolder}/{Região}/{Console}/{NomeNormalizado}{ext}
//
// Se o arquivo já existir no destino, adiciona sufixo _2, _3 etc.
func destPathFor(destFolder string, entry RomEntry) string {
	region := entry.Region
	if region == "" {
		region = regionUnknown
	}

	console := entry.Console
	if console == consoleUnknown || console == consoleMixed {
		console = destConsoleUnknown
	}

	name := entry.Name
	if name == "" {
		name = strings.TrimSuffix(filepath.Base(entry.FullPath), entry.Ext)
	}

	base := filepath.Join(destFolder, region, console, name+entry.Ext)

	// Verificar colisão e incrementar sufixo se necessário.
	if _, err := os.Stat(base); os.IsNotExist(err) {
		return base
	}

	nameOnly := name
	for i := 2; i <= 9999; i++ {
		candidate := filepath.Join(destFolder, region, console, fmt.Sprintf("%s_%d%s", nameOnly, i, entry.Ext))
		if _, err := os.Stat(candidate); os.IsNotExist(err) {
			return candidate
		}
	}

	// Última salvaguarda improvável.
	return base
}

// moveFile move src para dest.
// Usa os.Rename se origem e destino estiverem no mesmo volume;
// caso contrário, faz io.Copy + os.Remove.
func moveFile(src, dest string) error {
	if err := os.MkdirAll(filepath.Dir(dest), 0755); err != nil {
		return fmt.Errorf("criando diretório destino: %w", err)
	}

	// Tentativa rápida via rename (mesmo volume).
	if err := os.Rename(src, dest); err == nil {
		return nil
	}

	// Fallback: cópia cross-volume.
	return copyAndRemove(src, dest)
}

func copyAndRemove(src, dest string) error {
	srcFile, err := os.Open(src)
	if err != nil {
		return fmt.Errorf("abrindo origem: %w", err)
	}
	defer srcFile.Close()

	destFile, err := os.Create(dest)
	if err != nil {
		return fmt.Errorf("criando destino: %w", err)
	}
	defer destFile.Close()

	if _, err := io.Copy(destFile, srcFile); err != nil {
		// Limpar arquivo parcial em caso de erro.
		_ = os.Remove(dest)
		return fmt.Errorf("copiando arquivo: %w", err)
	}

	// Fechar explicitamente antes de remover a origem.
	if err := destFile.Close(); err != nil {
		return fmt.Errorf("fechando destino: %w", err)
	}
	srcFile.Close()

	if err := os.Remove(src); err != nil {
		return fmt.Errorf("removendo origem após cópia: %w", err)
	}
	return nil
}

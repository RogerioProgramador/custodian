package settings

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
)

const appName = "ROMOrganizer"
const fileName = "settings.json"

type Settings struct {
	DeepSeekAPIKey string `json:"deepSeekApiKey"`
}

func configPath() (string, error) {
	dir, err := os.UserConfigDir()
	if err != nil {
		return "", fmt.Errorf("resolvendo config dir: %w", err)
	}
	return filepath.Join(dir, appName, fileName), nil
}

// Load lê as configurações do disco. Retorna zero-value (strings vazias)
// se o arquivo não existir — cenário de primeiro uso.
func Load() (*Settings, error) {
	path, err := configPath()
	if err != nil {
		return nil, err
	}

	data, err := os.ReadFile(path)
	if os.IsNotExist(err) {
		return &Settings{}, nil
	}
	if err != nil {
		return nil, fmt.Errorf("lendo settings: %w", err)
	}

	var s Settings
	if err := json.Unmarshal(data, &s); err != nil {
		return nil, fmt.Errorf("parseando settings: %w", err)
	}
	return &s, nil
}

// Save persiste as configurações no disco, criando o diretório se necessário.
func Save(s *Settings) error {
	path, err := configPath()
	if err != nil {
		return err
	}

	if err := os.MkdirAll(filepath.Dir(path), 0700); err != nil {
		return fmt.Errorf("criando config dir: %w", err)
	}

	data, err := json.MarshalIndent(s, "", "  ")
	if err != nil {
		return fmt.Errorf("serializando settings: %w", err)
	}

	if err := os.WriteFile(path, data, 0600); err != nil {
		return fmt.Errorf("gravando settings: %w", err)
	}
	return nil
}

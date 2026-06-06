package main

import (
	"context"
	"log"
	"romorganizer/backend/romorganizer"
	"romorganizer/backend/settings"
)

// App é o struct top-level do Wails.
// Responsabilidade: lifecycle (startup/shutdown) + Settings IPC + instanciar features.
type App struct {
	ctx          context.Context
	cfg          *settings.Settings
	RomOrganizer *romorganizer.Feature // exportado para ser listado no Bind do main.go
}

// NewApp cria o App e injeta todas as dependências.
// Chamado uma vez em main.go antes de wails.Run.
func NewApp() *App {
	cfg, err := settings.Load()
	if err != nil {
		log.Printf("aviso: não foi possível carregar settings: %v — usando padrões", err)
		cfg = &settings.Settings{}
	}

	// apiKey como closure: lê a key mais recente das settings a cada chamada,
	// então mudanças na tela de Configurações têm efeito imediato sem restart.
	apiKeyFn := func() string { return cfg.DeepSeekAPIKey }

	return &App{
		cfg:          cfg,
		RomOrganizer: romorganizer.NewFeature(apiKeyFn),
	}
}

// startup é chamado pelo Wails quando a janela está pronta (WebView2 inicializado).
func (a *App) startup(ctx context.Context) {
	a.ctx = ctx
	_ = a.RomOrganizer.WailsInit(ctx)
}

// GetSettings retorna as configurações atuais para a tela de Configurações.
func (a *App) GetSettings() *settings.Settings {
	return a.cfg
}

// SaveSettings persiste as configurações e atualiza o in-memory cfg.
// A próxima chamada que usa apiKey já usará o novo valor via a closure.
func (a *App) SaveSettings(s settings.Settings) error {
	a.cfg.DeepSeekAPIKey = s.DeepSeekAPIKey
	return settings.Save(a.cfg)
}

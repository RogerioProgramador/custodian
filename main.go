package main

import (
	"embed"

	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/options"
	"github.com/wailsapp/wails/v2/pkg/options/assetserver"
)

//go:embed all:frontend/dist
var assets embed.FS

func main() {
	app := NewApp()

	err := wails.Run(&options.App{
		Title:     "ROM Organizer",
		Width:     900,
		Height:    740,
		MinWidth:  900,
		MinHeight: 740,
		AssetServer: &assetserver.Options{
			Assets: assets,
		},
		BackgroundColour: &options.RGBA{R: 255, G: 255, B: 255, A: 1},
		OnStartup:        app.startup,
		Bind: []interface{}{
			app,              // → wailsjs/go/main/App.js  (GetSettings, SaveSettings)
			app.RomOrganizer, // → wailsjs/go/romorganizer/Feature.js (IndexFolder, Search, CopyFile, GetOrganizeSummary, StartOrganize, PickFolder, PickDestFolder)
		},
	})

	if err != nil {
		println("Error:", err.Error())
	}
}

package romorganizer

// extToConsole mapeia extensão (minúscula, com ponto) para nome de console.
// Extensões não listadas aqui resultam em "Desconhecido".
var extToConsole = map[string]string{
	// Nintendo
	".nes": "NES",
	".sfc": "SNES",
	".smc": "SNES",
	".gba": "Game Boy Advance",
	".gb":  "Game Boy",
	".gbc": "Game Boy Color",
	".n64": "Nintendo 64",
	".z64": "Nintendo 64",
	".v64": "Nintendo 64",
	".nds": "Nintendo DS",
	".3ds": "Nintendo 3DS",
	".nsp": "Nintendo Switch",
	".xci": "Nintendo Switch",

	// Sega
	".md":  "Mega Drive",
	".gen": "Mega Drive",
	".bin": "Mega Drive", // ambíguo, mas incluído conforme especificação
	".gg":  "Game Gear",
	".sms": "Master System",

	// Sony
	".psx": "PlayStation",
	".cue": "PlayStation",

	// Genérico
	".iso": "Desconhecido (multi-plataforma)",
}

const consoleUnknown = "Desconhecido"
const consoleMixed = "Desconhecido (multi-plataforma)"

// consoleForExt retorna o nome do console para uma extensão.
// Retorna consoleUnknown para extensões não mapeadas.
func consoleForExt(ext string) string {
	if c, ok := extToConsole[ext]; ok {
		return c
	}
	return consoleUnknown
}

// isRomExt retorna true se a extensão corresponde a um arquivo ROM conhecido.
func isRomExt(ext string) bool {
	_, ok := extToConsole[ext]
	return ok
}

// isAmbiguousExt retorna true para extensões que não pertencem a um único console
// e que o organizer trata com inferência por IA quando UseAI=true.
// Deve estar sincronizado com a condição em runOrganize (entry.Ext == ".iso" || entry.Ext == ".bin").
func isAmbiguousExt(ext string) bool {
	return ext == ".bin" || ext == ".iso"
}

package romorganizer

import "testing"

func TestConsoleForExt(t *testing.T) {
	cases := []struct {
		ext  string
		want string
	}{
		{".nes", "NES"},
		{".sfc", "SNES"},
		{".smc", "SNES"},
		{".gba", "Game Boy Advance"},
		{".gb", "Game Boy"},
		{".gbc", "Game Boy Color"},
		{".n64", "Nintendo 64"},
		{".z64", "Nintendo 64"},
		{".v64", "Nintendo 64"},
		{".nds", "Nintendo DS"},
		{".3ds", "Nintendo 3DS"},
		{".nsp", "Nintendo Switch"},
		{".xci", "Nintendo Switch"},
		{".md", "Mega Drive"},
		{".gen", "Mega Drive"},
		{".bin", "Mega Drive"},
		{".gg", "Game Gear"},
		{".sms", "Master System"},
		{".psx", "PlayStation"},
		{".cue", "PlayStation"},
		{".iso", "Desconhecido (multi-plataforma)"},
		{".xyz", "Desconhecido"},
		{"", "Desconhecido"},
	}

	for _, tc := range cases {
		got := consoleForExt(tc.ext)
		if got != tc.want {
			t.Errorf("consoleForExt(%q) = %q, want %q", tc.ext, got, tc.want)
		}
	}
}

func TestIsRomExt(t *testing.T) {
	if !isRomExt(".nes") {
		t.Error("esperava isRomExt(.nes) == true")
	}
	if !isRomExt(".iso") {
		t.Error("esperava isRomExt(.iso) == true")
	}
	if isRomExt(".mp3") {
		t.Error("esperava isRomExt(.mp3) == false")
	}
	if isRomExt("") {
		t.Error("esperava isRomExt('') == false")
	}
}

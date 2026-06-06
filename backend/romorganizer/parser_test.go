package romorganizer

import "testing"

func TestParseRomName(t *testing.T) {
	cases := []struct {
		input      string
		wantName   string
		wantRegion string
	}{
		{
			input:      "Super Mario World (USA)",
			wantName:   "Super Mario World",
			wantRegion: "USA",
		},
		{
			input:      "Sonic the Hedgehog (Europe) [!]",
			wantName:   "Sonic the Hedgehog",
			wantRegion: "Europe",
		},
		{
			input:      "Street Fighter II - The World Warrior (Japan)",
			wantName:   "Street Fighter II - The World Warrior",
			wantRegion: "Japan",
		},
		{
			input:      "Mega Man X (USA) (Rev 1)",
			wantName:   "Mega Man X",
			wantRegion: "USA",
		},
		{
			input:      "Game Without Tags",
			wantName:   "Game Without Tags",
			wantRegion: "",
		},
		{
			// Nome que fica vazio após remoção de tags deve usar fallback.
			input:      "(USA) [!]",
			wantName:   "(USA) [!]",
			wantRegion: "USA",
		},
		{
			input:      "Pokémon Gold (Australia)",
			wantName:   "Pokémon Gold",
			wantRegion: "Australia",
		},
		{
			input:      "Dragon Quest (Brazil) [h1]",
			wantName:   "Dragon Quest",
			wantRegion: "Brazil",
		},
	}

	for _, tc := range cases {
		name, region := parseRomName(tc.input)
		if name != tc.wantName {
			t.Errorf("parseRomName(%q) name = %q, want %q", tc.input, name, tc.wantName)
		}
		if region != tc.wantRegion {
			t.Errorf("parseRomName(%q) region = %q, want %q", tc.input, region, tc.wantRegion)
		}
	}
}

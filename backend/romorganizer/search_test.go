package romorganizer

import "testing"

// --- normalizeLeet ---

func TestNormalizeLeet_NoDigits(t *testing.T) {
	if got := normalizeLeet("Mario"); got != "mario" {
		t.Errorf("normalizeLeet(%q) = %q, want %q", "Mario", got, "mario")
	}
}

func TestNormalizeLeet_AllSubstitutions(t *testing.T) {
	cases := []struct {
		input, want string
	}{
		{"m4rio", "mario"},
		{"mari0", "mario"},
		{"str33t", "street"},
		{"z3ld4", "zelda"},
		{"1t3m", "item"},
		{"5onic", "sonic"},
	}
	for _, tc := range cases {
		got := normalizeLeet(tc.input)
		if got != tc.want {
			t.Errorf("normalizeLeet(%q) = %q, want %q", tc.input, got, tc.want)
		}
	}
}

// --- levenshtein ---

func TestLevenshtein_EqualStrings(t *testing.T) {
	if d := levenshtein("mario", "mario"); d != 0 {
		t.Errorf("levenshtein(mario, mario) = %d, want 0", d)
	}
}

func TestLevenshtein_EmptyStrings(t *testing.T) {
	if d := levenshtein("", ""); d != 0 {
		t.Errorf("levenshtein empty = %d, want 0", d)
	}
	if d := levenshtein("abc", ""); d != 3 {
		t.Errorf("levenshtein(abc, \"\") = %d, want 3", d)
	}
	if d := levenshtein("", "abc"); d != 3 {
		t.Errorf("levenshtein(\"\", abc) = %d, want 3", d)
	}
}

func TestLevenshtein_OneSubstitution(t *testing.T) {
	// "mrio" vs "mario": 1 inserção
	d := levenshtein("mrio", "mario")
	if d != 1 {
		t.Errorf("levenshtein(mrio, mario) = %d, want 1", d)
	}
}

func TestLevenshtein_Zeldda(t *testing.T) {
	// "zeldda" vs "zelda": 1 deleção
	d := levenshtein("zeldda", "zelda")
	if d != 1 {
		t.Errorf("levenshtein(zeldda, zelda) = %d, want 1", d)
	}
}

// --- fuzzyMatch ---

func TestFuzzyMatch_ExactSubstring(t *testing.T) {
	// "mario" em "Super Mario World" — substring direto
	if !fuzzyMatch("mario", "Super Mario World") {
		t.Error("fuzzyMatch(mario, Super Mario World) deve ser true via substring")
	}
}

func TestFuzzyMatch_LeetQuery(t *testing.T) {
	// "m4rio" → normaliza para "mario" → substring em "super mario world"
	if !fuzzyMatch("m4rio", "Super Mario World") {
		t.Error("fuzzyMatch(m4rio, Super Mario World) deve ser true via leet+substring")
	}
}

func TestFuzzyMatch_LeetInName(t *testing.T) {
	// "str33t" → "street" — substring em "Street Fighter"
	if !fuzzyMatch("str33t", "Street Fighter") {
		t.Error("fuzzyMatch(str33t, Street Fighter) deve ser true via leet+substring")
	}
}

func TestFuzzyMatch_LevenshteinOneToken(t *testing.T) {
	// "mrio" (len 4, threshold 1) vs token "mario" (dist 1)
	if !fuzzyMatch("mrio", "Super Mario World") {
		t.Error("fuzzyMatch(mrio, Super Mario World) deve ser true via levenshtein token=mario dist=1")
	}
}

func TestFuzzyMatch_LevenshteinZeldda(t *testing.T) {
	// "zeldda" (len 6, threshold 1) vs token "zelda" (dist 1)
	if !fuzzyMatch("zeldda", "Zelda") {
		t.Error("fuzzyMatch(zeldda, Zelda) deve ser true via levenshtein dist=1")
	}
}

func TestFuzzyMatch_ShortQueryNoLevenshtein(t *testing.T) {
	// "xk" (len 2, <4) — não aciona Levenshtein; não é substring de nada relevante
	if fuzzyMatch("xk", "Super Mario World") {
		t.Error("fuzzyMatch(xk, Super Mario World) deve ser false — query curta sem substring")
	}
}

func TestFuzzyMatch_3CharsNoLevenshtein(t *testing.T) {
	// "zel" (len 3, <4) — não aciona Levenshtein; comporta igual a query de 2 chars.
	// "zel" é substring de "Zelda", então deve retornar true via substring.
	if !fuzzyMatch("zel", "Zelda") {
		t.Error("fuzzyMatch(zel, Zelda) deve ser true via substring")
	}
	// Mas NÃO aciona Levenshtein: "zzz" (len 3) não é substring de "Zelda" e dist >= 2.
	if fuzzyMatch("zzz", "Zelda") {
		t.Error("fuzzyMatch(zzz, Zelda) deve ser false — query de 3 chars não aciona Levenshtein")
	}
}

func TestFuzzyMatch_NoMatch(t *testing.T) {
	// "zzzzz" (len 5, threshold 1) — dist de 5 para qualquer token de Mario
	if fuzzyMatch("zzzzz", "Super Mario World") {
		t.Error("fuzzyMatch(zzzzz, Super Mario World) deve ser false")
	}
}

func TestFuzzyMatch_MultipleTokens(t *testing.T) {
	// "fightter" (len 8, threshold 2) vs token "fighter" (dist 1)
	if !fuzzyMatch("fightter", "Street Fighter") {
		t.Error("fuzzyMatch(fightter, Street Fighter) deve ser true via levenshtein token=fighter")
	}
}

// --- Search com fuzzy integrado ---

// buildFeatureWithRoms cria uma Feature com índice populado a partir de um mapa
// nome→console, sem tocar o disco (injeta diretamente em f.index).
func buildFeatureWithRoms(entries []RomEntry) *Feature {
	f := newTestFeature()
	f.index = entries
	return f
}

func TestSearch_SubstringStillWorks(t *testing.T) {
	f := buildFeatureWithRoms([]RomEntry{
		{Name: "Super Mario World", Console: "SNES", FullPath: "/roms/Super Mario World (USA).sfc", Ext: ".sfc"},
		{Name: "Sonic the Hedgehog", Console: "Mega Drive", FullPath: "/roms/Sonic the Hedgehog (Europe).md", Ext: ".md"},
	})

	groups := f.Search("mario")
	if len(groups) == 0 {
		t.Fatal("Search(mario) deve retornar resultado via substring")
	}
	if groups[0].Roms[0].Name != "Super Mario World" {
		t.Errorf("resultado inesperado: %+v", groups[0].Roms[0])
	}
}

func TestSearch_LeetFallback(t *testing.T) {
	f := buildFeatureWithRoms([]RomEntry{
		{Name: "Super Mario World", Console: "SNES", FullPath: "/roms/Super Mario World (USA).sfc", Ext: ".sfc"},
	})

	// "m4rio" não é substring de "super mario world" diretamente — leet normaliza ambos.
	groups := f.Search("m4rio")
	if len(groups) == 0 {
		t.Error("Search(m4rio) deve encontrar Super Mario World via leet")
	}
}

func TestSearch_LevenshteinFallback(t *testing.T) {
	f := buildFeatureWithRoms([]RomEntry{
		{Name: "Super Mario World", Console: "SNES", FullPath: "/roms/Super Mario World (USA).sfc", Ext: ".sfc"},
	})

	// "mrio" não é substring; Levenshtein dist=1 contra token "mario"
	groups := f.Search("mrio")
	if len(groups) == 0 {
		t.Error("Search(mrio) deve encontrar Super Mario World via levenshtein")
	}
}

func TestSearch_ZelddaLevenshtein(t *testing.T) {
	f := buildFeatureWithRoms([]RomEntry{
		{Name: "Zelda", Console: "NES", FullPath: "/roms/Zelda (USA).nes", Ext: ".nes"},
	})

	groups := f.Search("zeldda")
	if len(groups) == 0 {
		t.Error("Search(zeldda) deve encontrar Zelda via levenshtein dist=1")
	}
}

func TestSearch_StreetFighterLeet(t *testing.T) {
	f := buildFeatureWithRoms([]RomEntry{
		{Name: "Street Fighter", Console: "SNES", FullPath: "/roms/Street Fighter (USA).sfc", Ext: ".sfc"},
	})

	groups := f.Search("str33t")
	if len(groups) == 0 {
		t.Error("Search(str33t) deve encontrar Street Fighter via leet")
	}
}

func TestSearch_XKNoMatch(t *testing.T) {
	f := buildFeatureWithRoms([]RomEntry{
		{Name: "Super Mario World", Console: "SNES", FullPath: "/roms/Super Mario World (USA).sfc", Ext: ".sfc"},
		{Name: "Zelda", Console: "NES", FullPath: "/roms/Zelda (USA).nes", Ext: ".nes"},
	})

	groups := f.Search("xk")
	if len(groups) != 0 {
		t.Errorf("Search(xk) deve retornar vazio, got %d grupos", len(groups))
	}
}

func TestSearch_QueryVaziaRetornaVazio(t *testing.T) {
	f := buildFeatureWithRoms([]RomEntry{
		{Name: "Super Mario World", Console: "SNES", FullPath: "/roms/x.sfc", Ext: ".sfc"},
	})
	if got := f.Search(""); len(got) != 0 {
		t.Errorf("Search(\"\") deve retornar vazio, got %d", len(got))
	}
}

func TestSearch_Query1CharRetornaVazio(t *testing.T) {
	f := buildFeatureWithRoms([]RomEntry{
		{Name: "Super Mario World", Console: "SNES", FullPath: "/roms/x.sfc", Ext: ".sfc"},
	})
	if got := f.Search("z"); len(got) != 0 {
		t.Errorf("Search(z) deve retornar vazio, got %d", len(got))
	}
}

func TestSearch_3CharsNoLevenshtein(t *testing.T) {
	// Query de exatamente 3 chars não deve acionar Levenshtein.
	// "zzz" não é substring de nenhum ROM e Levenshtein não dispara → resultado vazio.
	f := buildFeatureWithRoms([]RomEntry{
		{Name: "Zelda", Console: "NES", FullPath: "/roms/Zelda (USA).nes", Ext: ".nes"},
	})
	groups := f.Search("zzz")
	if len(groups) != 0 {
		t.Errorf("Search(zzz) com query de 3 chars deve retornar vazio (sem Levenshtein), got %d grupos", len(groups))
	}
}

func TestSearch_SubstringTakesPriorityOverFuzzy(t *testing.T) {
	// Se substring encontra resultado, fuzzy NÃO deve ser chamado como fallback.
	// Verificamos que "mario" encontra apenas os ROMs com "mario" e não outros.
	f := buildFeatureWithRoms([]RomEntry{
		{Name: "Super Mario World", Console: "SNES", FullPath: "/roms/Super Mario World (USA).sfc", Ext: ".sfc"},
		{Name: "Zelda", Console: "NES", FullPath: "/roms/Zelda (USA).nes", Ext: ".nes"},
	})

	groups := f.Search("mario")
	total := 0
	for _, g := range groups {
		total += len(g.Roms)
	}
	if total != 1 {
		t.Errorf("Search(mario) com substring deve retornar exatamente 1 ROM, got %d", total)
	}
}

func TestSearch_MultipleTokensInName(t *testing.T) {
	// "fightter" (len 8, threshold 2) deve bater no token "fighter" (dist 1)
	f := buildFeatureWithRoms([]RomEntry{
		{Name: "Street Fighter", Console: "SNES", FullPath: "/roms/Street Fighter (USA).sfc", Ext: ".sfc"},
	})

	groups := f.Search("fightter")
	if len(groups) == 0 {
		t.Error("Search(fightter) deve encontrar Street Fighter via levenshtein token=fighter")
	}
}

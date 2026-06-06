package romorganizer

import "strings"

// normalizeLeet converte a string para lowercase e substitui dígitos leet-speak
// por letras equivalentes: 0→o, 4→a, 3→e, 1→i, 5→s.
func normalizeLeet(s string) string {
	s = strings.ToLower(s)
	var b strings.Builder
	b.Grow(len(s))
	for _, r := range s {
		switch r {
		case '0':
			b.WriteRune('o')
		case '4':
			b.WriteRune('a')
		case '3':
			b.WriteRune('e')
		case '1':
			b.WriteRune('i')
		case '5':
			b.WriteRune('s')
		default:
			b.WriteRune(r)
		}
	}
	return b.String()
}

// levenshtein calcula a distância de edição (inserção, deleção, substituição)
// entre duas strings usando programação dinâmica — O(len(a)*len(b)) tempo/espaço.
func levenshtein(a, b string) int {
	ra := []rune(a)
	rb := []rune(b)
	la, lb := len(ra), len(rb)

	// Linha anterior e atual da matriz DP.
	prev := make([]int, lb+1)
	curr := make([]int, lb+1)

	for j := 0; j <= lb; j++ {
		prev[j] = j
	}
	for i := 1; i <= la; i++ {
		curr[0] = i
		for j := 1; j <= lb; j++ {
			if ra[i-1] == rb[j-1] {
				curr[j] = prev[j-1]
			} else {
				del := prev[j] + 1
				ins := curr[j-1] + 1
				sub := prev[j-1] + 1
				curr[j] = min3(del, ins, sub)
			}
		}
		prev, curr = curr, prev
	}
	return prev[lb]
}

func min3(a, b, c int) int {
	if a < b {
		if a < c {
			return a
		}
		return c
	}
	if b < c {
		return b
	}
	return c
}

// fuzzyMatch verifica se query corresponde ao name usando duas etapas:
//  1. Substring após normalização leet em ambos.
//  2. Fallback Levenshtein por token (palavra a palavra), com threshold
//     floor(len(query)/4), máximo 2.
//     Queries com menos de 4 chars têm threshold 0 (Levenshtein não aciona).
//
// A função NÃO verifica o limite de 2 chars — isso é feito em Search.
func fuzzyMatch(query, name string) bool {
	q := normalizeLeet(query)
	n := normalizeLeet(name)

	// Etapa 1: substring.
	if strings.Contains(n, q) {
		return true
	}

	// Etapa 2: Levenshtein por token.
	qLen := len([]rune(q))
	if qLen < 4 {
		// Threshold seria 0 → Levenshtein não aciona.
		return false
	}

	threshold := qLen / 4 // floor implícito na divisão inteira; qLen >= 4 garante >= 1
	if threshold > 2 {
		threshold = 2
	}

	tokens := strings.Fields(n)
	for _, token := range tokens {
		if levenshtein(q, token) <= threshold {
			return true
		}
	}
	return false
}

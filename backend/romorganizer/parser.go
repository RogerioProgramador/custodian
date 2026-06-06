package romorganizer

import (
	"regexp"
	"strings"
)

// reRegion captura a primeira tag de região no nome do arquivo.
var reRegion = regexp.MustCompile(`\((USA|Japan|Europe|Brazil|Germany|France|Spain|Korea|Australia|World)\)`)

// reParens remove todos os grupos entre parênteses do nome.
var reParens = regexp.MustCompile(`\([^)]*\)`)

// reBrackets remove todos os grupos entre colchetes do nome.
var reBrackets = regexp.MustCompile(`\[[^\]]*\]`)

// reInvalidWin remove caracteres inválidos para nomes de arquivo no Windows.
var reInvalidWin = regexp.MustCompile(`[\\/:*?"<>|]`)

// reMultiSpace colapsa múltiplos espaços em um único.
var reMultiSpace = regexp.MustCompile(`\s{2,}`)

// parseRomName extrai região e nome normalizado a partir do nome base do arquivo
// (sem extensão).
//
// Retorna (normalizedName, region).
// Se nenhuma região for encontrada, region é string vazia.
// Se o nome normalizado resultar vazio, retorna o nome original como fallback.
func parseRomName(baseName string) (normalizedName string, region string) {
	// 1. Extrair a primeira região encontrada.
	match := reRegion.FindString(baseName)
	if match != "" {
		// Extrair só o valor interno (sem parênteses).
		region = strings.TrimSuffix(strings.TrimPrefix(match, "("), ")")
	}

	// 2. Remover tags de região, parênteses e colchetes do nome.
	name := reParens.ReplaceAllString(baseName, "")
	name = reBrackets.ReplaceAllString(name, "")

	// 3. Remover caracteres inválidos para Windows.
	name = reInvalidWin.ReplaceAllString(name, "")

	// 4. Colapsar espaços múltiplos e fazer trim.
	name = reMultiSpace.ReplaceAllString(name, " ")
	name = strings.TrimSpace(name)

	// 5. Fallback: se o nome ficou vazio, usar o original sem extensão.
	if name == "" {
		name = baseName
	}

	return name, region
}

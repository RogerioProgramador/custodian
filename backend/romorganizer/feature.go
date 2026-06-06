package romorganizer

import (
	"context"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"

	"github.com/wailsapp/wails/v2/pkg/runtime"
)

// Feature expõe os métodos da feature ROM Organizer ao frontend via IPC Wails.
// Registrado em main.go via Bind: []interface{}{app.RomOrganizer}.
type Feature struct {
	ctx    context.Context
	apiKey func() string     // closure: lê a key mais recente das settings a cada chamada
	emit   func(string, any) // injetada em WailsInit; no-op em testes

	mu    sync.RWMutex // protege index
	index []RomEntry   // índice em memória populado por IndexFolder
}

// NewFeature cria a Feature com a closure de API key injetada.
// apiKey pode ser nil — nesse caso o recurso AI será desabilitado.
func NewFeature(apiKey func() string) *Feature {
	if apiKey == nil {
		apiKey = func() string { return "" }
	}
	return &Feature{
		apiKey: apiKey,
		emit:   func(string, any) {}, // no-op até WailsInit ser chamado
	}
}

// WailsInit é chamado pelo Wails após o binding; armazena o contexto de runtime
// e configura a função de emissão de eventos com o ctx válido do Wails.
func (f *Feature) WailsInit(ctx context.Context) error {
	f.ctx = ctx
	f.emit = func(event string, data any) {
		runtime.EventsEmit(ctx, event, data)
	}
	return nil
}

// IndexFolder varre a pasta recursivamente, indexa todos os arquivos ROM
// reconhecidos e emite progresso por subpasta.
//
// Eventos emitidos:
//   - "romorganizer:index-progress" → indexProgressEvent
//   - "romorganizer:index-done"     → indexDoneEvent
func (f *Feature) IndexFolder(folderPath string) error {
	if folderPath == "" {
		return fmt.Errorf("folderPath é obrigatório")
	}
	if _, err := os.Stat(folderPath); os.IsNotExist(err) {
		return fmt.Errorf("pasta não encontrada: %s", folderPath)
	}

	// Coletar subpastas para calcular progresso.
	folders, err := collectFolders(folderPath)
	if err != nil {
		return fmt.Errorf("varrendo pasta: %w", err)
	}

	total := len(folders)
	if total == 0 {
		total = 1 // pelo menos a pasta raiz
	}

	var entries []RomEntry
	processed := 0

	for _, dir := range folders {
		processed++
		f.emit("romorganizer:index-progress", indexProgressEvent{
			Current: processed,
			Total:   total,
			Folder:  dir,
		})

		dirEntries, err := indexDir(dir)
		if err != nil {
			// Pasta inacessível: registrar no log mas continuar.
			continue
		}
		entries = append(entries, dirEntries...)
	}

	f.mu.Lock()
	f.index = entries
	f.mu.Unlock()

	f.emit("romorganizer:index-done", indexDoneEvent{Total: len(entries)})
	return nil
}

// Search filtra o índice em memória pelo nome do arquivo.
// Aplica substring case-insensitive primeiro; se não houver resultados,
// aplica fuzzyMatch (normalização leet + Levenshtein por token) como fallback.
// Retorna slice vazio se query tiver menos de 2 caracteres.
func (f *Feature) Search(query string) []RomGroup {
	if len([]rune(query)) < 2 {
		return []RomGroup{}
	}

	queryLow := strings.ToLower(query)

	f.mu.RLock()
	defer f.mu.RUnlock()

	// Etapa 1: substring case-insensitive (comportamento original).
	grouped := make(map[string][]RomEntry)
	for _, entry := range f.index {
		if strings.Contains(strings.ToLower(entry.Name), queryLow) ||
			strings.Contains(strings.ToLower(filepath.Base(entry.FullPath)), queryLow) {
			grouped[entry.Console] = append(grouped[entry.Console], entry)
		}
	}

	// Etapa 2: fuzzy como fallback — só entra se substring não encontrou nada.
	if len(grouped) == 0 {
		for _, entry := range f.index {
			if fuzzyMatch(query, entry.Name) ||
				fuzzyMatch(query, strings.TrimSuffix(filepath.Base(entry.FullPath), filepath.Ext(entry.FullPath))) {
				grouped[entry.Console] = append(grouped[entry.Console], entry)
			}
		}
	}

	if len(grouped) == 0 {
		return []RomGroup{}
	}

	// Ordenar grupos por nome de console para resultado determinístico.
	consoles := make([]string, 0, len(grouped))
	for c := range grouped {
		consoles = append(consoles, c)
	}
	sort.Strings(consoles)

	result := make([]RomGroup, 0, len(consoles))
	for _, c := range consoles {
		result = append(result, RomGroup{Console: c, Roms: grouped[c]})
	}
	return result
}

// CopyFile copia o arquivo de srcPath para destPath,
// criando diretórios intermediários se necessário.
func (f *Feature) CopyFile(srcPath, destPath string) error {
	if srcPath == "" || destPath == "" {
		return fmt.Errorf("srcPath e destPath são obrigatórios")
	}
	if err := os.MkdirAll(filepath.Dir(destPath), 0755); err != nil {
		return fmt.Errorf("criando diretório destino: %w", err)
	}
	return copyAndRemove(srcPath, destPath)
}

// GetOrganizeSummary varre a pasta e retorna contagens sem modificar nada.
func (f *Feature) GetOrganizeSummary(srcFolder string) OrganizeSummary {
	if srcFolder == "" {
		return OrganizeSummary{}
	}

	consolesSet := make(map[string]struct{})
	regionsSet := make(map[string]struct{})
	totalRoms := 0
	unknown := 0

	_ = filepath.Walk(srcFolder, func(path string, info os.FileInfo, err error) error {
		if err != nil || info.IsDir() {
			return nil
		}
		ext := strings.ToLower(filepath.Ext(path))
		if !isRomExt(ext) {
			return nil
		}

		totalRoms++
		console := consoleForExt(ext)
		consolesSet[console] = struct{}{}

		_, region := parseRomName(strings.TrimSuffix(filepath.Base(path), filepath.Ext(path)))
		if region != "" {
			regionsSet[region] = struct{}{}
		}

		if console == consoleUnknown || console == consoleMixed || isAmbiguousExt(ext) {
			unknown++
		}
		return nil
	})

	return OrganizeSummary{
		TotalRoms: totalRoms,
		Consoles:  len(consolesSet),
		Regions:   len(regionsSet),
		Unknown:   unknown,
	}
}

// StartOrganize executa a organização em goroutine separada.
//
// Eventos emitidos:
//   - "romorganizer:organize-progress" → organizeProgressEvent
//   - "romorganizer:organize-done"     → OrganizeReport
func (f *Feature) StartOrganize(req OrganizeRequest) error {
	if req.SrcFolder == "" {
		return fmt.Errorf("srcFolder é obrigatório")
	}
	if req.DestFolder == "" {
		return fmt.Errorf("destFolder é obrigatório")
	}
	if _, err := os.Stat(req.SrcFolder); os.IsNotExist(err) {
		return fmt.Errorf("pasta de origem não encontrada: %s", req.SrcFolder)
	}

	// Coletar todos os arquivos ROM antes de lançar a goroutine,
	// para calcular o total e emitir progresso correto.
	roms, err := collectRoms(req.SrcFolder)
	if err != nil {
		return fmt.Errorf("varrendo pasta de origem: %w", err)
	}
	if len(roms) == 0 {
		return fmt.Errorf("nenhuma ROM encontrada em: %s", req.SrcFolder)
	}

	go f.runOrganize(req, roms)
	return nil
}

// runOrganize executa a organização em background (chamado em goroutine separada).
func (f *Feature) runOrganize(req OrganizeRequest, roms []RomEntry) {
	total := len(roms)
	report := OrganizeReport{
		Results: make([]OrganizeResult, 0, total),
	}

	apiKey := f.apiKey()

	for i, entry := range roms {
		// Inferência de console via IA para extensões ambíguas.
		if req.UseAI && apiKey != "" && (entry.Ext == ".iso" || entry.Ext == ".bin") {
			if inferred := aiConsoleInfer(context.Background(), apiKey, filepath.Base(entry.FullPath)); inferred != "" {
				entry.Console = inferred
			}
		}

		// Verificar se deve incluir desconhecidos.
		isUnknown := entry.Console == consoleUnknown || entry.Console == consoleMixed
		if isUnknown && !req.IncludeUnknown {
			report.Ignored++
			report.Results = append(report.Results, OrganizeResult{
				File:   entry.FullPath,
				Status: "ignored",
			})
			f.emit("romorganizer:organize-progress", organizeProgressEvent{
				Current:  i + 1,
				Total:    total,
				File:     filepath.Base(entry.FullPath),
				DestPath: "",
			})
			continue
		}

		dest := destPathFor(req.DestFolder, entry)

		if err := moveFile(entry.FullPath, dest); err != nil {
			report.Failed++
			report.Results = append(report.Results, OrganizeResult{
				File:   entry.FullPath,
				Status: "failed",
				Error:  err.Error(),
			})
		} else {
			report.Moved++
			report.Results = append(report.Results, OrganizeResult{
				File:     entry.FullPath,
				DestPath: dest,
				Status:   "moved",
			})
		}

		f.emit("romorganizer:organize-progress", organizeProgressEvent{
			Current:  i + 1,
			Total:    total,
			File:     filepath.Base(entry.FullPath),
			DestPath: dest,
		})
	}

	f.emit("romorganizer:organize-done", report)
}

// PickFolder abre o dialog nativo de seleção de pasta.
// Retorna string vazia se o usuário cancelar.
func (f *Feature) PickFolder() (string, error) {
	path, err := runtime.OpenDirectoryDialog(f.ctx, runtime.OpenDialogOptions{
		Title: "Selecione a pasta de ROMs",
	})
	if err != nil {
		return "", fmt.Errorf("abrindo diálogo: %w", err)
	}
	return path, nil
}

// PickDestFolder abre o dialog nativo de seleção de pasta de destino.
// Retorna string vazia se o usuário cancelar.
func (f *Feature) PickDestFolder() (string, error) {
	path, err := runtime.OpenDirectoryDialog(f.ctx, runtime.OpenDialogOptions{
		Title: "Selecione a pasta de destino",
	})
	if err != nil {
		return "", fmt.Errorf("abrindo diálogo: %w", err)
	}
	return path, nil
}

// --- helpers internos ---

// collectFolders retorna todas as subpastas (incluindo a raiz) em ordem.
func collectFolders(root string) ([]string, error) {
	var folders []string
	err := filepath.Walk(root, func(path string, info os.FileInfo, err error) error {
		if err != nil {
			return nil // ignora entradas inacessíveis
		}
		if info.IsDir() {
			folders = append(folders, path)
		}
		return nil
	})
	return folders, err
}

// indexDir retorna todas as RomEntry de arquivos ROM dentro de um diretório (não recursivo).
func indexDir(dir string) ([]RomEntry, error) {
	entries, err := os.ReadDir(dir)
	if err != nil {
		return nil, err
	}

	var roms []RomEntry
	for _, de := range entries {
		if de.IsDir() {
			continue
		}
		name := de.Name()
		ext := strings.ToLower(filepath.Ext(name))
		if !isRomExt(ext) {
			continue
		}

		baseName := strings.TrimSuffix(name, filepath.Ext(name))
		normalized, region := parseRomName(baseName)
		console := consoleForExt(ext)

		roms = append(roms, RomEntry{
			Name:     normalized,
			FullPath: filepath.Join(dir, name),
			Console:  console,
			Region:   region,
			Ext:      ext,
		})
	}
	return roms, nil
}

// collectRoms varre a pasta recursivamente e retorna todas as ROMs.
func collectRoms(root string) ([]RomEntry, error) {
	var roms []RomEntry
	err := filepath.Walk(root, func(path string, info os.FileInfo, err error) error {
		if err != nil || info.IsDir() {
			return nil
		}
		ext := strings.ToLower(filepath.Ext(path))
		if !isRomExt(ext) {
			return nil
		}

		baseName := strings.TrimSuffix(filepath.Base(path), filepath.Ext(path))
		normalized, region := parseRomName(baseName)
		console := consoleForExt(ext)

		roms = append(roms, RomEntry{
			Name:     normalized,
			FullPath: path,
			Console:  console,
			Region:   region,
			Ext:      ext,
		})
		return nil
	})
	return roms, err
}

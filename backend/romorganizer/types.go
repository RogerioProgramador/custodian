package romorganizer

// RomEntry representa um arquivo ROM indexado.
type RomEntry struct {
	Name     string `json:"name"`     // nome normalizado sem extensão, sem tags de região/metadados
	FullPath string `json:"fullPath"` // caminho absoluto do arquivo
	Console  string `json:"console"`  // console detectado pela extensão
	Region   string `json:"region"`   // região extraída do nome do arquivo
	Ext      string `json:"ext"`      // extensão com ponto, ex: ".nes"
}

// RomGroup agrupa ROMs de um mesmo console.
type RomGroup struct {
	Console string     `json:"console"`
	Roms    []RomEntry `json:"roms"`
}

// OrganizeSummary resume o conteúdo de uma pasta antes de organizar.
type OrganizeSummary struct {
	TotalRoms int `json:"totalRoms"`
	Consoles  int `json:"consoles"`
	Regions   int `json:"regions"`
	Unknown   int `json:"unknown"`
}

// OrganizeRequest descreve os parâmetros de uma operação de organização.
type OrganizeRequest struct {
	SrcFolder      string `json:"srcFolder"`
	DestFolder     string `json:"destFolder"`
	IncludeUnknown bool   `json:"includeUnknown"`
	UseAI          bool   `json:"useAI"` // inferir console de .iso/.bin via DeepSeek
}

// OrganizeResult descreve o resultado de um arquivo individual durante a organização.
type OrganizeResult struct {
	File     string `json:"file"`
	DestPath string `json:"destPath"`
	Status   string `json:"status"` // "moved", "failed", "ignored"
	Error    string `json:"error,omitempty"`
}

// OrganizeReport resume o resultado de uma operação de organização completa.
type OrganizeReport struct {
	Moved   int              `json:"moved"`
	Failed  int              `json:"failed"`
	Ignored int              `json:"ignored"`
	Results []OrganizeResult `json:"results"`
}

// indexProgressEvent é emitido durante IndexFolder por subpasta processada.
type indexProgressEvent struct {
	Current int    `json:"current"`
	Total   int    `json:"total"`
	Folder  string `json:"folder"`
}

// indexDoneEvent é emitido ao concluir IndexFolder.
type indexDoneEvent struct {
	Total int `json:"total"`
}

// organizeProgressEvent é emitido durante StartOrganize por arquivo processado.
type organizeProgressEvent struct {
	Current  int    `json:"current"`
	Total    int    `json:"total"`
	File     string `json:"file"`
	DestPath string `json:"destPath"`
}

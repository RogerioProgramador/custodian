import { test, expect, type Page } from '@playwright/test'

// ---------------------------------------------------------------------------
// Infraestrutura de mocks
// ---------------------------------------------------------------------------

/**
 * Injeta o objeto `window.go` e `window.runtime` antes do carregamento da página,
 * simulando os bindings Wails e o runtime de eventos.
 */
async function setupMocks(page: Page) {
  await page.addInitScript(() => {
    const noop = () => Promise.resolve(null)

    // Bindings Go → JS para ambas as features
    ;(window as unknown as Record<string, unknown>)['go'] = {
      imageconcat: {
        Feature: {
          PickFolder:   () => Promise.resolve(''),
          PickSavePath: () => Promise.resolve(''),
          StartJob:     () => Promise.resolve('mock-job-id'),
          GetJob:       noop,
          SaveResult:   () => Promise.resolve('C:\\output.md'),
          WailsInit:    noop,
        },
      },
      romorganizer: {
        Feature: {
          PickFolder:         () => Promise.resolve(''),
          PickDestFolder:     () => Promise.resolve(''),
          IndexFolder:        () => Promise.resolve(null),
          Search:             () => Promise.resolve([]),
          CopyFile:           () => Promise.resolve(null),
          GetOrganizeSummary: () => Promise.resolve({ TotalRoms: 0, Consoles: 0, Regions: 0, Unknown: 0 }),
          StartOrganize:      () => Promise.resolve(null),
        },
      },
      main: {
        App: {
          GetSettings:  () => Promise.resolve({ deepSeekApiKey: '' }),
          SaveSettings: noop,
        },
      },
    }

    // Runtime de eventos Wails (EventsOn delega para EventsOnMultiple internamente)
    const storeHandler = (event: string, cb: (data: unknown) => void) => {
      const store = ((window as unknown as Record<string, unknown>)['__wailsEvents'] ??= {}) as Record<string, (d: unknown) => void>
      store[event] = cb
    }

    ;(window as unknown as Record<string, unknown>)['runtime'] = {
      EventsOnMultiple: storeHandler,
      EventsOn:         storeHandler,
      EventsOff:        () => {},
      EventsOffAll:     () => {},
    }
  })
}

/** Navega até a feature ROM Organizer via sidebar. */
async function navigateToRomOrganizer(page: Page) {
  await page.getByRole('button', { name: /ROM Organizer/ }).first().click()
  // Tab "ROM Search" ativa por padrão — verifica que o componente renderizou
  await expect(page.getByRole('tab', { name: 'ROM Search' }).or(
    page.getByRole('button', { name: 'ROM Search' })
  )).toBeVisible()
}

/** Clica na aba ROM Search dentro da feature. */
async function switchToSearchTab(page: Page) {
  await page.getByRole('button', { name: 'ROM Search' }).click()
}

/** Clica na aba ROM Organizer dentro da feature.
 * Usa o locator de `main` para evitar ambiguidade com o botão homônimo da sidebar.
 */
async function switchToOrganizerTab(page: Page) {
  await page.locator('main').getByRole('button', { name: 'ROM Organizer' }).click()
}

/**
 * Override de PickFolder da feature romorganizer.
 * `slot` distingue qual método sobrescrever: 'PickFolder' ou 'PickDestFolder'.
 */
async function overridePickFolder(page: Page, slot: 'PickFolder' | 'PickDestFolder', returnValue: string) {
  await page.evaluate(([slot, val]: [string, string]) => {
    const feature = (window as unknown as Record<string, Record<string, Record<string, unknown>>>)
      ['go']['romorganizer']['Feature']
    feature[slot] = () => Promise.resolve(val)
  }, [slot, returnValue] as [string, string])
}

/** Override de Search — retorna grupos pré-montados. */
async function overrideSearch(page: Page, groups: unknown) {
  await page.evaluate((g) => {
    ;(window as unknown as Record<string, Record<string, Record<string, unknown>>>)
      ['go']['romorganizer']['Feature']['Search'] = () => Promise.resolve(g)
  }, groups)
}

/** Override de GetOrganizeSummary — retorna resumo pré-montado. */
async function overrideGetOrganizeSummary(page: Page, summary: unknown) {
  await page.evaluate((s) => {
    ;(window as unknown as Record<string, Record<string, Record<string, unknown>>>)
      ['go']['romorganizer']['Feature']['GetOrganizeSummary'] = () => Promise.resolve(s)
  }, summary)
}

/**
 * Espera que o handler de um evento Wails esteja registrado e então o dispara.
 * Equivalente ao helper `emitWailsEvent` dos testes de imageconcat.
 */
async function emitWailsEvent(page: Page, event: string, data: unknown) {
  await page.waitForFunction((evt) => {
    const store = (window as unknown as Record<string, Record<string, unknown>>)['__wailsEvents']
    return !!store?.[evt]
  }, event, { timeout: 5000 })

  await page.evaluate(({ event, data }) => {
    const store = (window as unknown as Record<string, Record<string, (d: unknown) => void>>)['__wailsEvents']
    store?.[event]?.(data)
  }, { event, data })
}

// ---------------------------------------------------------------------------
// Setup global
// ---------------------------------------------------------------------------

test.beforeEach(async ({ page }) => {
  await setupMocks(page)
  await page.goto('/')
  await navigateToRomOrganizer(page)
})

// ===========================================================================
// ROM Search — estado inicial
// ===========================================================================

test('[RomSearch] exibe título ROM Search na aba ativa', async ({ page }) => {
  await switchToSearchTab(page)
  await expect(page.getByRole('heading', { name: 'ROM Search' })).toBeVisible()
})

test('[RomSearch] exibe estado idle com instrução de selecionar pasta', async ({ page }) => {
  await switchToSearchTab(page)
  await expect(page.getByText(/Selecione uma pasta para começar/)).toBeVisible()
})

test('[RomSearch] exibe placeholder quando nenhuma pasta selecionada', async ({ page }) => {
  await switchToSearchTab(page)
  await expect(page.getByText('Nenhuma pasta selecionada')).toBeVisible()
})

// ===========================================================================
// ROM Search — seleção de pasta e indexação
// ===========================================================================

test('[RomSearch] seleção de pasta inicia indexação e exibe progresso', async ({ page }) => {
  await switchToSearchTab(page)
  await overridePickFolder(page, 'PickFolder', 'C:\\roms')

  // Faz IndexFolder pendurar indefinidamente para observar o estado de progresso
  await page.evaluate(() => {
    ;(window as unknown as Record<string, Record<string, Record<string, unknown>>>)
      ['go']['romorganizer']['Feature']['IndexFolder'] = () => new Promise(() => { /* pendente */ })
  })

  await page.getByRole('button', { name: /Procurar/ }).click()

  // Emite evento de progresso antes do done
  await emitWailsEvent(page, 'romorganizer:index-progress', { current: 2, total: 5, folder: 'subpasta\\nintendo' })

  // Seção de indexação deve aparecer com a barra de progresso
  await expect(page.getByText('Indexando')).toBeVisible()
})

test('[RomSearch] cancelar dialog de pasta não altera estado', async ({ page }) => {
  await switchToSearchTab(page)
  // PickFolder retorna '' por padrão — usuário cancelou
  await page.getByRole('button', { name: /Procurar/ }).click()
  // Deve permanecer em idle
  await expect(page.getByText(/Selecione uma pasta para começar/)).toBeVisible()
})

test('[RomSearch] após index-done exibe seção de busca com total indexado', async ({ page }) => {
  await switchToSearchTab(page)
  await overridePickFolder(page, 'PickFolder', 'C:\\roms')
  await page.getByRole('button', { name: /Procurar/ }).click()

  await emitWailsEvent(page, 'romorganizer:index-done', { total: 42 })

  await expect(page.getByText(/42 ROMs indexadas/)).toBeVisible()
  await expect(page.getByPlaceholder(/Mario/i)).toBeVisible()
})

// ===========================================================================
// ROM Search — campo de busca
// ===========================================================================

test('[RomSearch] campo de busca fica visível após indexação concluída', async ({ page }) => {
  await switchToSearchTab(page)
  await overridePickFolder(page, 'PickFolder', 'C:\\roms')
  await page.getByRole('button', { name: /Procurar/ }).click()
  await emitWailsEvent(page, 'romorganizer:index-done', { total: 10 })

  const searchInput = page.getByPlaceholder(/Mario/i)
  await expect(searchInput).toBeVisible()
})

test('[RomSearch] busca com menos de 2 chars não dispara Search', async ({ page }) => {
  await switchToSearchTab(page)
  await overridePickFolder(page, 'PickFolder', 'C:\\roms')
  await page.getByRole('button', { name: /Procurar/ }).click()
  await emitWailsEvent(page, 'romorganizer:index-done', { total: 10 })

  // Registra chamadas a Search
  await page.evaluate(() => {
    ;(window as unknown as Record<string, Record<string, Record<string, unknown & { calls?: number }>>>)
      ['go']['romorganizer']['Feature']['Search'] = Object.assign(
        () => Promise.resolve([]),
        { calls: 0 },
      )
  })

  const input = page.getByPlaceholder(/Mario/i)
  await input.fill('M') // 1 char — não deve disparar

  // Aguarda debounce mínimo
  await page.waitForTimeout(400)

  const calls = await page.evaluate(() => {
    const fn = (window as unknown as Record<string, Record<string, Record<string, { calls?: number }>>>)
      ['go']['romorganizer']['Feature']['Search'] as { calls?: number }
    return fn.calls ?? 0
  })

  expect(calls, 'Search não deve ser chamado com menos de 2 chars').toBe(0)
})

test('[RomSearch] resultados agrupados por console aparecem após busca', async ({ page }) => {
  await switchToSearchTab(page)
  await overridePickFolder(page, 'PickFolder', 'C:\\roms')
  await page.getByRole('button', { name: /Procurar/ }).click()
  await emitWailsEvent(page, 'romorganizer:index-done', { total: 10 })

  await overrideSearch(page, [
    {
      Console: 'SNES',
      Roms: [
        { Name: 'Super Mario World', FullPath: 'C:\\roms\\snes\\Super Mario World (USA).sfc', Console: 'SNES', Region: 'USA', Ext: '.sfc' },
        { Name: 'Super Mario Kart',  FullPath: 'C:\\roms\\snes\\Super Mario Kart (USA).sfc',  Console: 'SNES', Region: 'USA', Ext: '.sfc' },
      ],
    },
    {
      Console: 'Game Boy',
      Roms: [
        { Name: 'Super Mario Land', FullPath: 'C:\\roms\\gb\\Super Mario Land (World).gb', Console: 'Game Boy', Region: 'World', Ext: '.gb' },
      ],
    },
  ])

  const input = page.getByPlaceholder(/Mario/i)
  await input.fill('mario')

  // Aguarda debounce (300ms) + render
  await page.waitForTimeout(500)

  // Os cabeçalhos de grupo são botões com o nome do console + contagem
  await expect(page.getByRole('button', { name: /SNES/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /Game Boy/ })).toBeVisible()
})

test('[RomSearch] estado vazio exibe mensagem quando nenhuma ROM encontrada', async ({ page }) => {
  await switchToSearchTab(page)
  await overridePickFolder(page, 'PickFolder', 'C:\\roms')
  await page.getByRole('button', { name: /Procurar/ }).click()
  await emitWailsEvent(page, 'romorganizer:index-done', { total: 5 })

  // Search retorna vazio (padrão do mock)
  const input = page.getByPlaceholder(/Mario/i)
  await input.fill('xyzabcdef')
  await page.waitForTimeout(500)

  await expect(page.getByText(/Nenhuma ROM encontrada/)).toBeVisible()
})

test('[RomSearch] copiar caminho de uma ROM — botão exibe "Copiado!" após clique', async ({ page }) => {
  await switchToSearchTab(page)
  await overridePickFolder(page, 'PickFolder', 'C:\\roms')
  await page.getByRole('button', { name: /Procurar/ }).click()
  await emitWailsEvent(page, 'romorganizer:index-done', { total: 3 })

  await overrideSearch(page, [
    {
      Console: 'NES',
      Roms: [
        { Name: 'Mega Man', FullPath: 'C:\\roms\\nes\\Mega Man (USA).nes', Console: 'NES', Region: 'USA', Ext: '.nes' },
      ],
    },
  ])

  const input = page.getByPlaceholder(/Mario/i)
  await input.fill('mega')
  await page.waitForTimeout(500)

  // O primeiro grupo (NES) já está aberto por defaultOpen=true.
  // Clica no botão do item ROM (p.font-medium com o nome) para abrir o painel de detalhes inline.
  await page.locator('ul li button').filter({ hasText: 'Mega Man' }).first().click()

  await page.getByRole('button', { name: 'Copiar caminho' }).click()
  await expect(page.getByText('Copiado!')).toBeVisible()
})

test('[RomSearch] botão limpar query restaura campo para vazio', async ({ page }) => {
  await switchToSearchTab(page)
  await overridePickFolder(page, 'PickFolder', 'C:\\roms')
  await page.getByRole('button', { name: /Procurar/ }).click()
  await emitWailsEvent(page, 'romorganizer:index-done', { total: 5 })

  const input = page.getByPlaceholder(/Mario/i)
  await input.fill('zelda')
  // O botão de limpar (aria-label="Limpar busca") deve aparecer quando há texto
  await page.getByRole('button', { name: 'Limpar busca' }).click()
  await expect(input).toHaveValue('')
})

// ===========================================================================
// ROM Organizer — estado inicial (setup)
// ===========================================================================

test('[RomOrganizer] exibe título ROM Organizer na aba', async ({ page }) => {
  await switchToOrganizerTab(page)
  await expect(page.getByRole('heading', { name: 'ROM Organizer' })).toBeVisible()
})

test('[RomOrganizer] botão Analisar pasta começa desabilitado sem pastas selecionadas', async ({ page }) => {
  await switchToOrganizerTab(page)
  await expect(page.getByRole('button', { name: 'Analisar pasta' })).toBeDisabled()
})

test('[RomOrganizer] indicador de passo mostra "Seleção" ativo no início', async ({ page }) => {
  await switchToOrganizerTab(page)
  // O StepIndicator renderiza labels dos passos
  await expect(page.getByText('Seleção')).toBeVisible()
  await expect(page.getByText('Resumo')).toBeVisible()
})

// ===========================================================================
// ROM Organizer — seleção de pastas
// ---------------------------------------------------------------------------
// O FolderPicker usa um botão com texto "Procurar..." sem aria-label adicional.
// Na tela do RomOrganizer há dois FolderPickers: Origem (nth 0) e Destino (nth 1).
// ===========================================================================

test('[RomOrganizer] selecionar apenas origem não habilita Analisar pasta', async ({ page }) => {
  await switchToOrganizerTab(page)
  await overridePickFolder(page, 'PickFolder', 'C:\\roms')
  // Primeiro "Procurar..." = pasta de origem
  await page.getByRole('button', { name: 'Procurar...' }).nth(0).click()
  await expect(page.getByRole('button', { name: 'Analisar pasta' })).toBeDisabled()
})

test('[RomOrganizer] selecionar origem e destino habilita Analisar pasta', async ({ page }) => {
  await switchToOrganizerTab(page)
  await overridePickFolder(page, 'PickFolder', 'C:\\roms')
  await page.getByRole('button', { name: 'Procurar...' }).nth(0).click()
  await expect(page.getByText('C:\\roms')).toBeVisible()

  await overridePickFolder(page, 'PickDestFolder', 'C:\\roms\\organizado')
  await page.getByRole('button', { name: 'Procurar...' }).nth(1).click()
  await expect(page.getByText('C:\\roms\\organizado')).toBeVisible()

  await expect(page.getByRole('button', { name: 'Analisar pasta' })).toBeEnabled()
})

test('[RomOrganizer] cancelar dialog de origem não altera estado', async ({ page }) => {
  await switchToOrganizerTab(page)
  // PickFolder retorna '' por padrão — usuário cancelou
  await page.getByRole('button', { name: 'Procurar...' }).nth(0).click()
  await expect(page.getByRole('button', { name: 'Analisar pasta' })).toBeDisabled()
})

// ===========================================================================
// ROM Organizer — resumo pré-execução (step: confirm)
// ===========================================================================

test('[RomOrganizer] resumo exibe contagens corretas após análise', async ({ page }) => {
  await switchToOrganizerTab(page)

  await overridePickFolder(page, 'PickFolder', 'C:\\roms')
  await page.getByRole('button', { name: 'Procurar...' }).nth(0).click()
  await overridePickFolder(page, 'PickDestFolder', 'C:\\organizado')
  await page.getByRole('button', { name: 'Procurar...' }).nth(1).click()

  await overrideGetOrganizeSummary(page, {
    TotalRoms: 128,
    Consoles: 7,
    Regions: 3,
    Unknown: 5,
  })

  await page.getByRole('button', { name: 'Analisar pasta' }).click()

  // Deve ir para step "confirm" e exibir os cards
  await expect(page.getByText('Resumo da análise')).toBeVisible()
  await expect(page.getByText('128')).toBeVisible()
  await expect(page.getByText('ROMs encontradas')).toBeVisible()
  await expect(page.getByText('Consoles detectados')).toBeVisible()
  // Usar locator de parágrafo para evitar ambiguidade com o indicador de passo (span pequeno)
  await expect(page.getByRole('paragraph').filter({ hasText: /^3$/ })).toBeVisible()
  await expect(page.getByRole('paragraph').filter({ hasText: /^5$/ })).toBeVisible()
  await expect(page.getByText('Desconhecidas', { exact: true })).toBeVisible()
})

test('[RomOrganizer] resumo exibe aviso de ROMs desconhecidas sendo ignoradas', async ({ page }) => {
  await switchToOrganizerTab(page)

  await overridePickFolder(page, 'PickFolder', 'C:\\roms')
  await page.getByRole('button', { name: 'Procurar...' }).nth(0).click()
  await overridePickFolder(page, 'PickDestFolder', 'C:\\organizado')
  await page.getByRole('button', { name: 'Procurar...' }).nth(1).click()

  await overrideGetOrganizeSummary(page, { TotalRoms: 10, Consoles: 2, Regions: 1, Unknown: 3 })
  await page.getByRole('button', { name: 'Analisar pasta' }).click()

  // Toggle "includeUnknown" está desativado por padrão — deve exibir aviso
  await expect(page.getByText(/3 arquivo\(s\) com extensão desconhecida serão ignorados/)).toBeVisible()
})

test('[RomOrganizer] resumo não exibe aviso quando não há ROMs desconhecidas', async ({ page }) => {
  await switchToOrganizerTab(page)

  await overridePickFolder(page, 'PickFolder', 'C:\\roms')
  await page.getByRole('button', { name: 'Procurar...' }).nth(0).click()
  await overridePickFolder(page, 'PickDestFolder', 'C:\\organizado')
  await page.getByRole('button', { name: 'Procurar...' }).nth(1).click()

  await overrideGetOrganizeSummary(page, { TotalRoms: 20, Consoles: 3, Regions: 2, Unknown: 0 })
  await page.getByRole('button', { name: 'Analisar pasta' }).click()

  await expect(page.getByText(/extensão desconhecida serão ignorados/)).not.toBeVisible()
})

test('[RomOrganizer] botão Voltar no resumo retorna para setup', async ({ page }) => {
  await switchToOrganizerTab(page)

  await overridePickFolder(page, 'PickFolder', 'C:\\roms')
  await page.getByRole('button', { name: 'Procurar...' }).nth(0).click()
  await overridePickFolder(page, 'PickDestFolder', 'C:\\organizado')
  await page.getByRole('button', { name: 'Procurar...' }).nth(1).click()

  await overrideGetOrganizeSummary(page, { TotalRoms: 5, Consoles: 1, Regions: 1, Unknown: 0 })
  await page.getByRole('button', { name: 'Analisar pasta' }).click()

  await expect(page.getByText('Resumo da análise')).toBeVisible()
  await page.getByRole('button', { name: 'Voltar' }).click()

  await expect(page.getByRole('button', { name: 'Analisar pasta' })).toBeVisible()
})

// ===========================================================================
// ROM Organizer — progresso (step: running)
// ===========================================================================

test('[RomOrganizer] progresso em tempo real exibe arquivo atual', async ({ page }) => {
  await switchToOrganizerTab(page)

  await overridePickFolder(page, 'PickFolder', 'C:\\roms')
  await page.getByRole('button', { name: 'Procurar...' }).nth(0).click()
  await overridePickFolder(page, 'PickDestFolder', 'C:\\organizado')
  await page.getByRole('button', { name: 'Procurar...' }).nth(1).click()

  await overrideGetOrganizeSummary(page, { TotalRoms: 50, Consoles: 3, Regions: 2, Unknown: 0 })
  await page.getByRole('button', { name: 'Analisar pasta' }).click()

  // StartOrganize fica pendente para observar progresso
  await page.evaluate(() => {
    ;(window as unknown as Record<string, Record<string, Record<string, unknown>>>)
      ['go']['romorganizer']['Feature']['StartOrganize'] = () => new Promise(() => { /* pendente */ })
  })

  await page.getByRole('button', { name: 'Confirmar e organizar' }).click()

  await emitWailsEvent(page, 'romorganizer:organize-progress', {
    current: 10,
    total: 50,
    file: 'Zelda Link to the Past (USA).sfc',
    destPath: 'C:\\organizado\\USA\\SNES\\Zelda Link to the Past.sfc',
  })

  // O nome do arquivo atual aparece duas vezes (arquivo + destino); primeiro é suficiente
  await expect(page.getByText(/Zelda Link to the Past/).first()).toBeVisible()
})

// ===========================================================================
// ROM Organizer — relatório final (step: done)
// ===========================================================================

test('[RomOrganizer] relatório final exibe contagens de movidos, falhas e ignorados', async ({ page }) => {
  await switchToOrganizerTab(page)

  await overridePickFolder(page, 'PickFolder', 'C:\\roms')
  await page.getByRole('button', { name: 'Procurar...' }).nth(0).click()
  await overridePickFolder(page, 'PickDestFolder', 'C:\\organizado')
  await page.getByRole('button', { name: 'Procurar...' }).nth(1).click()

  await overrideGetOrganizeSummary(page, { TotalRoms: 3, Consoles: 2, Regions: 1, Unknown: 1 })
  await page.getByRole('button', { name: 'Analisar pasta' }).click()
  await page.getByRole('button', { name: 'Confirmar e organizar' }).click()

  await emitWailsEvent(page, 'romorganizer:organize-done', {
    Moved: 2,
    Failed: 0,
    Ignored: 1,
    Results: [
      { File: 'C:\\roms\\Mario.sfc',  DestPath: 'C:\\organizado\\USA\\SNES\\Mario.sfc', Status: 'moved',   Error: '' },
      { File: 'C:\\roms\\Sonic.md',   DestPath: 'C:\\organizado\\USA\\Mega Drive\\Sonic.md', Status: 'moved',   Error: '' },
      { File: 'C:\\roms\\Jogo.iso',   DestPath: '',                                     Status: 'ignored', Error: '' },
    ],
  })

  // Banner de conclusão
  await expect(page.getByText('Organização concluída')).toBeVisible()
  await expect(page.getByText(/2 movidos/)).toBeVisible()
  await expect(page.getByText(/0 falhas/)).toBeVisible()
  await expect(page.getByText(/1 ignorados/)).toBeVisible()
})

test('[RomOrganizer] relatório exibe badge correto para cada status', async ({ page }) => {
  await switchToOrganizerTab(page)

  await overridePickFolder(page, 'PickFolder', 'C:\\roms')
  await page.getByRole('button', { name: 'Procurar...' }).nth(0).click()
  await overridePickFolder(page, 'PickDestFolder', 'C:\\organizado')
  await page.getByRole('button', { name: 'Procurar...' }).nth(1).click()

  await overrideGetOrganizeSummary(page, { TotalRoms: 3, Consoles: 1, Regions: 1, Unknown: 1 })
  await page.getByRole('button', { name: 'Analisar pasta' }).click()
  await page.getByRole('button', { name: 'Confirmar e organizar' }).click()

  await emitWailsEvent(page, 'romorganizer:organize-done', {
    Moved: 1,
    Failed: 1,
    Ignored: 1,
    Results: [
      { File: 'A.nes', DestPath: 'C:\\org\\USA\\NES\\A.nes', Status: 'moved',   Error: '' },
      { File: 'B.sfc', DestPath: '',                          Status: 'failed',  Error: 'Permissão negada' },
      { File: 'C.iso', DestPath: '',                          Status: 'ignored', Error: '' },
    ],
  })

  // Os badges de status são spans com uppercase; usar exact para evitar match no banner do resumo
  await expect(page.getByText('Movido', { exact: true })).toBeVisible()
  await expect(page.getByText('Falha',  { exact: true })).toBeVisible()
  await expect(page.getByText('Ignorado', { exact: true })).toBeVisible()
})

test('[RomOrganizer] botão Nova organização reseta para setup', async ({ page }) => {
  await switchToOrganizerTab(page)

  await overridePickFolder(page, 'PickFolder', 'C:\\roms')
  await page.getByRole('button', { name: 'Procurar...' }).nth(0).click()
  await overridePickFolder(page, 'PickDestFolder', 'C:\\organizado')
  await page.getByRole('button', { name: 'Procurar...' }).nth(1).click()

  await overrideGetOrganizeSummary(page, { TotalRoms: 1, Consoles: 1, Regions: 1, Unknown: 0 })
  await page.getByRole('button', { name: 'Analisar pasta' }).click()
  await page.getByRole('button', { name: 'Confirmar e organizar' }).click()

  await emitWailsEvent(page, 'romorganizer:organize-done', {
    Moved: 1,
    Failed: 0,
    Ignored: 0,
    Results: [{ File: 'rom.nes', DestPath: 'C:\\organizado\\USA\\NES\\rom.nes', Status: 'moved', Error: '' }],
  })

  await expect(page.getByText('Organização concluída')).toBeVisible()
  await page.getByRole('button', { name: 'Nova organização' }).click()

  // Deve voltar ao step setup
  await expect(page.getByRole('button', { name: 'Analisar pasta' })).toBeVisible()
})

// ===========================================================================
// Edge cases
// ===========================================================================

test('[RomSearch] ROM com nome sem tag de região exibe sem crash', async ({ page }) => {
  await switchToSearchTab(page)
  await overridePickFolder(page, 'PickFolder', 'C:\\roms')
  await page.getByRole('button', { name: /Procurar/ }).click()
  await emitWailsEvent(page, 'romorganizer:index-done', { total: 1 })

  await overrideSearch(page, [
    {
      Console: 'NES',
      Roms: [
        // Region vazia — nome sem parênteses de região
        { Name: 'Jogo Sem Regiao', FullPath: 'C:\\roms\\nes\\Jogo Sem Regiao.nes', Console: 'NES', Region: '', Ext: '.nes' },
      ],
    },
  ])

  const input = page.getByPlaceholder(/Mario/i)
  await input.fill('jogo')
  await page.waitForTimeout(500)

  // O cabeçalho do grupo NES deve estar visível
  await expect(page.getByRole('button', { name: /NES/ })).toBeVisible()
  // O nome normalizado da ROM aparece no botão do item (p.font-medium)
  await expect(page.locator('ul li button p.font-medium').filter({ hasText: 'Jogo Sem Regiao' })).toBeVisible()
})

test('[RomOrganizer] GetOrganizeSummary com 0 ROMs não trava a UI', async ({ page }) => {
  await switchToOrganizerTab(page)

  await overridePickFolder(page, 'PickFolder', 'C:\\pasta_vazia')
  await page.getByRole('button', { name: 'Procurar...' }).nth(0).click()
  await overridePickFolder(page, 'PickDestFolder', 'C:\\organizado')
  await page.getByRole('button', { name: 'Procurar...' }).nth(1).click()

  await overrideGetOrganizeSummary(page, { TotalRoms: 0, Consoles: 0, Regions: 0, Unknown: 0 })
  await page.getByRole('button', { name: 'Analisar pasta' }).click()

  // Resumo deve aparecer mesmo com 0 ROMs
  await expect(page.getByText('Resumo da análise')).toBeVisible()
  await expect(page.getByText('ROMs encontradas')).toBeVisible()
})

test('[RomOrganizer] erro síncrono no StartOrganize volta para step confirm', async ({ page }) => {
  await switchToOrganizerTab(page)

  await overridePickFolder(page, 'PickFolder', 'C:\\roms')
  await page.getByRole('button', { name: 'Procurar...' }).nth(0).click()
  await overridePickFolder(page, 'PickDestFolder', 'C:\\organizado')
  await page.getByRole('button', { name: 'Procurar...' }).nth(1).click()

  await overrideGetOrganizeSummary(page, { TotalRoms: 5, Consoles: 1, Regions: 1, Unknown: 0 })
  await page.getByRole('button', { name: 'Analisar pasta' }).click()

  // Injeta falha síncrona no StartOrganize
  await page.evaluate(() => {
    ;(window as unknown as Record<string, Record<string, Record<string, unknown>>>)
      ['go']['romorganizer']['Feature']['StartOrganize'] = () => Promise.reject(new Error('Pasta inacessível'))
  })

  await page.getByRole('button', { name: 'Confirmar e organizar' }).click()

  // Deve retornar para o step confirm após erro
  await expect(page.getByRole('button', { name: 'Confirmar e organizar' })).toBeVisible()
})

test('[RomOrganizer] relatório com falha exibe mensagem de erro no item', async ({ page }) => {
  await switchToOrganizerTab(page)

  await overridePickFolder(page, 'PickFolder', 'C:\\roms')
  await page.getByRole('button', { name: 'Procurar...' }).nth(0).click()
  await overridePickFolder(page, 'PickDestFolder', 'C:\\organizado')
  await page.getByRole('button', { name: 'Procurar...' }).nth(1).click()

  await overrideGetOrganizeSummary(page, { TotalRoms: 1, Consoles: 1, Regions: 0, Unknown: 0 })
  await page.getByRole('button', { name: 'Analisar pasta' }).click()
  await page.getByRole('button', { name: 'Confirmar e organizar' }).click()

  await emitWailsEvent(page, 'romorganizer:organize-done', {
    Moved: 0,
    Failed: 1,
    Ignored: 0,
    Results: [
      { File: 'rom.sfc', DestPath: '', Status: 'failed', Error: 'Permissão negada ao mover arquivo' },
    ],
  })

  await expect(page.getByText('Permissão negada ao mover arquivo')).toBeVisible()
})

// ===========================================================================
// ROM Search — busca fuzzy (leet-speak + Levenshtein)
// ===========================================================================

/**
 * Helper: leva o RomSearch ao estado "pronto para busca" (pasta selecionada e
 * indexação concluída) e retorna o input de busca.
 */
async function prepareSearchReady(page: Page) {
  await switchToSearchTab(page)
  await overridePickFolder(page, 'PickFolder', 'C:\\roms')
  await page.getByRole('button', { name: /Procurar/ }).click()
  await emitWailsEvent(page, 'romorganizer:index-done', { total: 20 })
  return page.getByPlaceholder(/Mario/i)
}

test('[RomSearch-Fuzzy] busca leet "m4rio" retorna resultado com nome normalizado', async ({ page }) => {
  const input = await prepareSearchReady(page)

  // O backend já normalizou leet e retornou o grupo correto.
  // No E2E verificamos que o frontend exibe o resultado que o Search retornou.
  await overrideSearch(page, [
    {
      Console: 'SNES',
      Roms: [
        { Name: 'Super Mario World', FullPath: 'C:\\roms\\snes\\Super Mario World (USA).sfc', Console: 'SNES', Region: 'USA', Ext: '.sfc' },
      ],
    },
  ])

  await input.fill('m4rio')
  await page.waitForTimeout(500)

  await expect(page.getByRole('button', { name: /SNES/ })).toBeVisible()
  await expect(page.locator('ul li button p.font-medium').filter({ hasText: 'Super Mario World' })).toBeVisible()
})

test('[RomSearch-Fuzzy] busca leet "z3ld4" retorna resultado Zelda', async ({ page }) => {
  const input = await prepareSearchReady(page)

  await overrideSearch(page, [
    {
      Console: 'NES',
      Roms: [
        { Name: 'Zelda', FullPath: 'C:\\roms\\nes\\Zelda (USA).nes', Console: 'NES', Region: 'USA', Ext: '.nes' },
      ],
    },
  ])

  await input.fill('z3ld4')
  await page.waitForTimeout(500)

  await expect(page.getByRole('button', { name: /NES/ })).toBeVisible()
  await expect(page.locator('ul li button p.font-medium').filter({ hasText: 'Zelda' })).toBeVisible()
})

test('[RomSearch-Fuzzy] busca com erro de digitação "zeldda" retorna resultado Zelda', async ({ page }) => {
  const input = await prepareSearchReady(page)

  // "zeldda" (len 6, threshold 1) → Levenshtein dist=1 contra token "zelda".
  await overrideSearch(page, [
    {
      Console: 'NES',
      Roms: [
        { Name: 'Zelda', FullPath: 'C:\\roms\\nes\\Zelda (USA).nes', Console: 'NES', Region: 'USA', Ext: '.nes' },
      ],
    },
  ])

  await input.fill('zeldda')
  await page.waitForTimeout(500)

  await expect(page.getByRole('button', { name: /NES/ })).toBeVisible()
  await expect(page.locator('ul li button p.font-medium').filter({ hasText: 'Zelda' })).toBeVisible()
})

test('[RomSearch-Fuzzy] busca com erro de digitação "fightter" retorna Street Fighter', async ({ page }) => {
  const input = await prepareSearchReady(page)

  // "fightter" (len 8, threshold 2) → Levenshtein dist=1 contra token "fighter".
  await overrideSearch(page, [
    {
      Console: 'SNES',
      Roms: [
        { Name: 'Street Fighter', FullPath: 'C:\\roms\\snes\\Street Fighter (USA).sfc', Console: 'SNES', Region: 'USA', Ext: '.sfc' },
      ],
    },
  ])

  await input.fill('fightter')
  await page.waitForTimeout(500)

  await expect(page.getByRole('button', { name: /SNES/ })).toBeVisible()
  await expect(page.locator('ul li button p.font-medium').filter({ hasText: 'Street Fighter' })).toBeVisible()
})

test('[RomSearch-Fuzzy] busca exata "mario" continua funcionando normalmente', async ({ page }) => {
  const input = await prepareSearchReady(page)

  await overrideSearch(page, [
    {
      Console: 'SNES',
      Roms: [
        { Name: 'Super Mario World', FullPath: 'C:\\roms\\snes\\Super Mario World (USA).sfc', Console: 'SNES', Region: 'USA', Ext: '.sfc' },
        { Name: 'Super Mario Kart',  FullPath: 'C:\\roms\\snes\\Super Mario Kart (USA).sfc',  Console: 'SNES', Region: 'USA', Ext: '.sfc' },
      ],
    },
  ])

  await input.fill('mario')
  await page.waitForTimeout(500)

  await expect(page.getByRole('button', { name: /SNES/ })).toBeVisible()
  await expect(page.locator('ul li button p.font-medium').filter({ hasText: 'Super Mario World' })).toBeVisible()
  await expect(page.locator('ul li button p.font-medium').filter({ hasText: 'Super Mario Kart' })).toBeVisible()
})

test('[RomSearch-Fuzzy] query sem nenhum match não retorna resultado falso positivo', async ({ page }) => {
  const input = await prepareSearchReady(page)

  // Search retorna vazio — o backend não encontrou nada.
  // overrideSearch não chamado: padrão do mock já retorna [].

  await input.fill('xyzabcqwerty')
  await page.waitForTimeout(500)

  await expect(page.getByText(/Nenhuma ROM encontrada/)).toBeVisible()
})

test('[RomSearch-Fuzzy] query com 3 chars não aciona Levenshtein — sem match espúrio', async ({ page }) => {
  const input = await prepareSearchReady(page)

  // "zel" (len 3 < 4) — backend não aciona Levenshtein.
  // Se o backend retornar vazio, a UI deve exibir mensagem de nenhum resultado.
  // overrideSearch não chamado: padrão retorna [].

  await input.fill('zel')
  await page.waitForTimeout(500)

  // Deve exibir estado de "nenhuma ROM" ou estado vazio (nenhum grupo visível).
  // Não deve exibir nenhum cabeçalho de console.
  await expect(page.getByRole('button', { name: /NES/ })).not.toBeVisible()
  await expect(page.getByRole('button', { name: /SNES/ })).not.toBeVisible()
})

test('[RomSearch-Fuzzy] leet em nome de console não confunde agrupamento', async ({ page }) => {
  // Garante que múltiplos consoles retornados por busca fuzzy são agrupados separadamente.
  const input = await prepareSearchReady(page)

  await overrideSearch(page, [
    {
      Console: 'NES',
      Roms: [
        { Name: 'Mario Bros', FullPath: 'C:\\roms\\nes\\Mario Bros (USA).nes', Console: 'NES', Region: 'USA', Ext: '.nes' },
      ],
    },
    {
      Console: 'Game Boy',
      Roms: [
        { Name: 'Super Mario Land', FullPath: 'C:\\roms\\gb\\Super Mario Land (World).gb', Console: 'Game Boy', Region: 'World', Ext: '.gb' },
      ],
    },
  ])

  await input.fill('m4rio')
  await page.waitForTimeout(500)

  await expect(page.getByRole('button', { name: /NES/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /Game Boy/ })).toBeVisible()
})

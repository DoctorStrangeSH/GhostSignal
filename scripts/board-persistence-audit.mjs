import { chromium } from 'playwright';

async function waitForNarrativeQueueToSettle(page, { quietMs = 500, timeoutMs = 10000 } = {}) {
  const started = Date.now();
  let quietSince = null;
  const modal = page.locator('#universal-modal');

  while (Date.now() - started < timeoutMs) {
    const state = await page.evaluate(() => ({
      visible: Boolean(document.querySelector('#universal-modal')?.classList.contains('show')),
      backdrops: document.querySelectorAll('.modal-backdrop').length,
      pending: window.app?.eventController?.pendingModalData?.length ?? 0,
      showing: window.app?.eventController?.modalIsShowing ?? false,
      hiding: window.app?.eventController?.modalIsHiding ?? false
    }));

    if (state.visible) {
      quietSince = null;
      const dismiss = modal.locator('#modal-footer [data-bs-dismiss="modal"], .modal-header .btn-close').first();
      await dismiss.waitFor({ state: 'visible', timeout: 2000 });
      await dismiss.click();
      await page.waitForTimeout(400);
      continue;
    }

    if (state.backdrops || state.pending || state.showing || state.hiding) {
      quietSince = null;
      await page.waitForTimeout(120);
      continue;
    }

    quietSince ??= Date.now();
    if (Date.now() - quietSince >= quietMs) return;
    await page.waitForTimeout(120);
  }

  throw new Error('Narrative modal queue did not settle: ' + JSON.stringify(await page.evaluate(() => ({
    modal: document.querySelector('#universal-modal')?.className,
    backdrops: document.querySelectorAll('.modal-backdrop').length,
    pending: window.app?.eventController?.pendingModalData?.length ?? null,
    showing: window.app?.eventController?.modalIsShowing ?? null,
    hiding: window.app?.eventController?.modalIsHiding ?? null
  }))));
}

const browser = await chromium.launch({ headless: true });
const viewports = [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'desktop', width: 1440, height: 900 }
];

try {
  for (const viewport of viewports) {
    const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } });
    await context.addInitScript(() => {
      // The board audit targets save/restore, not the first-run onboarding flow.
      localStorage.setItem('detective_archive_tutorial_completed', 'true');
      // Clear only on the first document of this isolated browser context.
      // sessionStorage survives reloads, so the save under test remains intact.
      if (sessionStorage.getItem('__ghost_board_audit_cleaned') === '1') return;
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith('detective_archive_')) localStorage.removeItem(key);
      }
      sessionStorage.setItem('__ghost_board_audit_cleaned', '1');
    });
    const page = await context.newPage();
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));

    await page.goto('http://127.0.0.1:4173', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.app?.inventory && window.app?.investigationBoard &&
      window.app?.saveController && window.app?.caseController, null, { timeout: 20000 });
    await page.locator('#loading-screen').waitFor({ state: 'detached', timeout: 20000 });

    const started = await page.evaluate(() => window.app.loadCase('case-001'));
    if (!started) throw new Error(viewport.name + ': could not start case-001');

    const placed = await page.evaluate(() => {
      const app = window.app;
      if (!app.inventory.addItem('guest_book')) throw new Error('could not acquire guest_book');
      const slotId = 'slot-1';
      if (!app.investigationBoard.placeEvidence('guest_book', slotId)) {
        throw new Error('could not place guest_book on the investigation board');
      }
      const hypothesisId = app.investigationBoard.addHypothesis('Запись в журнале могла быть изменена после полуночи');
      if (!hypothesisId) throw new Error('could not create a hypothesis');
      if (!app.investigationBoard.linkHypothesis(hypothesisId, 'evidence', 'guest_book', 'for')) {
        throw new Error('could not link the clue to the hypothesis');
      }
      const alternativeId = app.investigationBoard.createAlternativeHypothesis(
        hypothesisId, 'Запись могла быть изменена до исчезновения'
      );
      if (!alternativeId) throw new Error('could not create an alternative hypothesis');
      if (!app.investigationBoard.reviseHypothesis(
        hypothesisId, 'Журнал могли изменить после полуночи перед исчезновением'
      )) throw new Error('could not revise the original hypothesis');
      const alibiId = app.investigationBoard.addAlibiClaim({
        subject: 'Томас',
        location: 'Отель «Гранд»',
        startMinute: 600,
        endMinute: 630,
        kind: 'evidence',
        sourceId: 'guest_book',
        precision: 'approximate',
        uncertaintyMinutes: 10
      }, { evidenceIds: ['guest_book'] });
      if (!alibiId) throw new Error('could not create a sourced alibi claim');

      const rumorClaim = app.npcMemoryService.recordClaim('porter', {
        id: 'acceptance-rumor-origin',
        topic: 'blackwood_departure',
        value: 'Мэри видела, как Блэквуд покинул отель',
        summary: 'Мэри якобы видела уход Блэквуда',
        sourceName: 'Фрэнк, портье',
        directObservation: false,
        referencesRumorIds: ['acceptance-rumor-001']
      });
      if (!rumorClaim.added) throw new Error('could not record the rumor-origin witness statement');
      const witnessClaim = app.npcMemoryService.recordClaim('bartender', {
        id: 'acceptance-independent-witness',
        topic: 'blackwood_departure',
        value: 'В два часа ночи чёрный ход был закрыт',
        summary: 'Владелец бара проверил чёрный ход около двух часов',
        sourceName: 'Джо, владелец бара',
        directObservation: true
      });
      if (!witnessClaim.added) throw new Error('could not record the independent witness statement');
      const crossRumorWitness = app.npcMemoryService.recordClaim('neighbor', {
        id: 'acceptance-cross-rumor-witness',
        topic: 'blackwood-departure-independent-detail',
        value: 'neighbor-personally-saw-a-lantern-lit-in-the-east-wing',
        summary: 'Сосед лично видел свет в восточном крыле',
        sourceName: 'Сосед',
        directObservation: true,
        referencesRumorIds: ['acceptance-rumor-001']
      });
      if (!crossRumorWitness.added) throw new Error('could not record the cross-rumor firsthand statement');
      const secondRumorOrigin = app.npcMemoryService.recordClaim('journalist', {
        id: 'acceptance-second-rumor-origin',
        topic: 'blackwood-second-rumor',
        value: 'journalist-repeats-a-report-about-a-carriage',
        summary: 'Журналист пересказывает сообщение о карете',
        sourceName: 'Журналист',
        directObservation: false,
        referencesRumorIds: ['acceptance-rumor-002']
      });
      if (!secondRumorOrigin.added) throw new Error('could not record the second rumor origin');
      if (!app.investigationBoard.linkHypothesis(hypothesisId, 'statement', 'acceptance-rumor-origin', 'pending') ||
          !app.investigationBoard.linkHypothesis(hypothesisId, 'statement', 'acceptance-second-rumor-origin', 'pending')) {
        throw new Error('could not link rumor-origin statements to the hypothesis');
      }
      app.boardUI.render();
      if (!app.boardUI.container.querySelector('.inquiry-start[data-rumor="acceptance-rumor-001"]')) {
        throw new Error('source inquiry action was not rendered for the linked rumor');
      }
      if (!app._quickSave()) throw new Error('quickSave returned false');
      return { hypothesisId, alternativeId, alibiId, boardData: app.progress.boardData, inventoryData: app.progress.inventoryData };
    });
    if (placed.boardData.slots.find(slot => slot.id === 'slot-1')?.evidenceId !== 'guest_book') {
      throw new Error(viewport.name + ': clue was not included in the saved slot');
    }
    if (placed.inventoryData.evidence.includes('guest_book')) {
      throw new Error(viewport.name + ': placed clue remains in the saved available inventory pool');
    }

    // case_start and the starting-location intro are separate queued narrative
    // messages. Drain both before clicking the board underneath the shared modal.
    await waitForNarrativeQueueToSettle(page);
    await page.locator('.sidebar-tab[data-tab="tab-board"]').click();
    await page.locator('#board-area .board-slot[data-slot-id="slot-1"] .slot-evidence-name')
      .filter({ hasText: 'Журнал регистрации' }).waitFor({ state: 'visible' });

    await page.locator('#board-area .inquiry-start[data-rumor="acceptance-rumor-001"]').click();
    const inquiryForm = page.locator('#board-area .inquiry-lead-form').first();
    const eligibleSources = await inquiryForm.locator('select option').evaluateAll(options =>
      options.map(option => ({ value: option.value, label: option.textContent })));
    if (!eligibleSources.some(option => option.value === 'statement:acceptance-independent-witness') ||
        eligibleSources.some(option => option.value === 'statement:acceptance-cross-rumor-witness') ||
        eligibleSources.some(option => option.value === 'statement:acceptance-rumor-origin')) {
      throw new Error(viewport.name + ': first rumor inquiry offered a dependent witness or hid an independent firsthand witness');
    }
    await page.locator('#board-area .inquiry-start[data-rumor="acceptance-rumor-002"]').click();
    const secondInquiryForm = page.locator('#board-area .inquiry-lead-form').nth(1);
    const secondEligibleSources = await secondInquiryForm.locator('select option').evaluateAll(options =>
      options.map(option => option.value));
    if (!secondEligibleSources.includes('statement:acceptance-cross-rumor-witness') ||
        secondEligibleSources.includes('statement:acceptance-second-rumor-origin')) {
      throw new Error(viewport.name + ': source options were not scoped to the second rumor chain');
    }
    await inquiryForm.locator('select').selectOption('statement:acceptance-independent-witness');
    await inquiryForm.locator('input').fill('Сопоставить время наблюдения Джо с журналом отеля');
    await inquiryForm.locator('button[type="submit"]').click();
    const closeInquiryForm = page.locator('#board-area .inquiry-close-form').first();
    await closeInquiryForm.locator('input').fill('Сведения портье пока не подтверждены независимым источником');
    await closeInquiryForm.locator('button[type="submit"]').click();

    const expected = await page.evaluate(() => ({
      hypothesisId: window.app.investigationBoard.hypotheses[0]?.id,
      alternativeId: window.app.investigationBoard.hypotheses[1]?.id,
      alibiId: window.app.investigationBoard.alibiClaims[0]?.id,
      inquiryId: window.app.investigationBoard.sourceInquiries[0]?.id,
      boardData: window.app.investigationBoard.toJSON()
    }));
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.app?.investigationBoard && window.app?.inventory &&
      window.app?.progress?.activeCase === 'case-001', null, { timeout: 20000 });
    await page.locator('#loading-screen').waitFor({ state: 'detached', timeout: 20000 });
    // Reload restores the save on the main menu; explicitly resume before opening the board.
    await page.locator('#btn-continue:not(.hidden)').click();
    await page.locator('#screen-case-active.active').waitFor();
    await waitForNarrativeQueueToSettle(page);
    await page.locator('.sidebar-tab[data-tab="tab-board"]').click();

    const restored = await page.evaluate(expected => {
      const app = window.app;
      const slot = app.investigationBoard.slots.find(item => item.id === 'slot-1');
      const hypothesis = app.investigationBoard.hypotheses.find(item => item.id === expected.hypothesisId);
      const alternative = app.investigationBoard.hypotheses.find(item => item.id === expected.alternativeId);
      const inquiry = app.investigationBoard.sourceInquiries.find(item => item.id === expected.inquiryId);
      const pool = app.boardUI?.container?.querySelector('[data-evidence-id="guest_book"]');
      return {
        activeCase: app.progress.activeCase,
        slotEvidence: slot?.evidenceId || null,
        evidenceOnBoard: app.investigationBoard.evidenceOnBoard,
        inventoryOwnsClue: app.inventory.hasItem('guest_book'),
        clueInAvailableInventory: app.inventory.evidence.includes('guest_book'),
        clueInRenderedPool: Boolean(pool),
        hypothesisId: hypothesis?.id || null,
        hypothesisTitle: hypothesis?.title || null,
        hypothesisHistory: hypothesis?.history || [],
        hypothesisLink: hypothesis?.links?.find(link => link.sourceId === 'guest_book') || null,
        alternativeId: alternative?.id || null,
        alternativeGroupId: alternative?.alternativeGroupId || null,
        alternativeHistory: alternative?.history || [],
        inquiry: inquiry ? JSON.parse(JSON.stringify(inquiry)) : null,
        rumorOrigin: app.npcMemoryService.getStatementById('acceptance-rumor-origin'),
        independentWitness: app.npcMemoryService.getStatementById('acceptance-independent-witness'),
        crossRumorWitness: app.npcMemoryService.getStatementById('acceptance-cross-rumor-witness'),
        secondRumorOrigin: app.npcMemoryService.getStatementById('acceptance-second-rumor-origin'),
        alibi: app.investigationBoard.alibiClaims.find(claim => claim.id === expected.alibiId) || null,
        boardSnapshot: app.investigationBoard.toJSON()
      };
    }, expected);

    if (restored.activeCase !== 'case-001') throw new Error(viewport.name + ': active case was not restored');
    if (restored.slotEvidence !== 'guest_book') throw new Error(viewport.name + ': clue was lost from the board after reload');
    if (!restored.evidenceOnBoard.includes('guest_book')) throw new Error(viewport.name + ': evidenceOnBoard was not restored');
    if (!restored.inventoryOwnsClue) throw new Error(viewport.name + ': player no longer owns the placed clue');
    if (restored.clueInAvailableInventory || restored.clueInRenderedPool) {
      throw new Error(viewport.name + ': placed clue is incorrectly available for duplicate placement');
    }
    if (restored.hypothesisId !== expected.hypothesisId ||
        restored.hypothesisLink?.sourceId !== 'guest_book' ||
        restored.hypothesisLink?.stance !== 'for') {
      throw new Error(viewport.name + ': hypothesis or its evidence link was not restored');
    }
    if (restored.hypothesisTitle !== 'Журнал могли изменить после полуночи перед исчезновением' ||
        !restored.hypothesisHistory.some(item => item.action === 'revised')) {
      throw new Error(viewport.name + ': revised hypothesis title/history was not restored');
    }
    if (restored.alternativeId !== expected.alternativeId ||
        restored.alternativeGroupId !== expected.hypothesisId ||
        !restored.alternativeHistory.some(item => item.action === 'alternative_created')) {
      throw new Error(viewport.name + ': alternative hypothesis group/history was not restored');
    }
    if (restored.alibi?.id !== expected.alibiId ||
        restored.alibi?.sourceId !== 'guest_book' ||
        restored.alibi?.precision !== 'approximate' ||
        restored.alibi?.uncertaintyMinutes !== 10) {
      throw new Error(viewport.name + ': sourced alibi claim was not restored');
    }
    if (restored.inquiry?.id !== expected.inquiryId ||
        restored.inquiry?.status !== 'closed' ||
        restored.inquiry?.leads?.[0]?.sourceId !== 'acceptance-independent-witness' ||
        restored.inquiry?.leads?.[0]?.npcId !== 'bartender' ||
        restored.inquiry?.leads?.[0]?.directObservation !== true ||
        !restored.inquiry?.originSources?.some(source => source.npcId === 'porter') ||
        restored.inquiry?.conclusion !== 'Сведения портье пока не подтверждены независимым источником') {
      throw new Error(viewport.name + ': source inquiry, its lead or detective conclusion was not restored');
    }
    if (restored.rumorOrigin?.directObservation !== false ||
        !restored.rumorOrigin?.referencesRumorIds?.includes('acceptance-rumor-001') ||
        restored.independentWitness?.directObservation !== true ||
        restored.crossRumorWitness?.directObservation !== true ||
        !restored.crossRumorWitness?.referencesRumorIds?.includes('acceptance-rumor-001') ||
        !restored.secondRumorOrigin?.referencesRumorIds?.includes('acceptance-rumor-002')) {
      throw new Error(viewport.name + ': witness provenance was not restored accurately');
    }

    const removed = await page.evaluate(() => {
      const app = window.app;
      const result = app.investigationBoard.removeEvidence('slot-1');
      if (result !== 'guest_book') throw new Error('could not remove clue from restored board');
      if (!app.inventory.evidence.includes('guest_book')) {
        throw new Error('removed clue was not returned to the available evidence pool');
      }
      if (!app._quickSave()) throw new Error('could not save after removing clue');
      return true;
    });
    if (!removed) throw new Error(viewport.name + ': remove/recovery step failed');

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.app?.investigationBoard && window.app?.inventory &&
      window.app?.progress?.activeCase === 'case-001', null, { timeout: 20000 });
    await page.locator('#loading-screen').waitFor({ state: 'detached', timeout: 20000 });
    const removalRestored = await page.evaluate(() => ({
      slotEvidence: window.app.investigationBoard.slots.find(slot => slot.id === 'slot-1')?.evidenceId || null,
      available: window.app.inventory.evidence.includes('guest_book')
    }));
    if (removalRestored.slotEvidence || !removalRestored.available) {
      throw new Error(viewport.name + ': removed clue state did not survive a second reload');
    }

    // Switching investigations must not carry clues, hypotheses or alibis
    // from the previous case into the new case.
    const switched = await page.evaluate(() => {
      const app = window.app;
      if (!app.loadCase('case-002')) throw new Error('could not start case-002');
      return {
        caseId: app.investigationBoard.caseId,
        activeCase: app.progress.activeCase,
        placedEvidence: app.investigationBoard.evidenceOnBoard,
        hypotheses: app.investigationBoard.hypotheses,
        alibis: app.investigationBoard.alibiClaims,
        oldClueOwned: app.inventory.hasItem('guest_book')
      };
    });
    if (switched.caseId !== 'case-002' || switched.activeCase !== 'case-002' ||
        switched.placedEvidence.length || switched.hypotheses.length ||
        switched.alibis.length || switched.oldClueOwned) {
      throw new Error(viewport.name + ': previous investigation state leaked into case-002');
    }
    if (!await page.evaluate(() => window.app._quickSave())) {
      throw new Error(viewport.name + ': could not save case-002 after switching');
    }
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.app?.investigationBoard &&
      window.app?.progress?.activeCase === 'case-002', null, { timeout: 20000 });
    await page.locator('#loading-screen').waitFor({ state: 'detached', timeout: 20000 });
    const caseTwoRestored = await page.evaluate(() => ({
      caseId: window.app.investigationBoard.caseId,
      placedEvidence: window.app.investigationBoard.evidenceOnBoard,
      hypotheses: window.app.investigationBoard.hypotheses
    }));
    if (caseTwoRestored.caseId !== 'case-002' ||
        caseTwoRestored.placedEvidence.length || caseTwoRestored.hypotheses.length) {
      throw new Error(viewport.name + ': case-002 reload restored data from case-001');
    }

    if (pageErrors.length) throw new Error(viewport.name + ': browser errors: ' + pageErrors.join(' | '));
    console.log(JSON.stringify({
      viewport: viewport.name,
      status: 'PASS',
      clueRestoredAfterReload: true,
      hypothesisLinkRestored: true,
      clueReturnedAfterRemovalAndReload: true
    }));
    await context.close();
  }
} finally {
  await browser.close();
}

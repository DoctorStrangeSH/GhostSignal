import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const url = process.env.GHOST_SIGNAL_URL || 'http://127.0.0.1:4173';
const output = process.env.GHOST_SIGNAL_SCREENSHOTS || 'artifacts/investigation-desk';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true });
async function dismissNarrative(page) {
    for (let attempt = 0, quiet = 0; attempt < 80; attempt++) {
        const close = page.locator('#universal-modal.show .btn-close');
        const hangup = page.locator('#call-modal:not(.hidden) #btn-hangup');
        if (await close.isVisible()) { await close.click(); quiet = 0; }
        else if (await hangup.isVisible()) { await hangup.click(); quiet = 0; }
        else if (++quiet >= 15) return;
        await page.waitForTimeout(140);
    }
    throw new Error('The authored intro did not settle');
}
try {
    for (const [width, height] of [[320,480], [390,844], [768,432], [1024,768], [1920,1080]]) {
        const name = `${width}x${height}`;
        const narrow = width <= 900;
        const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', hasTouch: width < 500 });
        try {
            if (process.env.GS_BOOTSTRAP_DIR) {
                for (const [file, type] of [['bootstrap.min.css','text/css'], ['bootstrap.bundle.min.js','application/javascript']]) {
                    await context.route(new RegExp('/bootstrap@5[.]3[.]2/dist/.+/' + file.replaceAll('.', '[.]') + '$'), route =>
                        route.fulfill({ path: join(process.env.GS_BOOTSTRAP_DIR, file), contentType: type }));
                }
                await context.route(url => ['fonts.googleapis.com', 'fonts.gstatic.com', 'www.gstatic.com'].includes(url.hostname), route => route.abort());
            }
            // First-run onboarding is independent of the investigation scenarios below.
            await context.addInitScript(() => localStorage.setItem('detective_archive_tutorial_completed', 'true'));
            const page = await context.newPage();
            page.setDefaultTimeout(7500);
            const errors = [];
            page.on('pageerror', err => errors.push(err.message));
            await page.goto(url, { waitUntil: 'domcontentloaded' });
            await page.locator('#loading-screen').waitFor({ state: 'detached' });
            await page.locator('#btn-open-cases').click();
            await page.locator('.case-btn[data-case-id=case-001]').click();
            await page.locator('#universal-modal.show .btn-close').waitFor();
            await dismissNarrative(page);
            const scene = page.locator('#case-scene');
            const notebook = page.locator('.sidebar-content');
            const sceneTab = page.locator('#btn-case-scene');
            const boardTab = page.locator('[data-tab=tab-board]');
            const notesTab = page.locator('[data-tab=tab-notes]');
            const assertFits = async () => {
                const controls = await page.locator('.sidebar-tab:visible').evaluateAll(nodes => nodes.map(n => {
                    const { x, right, height } = n.getBoundingClientRect();
                    return { x, right, height, content: n.scrollWidth, width: n.clientWidth };
                }));
                assert.ok(controls.every(x => x.x >= 0 && x.right <= width + 1 && x.height >= 44 && x.content <= x.width + 1), name + ' tabs clipped: ' + JSON.stringify(controls));
                assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, name + ' document overflow');
            };
            assert.equal(await scene.isVisible(), true);
            assert.equal(await notebook.isVisible(), !narrow);
            assert.equal(await sceneTab.isVisible(), narrow);
            await assertFits();
            await page.screenshot({path:join(output,`${name}-scene.png`)});
            await boardTab.focus();
            await page.keyboard.press('Enter');
            await page.locator('#tab-board.active .board-canvas').waitFor();
            assert.equal(await boardTab.getAttribute('aria-pressed'), 'true');
            assert.equal(await scene.isVisible(), !narrow);
            await assertFits();
            await page.screenshot({path:join(output,`${name}-board.png`)});
            const guide = page.locator('#board-next-lead');
            await guide.waitFor();
            assert.equal(await guide.locator('p').isVisible(), false, name + ' revealed an unsolicited lead');
            if (width === 390 || width === 1920) {
                await guide.locator('summary').click();
                await guide.getByText(/Осмотрите предметы/).waitFor();
                const settings = page.locator('#toggle-investigation-leads');
                await page.locator('#btn-board-options').click();
                await settings.waitFor();
                assert.equal(await settings.isChecked(), true);
                await settings.uncheck();
                await page.locator('#universal-modal.show .btn-close').click();
                await page.locator('#universal-modal').waitFor({ state: 'hidden' });
                assert.equal(await guide.count(), 0, name + ' lead shown with setting off');
                assert.equal(await page.locator('[data-tool=checklist]').count(), 0, name + ' checklist shown with setting off');
            }
            if (narrow) {
                await sceneTab.click();
                assert.equal(await sceneTab.getAttribute('aria-pressed'), 'true');
                assert.equal(await boardTab.getAttribute('aria-pressed'), 'false');
                assert.equal(await scene.isVisible(), true);
                assert.equal(await notebook.isVisible(), false);
            }
            await notesTab.click();
            await page.getByText('Записная книжка', { exact: true }).waitFor();
            await page.locator('[data-view=fragments]').click();
            assert.equal(await page.locator('#notes-fragments-view').isVisible(), true);
            await page.locator('#btn-map').click();
            await page.locator('#screen-map.active .btn-back').click();
            assert.equal(await scene.isVisible(), true);
            assert.equal(await notebook.isVisible(), !narrow);
            await page.locator('#btn-map').click();
            await page.locator('[data-location=hotel_grand].map-marker').click();
            await page.locator('.scene-location-hotel_grand').waitFor();
            await dismissNarrative(page);
            await page.screenshot({path:join(output,`${name}-hotel.png`)});
            const clue = page.getByRole('button', { name: /Журнал регистрации/ });
            await clue.focus();
            await page.keyboard.press('Enter');
            await page.locator('#universal-modal.show #modal-title').getByText(/Журнал регистрации/).waitFor();
            await page.waitForFunction(() => window.app.inventory.hasItem('guest_book'));
            await dismissNarrative(page);
            // The collected clue can move from place to board to a working version without a drag.
            await boardTab.click();
            const clueCard = page.locator('.evidence-pool-item[data-evidence-id=guest_book]');
            await clueCard.focus();
            await page.keyboard.press('Enter');
            assert.equal(await clueCard.getAttribute('aria-pressed'), 'true');
            await page.locator('#board-quick-slot').selectOption('slot-1');
            await page.locator('#board-quick-place').click();
            await page.locator('#slot-1.slot-filled').getByText(/Журнал регистрации/).waitFor();
            assert.equal(await clueCard.count(), 0, name + ' clue stayed available after placement');
            assert.equal(await page.locator('#board-quick-placement').isVisible(), false);
            await page.locator('#board-create-version').click();
            const title = 'Запись в журнале могли изменить';
            await page.locator('#hypothesis-new-text').fill(title);
            await page.locator('#hypothesis-create-form button').click();
            const version = page.locator('#board-link-version');
            assert.ok(await version.inputValue(), name + ' newly created version was not selected');
            await page.locator('#board-link-stance').selectOption('against');
            await page.locator('#board-quick-link [type=submit]').click();
            const linkStatus = page.locator('#board-selection-help');
            await linkStatus.getByText(/связана с версией/).waitFor();
            const link = page.locator('.hypothesis-entry').filter({ hasText: title }).getByText(/Противоречит/).first();
            await link.waitFor();
            await assertFits();
            await page.screenshot({path:join(output,`${name}-clue-link.png`)});
            if (width === 390 || width === 1920) {
                await page.keyboard.press('Control+s');
                await page.reload({ waitUntil: 'domcontentloaded' });
                await page.locator('#loading-screen').waitFor({ state: 'detached' });
                await page.locator('#btn-continue').click();
                await page.waitForFunction(() => window.app?.boardUI?.board?.hypotheses?.some(h =>
                    h.links.some(link => link.sourceId === 'guest_book' && link.stance === 'against')));
                await boardTab.click();
                await page.locator('#slot-1.slot-filled').getByText(/Журнал регистрации/).waitFor();
                await link.waitFor();
                assert.equal(await guide.count(), 0, name + ' disabled preference was lost on reload');
                await page.locator('#btn-board-options').click();
                const settings = page.locator('#toggle-investigation-leads');
                assert.equal(await settings.isChecked(), false);
                await settings.check();
                await page.locator('#universal-modal.show .btn-close').click();
                await page.locator('#universal-modal').waitFor({ state: 'hidden' });
                await guide.waitFor();
                assert.equal(await guide.locator('p').isVisible(), false);
                await guide.locator('summary').click();
                await guide.getByText(/Контакты/).waitFor();
            }
            if (narrow) await sceneTab.click();
            // Exercise the ready state without changing the saved investigation or its evidence.
            await page.evaluate(() => events.emit('case:ready_for_final', true));
            const verdict = await page.locator('#btn-final-answer').boundingBox();
            const sceneBounds = await scene.boundingBox();
            assert.ok(verdict && sceneBounds && verdict.y + verdict.height <= height && sceneBounds.y + sceneBounds.height <= verdict.y + 1, name + ' accusation action overlays the scene');
            assert.deepEqual(errors, [], name + ' browser errors');
            console.log(name, 'scene, keyboard, board, notes, map travel, clue placement, version link, optional leads and accusation row PASS');
        } finally { await context.close(); }
    }
} finally { await browser.close(); }

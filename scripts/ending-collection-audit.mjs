import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { join } from 'node:path';

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: {width:1366,height:768}, reducedMotion:'reduce' });
try {
    if (process.env.GS_BOOTSTRAP_DIR) {
        for (const [file, type] of [['bootstrap.min.css','text/css'], ['bootstrap.bundle.min.js','application/javascript']]) {
            await context.route(new RegExp('/bootstrap@5[.]3[.]2/dist/.+/' + file.replaceAll('.', '[.]') + '$'), route =>
                route.fulfill({ path: join(process.env.GS_BOOTSTRAP_DIR, file), contentType: type }));
        }
        await context.route(url => ['fonts.googleapis.com', 'fonts.gstatic.com', 'www.gstatic.com'].includes(url.hostname), route => route.abort());
    }
    await context.addInitScript(() => localStorage.setItem('detective_archive_tutorial_completed', 'true'));
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on('pageerror', value => errors.push(value.message));
    const modal = page.locator('#universal-modal.show');
    async function quiet(ms=1850) {
        for (let i=0, since=Date.now(); i<90; i++) {
            const hangup=page.locator('#call-modal:not(.hidden) #btn-hangup');
            if (await hangup.isVisible()) { await hangup.click(); since=Date.now(); }
            else if (await modal.locator('.btn-close').isVisible()) { await modal.locator('.btn-close').click(); since=Date.now(); }
            else if (Date.now()-since > ms) return;
            await page.waitForTimeout(140);
        }
        throw new Error('Narrative queue did not settle');
    }
    await page.goto(process.env.GHOST_SIGNAL_URL || 'http://127.0.0.1:4173', {waitUntil:'domcontentloaded'});
    await page.locator('#loading-screen').waitFor({state:'detached'});
    for (const id of ['case-001','case-002']) {
        for (const variant of ['failed','partial','perfect']) {
            if (await page.locator('#screen-case-active.active .btn-back').isVisible()) {
                await page.locator('#screen-case-active .btn-back').click();
            }
            if (await page.locator('#screen-main-menu.active #btn-open-cases').isVisible()) await page.locator('#btn-open-cases').click();
            await quiet(500);
            await page.locator(`.case-btn[data-case-id="${id}"]`).click();
            await modal.locator('.btn-close').waitFor();
            await quiet();
            if (variant === 'failed') {
                await page.locator('#btn-abandon-case').click();
                await page.locator('#btn-confirm-abandon-case').click();
            } else {
                // Establish the evidence state for this regression, not an
                // authored playthrough: the UI still finalizes every outcome.
                await page.evaluate(({ id, variant }) => {
                    const first = id === 'case-001';
                    const items = first ? ['guest_book','hidden_note','wire_fragment','victim_diary','torn_photo','train_ticket']
                        : ['red_scarf','poison_vial','prescription_copy','bar_photo'];
                    const insights = first ? ['victim_knew_danger'] : ['hard_evidence_kane'];
                    if (variant === 'perfect') insights.push(...(first
                        ? ['mary_full_confession','blackwood_location_revealed']
                        : ['full_confession_kane']));
                    items.forEach(item => app.inventory.addItem(item));
                    insights.forEach(insight => app.inventory.addInsight(insight));
                },{id,variant});
                await quiet();
                await page.locator('#btn-final-answer').click();
                await page.locator('#ded-suspect').selectOption(id === 'case-001' ? 'housekeeper' : 'business_rival');
                await page.locator('#ded-motive').selectOption(id === 'case-001' ? 'love' : 'revenge');
                await page.locator('#ded-weapon').selectOption(id === 'case-001' ? 'sedative' : 'poison');
                await page.locator('#btn-deduction-submit').click();
                await page.locator('#btn-deduction-finalize:visible').click();
            }
            await modal.locator('.ending-report').waitFor({timeout:15000});
            const title = await modal.locator('#modal-title').innerText();
            const expected = { failed: /ДЕЛО НЕ РАСКРЫТО/, partial: /ЧАСТИЧНОЕ РАСКРЫТИЕ/, perfect: /ИДЕАЛЬНОЕ РАСКРЫТИЕ/ };
            assert.match(title,expected[variant]);
            console.log(id,variant,title);
            await quiet(2400);
        }
    }
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('#loading-screen').waitFor({state:'detached'});
    await page.locator('#btn-case-archive').click();
    assert.equal(await page.locator('.case-archive-entry').count(),6);
    await page.locator('[data-archive-view=endings]').click();
    const found = page.locator('.case-ending-card.is-discovered');
    assert.equal(await found.count(),6);
    for (const id of ['case-001', 'case-002']) {
        const directors = found.filter({has:page.locator('.case-ending-case').getByText(id,{exact:true})});
        const titles = await directors.locator('h3').allTextContents();
        assert.equal(titles.length,3);
        assert.equal(titles.filter(title=>/ДЕЛО НЕ РАСКРЫТО/.test(title)).length,1);
    }
    assert.deepEqual(errors,[]);
    console.log('Ending collection: 6/6 survived page reload in one browser profile.');
} finally { await browser.close(); }

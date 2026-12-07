import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { join } from 'node:path';

const browser = await chromium.launch({ headless: true });
const url = process.env.GHOST_SIGNAL_URL || 'http://127.0.0.1:4173';
const modal = '#universal-modal';
const closed = () => ({ state: 'hidden', timeout: 8500 });
async function settle(page) {
    for (let i=0, quiet=0; i<85; i++) {
        const close = page.locator(modal + '.show .btn-close');
        const hangup = page.locator('#call-modal:not(.hidden) #btn-hangup');
        if (await hangup.isVisible()) { await hangup.click(); quiet=0; }
        else if (await close.isVisible()) { await close.click(); quiet=0; }
        else if (++quiet >= 15) return;
        await page.waitForTimeout(140);
    }
    throw new Error('Narrative did not settle');
}

try {
    for (const [width, height] of [[1366,768], [390,844]]) {
        const context = await browser.newContext({ viewport: {width, height}, reducedMotion:'reduce' });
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
            page.setDefaultTimeout(7500);
            const errors = [];
            page.on('pageerror', value => errors.push(value.message));
            await page.goto(url, {waitUntil:'domcontentloaded'});
            await page.locator('#loading-screen').waitFor({state:'detached'});
            await page.locator('#btn-open-cases').click();
            await page.locator('.case-btn[data-case-id=case-001]').click();
            await page.locator(modal + '.show .btn-close').waitFor();
            await settle(page);

            // The authored hotel introduction is the only one, even after the
            // former fallback delay and the full modal transition.
            await page.locator('#btn-map').click();
            await page.locator('.map-marker[data-location=hotel_grand]').click();
            await page.locator(modal + '.show .scene-intro-text').waitFor();
            await page.locator(modal + '.show .btn-close').click();
            await page.locator(modal).waitFor(closed());
            await page.waitForTimeout(1700);
            assert.equal(await page.locator(modal + '.show').isVisible(), false, 'duplicate hotel intro');

            await page.getByRole('button', {name:/Журнал регистрации/}).click();
            await page.locator(modal + '.show #modal-title').getByText(/Журнал регистрации/).waitFor();
            // Reproduce a timer firing while the player reads the exact clue.
            await page.evaluate(() => events.emit('npc:auto_trigger', {npcId:'sergeant'}));
            await page.waitForTimeout(1700);
            assert.equal(await page.locator('#call-modal').isVisible(), false);
            await page.locator(modal + '.show #modal-title').getByText(/Журнал регистрации/).waitFor();
            await page.locator(modal + '.show .btn-close').click();
            await page.locator('#call-modal:not(.hidden)').waitFor();
            await page.evaluate(() => events.emit('modal:show',{
                title:'Следующая запись',
                body:'Следующая запись не должна закрыть текущий телефонный разговор.',
                footer:'<button type="button" class="terminal-btn" data-bs-dismiss="modal">Закрыть</button>'
            }));
            assert.equal(await page.locator(modal + '.show').isVisible(), false, 'dialog over call');
            await page.locator('#btn-hangup').click();
            await page.locator(modal + '.show #modal-title').getByText('Следующая запись').waitFor();
            await settle(page);

            await page.locator('#screen-case-active .btn-back').click();
            await page.locator('.case-btn[data-case-id=case-002]').click();
            await page.locator(modal + '.show .btn-close').waitFor();
            await settle(page);
            await page.locator('#btn-wait').click();
            await page.getByRole('button',{name:'До утра',exact:true}).click();
            await settle(page);
            await page.locator('#btn-wait').click();
            await page.getByRole('button',{name:'+120 мин',exact:true}).click();
            await settle(page);
            await page.locator('[data-tab=tab-npcs]').click();
            const mils = page.locator('.npc-card').filter({hasText:'Начальник участка'});
            await mils.getByRole('button',{name:'Звонок',exact:true}).click();
            await page.locator('#call-modal').getByText(/Докладывайте по отравлению/).waitFor();
            assert.doesNotMatch(await page.locator('#call-modal').innerText(), /Номер заперт|постоялец исчез/);
            await page.locator('#btn-hangup').click();
            await settle(page);

            // Focused regression fixture: seed the evidence and one pending
            // promise without taking a real playthrough shortcut in production.
            await page.evaluate(() => {
                app.inventory.addItem('prescription_copy');
                app.inventory.addItem('bar_photo');
                app.inventory.addItem('red_scarf');
                app.inventory.addItem('poison_vial');
                app.inventory.addInsight('hard_evidence_kane');
                app.npcMemoryService.recordPromise('waiter', {
                    id:'thomas-family-protection', text:'Условие проверки обещания', caseId:'case-002',
                    fulfillment:{type:'insight_gained', insightId:'thomas_family_protected'}
                });
            });
            await settle(page);
            const submit = async () => {
                await page.locator('#btn-final-answer').click();
                await page.locator('#ded-suspect').selectOption('business_rival');
                await page.locator('#ded-motive').selectOption('revenge');
                await page.locator('#ded-weapon').selectOption('poison');
                await page.locator('#btn-deduction-submit').click();
                await page.locator('#deduction-unresolved').getByText('Незавершённые обещания: 1').waitFor();
            };
            await submit();
            await page.waitForTimeout(3300);
            assert.equal(await page.evaluate(() => app.caseManager.caseState), 'active');
            await page.locator('#ded-motive').selectOption('jealousy');
            assert.equal(await page.locator('#btn-deduction-finalize').isVisible(), false, 'stale validation');
            await page.getByRole('button',{name:'Вернуться к делу'}).click();
            await page.locator(modal).waitFor(closed());
            assert.equal(await page.evaluate(() => app.npcMemoryService.getPromises('waiter')[0].status), 'pending');

            await submit();
            await page.locator('#btn-deduction-finalize').click();
            await page.locator(modal + '.show .ending-report').waitFor();
            assert.equal(await page.evaluate(() => app.caseManager.caseState), 'solved');
            assert.equal(await page.locator('#btn-final-answer').isVisible(), false);
            assert.deepEqual(errors, []);
            console.log(`${width}×${height}: one intro, modal/call queue, case-specific dialogue and explicit conclusion PASS`);
        } finally { await context.close(); }
    }
} finally { await browser.close(); }

import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const url = process.env.GHOST_SIGNAL_URL || 'http://127.0.0.1:4173';
const output = process.env.GHOST_SIGNAL_SCREENSHOTS || 'artifacts/terminal-layout';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
    for (const [width, height] of [[1920,1080], [1037,940], [768,432], [390,844], [320,480]]) {
        const name = `${width}x${height}`;
        const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
        try {
            if (process.env.GS_BOOTSTRAP_DIR) {
                for (const [file, type] of [['bootstrap.min.css','text/css'], ['bootstrap.bundle.min.js','application/javascript']]) {
                    await context.route(new RegExp('/bootstrap@5[.]3[.]2/dist/.+/' + file.replaceAll('.', '[.]') + '$'), route =>
                        route.fulfill({ path: join(process.env.GS_BOOTSTRAP_DIR, file), contentType: type }));
                }
                await context.route(url => ['fonts.googleapis.com', 'fonts.gstatic.com', 'www.gstatic.com'].includes(url.hostname), route => route.abort());
            }
            const page = await context.newPage();
            page.setDefaultTimeout(7500);
            await page.goto(url, { waitUntil: 'domcontentloaded' });
            await page.locator('#btn-open-cases').waitFor();
            await page.locator('#loading-screen').waitFor({ state: 'detached' });
            await page.waitForFunction(() => window.app && window.bootstrap?.Modal && window.notifications);
            const shell = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
            assert.ok(await shell(), `${name}: document overflow on title`);
            assert.equal(await page.locator('.menu-emblem img').evaluate(img => img.naturalWidth), 192);
            for (const id of ['btn-open-cases', 'btn-stats', 'btn-case-archive', 'btn-achievements', 'btn-options']) {
                const button = page.locator('#' + id);
                await button.scrollIntoViewIfNeeded();
                const b = await button.boundingBox();
                assert.ok(b && b.x >= 0 && b.x + b.width <= width + 1 && b.y + b.height <= height + 1, `${name} clipped ${id}: ${JSON.stringify(b)}`);
            }
            await page.locator('#screen-main-menu').evaluate(el => el.scrollTo(0,0));
            await page.screenshot({path:join(output,`${name}-home.png`)});
            await page.locator('#btn-open-cases').click();
            await page.locator('.case-btn[data-case-id=case-001]').click();
            await page.locator('#universal-modal.show .modal-title').waitFor();
            const modal = page.locator('#universal-modal');
            await page.waitForFunction(() => !window.bootstrap.Modal.getInstance(document.querySelector('#universal-modal'))?._isTransitioning);
            await page.waitForFunction(() => getComputedStyle(document.getElementById('notifications-container')).visibility === 'hidden');
            const metrics = await modal.evaluate(root => {
                const rect = element => { const r = element.getBoundingClientRect(); return {x:r.x,y:r.y,right:r.right,bottom:r.bottom}; };
                return {
                    content: rect(root.querySelector('.modal-content')),
                    close: rect(root.querySelector('.btn-close')),
                    actions: rect(root.querySelector('.modal-footer')),
                    toast: getComputedStyle(document.getElementById('notifications-container')).visibility
                };
            });
            for (const [key, box] of Object.entries(metrics).filter(([key]) => key !== 'toast')) {
                assert.ok(box.x >= -1 && box.y >= -1 && box.right <= width + 1 && box.bottom <= height + 1, `${name}: ${key}: ${JSON.stringify(box)}`);
            }
            assert.equal(metrics.toast, 'hidden', `${name}: toast overlapped the dialogue`);
            assert.ok(await shell(), `${name}: document overflow with dialogue open`);
            await page.screenshot({path:join(output,`${name}-dialogue.png`)});
            await modal.locator('.btn-close').click();
            await page.locator('#screen-case-active.active .case-toolbar').waitFor();
            let controls = await page.locator('.case-toolbar button').evaluateAll(nodes => nodes.map(n => ({id:n.id, left:n.getBoundingClientRect().left, right:n.getBoundingClientRect().right, scroll:n.scrollWidth, client:n.clientWidth})));
            assert.ok(controls.every(x => x.left >= -1 && x.right <= width + 1 && x.scroll <= x.client + 1), `${name}: toolbar clipped: ${JSON.stringify(controls)}`);
            console.log(name, 'title, real narrative dialog, toast isolation and toolbar PASS');
        } finally { await context.close(); }
    }
} finally { await browser.close(); }

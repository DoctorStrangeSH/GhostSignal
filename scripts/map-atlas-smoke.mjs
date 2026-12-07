import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const base = process.env.GHOST_SIGNAL_URL || 'http://127.0.0.1:4173';
const out = process.env.GHOST_SIGNAL_ATLAS_ARTIFACTS || 'artifacts/map-atlas';
await mkdir(out, { recursive: true });

const browser = await chromium.launch({ headless: true });
try {
    for (const [width, height] of [[320,740], [390,844], [768,1024], [1440,900]]) {
        const touch = width <= 390;
        const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch });
        const page = await context.newPage();
        // Densest possible atlas: run the real renderer and LocationManager
        // against the authored city registry with all destinations discovered.
        await page.route(base + '/atlas-smoke', route => route.fulfill({
            contentType: 'text/html',
            body: `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/assets/css/components/map.css">
                <main id="map-container" class="map-container"></main>
                <script src="/assets/data/core-init.js"></script>
                <script src="/assets/data/cases/case-001/locations.js"></script>
                <script src="/assets/data/cases/case-002/locations.js"></script>
                <script src="/assets/js/systems/locationManager.js"></script>
                <script src="/assets/js/ui/mapRenderer.js"></script>
                <script>
                const notices = [], transitions = [];
                const events = { emit(e,d) {
                    if (e === 'notification:show') notices.push(d.message);
                    if (e === 'navigation:go') transitions.push(d);
                } };
                const CONFIG = { time: { costs: { travel: 15 } } };
                const gameTime = { hour: 21, advance(){}, getFormatted: () => '21:00' };
                const manager = new LocationManager(gameTime);
                getMapLocations().forEach(x => manager.unlockedLocations.add(x.id));
                manager.currentLocation = 'police_station';
                const renderer = new MapRenderer('map-container');
                renderer.setLocationManager(manager);
                renderer.render();
                </script>`
        }));
        await page.goto(base + '/atlas-smoke');
        const markers = page.locator('.map-marker:visible');
        const count = await markers.count();
        const authoredCount = await page.evaluate(() => getMapLocations().length);
        assert.equal(count, authoredCount, 'every authored location remains tappable at ' + width);
        const metrics = await page.locator('.map-container').evaluate(el => ({
            viewport: el.clientWidth, content: el.scrollWidth
        }));
        assert.ok(metrics.content <= metrics.viewport, 'map must not overflow horizontally at ' + width);
        const boxes = await markers.evaluateAll(elements =>
            elements.map(element => element.getBoundingClientRect().toJSON())
        );
        for (const [i, ar] of boxes.entries()) {
            assert.ok(ar.width >= 44 && ar.height >= 44, 'adequate hit target');
            for (const br of boxes.slice(i + 1)) {
                const overlaps = ar.x < br.x + br.width && ar.x + ar.width > br.x &&
                    ar.y < br.y + br.height && ar.y + ar.height > br.y;
                assert.equal(overlaps, false, 'pins overlap at ' + width);
            }
        }
        const closed = page.locator('button.map-marker[data-location=morgue]');
        const open = page.locator('button.map-marker[data-location=night_diner]');
        const readout = page.locator('.atlas-location-name');
        if (touch) {
            await closed.tap();
        } else {
            await closed.hover();
            assert.equal(await readout.textContent(), 'Городской морг');
            await closed.click();
        }
        assert.equal(await readout.textContent(), 'Городской морг');
        assert.equal(await page.locator('.atlas-location-status').textContent(), 'Закрыто');
        const checkClosed = await page.evaluate(() => [manager.currentLocation, transitions.length, notices.at(-1)]);
        assert.deepEqual(checkClosed.slice(0, 2), ['police_station',0]);
        assert.match(checkClosed[2], /Часы работы/);

        if (touch) {
            await open.tap();
        } else {
            await open.hover();
            assert.equal(await readout.textContent(), 'Закусочная «У последнего трамвая»');
            await closed.hover();
            assert.equal(await readout.textContent(), 'Городской морг');
            await open.focus();
            assert.equal(await readout.textContent(), 'Закусочная «У последнего трамвая»');
            await page.keyboard.press('Enter');
        }
        assert.deepEqual(await page.evaluate(() => [manager.currentLocation, transitions.at(-1)]),
            ['night_diner','screen-case-active']);
        await page.screenshot({path: `${out}/${width}-atlas.png`, fullPage: true});
        await context.close();
        console.log(`Atlas PASS: ${width}×${height}, ${count} distinct targets`);
    }
} finally {
    await browser.close();
}

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const sandbox = createContext({ window: {}, console: { log() {} }, events: {} });
for (const path of [
    'assets/data/core-init.js','assets/data/cases/case-001/locations.js',
    'assets/data/cases/case-002/locations.js','assets/js/ui/mapRenderer.js'
]) runInContext(read(path), sandbox);
const { locations, layout, pinSize, getAtlasIconColumns, activate } = runInContext(`
    ({ locations: getMapLocations(), layout: layoutAtlasMarkers, pinSize: ATLAS_PIN_SIZE,
       getAtlasIconColumns: () => ATLAS_ICON_COLUMNS, activate: MapRenderer.prototype._activateLocation })
`, sandbox);

test('all authored city targets fit without overlaps at narrow and desktop sizes', () => {
    const marked = locations.map((loc, i) => ({
        ...loc, isCurrent: loc.id === 'police_station', isAvailable: i % 4 !== 2
    }));
    assert.ok(marked.length >= 16, 'both investigation location packs loaded');
    for (const width of [280, 300, 360, 585, 850]) {
        const points = layout(marked, width, width);
        assert.equal(points.length, marked.length);
        const snapshot = JSON.stringify(points);
        assert.equal(JSON.stringify(layout(marked, width, width)), snapshot, 'no marker jumps on repeated render');
        points.forEach((point, index) => {
            const { x, y, anchorX, anchorY, found } = point;
            const authored = marked[index].mapPosition;
            assert.equal(found, true, marked[index].id + ' at ' + width);
            assert.equal(anchorX, width * authored.x / 100);
            assert.equal(anchorY, width * authored.y / 100);
            assert.ok(x >= pinSize / 2 && x <= width - pinSize / 2);
            assert.ok(y >= pinSize / 2 && y <= width - pinSize / 2);
            for (const previous of points.slice(0, index)) {
                assert.ok(Math.abs(previous.x - x) >= pinSize || Math.abs(previous.y - y) >= pinSize,
                    'overlapping targets at ' + width);
            }
        });
    }
});

test('same coordinates do not obscure the current location and keep both geographic anchors', () => {
    const mapPosition = { x: 52, y: 58 };
    const [closed, open, current] = layout([
        { mapPosition }, { mapPosition, isAvailable: true }, { mapPosition, isCurrent: true }
    ], 300, 300);
    assert.deepEqual([current.x, current.y], [current.anchorX, current.anchorY]);
    assert.deepEqual([open.anchorX, open.anchorY], [current.anchorX, current.anchorY]);
    assert.deepEqual([closed.anchorX, closed.anchorY], [current.anchorX, current.anchorY]);
    for (const [a, b] of [[open,current],[closed,current],[closed,open]]) {
        assert.ok(Math.abs(a.x - b.x) >= pinSize || Math.abs(a.y - b.y) >= pinSize);
    }
});

test('every real city destination is represented by a shipped PNG atlas glyph', () => {
    const glyphs = getAtlasIconColumns();
    for (const loc of locations) assert.ok(Number.isInteger(glyphs[loc.id]), loc.id);
    const png = readFileSync(new URL('../assets/art/map/atlas-symbols.png', import.meta.url));
    assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a');
    assert.equal(png.readUInt32BE(16) / png.readUInt32BE(20), 20);
});

test('atlas remains open on failed travel and returns to the case on success', () => {
    const emitted = [], attempted = [];
    sandbox.events.emit = (...args) => emitted.push(args);
    let allowed = false;
    const receiver = { locationManager: { travelTo: id => { attempted.push(id); return allowed; } } };
    activate.call(receiver, { id: 'morgue' });
    assert.deepEqual(emitted, []);
    allowed = true;
    activate.call(receiver, { id: 'morgue' });
    assert.deepEqual(attempted, ['morgue','morgue']);
    assert.deepEqual(emitted, [['navigation:go','screen-case-active']]);
});

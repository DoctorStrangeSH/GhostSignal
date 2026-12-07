import test from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { readFileSync, statSync } from 'node:fs';

const read = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');

test('Anna and Kane have separate shipped painterly portraits in the second case', () => {
    const data = read('assets/data/cases/case-002/npcs.js');
    for (const file of ['anna-kovalyova.webp', 'viktor-kane.webp']) {
        assert.ok(statSync(new URL(`../assets/art/portraits/${file}`, import.meta.url)).size > 20_000);
        assert.ok(data.includes(`portrait: "assets/art/portraits/${file}"`));
    }
});

test('dossier design keeps portrait fallbacks and keyboard-accessible evidence', () => {
    const html = read('index.html');
    assert.match(html, /noir-board\.css[\s\S]*noir-dossiers\.css/);
    const css = read('assets/css/noir-dossiers.css');
    assert.match(css, /\.npc-card \.npc-avatar img/);
    assert.match(css, /\.inventory-card\.card-evidence:focus-visible/);
    assert.match(read('assets/js/ui/npcListUI.js'), /data-fallback-initials/);
    assert.match(read('assets/js/ui/inventoryUI.js'), /card\.tabIndex = 0/);
});

test('both case registries and shared contacts all resolve to distinct local raster portraits', () => {
    const contacts = new Map();
    for (const file of ['shared/npcs.js', 'cases/case-001/npcs.js', 'cases/case-002/npcs.js']) {
        runInNewContext(read(`assets/data/${file}`), {
            registerData(type, entries) {
                if (type !== 'npc') return;
                for (const [id, npc] of Object.entries(entries)) contacts.set(id, npc);
            }
        });
    }
    const portraits = new Set();
    assert.equal(contacts.size, 19);
    for (const [id, npc] of contacts) {
        assert.match(npc.portrait, /^assets\/art\/portraits\/[a-z-]+\.webp$/, id);
        assert.equal(portraits.has(npc.portrait), false, id);
        const file = readFileSync(new URL(`../${npc.portrait}`, import.meta.url));
        assert.equal(file.toString('ascii', 0, 4), 'RIFF');
        assert.equal(file.toString('ascii', 8, 12), 'WEBP');
        assert.ok(file.length > 4_000, id);
        portraits.add(npc.portrait);
    }
});

test('Victoria dossier keeps a named portrait, neutral availability and translated mood', () => {
    const UI = runInNewContext(read('assets/js/ui/npcListUI.js') + '\nNPCListUI');
    const view = Object.create(UI.prototype);
    const card = view._createNPCCard({
        id: 'wife_blackwood', name: 'Виктория Блэквуд', role: 'Жена жертвы',
        portrait: 'assets/art/portraits/victoria-blackwood.webp',
        available: true, reason: 'awake', mood: 'cold', icon: '😒',
        canCall: true, canChat: true
    });
    assert.match(card, /victoria-blackwood\.webp/);
    assert.match(card, /data-fallback-initials="ВБ"/);
    assert.match(card, />На связи</);
    assert.match(card, /Настрой<\/span> Холодность/);
    assert.match(card, /npc-call-btn[^>]+wife_blackwood/);
    assert.match(card, /npc-chat-btn[^>]+wife_blackwood/);
    assert.doesNotMatch(card, /\p{Extended_Pictographic}|доступен/u);
});

test('a contact without a custom image shows initials rather than its authored emoji', () => {
    const UI = runInNewContext(read('assets/js/ui/npcListUI.js') + '\nNPCListUI');
    const view = Object.create(UI.prototype);
    const card = view._createNPCCard({ id: 'extra', name: 'Марта Вейл', available: false, reason: 'sleeping', icon: '👤' });
    assert.match(card, /npc-avatar-initials">МВ</);
    assert.match(card, /Сейчас спит/);
    assert.doesNotMatch(card, /\p{Extended_Pictographic}/u);
});

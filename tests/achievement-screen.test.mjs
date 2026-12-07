import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';

const screenSource = readFileSync(new URL('../assets/js/ui/achievementScreen.js', import.meta.url), 'utf8');
const Screen = vm.runInNewContext(screenSource + '\nAchievementScreen;', {});

const item = {
    id: 'case_001_full_truth', caseId: 'case-001', secret: true,
    name: 'Человек найден', description: 'Особое условие', rarity: 'epic',
    unlocked: false, icon: 'старый значок'
};

test('a secret reward conceals its own art, title, condition and rarity until unlocked', () => {
    const locked = Screen.entry(item);
    assert.match(locked, /secret\.png/);
    assert.match(locked, /Секретное достижение/);
    assert.doesNotMatch(locked, /Человек найден|Особое условие|case_001_full_truth|rarity-epic/);

    const revealed = Screen.entry({ ...item, unlocked: true, unlockedAt: '2026-01-01T10:00:00Z' });
    assert.match(revealed, /case_001_full_truth\.png/);
    assert.match(revealed, /Человек найден/);
    assert.match(revealed, /Особое условие/);
    assert.match(revealed, /Эпическое/);
    assert.match(revealed, /Получено: 01 января 2026 г\./);
    assert.doesNotMatch(revealed, /старый значок/);
});

test('both archive and settings use local raster badges and escaped, Russian labels', () => {
    const unknown = { ...item, secret: false, id: '../../inject', caseId: '<case>',
        rarity: 'constructor', name: '<img onerror=abc>', description: 'Test & test' };
    const screen = Screen.settingsSummary({ getSummary: () => ({ unlocked: 0, total: 1 }),
        getAll: () => [unknown] });
    assert.match(screen, /archive\.png/);
    assert.match(screen, /Достижения · 0 из 1/);
    assert.match(screen, /Обычное/);
    assert.match(screen, /&lt;img onerror=abc&gt;/);
    assert.match(screen, /Test &amp; test/);
    assert.doesNotMatch(screen, /\.\.\/|<case>|rarity-constructor/);
    for (const id of Screen.badges) {
        assert.ok(existsSync(new URL(`../assets/art/achievements/${id}.png`, import.meta.url)), id);
    }
});

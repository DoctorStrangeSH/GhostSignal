import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const sandbox = () => {
    const window = { ENDINGS: {
        'case-001-failed': { id: 'case-001-failed', caseId: 'case-001', condition: 'default', title: 'ПРОВАЛ 1', text: 'Не раскрыто' },
        'case-002-failed': { id: 'case-002-failed', caseId: 'case-002', condition: 'default', title: 'ПРОВАЛ 2', text: 'Не раскрыто' }
    } };
    const container = { innerHTML: '', querySelector() {}, querySelectorAll: () => [] };
    const context = vm.createContext({ window, CONFIG: { ranks: [{ minCases: 0, name: 'Рядовой' }] }, document: { getElementById: () => container }, events: { emit() {} } });
    return { window, container, context };
};

test('a failed attempt preserves its exact ending in tracker data after serialization', () => {
    const { context } = sandbox();
    vm.runInContext(read('assets/js/systems/progressTracker.js'), context);
    const tracker = vm.runInContext('new ProgressTracker()', context);
    const ending = { id: 'case-002-failed', title: 'Не раскрыто', text: 'Авторский финал провала.' };
    tracker.caseFailed({ id: 'case-002', title: 'Дело 2' }, 'run-2', ending);
    const r = JSON.parse(JSON.stringify(tracker.toJSON())).stats.casesHistory[0];
    assert.deepEqual([r.result, r.endingId, r.endingTitle, r.endingText], ['failed', ending.id, ending.title, ending.text]);
});

test('older failed records unlock the known default without mutating history, but never invent endings', () => {
    const { window, container, context } = sandbox();
    vm.runInContext(read('assets/js/ui/caseArchiveUI.js'), context);
    const ui = vm.runInContext("new CaseArchiveUI('archive')", context);
    ui.view = 'endings';
    const old = Object.freeze({ runId: 'old', caseId: 'case-001', result: 'failed' });
    const modern = Object.freeze({ runId: 'modern', caseId: 'case-002', result: 'failed',
        endingId: 'case-002-failed', endingTitle: '<ПРОВАЛ>', endingText: 'Настоящий текст прошлого прохождения' });
    const other = { runId: 'unidentified', caseId: 'future', result: 'failed' };
    ui.setProgress({trackerData:{stats:{casesHistory:[old, modern, other]}}});
    assert.equal((container.innerHTML.match(/case-ending-card is-discovered/g) || []).length, 2);
    assert.match(container.innerHTML, /ПРОВАЛ 1/);
    assert.match(container.innerHTML, /&lt;ПРОВАЛ&gt;/);
    assert.match(container.innerHTML, /Настоящий текст прошлого прохождения/);
    assert.equal(old.endingId, undefined);
    assert.equal(other.endingId, undefined);
    window.ENDINGS['case-001-ambiguous'] = { id: 'case-001-ambiguous', caseId:'case-001', condition:'default' };
    assert.equal(ui._records().find(record => record.runId === 'old').endingId, undefined);
});

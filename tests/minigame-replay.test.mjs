import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function setup() {
    const emitted = [];
    const saves = [];
    const events = { emit: (...args) => emitted.push(args) };
    const vmContext = vm.createContext({ document: { getElementById: () => null }, events });
    for (const path of [
        'minigames/minigameBase.js',
        'minigames/minigameLock.js',
        'minigames/minigameManager.js',
        'controllers/caseController.js'
    ]) {
        vm.runInContext(readFileSync(new URL('../assets/js/' + path, import.meta.url), 'utf8'), vmContext);
    }
    const { MinigameManager, CaseController } = vm.runInContext('({ MinigameManager, CaseController })', vmContext);
    const manager = new MinigameManager();
    const safe = manager.registerGame({
        id: 'safe_lock', type: 'lock', code: '304', reward: { type: 'item', id: 'victim_diary' }
    });
    const app = {
        progress: {},
        minigameManager: manager,
        caseManager: {
            loadCase(id) {
                this.currentCase = { id };
                this.caseState = 'active';
                return true;
            }
        },
        navigateTo() {},
        _quickSave() { saves.push(manager.isGameCompleted('safe_lock')); }
    };
    const controller = new CaseController(app, id => ({ id }));
    return { controller, manager, safe, app, emitted, saves };
}

test('replaying a finished case clears safe completion and can award the diary again', () => {
    const { controller, manager, safe, app, emitted, saves } = setup();
    assert.equal(controller.loadCase('case-001'), true);
    manager.startGame('safe_lock');
    safe.complete();
    assert.equal(manager.isGameCompleted('safe_lock'), true);
    app.caseManager.caseState = 'solved';
    app.progress.activeCase = null;

    assert.equal(controller.loadCase('case-001'), true);
    assert.equal(manager.isGameCompleted('safe_lock'), false);
    assert.equal(manager.currentGame, null);
    assert.deepEqual(saves, [false, false]);
    manager.startGame('safe_lock');
    assert.equal(manager.currentGame, safe);
    safe.complete();
    assert.deepEqual(emitted.filter(([event]) => event === 'inventory:add'), [
        ['inventory:add', 'victim_diary'], ['inventory:add', 'victim_diary']
    ]);
});

test('returning to an active case preserves already completed minigames', () => {
    const { controller, manager, safe, saves } = setup();
    assert.equal(controller.loadCase('case-001'), true);
    manager.startGame('safe_lock');
    safe.complete();

    assert.equal(controller.loadCase('case-001'), true);
    assert.equal(manager.isGameCompleted('safe_lock'), true);
    assert.deepEqual(saves, [false, true]);
});

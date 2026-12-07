import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('fallback location intro never duplicates an authored first-visit scene or follows the player to a different room', () => {
    const handlers = {}, shown = [], timeouts = [];
    const context = vm.createContext({
        storage: { get() {}, set() {} },
        getLocationById: id => ({ id, name: id }),
        events: { on: (name, fn) => handlers[name] = fn, emit: (name, value) => shown.push(value.title) },
        setTimeout: fn => timeouts.push(fn)
    });
    vm.runInContext(read('assets/js/ui/locationIntro.js'), context);
    const Class = vm.runInContext('LocationIntro', context);
    const c = { scenes: [{ locationId: 'hotel_grand', trigger: 'first_visit:hotel_grand' }] };
    let location = 'hotel_grand';
    new Class(() => c, () => location);
    handlers['location:changed']({ locationId: location });
    assert.equal(timeouts.length, 0);
    location = 'police_station';
    handlers['location:changed']({ locationId: location });
    location = 'pharmacy';
    timeouts.shift()();
    assert.deepEqual(shown, []);
    handlers['location:changed']({ locationId: location });
    timeouts.shift()();
    handlers['location:changed']({ locationId: location });
    assert.equal(timeouts.length, 0);
    assert.deepEqual(shown, ['📍 pharmacy']);
});

test('second case selects its own sergeant dialogue and still issues a warrant', () => {
    const context = vm.createContext({ registerData() {} });
    for (const path of ['assets/data/shared/dialogues/sergeant.js', 'assets/data/cases/case-002/dialogues/sergeant_case2.js',
        'assets/data/cases/case-002/index.js', 'assets/js/npc/npcManager.js']) {
        vm.runInContext(read(path), context);
    }
    context.getNPCById = () => ({ dialogueId: 'dialogue-sergeant' });
    const manager = vm.runInContext('Object.create(NPCManager.prototype)', context);
    const case2 = vm.runInContext('CASE_002', context);
    manager.currentCaseData = case2;
    const variant = vm.runInContext('DIALOGUE_SERGEANT_CASE2', context);
    assert.equal(manager.getDialogueForNPC('sergeant'), variant.id);
    assert.match(variant.tree.nodes.greeting.text, /отравлению в баре/);
    assert.doesNotMatch(JSON.stringify(variant.tree), /Номер заперт|постоялец исчез|Горничная Мэри/);
    assert.equal(variant.tree.nodes.review_evidence.givesEvidence, 'search_warrant');
    manager.currentCaseData = null;
    assert.equal(manager.getDialogueForNPC('sergeant'), 'dialogue-sergeant');
});

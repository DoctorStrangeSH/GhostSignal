import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const source = readFileSync(new URL('../assets/js/ui/boardUI.js', import.meta.url), 'utf8');
const model = readFileSync(new URL('../assets/js/systems/board.js', import.meta.url), 'utf8');
function runtime() {
    const saved = new Map();
    const context = vm.createContext({ storage: { get: (key, fallback) => saved.get(key) ?? fallback }, events: { emit() {} } });
    vm.runInContext(source + '\n' + model, context);
    return { ui: vm.runInContext('Object.create(BoardUI.prototype)', context), board: vm.runInContext('new InvestigationBoard()', context), saved };
}

test('next step uses only known evidence and prioritizes an actionable lead instead of a closed one', () => {
    const { ui, board } = runtime();
    board.setCase('case-002');
    const statements = [{ npcId: 'waiter' }];
    const before = board.getInvestigationChecklist({ statements });
    assert.match(ui._pickNextLead(before), /Осмотрите предметы/);
    const after = board.getInvestigationChecklist({ statements, evidenceIds: ['telephone_exchange_slip'] });
    assert.match(ui._pickNextLead(after), /Томасу/);
    const checked = board.getInvestigationChecklist({ statements, evidenceIds: ['telephone_exchange_slip'], thomasTelephoneQuestionAsked: true });
    assert.doesNotMatch(ui._pickNextLead(checked), /Томас|телефонной/);
    assert.equal(ui._pickNextLead({ nextActions: [], tasks: [] }), '');
});

test('one opt-in next step renders without spoilers or raw markup, and preference defaults on', () => {
    const { ui, saved } = runtime();
    assert.equal(ui.leadsEnabled(), true);
    const checklist = { tasks: [], nextActions: [{ status: 'pending', text: '<Гипотеза>' }, { status: 'pending', text: 'Другой шаг' }] };
    assert.match(ui._renderNextLead(checklist), /<details id="board-next-lead" class="board-next-lead" >/);
    assert.match(ui._renderNextLead(checklist), /&lt;Гипотеза&gt;/);
    assert.doesNotMatch(ui._renderNextLead(checklist), /Другой шаг|<Гипотеза>/);
    saved.set('investigation_leads', false);
    assert.equal(ui.leadsEnabled(), false);
});

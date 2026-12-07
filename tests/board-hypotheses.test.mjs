import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import vm from 'node:vm';

function boardRuntime() {
    const emissions = [];
    const context = vm.createContext({
        events: { emit: (...args) => emissions.push(args) },
        getObjectById: id => ({ id, isEvidence: true })
    });
    vm.runInContext(readFileSync(resolve('assets/js/systems/board.js'), 'utf8'), context);
    return { create: () => vm.runInContext('new InvestigationBoard()', context),
        restore: data => { context.snapshot = data; return vm.runInContext('InvestigationBoard.fromJSON(snapshot)', context); },
        emissions };
}

test('player can propose, challenge, revise and abandon a hypothesis without automatic truth verdict', () => {
    const runtime = boardRuntime();
    const board = runtime.create();
    const id = board.addHypothesis('  Кейн подменил журнал  ');
    assert.equal(board.hypotheses[0].title, 'Кейн подменил журнал');
    assert.equal(board.linkHypothesis(id, 'evidence', 'telephone_log', 'for'), true);
    assert.equal(board.linkHypothesis(id, 'statement', 'thomas-v2', 'against'), true);
    assert.equal(board.linkHypothesis(id, 'assumption', 'Может существовать копия', 'pending'), true);
    assert.equal(board.linkHypothesis(id, 'evidence', 'telephone_log', 'against'), false);
    assert.equal(board.reviseHypothesis(id, 'Журнал был изменён позже'), true);
    assert.equal(board.unlinkHypothesis(id, 0), true);
    assert.equal(board.abandonHypothesis(id), true);
    assert.equal(board.linkHypothesis(id, 'evidence', 'new', 'for'), false);
    assert.equal(board.hypotheses[0].history.length, 7);
    assert.equal('verdict' in board.hypotheses[0], false);
    assert.ok(runtime.emissions.some(([event]) => event === 'board:updated'));
});

test('hypothesis history reconstructs point-in-time wording and source links across revisions', () => {
    const runtime = boardRuntime();
    const board = runtime.create();
    const id = board.addHypothesis('Кейн был у бара');
    board.linkHypothesis(id, 'evidence', 'bar-photo', 'pending');
    board.reviseHypothesis(id, 'Кейн мог покинуть бар');
    board.linkHypothesis(id, 'statement', 'joe-v1', 'against');
    board.unlinkHypothesis(id, 0);
    board.abandonHypothesis(id);
    const history = board.getHypothesisHistory(id);
    assert.deepEqual(Array.from(history, item => item.label), ['Версия сформулирована', 'Добавлен источник', 'Формулировка изменена', 'Добавлен источник', 'Источник откреплён', 'Версия отложена']);
    assert.equal(history[1].title, 'Кейн был у бара');
    assert.equal(history[1].links.length, 1);
    assert.equal(history[2].title, 'Кейн мог покинуть бар');
    assert.equal(history[2].previousTitle, 'Кейн был у бара');
    assert.equal(history[4].links.length, 1);
    assert.equal(history[5].links.length, 1, 'abandoning a hypothesis preserves its evidence trail');
    assert.equal(history[5].links[0].sourceId, 'joe-v1');
    assert.equal(history[5].status, 'abandoned');
    assert.equal('timestamp' in history[0], false);
    const loaded = runtime.restore(JSON.parse(JSON.stringify(board.toJSON())));
    assert.deepEqual(Array.from(loaded.getHypothesisHistory(id), item => [item.title, item.links.length, item.status]),
        Array.from(history, item => [item.title, item.links.length, item.status]));
    assert.equal(loaded.getHypothesisHistory('missing'), null);
});
test('legacy board saves load, and hypothesis history survives save/load', () => {
    const runtime = boardRuntime();
    const legacy = runtime.restore({ slots: [], evidenceOnBoard: [] });
    assert.equal(legacy.hypotheses.length, 0);
    const id = legacy.addHypothesis('Версия 1');
    legacy.linkHypothesis(id, 'evidence', 'scratched_receiver', 'against');
    const save = JSON.parse(JSON.stringify(legacy.toJSON()));
    const loaded = runtime.restore(save);
    assert.equal(loaded.hypotheses[0].links[0].stance, 'against');
    assert.equal(loaded.hypotheses[0].history.length, 2);
    assert.notEqual(loaded.addHypothesis('Версия 2'), id);
    loaded.hypotheses[0].title = 'Изменено';
    assert.equal(save.hypotheses[0].title, 'Версия 1');
});

test('shared evidence and testimony are flagged across active hypotheses without verdicts', () => {
    const { create, restore } = boardRuntime();
    const board = create();
    const first = board.addHypothesis('Первая версия');
    const second = board.addHypothesis('Вторая версия');
    const retired = board.addHypothesis('Отложенная версия');
    board.linkHypothesis(first, 'evidence', 'photo', 'for');
    board.linkHypothesis(first, 'statement', 'witness', 'pending');
    board.linkHypothesis(first, 'assumption', 'одинаковое предположение', 'for');
    board.linkHypothesis(second, 'evidence', 'photo', 'against');
    board.linkHypothesis(second, 'statement', 'witness', 'pending');
    board.linkHypothesis(second, 'assumption', 'одинаковое предположение', 'for');
    board.linkHypothesis(retired, 'evidence', 'photo', 'for');
    board.abandonHypothesis(retired);
    const overlaps = JSON.parse(JSON.stringify(board.reviewHypothesisOverlaps(first)));
    assert.equal(overlaps.length, 2);
    assert.deepEqual(overlaps.map(item => [item.kind, item.otherTitle, item.differingAssessment]), [
        ['evidence', 'Вторая версия', true], ['statement', 'Вторая версия', false]
    ]);
    assert.equal('verdict' in overlaps[0], false);
    assert.equal(board.reviewHypothesisOverlaps(retired).length, 0);
    assert.equal(board.reviewHypothesisOverlaps('missing').length, 0);
    const loaded = restore(JSON.parse(JSON.stringify(board.toJSON())));
    assert.equal(loaded.reviewHypothesisOverlaps(second).length, 2);
});


test('alternative comparison separates shared sources, unique sources and pending assumptions without ranking', () => {
    const { create, restore } = boardRuntime();
    const board = create();
    const first = board.addHypothesis('Кейн действовал один');
    const second = board.createAlternativeHypothesis(first, 'У Кейна был сообщник');
    board.linkHypothesis(first, 'evidence', 'bar-photo', 'for');
    board.linkHypothesis(first, 'statement', 'joe-v1', 'pending');
    board.linkHypothesis(first, 'assumption', 'Скрытый выход', 'pending');
    board.linkHypothesis(second, 'evidence', 'bar-photo', 'against');
    board.linkHypothesis(second, 'evidence', 'station-log', 'for');
    const comparison = board.compareHypothesisAlternatives(first);
    assert.equal(comparison.length, 1);
    assert.deepEqual(Array.from(comparison[0].sharedSources, item => [item.kind, item.sourceId, item.differingAssessment]),
        [['evidence', 'bar-photo', true]]);
    assert.deepEqual(Array.from(comparison[0].currentOnly, item => item.sourceId), ['joe-v1']);
    assert.deepEqual(Array.from(comparison[0].otherOnly, item => item.sourceId), ['station-log']);
    assert.deepEqual(Array.from(comparison[0].pendingAssumptions, item => [item.side, item.sourceId]), [['current', 'Скрытый выход']]);
    assert.equal('score' in comparison[0], false);
    assert.equal(board.compareHypothesisAlternatives(second).length, 1);
    const loaded = restore(JSON.parse(JSON.stringify(board.toJSON())));
    assert.deepEqual(Array.from(loaded.compareHypothesisAlternatives(first)[0].sharedSources, item => item.sourceId), ['bar-photo']);
    board.abandonHypothesis(second);
    assert.equal(board.compareHypothesisAlternatives(first).length, 0);
    assert.equal(board.compareHypothesisAlternatives('missing'), null);
});
test('boards keep hypotheses for a resumed case but clear them when a new case starts', () => {
    const runtime = boardRuntime();
    const board = runtime.create();
    board.setCase('case-001');
    board.addHypothesis('Версия по первому делу');
    board.placeEvidence('telephone_log', 'slot-1');
    const loaded = runtime.restore(JSON.parse(JSON.stringify(board.toJSON())));
    assert.equal(loaded.caseId, 'case-001');
    assert.equal(loaded.setCase('case-001'), false);
    assert.equal(loaded.hypotheses.length, 1);
    assert.equal(loaded.setCase('case-002'), true);
    assert.equal(loaded.hypotheses.length, 0);
    assert.equal(loaded.slots[0].evidenceId, null);
    assert.equal(loaded.evidenceOnBoard.length, 0);
    assert.equal(loaded.addHypothesis('Версия второго дела'), 'hyp-1');
});

test('legacy save adopts current case without losing existing evidence or hypotheses', () => {
    const runtime = boardRuntime();
    const board = runtime.restore({ slots: [{ id: 'slot-1', evidenceId: 'note' }], evidenceOnBoard: ['note'] });
    board.addHypothesis('Неопределённая версия');
    assert.equal(board.setCase('case-001', true), false);
    assert.equal(board.hypotheses.length, 1);
    assert.equal(board.toJSON().caseId, 'case-001');
});


test('source audit flags one witness, shared rumor and revised records without a truth verdict', () => {
    const runtime = boardRuntime();
    const board = runtime.create();
    const id = board.addHypothesis('Два рассказа подтверждают друг друга');
    board.linkHypothesis(id, 'statement', 'claim-a', 'for');
    board.linkHypothesis(id, 'statement', 'claim-b', 'for');
    board.linkHypothesis(id, 'statement', 'claim-old', 'against');
    board.linkHypothesis(id, 'statement', 'claim-missing', 'pending');
    const review = board.reviewHypothesisSources(id, [
        { id: 'claim-a', npcId: 'thomas', topic: 'phone', directObservation: true, status: 'active', corroboratesRumorIds: ['rumor-x'] },
        { id: 'claim-b', npcId: 'thomas', topic: 'phone', directObservation: false, status: 'active', refutesRumorIds: ['rumor-x'] },
        { id: 'claim-old', npcId: 'joe', topic: 'phone', status: 'superseded' }
    ]);
    assert.equal(review.sources[0].origin, 'firsthand_claim');
    assert.equal(review.sources[1].origin, 'unverified');
    assert.ok(review.warnings.some(w => w.type === 'same_witness'));
    assert.ok(review.warnings.some(w => w.type === 'shared_rumor_reference'));
    assert.ok(review.warnings.some(w => w.type === 'superseded'));
    assert.ok(review.warnings.some(w => w.type === 'missing'));
    assert.equal('correct' in review, false);
    assert.equal(board.reviewHypothesisSources('unknown'), null);
});

test('archived testimony remains visible but does not create active source-dependency warnings', () => {
    const board = boardRuntime().create();
    const id = board.addHypothesis('Проверка актуальности источников');
    board.linkHypothesis(id, 'statement', 'current-a', 'for');
    board.linkHypothesis(id, 'statement', 'current-b', 'for');
    board.linkHypothesis(id, 'statement', 'archived', 'against');
    const review = board.reviewHypothesisSources(id, [
        { id: 'current-a', npcId: 'joe', status: 'active', corroboratesRumorIds: ['rumor-shared'] },
        { id: 'current-b', npcId: 'thomas', status: 'active', referencesRumorIds: ['rumor-shared'] },
        { id: 'archived', npcId: 'joe', status: 'superseded', corroboratesRumorIds: ['rumor-shared'] }
    ]);
    assert.ok(review.warnings.some(w => w.type === 'shared_rumor_reference' &&
        w.ids.includes('current-a') && w.ids.includes('current-b')));
    assert.ok(review.warnings.some(w => w.type === 'superseded' && w.ids.includes('archived')));
    assert.equal(review.warnings.some(w => w.type === 'same_witness' && w.ids.includes('archived')), false);
    assert.equal(review.warnings.some(w => w.type === 'shared_rumor_reference' && w.ids.includes('archived')), false);
});

test('rumor inquiry requires observed references, discovered leads and persists without a truth verdict', () => {
    const runtime = boardRuntime();
    const board = runtime.create();
    board.setCase('case-one');
    const hypothesis = board.addHypothesis('Оба свидетеля повторяют один слух');
    board.linkHypothesis(hypothesis, 'statement', 'claim-a', 'pending');
    const statements = [
        { id: 'claim-a', npcId: 'bartender', status: 'active', directObservation: false, corroboratesRumorIds: ['rumor-one'] },
        { id: 'claim-b', npcId: 'waiter', status: 'active', directObservation: true, sourceName: 'Официант' },
        { id: 'old', npcId: 'porter', status: 'superseded', directObservation: true }
    ];
    assert.equal(board.startSourceInquiry(hypothesis, 'unseen', statements), null);
    const id = board.startSourceInquiry(hypothesis, 'rumor-one', statements);
    assert.equal(id, 'inquiry-1');
    assert.equal(board.startSourceInquiry(hypothesis, 'rumor-one', statements), null);
    assert.equal(board.closeSourceInquiry(id, 'Это всего лишь пересказ'), false);
    assert.equal(board.addSourceInquiryLead(id, 'statement', 'old', 'Старая версия', { statements }), false);
    assert.equal(board.addSourceInquiryLead(id, 'evidence', 'unknown', 'Не найдена', { evidenceIds: [] }), false);
    assert.equal(board.addSourceInquiryLead(id, 'statement', 'claim-a', 'Исходный пересказ не является независимым источником', { statements }), false);
    assert.equal(board.addSourceInquiryLead(id, 'statement', 'claim-b', 'Независимое личное наблюдение официанта', { statements }), true);
    assert.equal(board.addSourceInquiryLead(id, 'statement', 'claim-b', 'Повтор', { statements }), false);
    assert.equal(board.addSourceInquiryLead(id, 'evidence', 'log', 'Запись не совпадает со временем', { evidenceIds: ['log'] }), true);
    const restored = runtime.restore(JSON.parse(JSON.stringify(board.toJSON())));
    assert.equal(restored.sourceInquiries[0].leads.length, 2);
    assert.equal(restored.closeSourceInquiry(id, 'Источник всё ещё неизвестен'), true);
    assert.equal(restored.addSourceInquiryLead(id, 'evidence', 'new', 'Поздно', { evidenceIds: ['new'] }), false);
    assert.equal('verdict' in restored.sourceInquiries[0], false);
    assert.equal(restored.setCase('case-two'), true);
    assert.equal(restored.sourceInquiries.length, 0);
    assert.equal(restored.nextInquiryId, 1);
});

test('investigation checklist tracks player-created source inquiries without inventing evidence', () => {
    const runtime = boardRuntime();
    const board = runtime.create();
    board.setCase('case-002');
    const hypothesis = board.addHypothesis('Слух о <посетителе>');
    board.linkHypothesis(hypothesis, 'statement', 'claim-a', 'pending');
    const statements = [
        { id: 'claim-a', npcId: 'bartender', status: 'active', directObservation: false, corroboratesRumorIds: ['rumor-one'] },
        { id: 'claim-b', npcId: 'waiter', status: 'active', directObservation: true, sourceName: 'Официант' }
    ];
    const inquiry = board.startSourceInquiry(hypothesis, 'rumor-one', statements);
    const leads = () => board.getInvestigationChecklist({ statements }).nextActions.filter(item => item.id === inquiry);
    assert.equal(leads().length, 1);
    assert.equal(leads()[0].status, 'pending');
    assert.match(leads()[0].text, /Найдите доступное показание/);
    assert.doesNotMatch(leads()[0].text, /личность посетителя установлена/);
    assert.equal(board.addSourceInquiryLead(inquiry, 'statement', 'claim-a', 'Это пересказ', { statements }), false);
    assert.equal(board.addSourceInquiryLead(inquiry, 'statement', 'claim-b', 'Независимое личное наблюдение', { statements }), true);
    assert.equal(leads()[0].status, 'available');
    const loaded = runtime.restore(JSON.parse(JSON.stringify(board.toJSON())));
    assert.equal(loaded.getInvestigationChecklist({ statements }).nextActions.find(item => item.id === inquiry).status, 'available');
    board.closeSourceInquiry(inquiry, 'Пока не доказано');
    assert.equal(leads()[0].status, 'checked');
    assert.match(leads()[0].text, /не как установленный факт/);
    board.setCase('case-001');
    assert.equal(board.getInvestigationChecklist().nextActions.some(item => item.id === inquiry), false);
});

test('hearsay can initiate a source inquiry without being labelled firsthand evidence', () => {
    const { create } = boardRuntime();
    const board = create();
    const hypothesis = board.addHypothesis('Слова Джо пришли от Лоры');
    board.linkHypothesis(hypothesis, 'statement', 'joe-lora', 'pending');
    const claims = [{ id: 'joe-lora', npcId: 'bartender', directObservation: false,
        referencesRumorIds: ['detective-overstated-visitor-identity'] }];
    const review = board.reviewHypothesisSources(hypothesis, claims);
    assert.equal(review.sources[0].origin, 'unverified');
    assert.equal(review.sources[0].linkedRumorIds[0], 'detective-overstated-visitor-identity');
    assert.ok(board.startSourceInquiry(hypothesis, 'detective-overstated-visitor-identity', claims));
});

test('document chronology uses discovered evidence only and does not infer an alibi or caller identity', () => {
    const context = vm.createContext({ events: { emit() {} }, getObjectById: id => ({
        isEvidence: id !== 'decoration', timelineFacts: id === 'exchange' ? [
            { id: 'request', minute: 1338, label: 'Request received', scope: 'district', caveat: 'Caller unknown' }
        ] : id === 'ticket' ? [
            { id: 'failed', minute: 1325, label: 'Test failed', scope: 'booth' },
            { id: 'bad', minute: 1500, label: 'Invalid time', scope: 'booth' }
        ] : id === 'photo' ? [
            { id: 'photo-undated', minute: null, label: 'Exposure', scope: 'bar', certainty: 'unknown' }
        ] : id === 'tram' ? [
            { id: 'tram-stop', minute: 1335, label: 'Tram near bar', scope: 'stop', certainty: 'approximate', uncertaintyMinutes: 10 }
        ] : []
    }) });
    vm.runInContext(readFileSync(resolve('assets/js/systems/board.js'), 'utf8'), context);
    const board = vm.runInContext('new InvestigationBoard()', context);
    assert.equal(board.getEvidenceChronology(['exchange']).length, 1);
    assert.equal(board.compareChronologyFacts('failed', 'request', ['exchange']), null);
    const records = board.getEvidenceChronology(['exchange', 'ticket', 'ticket', 'decoration']);
    assert.deepEqual(Array.from(records, item => item.id), ['failed', 'request']);
    const comparison = board.compareChronologyFacts('failed', 'request', ['exchange', 'ticket']);
    assert.equal(comparison.minutesApart, 13);
    assert.equal(comparison.sameScope, false);
    assert.equal('culprit' in comparison, false);
    assert.equal('contradiction' in comparison, false);
    const unknown = board.getEvidenceChronology(['photo', 'exchange']);
    assert.deepEqual(Array.from(unknown, item => item.id), ['request', 'photo-undated']);
    assert.equal(board.compareChronologyFacts('photo-undated', 'request', ['photo', 'exchange']), null);
    const approximate = board.compareChronologyFacts('tram-stop', 'request', ['tram', 'exchange']);
    assert.equal(approximate.minutesApart, null);
    assert.equal(approximate.temporalRelation, 'overlap_possible');
    assert.match(approximate.warning, /пересекаются/);
    assert.equal('contradiction' in approximate, false);
});

test('chronology compares explicit uncertainty windows without inventing precision', () => {
    const facts = {
        first: [{ id: 'first-event', minute: 120, label: 'First', scope: 'street', certainty: 'approximate', uncertaintyMinutes: 5 }],
        second: [{ id: 'second-event', minute: 140, label: 'Second', scope: 'station', certainty: 'recorded', uncertaintyMinutes: 2 }],
        overlap: [{ id: 'overlap-event', minute: 130, label: 'Overlap', scope: 'bar', certainty: 'approximate', uncertaintyMinutes: 15 }],
        unknown: [{ id: 'unknown-event', minute: 130, label: 'Unknown', scope: 'bar', certainty: 'approximate' }],
        invalid: [{ id: 'invalid-window', minute: 5, label: 'Invalid edge', scope: 'bar', certainty: 'approximate', uncertaintyMinutes: 10 }]
    };
    const context = vm.createContext({ events: { emit() {} }, getObjectById: id =>
        facts[id] ? { isEvidence: true, timelineFacts: facts[id] } : null });
    vm.runInContext(readFileSync(resolve('assets/js/systems/board.js'), 'utf8'), context);
    const board = vm.runInContext('new InvestigationBoard()', context);
    const ordered = board.compareChronologyFacts('first-event', 'second-event', ['first', 'second']);
    assert.deepEqual({ ...ordered.firstWindow }, { start: 115, end: 125 });
    assert.deepEqual({ ...ordered.secondWindow }, { start: 138, end: 142 });
    assert.equal(ordered.temporalRelation, 'first_before_second');
    assert.equal(ordered.minutesApart, null);
    const overlapping = board.compareChronologyFacts('first-event', 'overlap-event', ['first', 'overlap']);
    assert.equal(overlapping.temporalRelation, 'overlap_possible');
    assert.equal(overlapping.minutesApart, null);
    const unknown = board.compareChronologyFacts('unknown-event', 'second-event', ['unknown', 'second']);
    assert.equal(unknown.temporalRelation, 'unknown');
    const invalid = board.compareChronologyFacts('invalid-window', 'second-event', ['invalid', 'second']);
    assert.equal(invalid.temporalRelation, 'unknown');
    assert.equal('contradiction' in ordered, false);
});
test('chronology refuses ambiguous fact IDs across discovered documents', () => {
    const objects = {
        first: [{ id: 'arrival', minute: 120, label: 'Arrival in the bar', scope: 'bar', certainty: 'recorded' }],
        second: [{ id: 'arrival', minute: 135, label: 'Arrival at the station', scope: 'station', certainty: 'recorded' }],
        exit: [{ id: 'exit', minute: 150, label: 'Departure', scope: 'street', certainty: 'recorded' }]
    };
    const context = vm.createContext({ events: { emit() {} }, getObjectById: id =>
        objects[id] ? { isEvidence: true, timelineFacts: objects[id] } : null });
    vm.runInContext(readFileSync(resolve('assets/js/systems/board.js'), 'utf8'), context);
    const board = vm.runInContext('new InvestigationBoard()', context);
    const discovered = ['first', 'second', 'exit'];
    assert.equal(board.getEvidenceChronology(discovered).filter(f => f.id === 'arrival').length, 2);
    assert.equal(board.compareChronologyFacts('arrival', 'exit', discovered), null);
    assert.equal(board.proposeChronologyOrder('arrival', 'exit', 'before', discovered), null);
    assert.equal(board.proposeChronologyCause('arrival', 'exit', 'Возможная связь', '', discovered), null);
    assert.equal(board.proposeChronologyOrder('arrival', 'exit', 'before', ['first', 'exit']).status, 'consistent');
});

test('alternative investigation versions remain separate, grouped and non-ranking across saves', () => {
    const { create } = boardRuntime();
    const board = create();
    const first = board.addHypothesis('Кейн действовал один');
    board.linkHypothesis(first, 'evidence', 'powder-residue', 'for');
    const second = board.createAlternativeHypothesis(first, 'Кейну помог сообщник');
    assert.ok(second);
    board.linkHypothesis(second, 'statement', 'joe-statement', 'pending');
    const alternatives = board.getHypothesisAlternatives(first);
    assert.deepEqual(Array.from(alternatives, item => item.id), [first, second]);
    assert.equal(alternatives[0].links[0].stance, 'for');
    assert.equal(alternatives[1].links[0].stance, 'pending');
    assert.equal('score' in alternatives[0], false);
    assert.equal(board.createAlternativeHypothesis('missing', 'Неизвестная версия'), null);
    const restored = boardRuntime().restore(JSON.parse(JSON.stringify(board.toJSON())));
    assert.deepEqual(Array.from(restored.getHypothesisAlternatives(second), item => item.id), [first, second]);
    assert.equal(restored.getHypothesisAlternatives(first)[1].status, 'open');
});

test('player chronology proposals persist as sourced hypotheses without turning time order into guilt', () => {
    const context = vm.createContext({ events: { emit() {} }, getObjectById: id => ({ isEvidence: true,
        timelineFacts: id === 'photo' ? [{ id: 'photo-event', minute: null, label: 'Photo', scope: 'bar' }] :
            id === 'tram' ? [{ id: 'tram-event', minute: 1335, label: 'Tram', scope: 'stop', certainty: 'approximate' }] :
            id === 'log' ? [{ id: 'log-event', minute: 1338, label: 'Log', scope: 'station', certainty: 'recorded' }] :
            id === 'ticket' ? [{ id: 'ticket-event', minute: 1325, label: 'Ticket', scope: 'booth', certainty: 'recorded' }] : []
    }) });
    vm.runInContext(readFileSync(resolve('assets/js/systems/board.js'), 'utf8'), context);
    const board = vm.runInContext('new InvestigationBoard()', context);
    assert.equal(board.proposeChronologyOrder('photo-event', 'log-event', 'before', ['log']), null);
    assert.equal(board.proposeChronologyOrder('log-event', 'log-event', 'before', ['log']), null);
    const unknown = board.proposeChronologyOrder('photo-event', 'log-event', 'before', ['photo', 'log']);
    assert.equal(unknown.status, 'unverified');
    const approximate = board.proposeChronologyOrder('tram-event', 'log-event', 'before', ['tram', 'log']);
    assert.equal(approximate.status, 'unverified');
    const consistent = board.proposeChronologyOrder('ticket-event', 'log-event', 'before', ['ticket', 'log']);
    assert.equal(consistent.status, 'consistent');
    const conflict = board.proposeChronologyOrder('ticket-event', 'log-event', 'after', ['ticket', 'log']);
    assert.equal(conflict.status, 'conflicts');
    const saved = JSON.parse(JSON.stringify(board.toJSON()));
    const restored = vm.runInContext('InvestigationBoard.fromJSON', context)(saved);
    assert.equal(restored.hypotheses.length, 4);
    assert.ok(restored.hypotheses.every(h => h.links.every(l => l.stance === 'pending')));
    assert.equal(restored.hypotheses[3].history.at(-1).status, 'conflicts');
    assert.equal('culprit' in restored.hypotheses[3], false);
});

test('causal links require an explanation and accessible independent leads, never imply proof', () => {
    const objects = {
        photo: [{ id: 'photo-event', minute: null, label: 'Photo', scope: 'bar' }],
        log: [{ id: 'log-event', minute: 1338, label: 'Log', scope: 'station', certainty: 'recorded' }],
        witness: [],
        hidden: []
    };
    const context = vm.createContext({ events: { emit() {} }, getObjectById: id =>
        objects[id] ? { isEvidence: true, timelineFacts: objects[id] } : null });
    vm.runInContext(readFileSync(resolve('assets/js/systems/board.js'), 'utf8'), context);
    const board = vm.runInContext('new InvestigationBoard()', context);
    assert.equal(board.proposeChronologyCause('photo-event', 'log-event', '', '', ['photo', 'log']), null);
    assert.equal(board.proposeChronologyCause('photo-event', 'photo-event', 'Because', '', ['photo', 'log']), null);
    assert.equal(board.proposeChronologyCause('photo-event', 'log-event', 'Because', 'hidden', ['photo', 'log']), null);
    assert.equal(board.proposeChronologyCause('photo-event', 'log-event', 'Because', 'photo', ['photo', 'log']), null);
    assert.equal(board.proposeChronologyCause('photo-event', 'log-event', 'Because', 'log', ['photo', 'log']), null);
    const without = board.proposeChronologyCause('photo-event', 'log-event', 'A possible chain', '', ['photo', 'log']);
    assert.equal(without.status, 'unverified');
    assert.equal(without.hasIndependentLead, false);
    const withLead = board.proposeChronologyCause('photo-event', 'log-event', 'A witness might explain this', 'witness', ['photo', 'log', 'witness']);
    assert.equal(withLead.status, 'unverified');
    assert.equal(withLead.hasIndependentLead, true);
    const restored = vm.runInContext('InvestigationBoard.fromJSON', context)(JSON.parse(JSON.stringify(board.toJSON())));
    assert.equal(restored.hypotheses.length, 2);
    assert.equal(restored.hypotheses[1].links.length, 3);
    assert.ok(restored.hypotheses[1].links.every(link => link.stance === 'pending'));
    assert.equal(restored.hypotheses[1].history.at(-1).action, 'causal_link_proposed');
    assert.equal(restored.hypotheses[1].history.at(-1).explanation, 'A witness might explain this');
    assert.equal('culprit' in restored.hypotheses[1], false);
});

test('independent causal evidence assessments preserve both sides without declaring causality proven', () => {
    const objects = {
        photo: [{ id: 'photo-event', minute: null, label: 'Photo', scope: 'bar' }],
        log: [{ id: 'log-event', minute: 1338, label: 'Log', scope: 'station' }],
        witness: [], counter: [], hidden: []
    };
    const context = vm.createContext({ events: { emit() {} }, getObjectById: id =>
        objects[id] ? { isEvidence: true, timelineFacts: objects[id] } : null });
    vm.runInContext(readFileSync(resolve('assets/js/systems/board.js'), 'utf8'), context);
    const board = vm.runInContext('new InvestigationBoard()', context);
    const proposal = board.proposeChronologyCause('photo-event', 'log-event', 'What connected them?', 'witness', ['photo', 'log', 'witness']);
    const id = proposal.id;
    assert.equal(board.assessChronologyCause(id, 'photo', 'for', 'Not independent', ['photo', 'log']), null);
    assert.equal(board.assessChronologyCause(id, 'hidden', 'against', 'Not discovered', ['photo', 'log']), null);
    assert.equal(board.assessChronologyCause(id, 'witness', 'for', '', ['photo', 'log', 'witness']), null);
    const support = board.assessChronologyCause(id, 'witness', 'for', 'The witness heard a call', ['photo', 'log', 'witness']);
    assert.equal(support.supporting, 1);
    assert.equal(support.status, 'unverified');
    assert.equal(board.assessChronologyCause(id, 'witness', 'against', 'Contradiction', ['photo', 'log', 'witness']), null);
    const challenge = board.assessChronologyCause(id, 'counter', 'against', 'The log was unrelated', ['photo', 'log', 'counter']);
    assert.equal(challenge.challenging, 1);
    assert.equal(challenge.supporting, 1);
    assert.equal(challenge.status, 'unverified');
    const restored = vm.runInContext('InvestigationBoard.fromJSON', context)(JSON.parse(JSON.stringify(board.toJSON())));
    assert.equal(restored.getChronologyCauseAssessment(id).challenging, 1);
    assert.equal(restored.getChronologyCauseAssessment(id).supporting, 1);
    assert.equal(restored.hypotheses[0].links.find(link => link.sourceId === 'witness').stance, 'for');
    assert.equal(restored.hypotheses[0].links.find(link => link.sourceId === 'counter').stance, 'against');
    assert.equal(restored.getChronologyCauseAssessment('unknown'), null);
    assert.equal(restored.abandonHypothesis(id), true);
    assert.equal(restored.assessChronologyCause(id, 'hidden', 'for', 'Too late', ['photo', 'log', 'hidden']), null);
});

test('causal follow-up question is gated by contrary evidence, tied to a witness and persists once discussed', () => {
    const objects = { photo: [{ id: 'photo-event', minute: null, label: 'Photo', scope: 'bar' }],
        log: [{ id: 'log-event', minute: 1338, label: 'Log', scope: 'station' }], counter: [] };
    const context = vm.createContext({ events: { emit() {} }, getObjectById: id =>
        objects[id] ? { isEvidence: true, timelineFacts: objects[id] } : null });
    vm.runInContext(readFileSync(resolve('assets/js/systems/board.js'), 'utf8'), context);
    const board = vm.runInContext('new InvestigationBoard()', context);
    const id = board.proposeChronologyCause('photo-event', 'log-event', 'Maybe', '', ['photo', 'log']).id;
    const statements = [{ npcId: 'waiter', id: 'statement-1', status: 'active' },
        { npcId: 'rival', id: 'statement-2', status: 'superseded' }];
    assert.equal(board.prepareCausalQuestion(id, 'waiter', statements), false);
    assert.ok(board.assessChronologyCause(id, 'counter', 'against', 'It may be unrelated', ['photo', 'log', 'counter']));
    assert.equal(board.prepareCausalQuestion(id, 'rival', statements), false);
    assert.equal(board.prepareCausalQuestion(id, 'waiter', statements), true);
    assert.equal(board.prepareCausalQuestion(id, 'waiter', statements), false);
    assert.equal(board.getPreparedCausalQuestion('rival'), null);
    assert.equal(board.getPreparedCausalQuestion('waiter').hypothesisId, id);
    const restored = vm.runInContext('InvestigationBoard.fromJSON', context)(JSON.parse(JSON.stringify(board.toJSON())));
    assert.equal(restored.getPreparedCausalQuestion('waiter').hypothesisId, id);
    assert.equal(restored.discussCausalQuestion('waiter'), true);
    assert.equal(restored.discussCausalQuestion('waiter'), false);
    assert.equal(restored.getPreparedCausalQuestion('waiter'), null);
    assert.equal(vm.runInContext('InvestigationBoard.fromJSON', context)(JSON.parse(JSON.stringify(restored.toJSON())))
        .getPreparedCausalQuestion('waiter'), null);
});

test('alibi reconstructions flag overlapping locations without deciding whether the witness lied', () => {
    const runtime = boardRuntime();
    const board = runtime.create();
    board.setCase('case-002');
    const source = { statements: [{ id: 'joe', status: 'active' }], evidenceIds: ['telephone_log'] };
    const a = { subject: 'Кейн', location: 'Бар', startMinute: 1320, endMinute: 1350,
        precision: 'approximate', kind: 'statement', sourceId: 'joe' };
    assert.equal(board.addAlibiClaim({ ...a, sourceId: 'missing' }, source), null);
    assert.equal(board.addAlibiClaim({ ...a, startMinute: 1400, endMinute: 1300 }, source), null);
    assert.equal(board.addAlibiClaim({ ...a, startMinute: -1 }, source), null);
    const first = board.addAlibiClaim(a, source);
    assert.equal(first, 'alibi-1');
    assert.equal(board.addAlibiClaim(a, source), null);
    const second = board.addAlibiClaim({ ...a, location: 'Переулок', startMinute: 1340, endMinute: 1360,
        precision: 'exact', kind: 'evidence', sourceId: 'telephone_log' }, source);
    assert.equal(second, 'alibi-2');
    const [warning] = board.reviewAlibiClaims();
    assert.equal(warning.status, 'needs_verification');
    assert.match(warning.reason, /приблизительные/);
    assert.equal('lie' in warning, false);
    const restored = runtime.restore(JSON.parse(JSON.stringify(board.toJSON())));
    assert.equal(restored.alibiClaims.length, 2);
    assert.equal(restored.nextAlibiId, 3);
    assert.equal(restored.removeAlibiClaim(first), true);
    assert.equal(restored.reviewAlibiClaims().length, 0);
    assert.equal(restored.setCase('case-001'), true);
    assert.equal(restored.alibiClaims.length, 0);
    assert.equal(restored.nextAlibiId, 1);
});

test('alibi review checks the existing minimum travel cost without inventing geographic routes', () => {
    const runtime = boardRuntime();
    const board = runtime.create();
    const context = { statements: [{ id: 'witness', status: 'active' }], evidenceIds: ['ticket'] };
    const first = board.addAlibiClaim({ subject: 'Кейн', location: 'Бар', startMinute: 1320, endMinute: 1325,
        precision: 'exact', kind: 'statement', sourceId: 'witness' }, context);
    const second = board.addAlibiClaim({ subject: 'Кейн', location: 'Телефонная станция', startMinute: 1335, endMinute: 1340,
        precision: 'exact', kind: 'evidence', sourceId: 'ticket' }, context);
    assert.ok(first && second);
    assert.equal(board.reviewAlibiClaims().length, 0);
    const [finding] = board.reviewAlibiClaims(20);
    assert.equal(finding.status, 'travel_time_tight');
    assert.equal(finding.gapMinutes, 10);
    assert.equal(finding.minimumTravelMinutes, 20);
    assert.match(finding.reason, /обычный переход в игре занимает 20 мин/);
    assert.equal('route' in finding, false);
    assert.equal('distance' in finding, false);
    const enoughTime = board.reviewAlibiClaims(5);
    assert.equal(enoughTime.length, 0);
});

test('linked, visited locations warn about opening hours without treating closure as proof', () => {
    const runtime = boardRuntime();
    const board = runtime.create();
    const visited = [{ id: 'bar', name: 'Бар Джо', hours: { open: 16, close: 2 } },
        { id: 'station', name: 'Станция', hours: { open: 7, close: 23 } },
        { id: 'street', name: 'Улица', hours: { open: 0, close: 24 } }];
    const context = { statements: [{ id: 'witness', status: 'active' }], locations: visited };
    const add = (id, startMinute, endMinute) => board.addAlibiClaim({ subject: 'Джо',
        location: 'Версия свидетеля', locationId: id, startMinute, endMinute,
        precision: 'exact', kind: 'statement', sourceId: 'witness' }, context);
    assert.equal(add('secret', 1200, 1210), null, 'unknown places cannot be linked');
    assert.ok(add('bar', 60, 90), 'overnight bar is open before 02:00');
    assert.ok(add('bar', 120, 135), 'bar closes at 02:00');
    assert.ok(add('bar', 60, 1080), 'the interior closed period must be detected');
    assert.ok(add('station', 1380, 1390), 'station closes at 23:00');
    assert.ok(add('street', 0, 1439), '24-hour places never warn');
    const findings = board.reviewAlibiLocationHours(visited);
    assert.equal(findings.length, 3);
    assert.ok(findings.every(f => f.status === 'outside_public_hours'));
    assert.ok(findings.every(f => /не доказательство отсутствия/.test(f.reason)));
    assert.equal(board.reviewAlibiLocationHours([]).length, 0, 'unknown location schedule must not leak');
    const restored = runtime.restore(JSON.parse(JSON.stringify(board.toJSON())));
    assert.equal(restored.alibiClaims[0].locationId, 'bar');
    assert.equal(restored.reviewAlibiLocationHours(visited).length, 3);
    const legacy = board.toJSON();
    delete legacy.alibiClaims[0].locationId;
    assert.equal(runtime.restore(legacy).alibiClaims[0].locationId, null);
});

test('investigation access requirements are advisory and never become proof that an NPC could not enter', () => {
    const runtime = boardRuntime();
    const board = runtime.create();
    const locations = [
        { id: 'private_house', name: 'Частный дом', requiresItem: 'search_warrant', hours: { open: 8, close: 20 } },
        { id: 'public_square', name: 'Площадь', hours: { open: 0, close: 24 } }
    ];
    const context = { statements: [{ id: 'witness', status: 'active' }], locations };
    const add = (locationId, location) => board.addAlibiClaim({
        subject: 'Анна', location, locationId, startMinute: 600, endMinute: 610,
        precision: 'exact', kind: 'statement', sourceId: 'witness'
    }, context);
    assert.ok(add('private_house', 'Частный дом'));
    assert.ok(add('public_square', 'Площадь'));
    const [finding] = board.reviewAlibiAccessRestrictions(locations);
    assert.equal(finding.status, 'investigator_access_gate');
    assert.equal(finding.requirement, 'search_warrant');
    assert.match(finding.reason, /не доказывает/);
    assert.equal(board.reviewAlibiAccessRestrictions([locations[1]]).length, 0,
        'undiscovered locations must not reveal access requirements');
    assert.equal(board.reviewAlibiAccessRestrictions([]).length, 0);
    const restored = runtime.restore(JSON.parse(JSON.stringify(board.toJSON())));
    assert.equal(restored.reviewAlibiAccessRestrictions(locations).length, 1);
});

test('authored travel routes respect direction, visited stops and uncertain timing', () => {
    const runtime = boardRuntime();
    const board = runtime.create();
    const locations = [{ id: 'bar', name: 'Бар' }, { id: 'alley', name: 'Переулок' },
        { id: 'booth', name: 'Будка' }, { id: 'depot', name: 'Депо' }];
    const edges = [
        { from: 'bar', to: 'alley', minutes: 6, bidirectional: true },
        { from: 'alley', to: 'booth', minutes: 13, bidirectional: true },
        { from: 'booth', to: 'depot', minutes: 8 }
    ];
    const ctx = { statements: [{ id: 'w', status: 'active' }], locations };
    const claim = (locationId, from, to, subject = 'Кейн') => board.addAlibiClaim({
        subject, location: locationId, locationId, startMinute: from, endMinute: to,
        precision: 'approximate', kind: 'statement', sourceId: 'w'
    }, ctx);
    assert.ok(claim('bar', 1320, 1325));
    assert.ok(claim('booth', 1335, 1340));
    const [finding] = board.reviewAlibiRoutes(edges, locations);
    assert.equal(finding.status, 'route_time_tight');
    assert.equal(finding.estimatedMinutes, 19);
    assert.equal(finding.availableMinutes, 10);
    assert.deepEqual(Array.from(finding.routeLocationIds), ['bar', 'alley', 'booth']);
    assert.match(finding.reason, /не доказательство невозможности/);
    assert.equal(board.reviewAlibiRoutes(edges, [locations[0], locations[2]]).length, 0,
        'undiscovered intermediate stops cannot appear in the route');
    assert.equal(board.reviewAlibiRoutes([], locations).length, 0, 'unmapped routes are unknown, not impossible');
    assert.ok(claim('depot', 1350, 1355));
    assert.equal(board.reviewAlibiRoutes(edges, locations).length, 2);
    const restored = runtime.restore(JSON.parse(JSON.stringify(board.toJSON())));
    assert.equal(restored.reviewAlibiRoutes(edges, locations).length, 2);
    const directed = runtime.create();
    const directedCtx = { statements: [{ id: 'w', status: 'active' }], locations };
    assert.ok(directed.addAlibiClaim({ subject: 'Джо', location: 'Будка', locationId: 'booth',
        startMinute: 1000, endMinute: 1005, precision: 'exact', kind: 'statement', sourceId: 'w' }, directedCtx));
    assert.ok(directed.addAlibiClaim({ subject: 'Джо', location: 'Бар', locationId: 'bar',
        startMinute: 1010, endMinute: 1015, precision: 'exact', kind: 'statement', sourceId: 'w' }, directedCtx));
    assert.equal(directed.reviewAlibiRoutes([{ from: 'bar', to: 'booth', minutes: 30 }], locations).length, 0,
        'directed edge must not imply travel in the opposite direction');
});

test('alibi route window review respects explicit uncertainty and never treats unknown paths as impossible', () => {
    const runtime = boardRuntime();
    const board = runtime.create();
    const locations = [{ id: 'bar', name: 'Бар' }, { id: 'alley', name: 'Переулок' }, { id: 'booth', name: 'Будка' }, { id: 'unknown', name: 'Неизвестное место' }];
    const context = { statements: [{ id: 'w', status: 'active' }], locations };
    const add = (locationId, startMinute, endMinute, precision = 'exact', uncertaintyMinutes = null) => board.addAlibiClaim({
        subject: 'Кейн', location: locationId, locationId, startMinute, endMinute, precision, uncertaintyMinutes, kind: 'statement', sourceId: 'w'
    }, context);
    add('bar', 600, 605, 'approximate', 3);
    add('booth', 618, 623, 'approximate', 2);
    const edges = [{ from: 'bar', to: 'alley', minutes: 12, bidirectional: true }, { from: 'alley', to: 'booth', minutes: 13, bidirectional: true }];
    const tight = board.reviewAlibiRouteWindows(edges, locations)[0];
    assert.equal(tight.status, 'route_time_tight');
    assert.equal(tight.estimatedMinutes, 25);
    assert.equal(tight.availableMinutesMin, 8);
    assert.equal(tight.availableMinutesMax, 18);
    assert.match(tight.reason, /альтернативный путь ещё не исключён/);
    const hiddenShortcut = { from: 'bar', to: 'booth', minutes: 3, bidirectional: true, requiresEvidence: 'service_passage_plan' };
    const beforeDiscovery = board.reviewAlibiRouteWindows([...edges, hiddenShortcut], locations, []);
    assert.equal(beforeDiscovery[0].status, 'route_time_tight', 'undiscovered shortcut must not affect the reconstruction');
    const afterDiscovery = board.reviewAlibiRouteWindows([...edges, hiddenShortcut], locations, ['service_passage_plan']);
    assert.equal(afterDiscovery[0].status, 'plausible', 'discovered evidence unlocks the shorter route and revises the conclusion');
    assert.deepEqual(Array.from(afterDiscovery[0].routeLocationIds), ['bar', 'booth']);
    assert.equal(board.reviewAlibiRouteWindows([...edges, { ...hiddenShortcut, requiresEvidence: 'unknown_evidence' }], locations, ['service_passage_plan'])[0].status, 'route_time_tight');
    const loaded = runtime.restore(JSON.parse(JSON.stringify(board.toJSON())));
    assert.equal(loaded.alibiClaims[0].uncertaintyMinutes, 3);
    assert.equal(loaded.reviewAlibiRouteWindows(edges, locations)[0].status, 'route_time_tight');
    const plausible = runtime.create();
    const addP = (locationId, startMinute, endMinute) => plausible.addAlibiClaim({ subject: 'Джо', location: locationId, locationId,
        startMinute, endMinute, precision: 'exact', kind: 'statement', sourceId: 'w' }, context);
    addP('bar', 600, 605); addP('booth', 630, 635);
    assert.equal(plausible.reviewAlibiRouteWindows(edges, locations)[0].status, 'plausible');
    const unknown = runtime.create();
    const addU = (locationId, startMinute, endMinute) => unknown.addAlibiClaim({ subject: 'Анна', location: locationId, locationId,
        startMinute, endMinute, precision: 'approximate', kind: 'statement', sourceId: 'w' }, context);
    addU('bar', 600, 605); addU('booth', 612, 617);
    assert.equal(unknown.reviewAlibiRouteWindows(edges, locations)[0].status, 'insufficient_data');
    assert.equal(unknown.reviewAlibiRouteWindows([], locations)[0].status, 'insufficient_data');
    const invalid = runtime.create();
    assert.equal(invalid.addAlibiClaim({ subject: 'X', location: 'Бар', locationId: 'bar', startMinute: 1, endMinute: 2,
        precision: 'exact', uncertaintyMinutes: 721, kind: 'statement', sourceId: 'w' }, context), null);
});
test('route follow-up requires a real pair of alibi claims and survives only its own case', () => {
    const runtime = boardRuntime();
    const board = runtime.create();
    board.setCase('case-002');
    const context = { statements: [{ id: 'w', status: 'active' }] };
    const add = (location, startMinute) => board.addAlibiClaim({
        subject: 'Кейн', location, startMinute, endMinute: startMinute + 5,
        precision: 'exact', kind: 'statement', sourceId: 'w'
    }, context);
    const first = add('Бар', 1200), second = add('Будка', 1210);
    assert.equal(board.prepareRouteQuestion({ status: 'route_time_tight', ids: ['fake', second] }, 'business_rival'), false);
    const finding = { status: 'route_time_tight', ids: [first, second] };
    assert.equal(board.prepareRouteQuestion(finding, 'business_rival'), true);
    assert.equal(board.prepareRouteQuestion(finding, 'business_rival'), false);
    assert.equal(board.hasPreparedRouteQuestion('business_rival'), true);
    const restored = runtime.restore(JSON.parse(JSON.stringify(board.toJSON())));
    assert.equal(restored.hasPreparedRouteQuestion('business_rival'), true);
    const discussed = runtime.restore(JSON.parse(JSON.stringify(board.toJSON())));
    assert.equal(discussed.markRouteQuestionDiscussed('business_rival'), true);
    assert.equal(discussed.markRouteQuestionDiscussed('business_rival'), false);
    assert.equal(discussed.hasPreparedRouteQuestion('business_rival'), false);
    assert.equal(discussed.hasDiscussedRouteQuestion('business_rival'), true);
    const discussedRestored = runtime.restore(JSON.parse(JSON.stringify(discussed.toJSON())));
    assert.equal(discussedRestored.hasDiscussedRouteQuestion('business_rival'), true);
    assert.match(discussedRestored.getInvestigationChecklist().nextAction, /уже задан/);
    const cancelled = runtime.restore(JSON.parse(JSON.stringify(board.toJSON())));
    assert.equal(cancelled.cancelRouteQuestion('business_rival'), true);
    assert.equal(cancelled.cancelRouteQuestion('business_rival'), false);
    assert.equal(cancelled.hasPreparedRouteQuestion('business_rival'), false);
    assert.equal(cancelled.alibiClaims.length, 2, 'cancelling a question must not delete underlying statements');
    assert.equal(restored.removeAlibiClaim(first), true);
    assert.equal(restored.hasPreparedRouteQuestion('business_rival'), false);
    restored.setCase('case-001');
    assert.equal(restored.routeQuestions.length, 0);
    const legacy = board.toJSON();
    delete legacy.routeQuestions;
    assert.equal(runtime.restore(legacy).hasPreparedRouteQuestion('business_rival'), false);
});

test('alibi UI only offers visited locations from the current case, including its sublocations', () => {
    const locationById = {
        bar_joe: { id: 'bar_joe', name: 'Бар' },
        hotel_grand: { id: 'hotel_grand', name: 'Отель' },
        hotel_room_304: { id: 'hotel_room_304', name: 'Номер', parentLocation: 'hotel_grand' },
        telephone_exchange: { id: 'telephone_exchange', name: 'Станция' }
    };
    const context = vm.createContext({ getLocationById: id => locationById[id],
        document: { getElementById: () => null }, events: { on() {} } });
    vm.runInContext(readFileSync(resolve('assets/js/ui/boardUI.js'), 'utf8'), context);
    const ui = vm.runInContext('Object.create(BoardUI.prototype)', context);
    ui.locationManager = { visitedLocations: new Set(Object.keys(locationById)),
        activeCaseData: { id: 'case-001', locations: ['hotel_grand'], startLocation: 'hotel_grand' } };
    assert.deepEqual(Array.from(ui._knownAlibiLocations(), loc => loc.id), ['hotel_grand', 'hotel_room_304']);
    ui.locationManager.activeCaseData = { id: 'case-002', locations: ['bar_joe', 'telephone_exchange'], startLocation: 'bar_joe' };
    assert.deepEqual(Array.from(ui._knownAlibiLocations(), loc => loc.id), ['bar_joe', 'telephone_exchange']);
    ui.locationManager.activeCaseData = null;
    assert.equal(ui._knownAlibiLocations().length, 0);
});

test('alibi UI shows a persistent next step for an active route question and hides it after cancellation', () => {
    const runtime = boardRuntime();
    const board = runtime.create();
    board.setCase('case-002');
    const locations = [{ id: 'bar', name: 'Бар' }, { id: 'booth', name: 'Будка' }];
    const ctx = { statements: [{ id: 'w', status: 'active' }], locations };
    const add = (id, startMinute) => board.addAlibiClaim({ subject: 'Кейн', location: id,
        locationId: id, startMinute, endMinute: startMinute + 5,
        precision: 'exact', kind: 'statement', sourceId: 'w' }, ctx);
    const first = add('bar', 1300), second = add('booth', 1310);
    const findings = board.reviewAlibiRoutes([{ from: 'bar', to: 'booth', minutes: 20 }], locations);
    assert.equal(findings.length, 1);
    const context = vm.createContext({ CONFIG: { time: { costs: { travel: 20 } } },
        getObjectById: () => null, getLocationById: id => locations.find(l => l.id === id),
        document: { getElementById: () => null }, events: { on() {} } });
    vm.runInContext(readFileSync(resolve('assets/js/ui/boardUI.js'), 'utf8'), context);
    const ui = vm.runInContext('Object.create(BoardUI.prototype)', context);
    ui.board = board;
    ui.inventory = { evidence: [] };
    ui.memoryService = { getStatements: () => [{ id: 'w', status: 'active', sourceName: 'Свидетель' }] };
    ui.locationManager = { visitedLocations: new Set(['bar', 'booth']),
        activeCaseData: { id: 'case-002', locations: ['bar', 'booth'], alibiRoutes: [{ from: 'bar', to: 'booth', minutes: 20 }] } };
    assert.match(ui._renderAlibiReconstruction(), /ПОДГОТОВИТЬ ВОПРОС КЕЙНУ/);
    assert.ok(board.prepareRouteQuestion(findings[0], 'business_rival'));
    const restored = runtime.restore(JSON.parse(JSON.stringify(board.toJSON())));
    ui.board = restored;
    const ready = ui._renderAlibiReconstruction();
    assert.match(ready, /ВОПРОС КЕЙНУ ПОДГОТОВЛЕН/);
    assert.match(ready, /начните разговор заново/);
    assert.doesNotMatch(ready, /ПОДГОТОВИТЬ ВОПРОС КЕЙНУ/);
    assert.equal(restored.cancelRouteQuestion('business_rival'), true);
    assert.match(ui._renderAlibiReconstruction(), /ПОДГОТОВИТЬ ВОПРОС КЕЙНУ/);
    assert.ok(restored.prepareRouteQuestion(findings[0], 'business_rival'));
    assert.equal(restored.markRouteQuestionDiscussed('business_rival'), true);
    const afterInterview = ui._renderAlibiReconstruction();
    assert.match(afterInterview, /ВОПРОС КЕЙНУ ЗАДАН/);
    assert.doesNotMatch(afterInterview, /ПОДГОТОВИТЬ ВОПРОС КЕЙНУ/);
    assert.ok(first && second);
});

test('board investigation tool folders keep their expanded state after rerender and support keyboard-native details', () => {
    const context = vm.createContext({ document: { getElementById: () => null }, events: { on() {} } });
    vm.runInContext(readFileSync(resolve('assets/js/ui/boardUI.js'), 'utf8'), context);
    const ui = vm.runInContext('Object.create(BoardUI.prototype)', context);
    ui._expandedTools = new Set(['hypotheses']);
    assert.match(ui._renderTool('hypotheses', 'Гипотезы', 'content'), /<details[^>]+open>/);
    assert.doesNotMatch(ui._renderTool('alibi', 'Алиби', 'content'), /<details[^>]+open>/);
    assert.match(ui._renderTool('alibi', 'Алиби', 'content'), /<summary>Алиби<\/summary>/);
    const handlers = {};
    const tool = { open: true, dataset: { tool: 'alibi' },
        addEventListener(event, fn) { handlers[event] = fn; } };
    ui.container = { querySelectorAll(selector) { return selector === '.board-tool' ? [tool] : []; },
        querySelector() { return null; } };
    ui._bindEvents();
    handlers.toggle();
    assert.match(ui._renderTool('alibi', 'Алиби', 'content'), /<details[^>]+open>/);
    tool.open = false;
    handlers.toggle();
    assert.doesNotMatch(ui._renderTool('alibi', 'Алиби', 'content'), /<details[^>]+open>/);
    ui.render = () => {};
    ui.setBoard({ hasPreparedRouteQuestion: () => true });
    assert.match(ui._renderTool('alibi', 'Алиби', 'content'), /<details[^>]+open>/);
});

test('investigation checklist only reflects observed places, discovered evidence, recorded witnesses and player versions', () => {
    const runtime = boardRuntime();
    const board = runtime.create();
    board.setCase('case-002');
    const empty = board.getInvestigationChecklist();
    assert.equal(empty.completed, 0);
    assert.equal(empty.tasks.length, 4);
    assert.equal(empty.nextAction, null);
    assert.equal(board.getInvestigationChecklist({ visitedLocationIds: ['bar', 'booth'], evidenceIds: ['receipt'],
        statements: [{ npcId: 'joe', status: 'active' }, { npcId: 'joe', status: 'active' }] }).completed, 2,
    'two statements by one person must not count as two witnesses');
    const observed = board.getInvestigationChecklist({ visitedLocationIds: ['bar', 'booth'], evidenceIds: ['receipt'],
        statements: [{ npcId: 'joe', status: 'active' }, { npcId: 'thomas', status: 'superseded' },
            { npcId: 'thomas', status: 'active' }] });
    assert.equal(observed.completed, 3);
    assert.equal(board.addHypothesis('Проверить время выхода'), 'hyp-1');
    assert.equal(board.getInvestigationChecklist().tasks.find(t => t.id === 'hypothesis').done, true);
    assert.ok(board.addAlibiClaim({ subject: 'Кейн', location: 'Бар', startMinute: 1320, endMinute: 1325,
        precision: 'approximate', kind: 'statement', sourceId: 'w' }, { statements: [{ id: 'w' }] }));
    const partial = board.getInvestigationChecklist();
    assert.equal(partial.tasks.find(t => t.id === 'alibi').done, false);
    assert.equal(partial.nextAction, null);
    assert.ok(board.addAlibiClaim({ subject: 'Кейн', location: 'Будка', startMinute: 1330, endMinute: 1335,
        precision: 'approximate', kind: 'statement', sourceId: 'w' }, { statements: [{ id: 'w' }] }));
    assert.equal(board.getInvestigationChecklist().tasks.find(t => t.id === 'alibi').done, true);
    assert.ok(board.prepareRouteQuestion({ status: 'route_time_tight', ids: ['alibi-1', 'alibi-2'] }, 'business_rival'));
    assert.match(board.getInvestigationChecklist().nextAction, /вернитесь к нему/);
    assert.match(runtime.restore(JSON.parse(JSON.stringify(board.toJSON()))).getInvestigationChecklist().nextAction, /вернитесь к нему/);
    assert.equal(board.cancelRouteQuestion('business_rival'), true);
    assert.equal(board.getInvestigationChecklist().nextAction, null);
});

test('board checklist hides case guidance before a case is selected and escapes visible task text', () => {
    const context = vm.createContext({ document: { getElementById: () => null }, events: { on() {} } });
    vm.runInContext(readFileSync(resolve('assets/js/ui/boardUI.js'), 'utf8'), context);
    const ui = vm.runInContext('Object.create(BoardUI.prototype)', context);
    ui.locationManager = { activeCaseData: null };
    assert.match(ui._renderInvestigationChecklist(), /Выберите расследование/);
    ui.locationManager = { activeCaseData: { id: 'case-002' }, visitedLocations: new Set() };
    ui.board = { evidenceOnBoard: [], getInvestigationChecklist: () => ({ completed: 0,
        tasks: [{ text: '<script>bad</script>', done: false }], nextAction: '<img onerror=bad>' }) };
    ui.inventory = { evidence: [] };
    const html = ui._renderInvestigationChecklist();
    assert.match(html, /&lt;script&gt;/);
    assert.match(html, /&lt;img onerror=bad&gt;/);
    assert.doesNotMatch(html, /<script>|<img/);
});

test('board UI prioritizes active leads and collapses completed leads without revealing unsafe HTML', () => {
    const context = vm.createContext({ document: { getElementById: () => null }, events: { on() {} } });
    vm.runInContext(readFileSync(resolve('assets/js/ui/boardUI.js'), 'utf8'), context);
    const ui = vm.runInContext('Object.create(BoardUI.prototype)', context);
    ui.locationManager = { activeCaseData: { id: 'case-002' }, visitedLocations: new Set() };
    ui.inventory = { evidence: [] };
    ui.board = { evidenceOnBoard: [], getInvestigationChecklist: () => ({ completed: 1,
        tasks: [{ text: 'Проверить документ', done: true }],
        nextActions: [
            { status: 'checked', text: 'Старый <script>вопрос</script>' },
            { status: 'pending', text: 'Лора ещё проверяет' },
            { status: 'available', text: 'Поговорить с Джо' }
        ] }) };
    const html = ui._renderInvestigationChecklist();
    assert.match(html, /АКТИВНЫЕ ЗАЦЕПКИ/);
    assert.match(html, /Проверенные зацепки \(1\)/);
    assert.ok(html.indexOf('Лора ещё проверяет') < html.indexOf('Старый'));
    assert.match(html, /&lt;script&gt;вопрос&lt;\/script&gt;/);
    assert.doesNotMatch(html, /<script>/);
    assert.equal((html.match(/checklist-next-action/g) || []).length, 3);
});

test('board checklist offers navigation only for the player’s open source inquiries', () => {
    const context = vm.createContext({ document: { getElementById: () => null }, events: { on() {} } });
    vm.runInContext(readFileSync(resolve('assets/js/ui/boardUI.js'), 'utf8'), context);
    const ui = vm.runInContext('Object.create(BoardUI.prototype)', context);
    ui.locationManager = { activeCaseData: { id: 'case-002' }, visitedLocations: new Set() };
    ui.inventory = { evidence: [] };
    ui._knownAlibiLocations = () => [];
    ui.board = { evidenceOnBoard: [], sourceInquiries: [{ id: 'inquiry-1', status: 'open', hypothesisId: 'hyp-1' }],
        getInvestigationChecklist: () => ({ completed: 0, tasks: [], nextActions: [
            { id: 'inquiry-1', status: 'available', text: 'Версия <важная>' },
            { id: 'inquiry-2', status: 'available', text: 'Чужая задача' },
            { id: 'inquiry-3', status: 'checked', text: 'Завершено' }
        ] }) };
    const html = ui._renderInvestigationChecklist();
    assert.equal((html.match(/checklist-open-inquiry/g) || []).length, 1);
    assert.match(html, /data-inquiry="inquiry-1"/);
    assert.match(html, /&lt;важная&gt;/);
});

test('inquiry jump opens the hypothesis and moves keyboard focus without navigating other cases', () => {
    const context = vm.createContext({ document: { getElementById: () => null }, events: { on() {} } });
    vm.runInContext(readFileSync(resolve('assets/js/ui/boardUI.js'), 'utf8'), context);
    const ui = vm.runInContext('Object.create(BoardUI.prototype)', context);
    let focused = 0, scrolled = 0;
    const entry = { dataset: { hypothesisId: 'hyp-1' }, focus: () => focused++, scrollIntoView: () => scrolled++ };
    const tool = { open: false, querySelectorAll: () => [entry] };
    ui.container = { querySelector: selector => selector.includes('hypotheses') ? tool : null };
    ui._expandedTools = new Set();
    ui.board = { sourceInquiries: [{ id: 'inquiry-1', hypothesisId: 'hyp-1', status: 'open' }],
        hypotheses: [{ id: 'hyp-1' }] };
    assert.equal(ui._focusSourceInquiry('inquiry-1'), true);
    assert.equal(tool.open, true);
    assert.equal(focused, 1);
    assert.equal(scrolled, 1);
    assert.equal(ui._expandedTools.has('hypotheses'), true);
    assert.equal(ui._focusSourceInquiry('other-case'), false);
    assert.equal(focused, 1);
});

test('board UI supports select-and-place without dragging and rejects unavailable evidence', () => {
    const context = vm.createContext({ document: { getElementById: () => null }, events: { on() {} }, getObjectById: id => ({ name: id }) });
    vm.runInContext(readFileSync(resolve('assets/js/ui/boardUI.js'), 'utf8'), context);
    const ui = vm.runInContext('Object.create(BoardUI.prototype)', context);
    const states = [];
    const item = { dataset: { evidenceId: 'letter' }, classList: { toggle(name, value) { states.push([name, value]); } },
        setAttribute(name, value) { states.push([name, value]); } };
    const help = { textContent: '' };
    const quickPlacement = { hidden: true };
    ui.container = { querySelectorAll: selector => selector === '.evidence-pool-item' ? [item] : [],
        querySelector: selector => selector === '#board-selection-help' ? help : selector === '#board-quick-placement' ? quickPlacement : null };
    ui.inventory = { evidence: ['letter'] };
    let placed = null;
    ui.board = {
        slots: [{ id: 'slot-1', evidenceId: null }],
        evidenceOnBoard: [],
        getAvailableEvidence: ids => ids.filter(id => !ui.board.evidenceOnBoard.includes(id)),
        placeEvidence(evidence, slot) {
            placed = [evidence, slot];
            this.slots[0].evidenceId = evidence;
            this.evidenceOnBoard.push(evidence);
            return true;
        }
    };
    ui._selectEvidence('missing');
    assert.equal(ui._selectedEvidenceId, undefined);
    ui._selectEvidence('letter');
    assert.equal(ui._selectedEvidenceId, 'letter');
    assert.match(help.textContent, /Выбрано: «letter»/);
    assert.equal(quickPlacement.hidden, false);
    ui._selectEvidence('letter');
    assert.equal(quickPlacement.hidden, true);
    ui._selectEvidence('letter');
    assert.equal(ui._placeSelectedEvidence('slot-1'), true);
    assert.deepEqual(placed, ['letter', 'slot-1']);
    assert.equal(ui._selectedEvidenceId, 'letter');
    assert.equal(quickPlacement.hidden, true);
    assert.equal(ui._placeSelectedEvidence('slot-2'), false);
    assert.ok(states.some(([key, value]) => key === 'aria-pressed' && value === 'true'));
});

test('board quick placement offers labeled slots without inserting raw slot metadata', () => {
    const context = vm.createContext({ document: { getElementById: () => null }, events: { on() {} }, getObjectById: id => ({ name: id }) });
    vm.runInContext(readFileSync(resolve('assets/js/ui/boardUI.js'), 'utf8'), context);
    const ui = vm.runInContext('Object.create(BoardUI.prototype)', context);
    const listeners = new Map();
    ui.container = {
        innerHTML: '',
        querySelectorAll: () => [],
        querySelector: selector => selector === '#board-quick-place'
            ? { addEventListener: (type, fn) => listeners.set(type, fn) }
            : selector === '#board-quick-slot' ? { value: 'slot-1' } : null
    };
    ui.board = { slots: [{ id: 'slot-1', label: '<Свидетель>', evidenceId: null }],
        connections: [], getAvailableEvidence: evidence => evidence };
    ui.inventory = { evidence: ['letter'] };
    ui._selectedEvidenceId = 'letter';
    ui._renderSlots = () => '';
    ui._renderEvidencePool = () => '';
    ui._renderInvestigationChecklist = () => '';
    ui._renderHypotheses = () => '';
    ui._renderChronology = () => '';
    ui._renderAlibiReconstruction = () => '';
    ui._renderTestimonyJournal = () => '';
    ui._drawConnections = () => {};
    context.setTimeout = () => {};
    ui.render();
    assert.match(ui.container.innerHTML, /<select id="board-quick-slot">/);
    assert.match(ui.container.innerHTML, /&lt;Свидетель&gt;/);
    assert.doesNotMatch(ui.container.innerHTML, /<option[^>]*><Свидетель>/);
    let placedSlot;
    ui._placeSelectedEvidence = slot => { placedSlot = slot; };
    listeners.get('click')();
    assert.equal(placedSlot, 'slot-1');
});

test('board layout reports occupied neighbors without calling them confirmed evidence links', () => {
    const context = vm.createContext({ document: { getElementById: () => null }, events: { on() {} } });
    vm.runInContext(readFileSync(resolve('assets/js/ui/boardUI.js'), 'utf8'), context);
    const ui = vm.runInContext('Object.create(BoardUI.prototype)', context);
    ui.board = { slots: [
        { id: 'one', evidenceId: 'photo' }, { id: 'two', evidenceId: 'letter' },
        { id: 'three', evidenceId: null }
    ], connections: [
        { from: 'one', to: 'two' }, { from: 'two', to: 'three' }
    ] };
    const status = ui._renderLayoutStatus();
    assert.match(status, /Размещено улик: 2 из 3/);
    assert.match(status, /Соседних пар: 1/);
    assert.doesNotMatch(status, /подтвержден|доказан/i);
    ui.board.slots[0].evidenceId = null;
    assert.match(ui._renderLayoutStatus(), /Соседних пар: 0/);
});

test('hypothesis UI separates supporting, opposing and unchecked player assessments', () => {
    const context = vm.createContext({ document: { getElementById: () => null }, events: { on() {} },
        getObjectById: id => ({ id, name: id }) });
    vm.runInContext(readFileSync(resolve('assets/js/ui/boardUI.js'), 'utf8'), context);
    const ui = vm.runInContext('Object.create(BoardUI.prototype)', context);
    ui.inventory = { evidence: [] };
    ui.memoryService = { getStatements: () => [] };
    ui._renderSourceInquiries = () => '';
    ui.board = { evidenceOnBoard: [], hypotheses: [{ id: 'hyp-1', title: 'Версия', status: 'open', history: [],
        links: [
            { kind: 'assumption', sourceId: 'А', stance: 'for' },
            { kind: 'assumption', sourceId: 'Б', stance: 'against' },
            { kind: 'assumption', sourceId: '<вопрос>', stance: 'pending' }
        ] }], reviewHypothesisSources: () => ({ sources: [], warnings: [] }) };
    const html = ui._renderHypotheses();
    assert.match(html, /1 за/);
    assert.match(html, /1 против/);
    assert.match(html, /1 проверить/);
    assert.match(html, /class="stance-for/);
    assert.match(html, /class="stance-against/);
    assert.match(html, /class="stance-pending/);
    assert.match(html, /&lt;вопрос&gt;/);
    assert.match(html, /не подтверждает их автоматически/);
});

test('revised or missing testimony stops counting as current hypothesis support', () => {
    const context = vm.createContext({ document: { getElementById: () => null }, events: { on() {} },
        getObjectById: id => ({ id, name: id }) });
    vm.runInContext(readFileSync(resolve('assets/js/ui/boardUI.js'), 'utf8'), context);
    const ui = vm.runInContext('Object.create(BoardUI.prototype)', context);
    ui.inventory = { evidence: [] };
    ui.memoryService = { getStatements: () => [
        { id: 'old', sourceName: 'Томас', summary: 'Первоначальная версия', status: 'superseded' },
        { id: 'new', sourceName: 'Томас', summary: 'Уточнение', status: 'active' }
    ] };
    ui._renderSourceInquiries = () => '';
    ui.board = { evidenceOnBoard: [], hypotheses: [{ id: 'h1', title: 'Проверка', status: 'open', history: [],
        links: [
            { kind: 'statement', sourceId: 'old', stance: 'for' },
            { kind: 'statement', sourceId: 'deleted', stance: 'against' },
            { kind: 'statement', sourceId: 'new', stance: 'pending' }
        ] }], reviewHypothesisSources: () => ({ sources: [], warnings: [] }) };
    const html = ui._renderHypotheses();
    assert.match(html, /\+ 0 за/);
    assert.match(html, /− 0 против/);
    assert.match(html, /\? 1 проверить/);
    assert.match(html, /2 архивных или недоступных показаний не учитываются/);
    assert.match(html, /Первоначальная версия/);
    assert.match(html, /Показание пересмотрено/);
    assert.match(html, /Источник недоступен/);
});

test('hypothesis UI cautions about reused sources and escapes other theory titles', () => {
    const context = vm.createContext({ document: { getElementById: () => null }, events: { on() {} },
        getObjectById: id => ({ id, name: 'Улика ' + id }) });
    vm.runInContext(readFileSync(resolve('assets/js/ui/boardUI.js'), 'utf8'), context);
    const ui = vm.runInContext('Object.create(BoardUI.prototype)', context);
    ui.inventory = { evidence: ['photo'] };
    ui.memoryService = { getStatements: () => [] };
    ui._renderSourceInquiries = () => '';
    const { create } = boardRuntime();
    ui.board = create();
    const first = ui.board.addHypothesis('Начальная версия');
    const second = ui.board.addHypothesis('<чужая версия>');
    ui.board.linkHypothesis(first, 'evidence', 'photo', 'for');
    ui.board.linkHypothesis(second, 'evidence', 'photo', 'against');
    const html = ui._renderHypotheses();
    assert.match(html, /ОБЩИЕ ИСТОЧНИКИ ДЛЯ РАЗНЫХ ВЕРСИЙ/);
    assert.match(html, /не является независимым подтверждением/);
    assert.match(html, /оценки различаются/);
    assert.match(html, /&lt;чужая версия&gt;/);
    assert.doesNotMatch(html, /«<чужая версия>»/);
    ui.board.abandonHypothesis(second);
    assert.doesNotMatch(ui._renderHypotheses(), /ОБЩИЕ ИСТОЧНИКИ ДЛЯ РАЗНЫХ ВЕРСИЙ/);
});

test('checklist keeps Kane and Thomas leads separate and never reveals the telephone lead before discovery', () => {
    const runtime = boardRuntime();
    const board = runtime.create();
    board.setCase('case-002');
    const statements = [{ npcId: 'waiter', status: 'active' }];
    const noDocument = board.getInvestigationChecklist({ statements });
    assert.equal(noDocument.nextActions.length, 0);
    const notInterviewed = board.getInvestigationChecklist({ evidenceIds: ['telephone_exchange_slip'] });
    assert.equal(notInterviewed.nextActions.length, 0);
    const discovered = board.getInvestigationChecklist({ evidenceIds: ['telephone_exchange_slip'], statements });
    assert.equal(discovered.nextActions.length, 1);
    assert.equal(discovered.nextActions[0].id, 'thomas-telephone');
    assert.equal(discovered.nextActions[0].status, 'available');
    const asked = board.getInvestigationChecklist({ evidenceIds: ['telephone_exchange_slip'], statements,
        thomasTelephoneQuestionAsked: true });
    assert.equal(asked.nextActions[0].status, 'checked');
    assert.match(asked.nextActions[0].text, /не видел звонившего/);
    const ctx = { statements: [{ id: 'w' }] };
    const one = board.addAlibiClaim({ subject: 'Кейн', location: 'Бар', startMinute: 1300, endMinute: 1305,
        precision: 'exact', kind: 'statement', sourceId: 'w' }, ctx);
    const two = board.addAlibiClaim({ subject: 'Кейн', location: 'Будка', startMinute: 1310, endMinute: 1315,
        precision: 'exact', kind: 'statement', sourceId: 'w' }, ctx);
    assert.ok(board.prepareRouteQuestion({ status: 'route_time_tight', ids: [one, two] }, 'business_rival'));
    const together = board.getInvestigationChecklist({ evidenceIds: ['telephone_exchange_slip'], statements });
    assert.deepEqual(Array.from(together.nextActions, lead => lead.id), ['kane-route', 'thomas-telephone']);
    board.setCase('case-001');
    assert.equal(board.getInvestigationChecklist({ evidenceIds: ['telephone_exchange_slip'], statements }).nextActions.length, 0);
});

test('Lora autonomous verification appears only after the detective learns the report', () => {
    const { create } = boardRuntime();
    const board = create();
    board.setCase('case-002');
    assert.equal(board.getInvestigationChecklist({ loraVerificationOutcome: 'no_independent_evidence' }).nextActions.length, 0,
        'an off-screen investigation must not leak knowledge to the player');
    const pending = board.getInvestigationChecklist({ loraReportKnown: true });
    assert.equal(pending.nextActions[0].status, 'pending');
    const ready = board.getInvestigationChecklist({ loraReportKnown: true,
        loraVerificationOutcome: 'no_independent_evidence' });
    assert.equal(ready.nextActions[0].status, 'available');
    const read = board.getInvestigationChecklist({ loraReportKnown: true,
        loraVerificationOutcome: 'no_independent_evidence', loraVerificationDiscussed: true });
    assert.equal(read.nextActions[0].status, 'checked');
    assert.match(read.nextActions[0].text, /не независимое подтверждение/);
    board.setCase('case-001');
    assert.equal(board.getInvestigationChecklist({ loraReportKnown: true,
        loraVerificationOutcome: 'no_independent_evidence' }).nextActions.length, 0);
});

test('quick linking adds an acquired clue to an open hypothesis without placing or duplicating it', () => {
    const context = vm.createContext({ document: { getElementById: () => null }, events: { on() {}, emit() {} },
        getObjectById: id => ({ name: id }) });
    for (const file of ['assets/js/systems/board.js', 'assets/js/ui/boardUI.js']) {
        vm.runInContext(readFileSync(resolve(file), 'utf8'), context);
    }
    const ui = vm.runInContext('Object.create(BoardUI.prototype)', context);
    ui.board = vm.runInContext('new InvestigationBoard()', context);
    ui.inventory = { evidence: ['guest_book'] };
    const idea = ui.board.addHypothesis('Запись появилась позже');
    const before = JSON.stringify(ui.board.slots);
    ui._selectedEvidenceId = 'unknown';
    assert.equal(ui._linkSelectedEvidence(idea, 'for'), false);
    ui._selectedEvidenceId = 'guest_book';
    assert.equal(ui._linkSelectedEvidence(idea, 'pending'), true);
    assert.equal(ui._linkSelectedEvidence(idea, 'for'), false);
    assert.equal(JSON.stringify(ui.board.slots), before);
    assert.deepEqual(JSON.parse(JSON.stringify(ui.board.toJSON().hypotheses[0].links)),
        [{ kind: 'evidence', sourceId: 'guest_book', stance: 'pending' }]);
    assert.deepEqual(ui.inventory.evidence, ['guest_book']);
});

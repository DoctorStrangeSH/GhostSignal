import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function loadProgressTracker() {
    const emitted = [];
    const context = vm.createContext({
        console,
        CONFIG: { ranks: [{ name: "СТАЖЁР", minSolved: 0 }] },
        events: { emit: (...args) => emitted.push(args) }
    });
    const source = readFileSync(resolve(root, "assets/js/systems/progressTracker.js"), "utf8");
    vm.runInContext(source + "\n;globalThis.__exported = ProgressTracker;", context);
    return { ProgressTracker: context.__exported, emitted };
}

test("separate replays of one case keep distinct ending records and count one unique solved case", () => {
    const { ProgressTracker, emitted } = loadProgressTracker();
    const tracker = new ProgressTracker();
    const caseData = { id: "case-001", title: "The Hotel Room" };

    tracker.startCase(caseData.id, "case-001:run-1");
    tracker.useHint();
    const first = tracker.caseSolved(caseData, "case-001:run-1", {
        id: "ending-partial", title: "Раскрыто частично", text: "Первый итог."
    });

    tracker.startCase(caseData.id, "case-001:run-2");
    tracker.addAttempt();
    const second = tracker.caseSolved(caseData, "case-001:run-2", {
        id: "ending-perfect", title: "Полное раскрытие", text: "Второй итог."
    });

    assert.notEqual(first.runId, second.runId);
    assert.equal(first.endingId, "ending-partial");
    assert.equal(second.endingId, "ending-perfect");
    assert.equal(tracker.stats.casesHistory.length, 2);
    assert.equal(tracker.stats.totalSolvedRuns, 2);
    assert.equal(tracker.stats.totalCasesSolved, 1);
    assert.equal(Array.from(tracker.stats.solvedCaseIds).join(","), "case-001");
    assert.equal(tracker.stats.casesHistory[0].hintsUsed, 1);
    assert.equal(tracker.stats.casesHistory[1].attempts, 1);
    assert.equal(emitted.filter(([name]) => name === "stats:updated").length, 2);
});

test("repeated completion event for the same run is idempotent", () => {
    const { ProgressTracker, emitted } = loadProgressTracker();
    const tracker = new ProgressTracker();
    const caseData = { id: "case-002", title: "The Poisoning" };

    tracker.startCase(caseData.id, "case-002:run-1");
    const first = tracker.caseSolved(caseData, "case-002:run-1", { id: "ending-a", title: "Итог A" });
    const duplicate = tracker.caseSolved(caseData, "case-002:run-1", { id: "ending-b", title: "Итог B" });

    assert.equal(duplicate, first);
    assert.equal(tracker.stats.casesHistory.length, 1);
    assert.equal(tracker.stats.totalSolvedRuns, 1);
    assert.equal(tracker.stats.totalCasesSolved, 1);
    assert.equal(tracker.stats.casesHistory[0].endingId, "ending-a");
    assert.equal(emitted.filter(([name]) => name === "stats:updated").length, 1);
});

test("save and restore preserve replay history and the currently active run", () => {
    const { ProgressTracker } = loadProgressTracker();
    const tracker = new ProgressTracker();
    const caseData = { id: "case-001", title: "The Hotel Room" };

    tracker.startCase(caseData.id, "case-001:run-1");
    tracker.caseSolved(caseData, "case-001:run-1", { id: "ending-a", title: "Итог A" });
    tracker.startCase(caseData.id, "case-001:run-2");
    tracker.useHint();

    const restored = ProgressTracker.fromJSON(JSON.parse(JSON.stringify(tracker.toJSON())));
    assert.equal(restored.activeCaseId, "case-001");
    assert.equal(restored.activeRunId, "case-001:run-2");
    assert.equal(restored.caseHintsUsed, 1);
    assert.equal(restored.stats.casesHistory.length, 1);

    restored.caseSolved(caseData, "case-001:run-2", { id: "ending-b", title: "Итог B" });
    assert.equal(restored.stats.casesHistory.length, 2);
    assert.deepEqual(Array.from(restored.stats.casesHistory, record => record.endingId), ["ending-a", "ending-b"]);
});

test("failed and solved replays are kept as separate outcomes", () => {
    const { ProgressTracker } = loadProgressTracker();
    const tracker = new ProgressTracker();
    const caseData = { id: "case-002", title: "The Poisoning" };

    tracker.startCase(caseData.id, "case-002:run-failed");
    tracker.caseFailed(caseData, "case-002:run-failed");
    tracker.startCase(caseData.id, "case-002:run-solved");
    tracker.caseSolved(caseData, "case-002:run-solved", { id: "ending-perfect", title: "Полное раскрытие" });

    assert.deepEqual(
        Array.from(tracker.stats.casesHistory, record => [record.runId, record.result, record.endingId || null]),
        [
            ["case-002:run-failed", "failed", null],
            ["case-002:run-solved", "solved", "ending-perfect"]
        ]
    );
    assert.equal(tracker.stats.totalCasesFailed, 1);
    assert.equal(tracker.stats.totalSolvedRuns, 1);
    assert.equal(tracker.stats.totalCasesSolved, 1);
});

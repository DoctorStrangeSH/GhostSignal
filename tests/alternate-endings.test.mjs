import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function createEndingResolver(endings) {
    const context = vm.createContext({ window: { ENDINGS: endings } });
    const source = readFileSync(resolve(root, "assets/js/systems/alternateEndings.js"), "utf8");
    vm.runInContext(source + "\n;globalThis.__exported = AlternateEndings;", context);
    return new context.__exported();
}

const caseData = { id: "case-001", title: "The Hotel Room" };
const endings = {
    perfect: {
        id: "perfect", caseId: "case-001", condition: "mary_full_confession",
        requiredInsights: ["blackwood_location_revealed"], title: "Идеальное раскрытие",
        socialConsequences: {
            waiter: { promiseBroken: "Обещание нарушено: Томас потерял доверие к детективу." }
        }
    },
    partialSix: {
        id: "partial-six", caseId: "case-001", condition: "evidence_count_6",
        title: "Частичное раскрытие"
    },
    partialFour: {
        id: "partial-four", caseId: "case-001", condition: "evidence_count_4",
        title: "Минимальное раскрытие"
    },
    failed: {
        id: "failed", caseId: "case-001", condition: "default",
        title: "Дело не раскрыто"
    }
};

function inventory(...insights) {
    return { insights, hasInsight: id => insights.includes(id), items: [] };
}

test("perfect ending requires the confession insight and every required insight", () => {
    const resolver = createEndingResolver(endings);
    const complete = resolver.determineEnding(
        caseData,
        inventory("mary_full_confession", "blackwood_location_revealed"),
        0
    );
    const missingRequired = resolver.determineEnding(
        caseData,
        inventory("mary_full_confession"),
        0
    );

    assert.equal(complete.id, "perfect");
    assert.equal(missingRequired.id, "failed");
});

test("partial ending selects the highest evidence threshold the player reached", () => {
    const resolver = createEndingResolver(endings);

    assert.equal(resolver.determineEnding(caseData, inventory(), 6).id, "partial-six");
    assert.equal(resolver.determineEnding(caseData, inventory(), 5).id, "partial-four");
    assert.equal(resolver.determineEnding(caseData, inventory(), 3).id, "failed");
});

test("a solved deduction cannot fall through to the failure ending when evidence score is low", () => {
    const resolver = createEndingResolver(endings);
    const result = resolver.determineEnding(caseData, inventory(), 0, { solved: true });

    assert.equal(result.id, "partial-four");
});

test("explicitly failed investigation overrides a previously sufficient partial evidence score", () => {
    const resolver = createEndingResolver(endings);
    const result = resolver.determineEnding(caseData, inventory(), 8, { failed: true });

    assert.equal(result.id, "failed");
});

function loadAuthoredEndings(relativePath) {
    let authoredEndings = null;
    const context = vm.createContext({
        console,
        registerData: (type, data) => {
            if (type === "ending") authoredEndings = data;
        }
    });
    vm.runInContext(readFileSync(resolve(root, relativePath), "utf8"), context);
    assert.ok(authoredEndings, `${relativePath} should register ending data`);
    return authoredEndings;
}

test("authored case-001 selects its real perfect, partial and failed endings", () => {
    const authored = loadAuthoredEndings("assets/data/cases/case-001/endings.js");
    const resolver = createEndingResolver(authored);
    const actualCase = { id: "case-001", title: "Исчезновение Блэквуда" };

    assert.equal(
        resolver.determineEnding(actualCase, inventory("mary_full_confession", "blackwood_location_revealed"), 6).id,
        "case-001-perfect"
    );
    assert.equal(resolver.determineEnding(actualCase, inventory(), 6).id, "case-001-partial");
    assert.equal(resolver.determineEnding(actualCase, inventory(), 5).id, "case-001-failed");
});

test("authored case-002 selects its real perfect, partial and failed endings", () => {
    const authored = loadAuthoredEndings("assets/data/cases/case-002/endings.js");
    const resolver = createEndingResolver(authored);
    const actualCase = { id: "case-002", title: "Отравление" };

    assert.equal(resolver.determineEnding(actualCase, inventory("full_confession_kane"), 4).id, "case-002-perfect");
    assert.equal(resolver.determineEnding(actualCase, inventory(), 4).id, "case-002-partial");
    assert.equal(resolver.determineEnding(actualCase, inventory(), 3).id, "case-002-failed");
});

test("case-002 authored perfect ending includes the actual broken-promise consequence", () => {
    let authoredEndings = null;
    const context = vm.createContext({
        console,
        registerData: (type, data) => {
            if (type === "ending") authoredEndings = data;
        }
    });
    const authoredPath = resolve(root, "assets/data/cases/case-002/endings.js");
    vm.runInContext(readFileSync(authoredPath, "utf8"), context);
    assert.ok(authoredEndings, "case-002 ending data should register");

    const resolver = createEndingResolver(authoredEndings);
    const socialContext = {
        npcMemoryService: {
            getCaseSocialSummary: () => ({
                npcs: {
                    waiter: {
                        promises: { fulfilled: 0, broken: 1 },
                        trust: 20,
                        rumors: { disputed: 0 },
                        accusations: { false: 0, pending: 0 }
                    }
                }
            })
        }
    };
    const result = resolver.determineEnding(
        { id: "case-002", title: "The Poisoning" },
        inventory("full_confession_kane"),
        8,
        socialContext
    );

    assert.equal(result.id, "case-002-perfect");
    assert.equal(result.outcomeQuality, "compromised");
    assert.match(result.text, /обещанная защита|больше не отвечает/i);
    assert.equal(result.socialConsequencesApplied, 2);
});

test("broken promises remain visible in an otherwise perfect ending", () => {
    const resolver = createEndingResolver(endings);
    const socialContext = {
        npcMemoryService: {
            getCaseSocialSummary: () => ({
                npcs: {
                    waiter: {
                        promises: { fulfilled: 0, broken: 1 },
                        trust: 20,
                        rumors: { disputed: 0 },
                        accusations: { false: 0, pending: 0 }
                    }
                }
            })
        }
    };
    const result = resolver.determineEnding(
        caseData,
        inventory("mary_full_confession", "blackwood_location_revealed"),
        8,
        socialContext
    );

    assert.equal(result.id, "perfect");
    assert.equal(result.outcomeQuality, "compromised");
    assert.equal(result.title, "⚖️ РАСКРЫТО С ПОСЛЕДСТВИЯМИ");
    assert.match(result.text, /нарушено|обещанн/i);
    assert.equal(result.socialConsequencesApplied, 1);
});

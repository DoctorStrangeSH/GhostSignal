/**
 * CaseController
 * Coordinates the app-facing lifecycle of selecting, starting and resuming a case.
 * CaseManager remains the owner of case rules and per-case progress.
 */
class CaseController {
    constructor(app, caseLookup = getCaseById) {
        this.app = app;
        this.caseLookup = caseLookup;
    }

    canResume(caseId = this.app.progress?.activeCase) {
        const app = this.app;
        return Boolean(caseId && app.progress?.activeCase === caseId &&
            app.caseManager?.currentCase?.id === caseId &&
            app.caseManager.caseState === 'active');
    }

    _clearInvestigationState() {
        const app = this.app;
        // Retain the same objects: UI and gameplay systems hold references to them.
        app.minigameManager?.resetAll?.();
        if (app.inventory) {
            app.inventory.items = [];
            app.inventory.evidence = [];
            app.inventory.insights = [];
            app.inventory.currentWeight = 0;
        }
        if (app.notesManager) {
            app.notesManager.collectedNotes = [];
            app.notesManager.highlightedFragments = [];
            app.notesManager.activeNote = null;
        }
        if (app.stakeoutSystem) {
            app.stakeoutSystem.activeStakeouts = [];
            app.stakeoutSystem.completedStakeouts = [];
        }
        if (app.interrogationSystem) {
            app.interrogationSystem.activeNPC = null;
            app.interrogationSystem.patience = 0;
            app.interrogationSystem.questionsAsked = 0;
            app.interrogationSystem.npcGone = {};
            app.interrogationSystem.backupPaths = {};
        }
        if (app.evidenceChainSystem) {
            app.evidenceChainSystem.chains = [];
            app.evidenceChainSystem.completedChains = [];
            app.evidenceChainSystem.currentCaseId = null;
        }
    }

    loadCase(caseId) {
        const app = this.app;
        if (!caseId || !app.progress || !app.caseManager) return false;

        const caseData = this.caseLookup(caseId);
        if (!caseData) {
            console.warn('Cannot open unknown case:', caseId);
            return false;
        }

        const canResume = this.canResume(caseId);

        if (!canResume) {
            this._clearInvestigationState();
            if (!app.caseManager.loadCase(caseId)) return false;
            // Only discard the old call after the new run has started successfully.
            app.progress.dialogueData = null;
        }

        app.navigateTo('screen-case-active');

        const locationId = app.locationManager?.currentLocation || caseData.startLocation || 'police_station';
        app.sceneRenderer?.renderLocation(locationId);

        const caseNumber = document.getElementById('header-case-id');
        const caseTitle = document.getElementById('header-case-title');
        if (caseNumber) caseNumber.textContent = caseId.replace('case-', '');
        if (caseTitle) caseTitle.textContent = caseData.title || '';

        // CaseManager restores the evidence count, but no new item event fires
        // on resume. Recompute the final button once the case UI is visible.
        // Also hide a stale final button when a fresh investigation starts.
        if (typeof app.caseManager.isReadyForFinal === 'function') {
            events.emit('case:ready_for_final', app.caseManager.isReadyForFinal());
        }

        app.progress.activeCase = caseId;
        // Restore a saved call only after the case screen is active, never over
        // the main menu. Invalid/cross-case snapshots are discarded safely.
        if (app.progress.dialogueData) app.restoreInterruptedDialogue?.(caseId);
        // Persist the complete case snapshot immediately: selecting/continuing
        // a case must not depend on the next timed autosave.
        app._quickSave();
        return true;
    }
}

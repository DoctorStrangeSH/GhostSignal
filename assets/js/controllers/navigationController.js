/**
 * NavigationController
 * Owns screen navigation, navigation controls and keyboard shortcuts.
 * App remains the composition root and is passed in as a dependency.
 */
class NavigationController {
    constructor(app) {
        this.app = app;
    }

    bindNavigation() {
        const app = this.app;
        document.getElementById('btn-open-cases')?.addEventListener('click', () => {
            app.navigateTo('screen-cases');
            app.caseListUI?.render();
        });
        document.getElementById('btn-continue')?.addEventListener('click', () => {
            if (app.caseController?.canResume()) app.loadCase(app.progress.activeCase);
        });
        document.getElementById('btn-stats')?.addEventListener('click', () => {
            app.statsScreen.setTracker(app.progressTracker);
            app.statsScreen.setReputation(app.reputationSystem);
            app.statsScreen.render();
            app.navigateTo('screen-stats');
        });
        document.getElementById('btn-case-archive')?.addEventListener('click', () => {
            app.caseArchiveUI?.setProgress(app.progress);
            app.navigateTo('screen-case-archive');
        });
        document.getElementById('btn-achievements')?.addEventListener('click', () => {
            app.achievementScreen?.setSystem(app.achievementSystem);
            app.achievementScreen?.render();
            app.navigateTo('screen-achievements');
        });
        document.getElementById('btn-options')?.addEventListener('click', () => app._showOptionsMenu());
        document.querySelectorAll('.btn-back').forEach(button => {
            button.addEventListener('click', () => {
                const target = button.dataset.screen;
                if (target) app.navigateTo(target);
            });
        });
        document.querySelectorAll('.sidebar-tab').forEach(tab => {
            if (!tab.dataset.tab) return;
            tab.addEventListener('click', () => {
                const id = tab.dataset.tab;
                app._switchTab(id);
                events.emit('tab:switched', id);
            });
        });
        document.getElementById('btn-case-scene')?.addEventListener('click', () => this.setCaseWorkspace('scene'));
        if (typeof matchMedia === 'function') {
            matchMedia('(max-width: 900px)').addEventListener('change', () => this.syncWorkspaceButtons());
        }
        document.getElementById('btn-map')?.addEventListener('click', () => {
            app.navigateTo('screen-map');
            app.mapRenderer?.render();
        });
        document.getElementById('btn-wait')?.addEventListener('click', () => app._showWaitDialog());
        document.getElementById('btn-abandon-case')?.addEventListener('click', () => {
            if (!app.caseController?.canResume()) return;
            events.emit('modal:show', {
                title: 'ЗАКРЫТЬ РАССЛЕДОВАНИЕ?',
                body: '<p>Вы завершите дело без установленной истины. Оно попадёт в архив нераскрытых, а доверие к детективу может снизиться.</p><p>Это решение нельзя отменить в текущем прохождении. Позже вы сможете начать дело заново.</p>',
                footer: '<button id="btn-confirm-abandon-case" class="terminal-btn btn-danger" type="button">ЗАКРЫТЬ ДЕЛО</button><button class="terminal-btn" data-bs-dismiss="modal" type="button">ПРОДОЛЖИТЬ ПОИСК</button>',
                onConfirm: () => {
                    if (!app.caseController?.canResume()) return;
                    const caseId = app.progress.activeCase;
                    events.emit('case:failed', {
                        caseId,
                        reason: 'player_abandoned'
                    });
                }
            });
        });
        document.getElementById('btn-hint')?.addEventListener('click', () => {
            const question = app.caseManager?.currentCase?.finalQuestion;
            if (!question) return;

            events.emit('modal:show', {
                title: 'Подсказка',
                body: `<p>${question.hint}</p>`,
                footer: '<button class="terminal-btn" data-bs-dismiss="modal">ПОНЯТНО</button>'
            });
            app.reputationSystem?.usedHint();
            app.progressTracker?.useHint();
            app.progress.trackerData = app.progressTracker?.toJSON();
            app._quickSave();
        });
        document.getElementById('btn-final-answer')?.addEventListener('click', () => {
            if (app.caseManager?.currentCase) app.deductionScreen.show(app.caseManager.currentCase);
        });
    }

    bindKeyboard() {
        const app = this.app;
        document.addEventListener('keydown', event => {
            if (app.currentScreen !== 'screen-main-menu') return;
            if (event.key === '1') document.getElementById('btn-open-cases')?.click();
            if (event.key === '2') {
                const button = document.getElementById('btn-continue');
                if (button && !button.classList.contains('hidden')) button.click();
            }
            if (event.key === '3') document.getElementById('btn-stats')?.click();
            if (event.key === '4') document.getElementById('btn-options')?.click();
        });
    }

    bindGlobalShortcuts() {
        const app = this.app;
        document.addEventListener('keydown', event => {
            if (event.ctrlKey && event.key === 's') {
                event.preventDefault();
                app._quickSave();
                return;
            }
            if (event.key === 'Escape' && !event.ctrlKey) {
                const modal = document.querySelector('.modal.show');
                if (modal) {
                    bootstrap.Modal.getInstance(modal)?.hide();
                    return;
                }
                if (app.currentScreen !== 'screen-main-menu') {
                    app.navigateTo('screen-main-menu');
                    return;
                }
            }
            if (event.defaultPrevented || event.altKey || event.metaKey ||
                event.target?.closest?.('input, textarea, select, [contenteditable], [role="dialog"]')) return;
            if (event.key === 'm' && !event.ctrlKey && app.currentScreen === 'screen-case-active') {
                event.preventDefault();
                app.navigateTo('screen-map');
                app.mapRenderer?.render();
            }
            if (event.key === 'i' && !event.ctrlKey && app.currentScreen === 'screen-case-active') {
                event.preventDefault();
                app._switchTab('tab-inventory');
            }
            if (event.key === 'n' && !event.ctrlKey && app.currentScreen === 'screen-case-active') {
                event.preventDefault();
                app._switchTab('tab-notes');
            }
            if (event.key === 't' && !event.ctrlKey && app.currentScreen === 'screen-case-active') {
                event.preventDefault();
                app._showWaitDialog();
            }
        });
    }

    navigateTo(screenId) {
        document.querySelectorAll('.screen').forEach(screen => screen.classList.remove('active'));
        const screen = document.getElementById(screenId);
        if (screen) {
            screen.classList.add('active');
            this.app.currentScreen = screenId;
            if (screenId === 'screen-main-menu') this.syncContinueButton();
            if (screenId === 'screen-case-active') this.setCaseWorkspace('scene');
        }
    }

    syncContinueButton() {
        const button = document.getElementById('btn-continue');
        if (!button) return;
        const progress = this.app.progress;
        const resumable = Boolean(progress?.activeCase &&
            this.app.caseManager?.currentCase?.id === progress.activeCase &&
            this.app.caseManager.caseState === 'active');
        if (resumable) button.classList.remove('hidden');
        else button.classList.add('hidden');
    }

    switchTab(tabId) {
        document.querySelectorAll('.sidebar-tab').forEach(tab => tab.classList.remove('active'));
        document.querySelectorAll('.tab-panel').forEach(panel => panel.classList.remove('active'));
        const tab = document.querySelector(`[data-tab="${tabId}"]`);
        const panel = document.getElementById(tabId);
        if (tab) tab.classList.add('active');
        if (panel) panel.classList.add('active');
        if (tab && panel) this.setCaseWorkspace('notebook');
        if (tabId === 'tab-board') this.app.boardUI?.render();
    }

    setCaseWorkspace(workspace) {
        const screen = document.getElementById('screen-case-active');
        if (!screen) return;
        screen.dataset.workspace = workspace;
        this.syncWorkspaceButtons();
    }

    syncWorkspaceButtons() {
        const screen = document.getElementById('screen-case-active');
        if (!screen) return;
        const showScene = screen.dataset.workspace === 'scene';
        const narrow = typeof matchMedia === 'function' && matchMedia('(max-width: 900px)').matches;
        for (const button of screen.querySelectorAll('.sidebar-tab')) {
            const pressed = button.id === 'btn-case-scene' ? showScene
                : (!narrow || !showScene) && button.classList.contains('active');
            button.setAttribute('aria-pressed', String(pressed));
        }
    }
}

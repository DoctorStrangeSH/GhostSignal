/**
 * AchievementScreen
 * Presentation for the collection and its compact summary in settings.
 */
class AchievementScreen {
    static rarityLabels = Object.freeze({
        common: 'Обычное',
        uncommon: 'Необычное',
        rare: 'Редкое',
        epic: 'Эпическое',
        legendary: 'Легендарное'
    });

    static badges = new Set([
        'archive', 'first_case', 'three_cases', 'no_hints', 'perfect_case',
        'first_ending', 'all_evidence', 'night_owl', 'social_detective', 'speedy',
        'board_master', 'two_endings', 'legend', 'case_001_full_truth',
        'case_001_clean_work', 'case_002_kane_confession', 'case_002_no_hints', 'secret'
    ]);

    constructor(containerId, achievementSystem = null) {
        this.container = document.getElementById(containerId);
        this.achievementSystem = achievementSystem;
        this.filter = 'all';
        this.bound = false;
        this.onBack = null;
    }

    setOnBack(handler) {
        this.onBack = typeof handler === 'function' ? handler : null;
    }

    setSystem(system) {
        this.achievementSystem = system || null;
    }

    static escape(value) {
        return String(value ?? '').replace(/[&<>"']/g, char => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        })[char]);
    }

    static date(value) {
        if (!value) return 'Получено ранее';
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return 'Получено ранее';
        return 'Получено: ' + new Intl.DateTimeFormat('ru-RU', {
            day: '2-digit', month: 'long', year: 'numeric'
        }).format(date);
    }

    static badge(id) {
        const name = this.badges.has(id) ? id : 'archive';
        return `<img class="achievement-badge" src="assets/art/achievements/${name}.png" width="96" height="96" alt="" decoding="async" draggable="false">`;
    }

    static category(item) {
        if (!item.caseId) return 'Карьера детектива';
        const number = /^case-0*(\d+)$/.exec(item.caseId)?.[1];
        return number ? `Дело № ${number}` : 'Особое дело';
    }

    static entry(item) {
        const secret = item.secret && !item.unlocked;
        const rarity = Object.hasOwn(this.rarityLabels, item.rarity) ? item.rarity : 'common';
        const label = secret ? 'Секрет' : this.rarityLabels[rarity];
        return `
            <article class="achievement-entry ${item.unlocked ? 'is-unlocked' : 'is-locked'} ${secret ? 'is-secret' : ''}">
                <div class="achievement-entry-icon">${this.badge(secret ? 'secret' : item.id)}</div>
                <div class="achievement-entry-content">
                    <div class="achievement-entry-topline">
                        <span class="achievement-entry-category">${this.category(item)}</span>
                        <span class="achievement-rarity rarity-${secret ? 'secret' : rarity}">${label}</span>
                    </div>
                    <h3>${secret ? 'Секретное достижение' : this.escape(item.name)}</h3>
                    <p>${secret ? 'Условие откроется после получения награды.' : this.escape(item.description)}</p>
                    <div class="achievement-entry-date">${item.unlocked ? this.date(item.unlockedAt) : 'Не получено'}</div>
                </div>
            </article>`;
    }

    static settingsSummary(system) {
        const summary = system.getSummary();
        return `<h4 class="achievements-summary-title">Достижения · ${summary.unlocked} из ${summary.total}</h4>
            <div class="achievements-grid">${system.getAll().map(item => this.entry(item)).join('')}</div>`;
    }

    _visibleItems(items) {
        return items.filter(item => {
            if (this.filter === 'unlocked') return item.unlocked;
            if (this.filter === 'locked') return !item.unlocked;
            if (this.filter === 'secret') return item.secret && !item.unlocked;
            return true;
        });
    }

    render(restoreFilterFocus = false) {
        if (!this.container || !this.achievementSystem) return;
        const items = this.achievementSystem.getAll();
        const summary = this.achievementSystem.getSummary();
        const visible = this._visibleItems(items);
        const filters = [
            ['all', 'Все', items.length],
            ['unlocked', 'Получены', summary.unlocked],
            ['locked', 'Не получены', summary.total - summary.unlocked],
            ['secret', 'Секретные', items.filter(item => item.secret && !item.unlocked).length]
        ];

        this.container.innerHTML = `
            <div class="achievement-screen">
                <header class="achievement-screen-header">
                    <div>
                        <div class="achievement-eyebrow">Личное досье</div>
                        <h2>Архив достижений</h2>
                        <p>Награды за раскрытые дела, наблюдательность и решения, которые меняют ход расследования.</p>
                    </div>
                    <button class="terminal-btn btn-back" type="button" data-achievement-back>‹ В меню</button>
                </header>

                <section class="achievement-overview" aria-label="Общий прогресс достижений">
                    <div class="achievement-overview-emblem">${AchievementScreen.badge('archive')}</div>
                    <div class="achievement-overview-copy">
                        <span class="achievement-overview-label">Наград получено</span>
                        <strong><span data-achievement-count>${summary.unlocked}</span> <small>из ${summary.total}</small></strong>
                        <div class="achievement-progress-track" role="progressbar" aria-label="Прогресс достижений" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${summary.percent}">
                            <span style="width:${summary.percent}%"></span>
                        </div>
                    </div>
                    <div class="achievement-overview-percent" aria-hidden="true">${summary.percent}%</div>
                </section>

                <nav class="achievement-filters" aria-label="Фильтр достижений">
                    ${filters.map(([id, label, count]) => `<button type="button" class="achievement-filter ${this.filter === id ? 'active' : ''}" data-achievement-filter="${id}" aria-pressed="${this.filter === id}">${label}<span aria-hidden="true">${count}</span></button>`).join('')}
                </nav>

                <div class="achievement-collection-meta" role="status">Показано: ${visible.length} из ${items.length}</div>
                <div class="achievement-collection">
                    ${visible.length ? visible.map(item => AchievementScreen.entry(item)).join('') :
                        '<p class="achievement-empty">Здесь пока нет достижений.</p>'}
                </div>
            </div>`;

        this.container.querySelector('[data-achievement-back]')?.addEventListener('click', () => this.onBack?.());

        if (!this.bound) {
            this.container.addEventListener('click', event => {
                const button = event.target.closest('[data-achievement-filter]');
                if (!button || this.filter === button.dataset.achievementFilter) return;
                this.filter = button.dataset.achievementFilter;
                this.render(true);
            });
            this.bound = true;
        }
        if (restoreFilterFocus) this.container.querySelector('[data-achievement-filter][aria-pressed="true"]')?.focus({ preventScroll: true });
    }
}

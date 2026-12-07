class BoardUI {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.board = null;
        this.inventory = null;
        this.memoryService = null;
        this.relationshipService = null;
        this.locationManager = null;
        this._draggedEvidence = null;
        this._selectedEvidenceId = null;
        this._chronologySelection = [];
        this._expandedTools = new Set(['hypotheses']);
        this._leadRevealed = false;
        this._init();
    }
    
    setBoard(board) {
        this.board = board;
        this._chronologySelection = [];
        if (board?.hasPreparedRouteQuestion?.('business_rival') || board?.hasDiscussedRouteQuestion?.('business_rival')) this._expandedTools?.add('alibi');
        this.render();
    }
    
    setInventory(inventory) {
        this.inventory = inventory;
        this.render();
    }

    setMemoryService(service) {
        this.memoryService = service || null;
        this.render();
    }

    setRelationshipService(service) {
        this.relationshipService = service || null;
        this.render();
    }

    setLocationManager(manager) {
        this.locationManager = manager || null;
        this.render();
    }

    _knownAlibiLocations() {
        const active = this.locationManager?.activeCaseData;
        if (!active?.id) return [];
        const allowed = new Set([...(active.locations || []), active.startLocation]);
        return [...(this.locationManager?.visitedLocations || [])].map(id => getLocationById(id))
            .filter(loc => loc && (allowed.has(loc.id) || allowed.has(loc.parentLocation)));
    }
    
    _init() {
        if (!this.container) return;
        events.on('board:updated', () => this.render());
        events.on('inventory:changed', () => this.render());
        events.on('npc:memory_changed', () => this.render());
        events.on('npc:relationship_changed', () => this.render());
        events.on('npc:contradiction_presented', () => this.render());
    }
    
    render() {
        if (!this.container || !this.board) return;
        if (this._leadCase !== this.board.caseId) {
            this._leadCase = this.board.caseId;
            this._leadRevealed = false;
        }
        const leadsEnabled = this.leadsEnabled();
        if (!leadsEnabled) this._leadRevealed = false;
        const checklist = leadsEnabled ? this._getInvestigationChecklist() : null;
        if (this._selectionCase !== this.board.caseId || !this._knownEvidence().includes(this._selectedEvidenceId)) {
            this._selectedEvidenceId = null;
        }
        
        this.container.innerHTML = `
            <div class="board-header">
                <h3 class="board-title">Доска расследования</h3>
                <div class="board-header-actions">
                    <button id="btn-board-options" class="terminal-btn btn-sm" type="button">Настройки</button>
                    <button id="btn-board-reset" class="terminal-btn btn-sm" type="button">Сбросить</button>
                </div>
            </div>

            <div class="board-layout-status" aria-live="polite">${this._renderLayoutStatus()}</div>
            
            ${this._renderNextLead(checklist)}
            <section class="board-evidence-pool board-workbench" aria-labelledby="board-workbench-title">
                <h4 id="board-workbench-title" tabindex="-1">Картотека улик</h4>
                <p class="board-selection-help" id="board-selection-help" role="status" aria-live="polite"></p>
                <div class="evidence-pool-items" id="evidence-pool">${this._renderEvidencePool()}</div>
                <div id="board-selected-actions" hidden>
                    <div class="board-quick-placement" id="board-quick-placement" hidden>
                        <label for="board-quick-slot">Место на доске</label>
                        <select id="board-quick-slot">
                            <option value="">Выберите место</option>
                            ${this.board.slots.map(slot => `<option value="${this._escapeHTML(slot.id)}">${this._escapeHTML(slot.label)}${slot.evidenceId ? ' (заменить улику)' : ''}</option>`).join('')}
                        </select>
                        <button type="button" class="terminal-btn" id="board-quick-place">Разместить</button>
                    </div>
                    ${this._renderQuickLink()}
                    <button id="board-clear-selection" type="button" class="terminal-btn btn-sm">Снять выбор</button>
                </div>
            </section>

            <p class="board-mobile-scroll-hint">↔ Проведите по доске влево или вправо, чтобы увидеть все места для улик.</p>
            <div class="board-viewport" role="region" aria-label="Прокручиваемая доска расследования" tabindex="0">
                <div class="board-canvas" id="board-canvas">
                    <svg class="board-connections" id="board-connections" role="img" aria-label="Схема сопоставления размещённых улик. Линии не подтверждают истинность версии."></svg>
                    <div class="board-slots" id="board-slots">${this._renderSlots()}</div>
                </div>
            </div>
            <p class="board-connection-hint"><span class="board-legend-line" aria-hidden="true"></span> Красная нить показывает соседство карточек, а не доказанную связь. Проверяйте версии по показаниям и фактам.</p>
            
            <div class="board-tool-list" aria-label="Инструменты расследования">
                ${checklist ? this._renderTool('checklist', 'Следственные задачи', this._renderInvestigationChecklist(checklist)) : ''}
                ${this._renderTool('hypotheses', '🧩 Гипотезы', this._renderHypotheses())}
                ${this._renderTool('chronology', '🕰️ Хронология улик', this._renderChronology())}
                ${this._renderTool('alibi', '📍 Проверка алиби', this._renderAlibiReconstruction())}
                ${this._renderTool('testimony', '📖 Показания свидетелей', this._renderTestimonyJournal())}
            </div>
        `;
        
        this._bindEvents();
        this._syncEvidenceSelection();
        setTimeout(() => this._drawConnections(), 100);
    }

    _renderTool(id, label, content) {
        const expanded = this._expandedTools?.has(id);
        return `<details class="board-tool" data-tool="${id}" ${expanded ? 'open' : ''}>
            <summary>${label}</summary><div class="board-tool-content">${content}</div></details>`;
    }

    _renderLayoutStatus() {
        if (!this.board) return '';
        const filled = this.board.slots.filter(slot => Boolean(slot.evidenceId)).length;
        const linked = this.board.connections.filter(conn =>
            this.board.slots.some(slot => slot.id === conn.from && slot.evidenceId) &&
            this.board.slots.some(slot => slot.id === conn.to && slot.evidenceId)).length;
        return `<span>Размещено улик: ${filled} из ${this.board.slots.length}</span><span>Соседних пар: ${linked}</span>`;
    }

    leadsEnabled() {
        return typeof storage === 'undefined' || storage.get('investigation_leads', true) !== false;
    }

    _getInvestigationChecklist() {
        if (!this.locationManager?.activeCaseData?.id) return null;
        return this.board?.getInvestigationChecklist({
            visitedLocationIds: this._knownAlibiLocations().map(loc => loc.id),
            evidenceIds: [...(this.inventory?.evidence || []), ...(this.board?.evidenceOnBoard || [])],
            statements: this.memoryService?.getStatements?.() || [],
            thomasTelephoneQuestionAsked: this.memoryService?.hasVisitedNode?.('waiter', 'dialogue-waiter', 'telephone_record_scope') || false,
            loraReportKnown: this.memoryService?.hasVisitedNode?.('journalist', 'dialogue-journalist', 'lora_heard_unfounded_accusation') ||
                this.memoryService?.hasVisitedNode?.('journalist', 'dialogue-journalist', 'lora_checked_accusation') || false,
            loraVerificationOutcome: this.relationshipService?.getInvestigationOutcome?.('journalist', 'lora-checks-thomas-accusation') || null,
            loraVerificationDiscussed: this.memoryService?.hasVisitedNode?.('journalist', 'dialogue-journalist', 'lora_checked_accusation') || false
        });
    }

    _pickNextLead(checklist) {
        if (!checklist) return '';
        const known = (checklist.nextActions || []).filter(lead => lead.status !== 'checked');
        const possible = known.find(lead => lead.status === 'available') || known.find(lead => lead.status === 'pending');
        if (possible?.text) return possible.text;

        // Only suggest a next action based on facts the player already has.
        const generic = {
            evidence: 'Осмотрите предметы в уже доступном месте. Предмет с отметкой «Улика» попадёт в картотеку.',
            locations: 'Проверьте карту: если открыто место, где вы ещё не были, осмотрите его.',
            witnesses: 'Откройте «Контакты» и сверяйте рассказы доступных свидетелей.',
            hypothesis: 'Запишите рабочую версию и отметьте, какая из найденных улик её поддерживает.'
        };
        const pending = ['evidence', 'locations', 'witnesses', 'hypothesis']
            .find(id => checklist.tasks?.some(task => task.id === id && !task.done));
        return generic[pending] || '';
    }

    _renderNextLead(checklist) {
        const text = this._pickNextLead(checklist);
        if (this._lastLeadText !== text) {
            this._lastLeadText = text;
            this._leadRevealed = false;
        }
        if (!text) return '';
        return `<details id="board-next-lead" class="board-next-lead" ${this._leadRevealed ? 'open' : ''}>
            <summary><img class="terminal-icon" src="assets/icons/terminal/hint.png" alt=""> <span>Подсказать следующий шаг</span></summary>
            <p>${this._escapeHTML(text)}</p>
        </details>`;
    }

    _renderInvestigationChecklist(checklist = this._getInvestigationChecklist()) {
        if (!this.locationManager?.activeCaseData?.id) return '<p class="hypothesis-help">Выберите расследование, чтобы увидеть рабочие задачи.</p>';
        if (!checklist) return '';
        const leads = Array.isArray(checklist.nextActions) ? checklist.nextActions : [];
        const activeLeads = leads.filter(lead => lead.status !== 'checked');
        const checkedLeads = leads.filter(lead => lead.status === 'checked');
        const renderLead = lead => {
            const inquiry = lead.status !== 'checked' && this.board?.sourceInquiries?.find(item =>
                item.id === lead.id && item.status === 'open');
            return `<li class="checklist-next-action ${lead.status === 'pending' ? 'is-pending' : lead.status === 'checked' ? 'is-checked' : 'is-available'}"><span aria-hidden="true">${lead.status === 'pending' ? '○' : lead.status === 'checked' ? '✓' : '→'}</span> ${this._escapeHTML(lead.text)}${inquiry ? ` <button type="button" class="terminal-btn btn-sm checklist-open-inquiry" data-inquiry="${this._escapeHTML(inquiry.id)}">К ПРОВЕРКЕ</button>` : ''}</li>`;
        };
        return `<div class="investigation-checklist">
            <p class="hypothesis-help">Это ориентиры по уже открытым сведениям, а не список правильных ответов или обязательных действий для финала дела.</p>
            <p class="checklist-progress">Проверено ${checklist.completed} из ${checklist.tasks.length}</p>
            <ul class="checklist-tasks">${checklist.tasks.map(task => `<li class="${task.done ? 'is-complete' : 'is-pending'}"><span aria-hidden="true">${task.done ? '✓' : '○'}</span> ${this._escapeHTML(task.text)}</li>`).join('')}</ul>
            ${activeLeads.length ? `<section class="checklist-followups" aria-label="Активные зацепки"><strong>🔎 АКТИВНЫЕ ЗАЦЕПКИ <span class="checklist-count">${activeLeads.length}</span></strong><ul>${activeLeads.map(renderLead).join('')}</ul></section>` : ''}
            ${checkedLeads.length ? `<details class="checklist-followups checklist-completed"><summary>✓ Проверенные зацепки (${checkedLeads.length})</summary><ul>${checkedLeads.map(renderLead).join('')}</ul></details>` : ''}
            ${!leads.length && checklist.nextAction ? `<p class="checklist-next-action">${this._escapeHTML(checklist.nextAction)}</p>` : ''}
            ${!leads.length && !checklist.nextAction ? '<p class="checklist-empty">Пока нет новых зацепок. Осматривайте доступные места и сверяйте показания.</p>' : ''}
        </div>`;
    }
    
    _renderSlots() {
        if (!this.board) return '';
        return this.board.slots.map(slot => {
            const evidence = slot.evidenceId ? getObjectById(slot.evidenceId) : null;
            return `
                <div class="board-slot ${evidence ? 'slot-filled' : 'slot-empty'}"
                     id="${this._escapeHTML(slot.id)}"
                     style="left: ${slot.x}%; top: ${slot.y}%;"
                     data-slot-id="${this._escapeHTML(slot.id)}" role="button" tabindex="0"
                     aria-label="${this._escapeHTML(slot.label)}: ${this._escapeHTML(evidence?.name || 'свободно')}. ${evidence ? 'Выбрать улику или заменить её, если выбрана карточка из картотеки' : 'Разместить выбранную улику'}">
                    <div class="slot-label">${this._escapeHTML(slot.label)}</div>
                    <div class="slot-content">
                        ${evidence ? `
                            <span class="slot-evidence-icon">${this._escapeHTML(evidence.icon)}</span>
                            <span class="slot-evidence-name">${this._escapeHTML(evidence.name)}</span>
                            <button class="slot-remove-btn" type="button" data-slot="${this._escapeHTML(slot.id)}" aria-label="Убрать улику из ${this._escapeHTML(slot.label)}">✕</button>
                        ` : `
                            <span class="slot-placeholder">Место для улики</span>
                        `}
                    </div>
                </div>
            `;
        }).join('');
    }
    
    _renderEvidencePool() {
        if (!this.inventory || !this.board) return '';
        const available = this.board.getAvailableEvidence(this.inventory.evidence);
        const evidenceObjects = getObjectsByIds(available);
        if (evidenceObjects.length === 0) return this._knownEvidence().length
            ? '<div class="pool-empty">Все найденные улики на доске.</div>'
            : '<div class="pool-empty">Пока нет улик. Осмотрите предметы на месте происшествия.</div>';
        return evidenceObjects.map(ev => `
            <button type="button" class="evidence-pool-item ${this._selectedEvidenceId === ev.id ? 'is-selected' : ''}" draggable="true" data-evidence-id="${this._escapeHTML(ev.id)}" aria-pressed="${this._selectedEvidenceId === ev.id}">
                <span class="pool-icon">${this._escapeHTML(ev.icon)}</span>
                <span class="pool-name">${this._escapeHTML(ev.name)}</span>
            </button>
        `).join('');
    }
    
    _bindEvents() {
        this.container.querySelector('#btn-board-options')?.addEventListener('click', () => events.emit('options:open'));
        this.container.querySelector('#board-next-lead')?.addEventListener('toggle', event => {
            if (event.currentTarget.isConnected) this._leadRevealed = event.currentTarget.open;
        });
        this.container.querySelectorAll('.board-tool').forEach(tool => tool.addEventListener('toggle', () => {
            if (!this._expandedTools) this._expandedTools = new Set(['hypotheses']);
            if (tool.open) this._expandedTools.add(tool.dataset.tool);
            else this._expandedTools.delete(tool.dataset.tool);
        }));
        this.container.querySelectorAll('.checklist-open-inquiry').forEach(button => button.addEventListener('click', () =>
            this._focusSourceInquiry(button.dataset.inquiry)));
        // Drag & Drop из пула в слоты
        this.container.querySelectorAll('.evidence-pool-item').forEach(item => {
            item.addEventListener('click', () => this._selectEvidence(item.dataset.evidenceId));
            item.addEventListener('dragstart', (e) => {
                this._draggedEvidence = item.dataset.evidenceId;
                item.classList.add('dragging');
                e.dataTransfer.setData('text/plain', item.dataset.evidenceId);
            });
            item.addEventListener('dragend', () => {
                item.classList.remove('dragging');
                this._draggedEvidence = null;
            });
        });
        this.container.querySelector('#board-quick-place')?.addEventListener('click', () => {
            const slotId = this.container.querySelector('#board-quick-slot')?.value;
            this._placeSelectedEvidence(slotId);
        });
        
        this.container.querySelector('#board-clear-selection')?.addEventListener('click', () => {
            this._selectedEvidenceId = null;
            this._syncEvidenceSelection();
            this.container.querySelector('#board-workbench-title')?.focus();
        });
        this.container.querySelector('#board-create-version')?.addEventListener('click', () => {
            const tool = this.container.querySelector('.board-tool[data-tool="hypotheses"]');
            if (tool) tool.open = true;
            this.container.querySelector('#hypothesis-new-text')?.focus();
        });
        this.container.querySelector('#board-quick-link')?.addEventListener('submit', event => {
            event.preventDefault();
            this._linkSelectedEvidence(
                event.currentTarget.querySelector('#board-link-version')?.value,
                event.currentTarget.querySelector('#board-link-stance')?.value
            );
        });

        // Слоты принимают улики
        this.container.querySelectorAll('.board-slot').forEach(slot => {
            slot.addEventListener('click', event => {
                if (!event.target.closest?.('.slot-remove-btn')) this._activateSlot(slot.dataset.slotId);
            });
            slot.addEventListener('keydown', event => {
                if ((event.key === 'Enter' || event.key === ' ') && !event.target.closest?.('.slot-remove-btn')) {
                    event.preventDefault();
                    this._activateSlot(slot.dataset.slotId);
                }
            });
            slot.addEventListener('dragover', (e) => {
                e.preventDefault();
                slot.classList.add('drop-target');
            });
            slot.addEventListener('dragleave', () => {
                slot.classList.remove('drop-target');
            });
            slot.addEventListener('drop', (e) => {
                e.preventDefault();
                slot.classList.remove('drop-target');
                const evidenceId = e.dataTransfer.getData('text/plain') || this._draggedEvidence;
                const slotId = slot.dataset.slotId;
                if (this._draggedEvidence && evidenceId === this._draggedEvidence && this._availableEvidence().includes(evidenceId)) {
                    this._draggedEvidence = null;
                    this._placeEvidence(evidenceId, slotId);
                }
            });
        });
        
        // На сенсорных экранах используем два обычных нажатия: выбрать улику,
        // затем место. Перехват touchmove раньше блокировал прокрутку доски.
        
        // Кнопки удаления
        this.container.querySelectorAll('.slot-remove-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const slotId = btn.dataset.slot;
                if (slotId && this.board) this.board.removeEvidence(slotId);
            });
        });
        
        // Сброс доски
        this.container.querySelector('#btn-board-reset')?.addEventListener('click', () => {
            if (this.board && confirm('Сбросить доску? Размещённые улики вернутся в картотеку.')) this.board.reset();
        });

        this._bindHypothesisEvents();
        this._bindChronologyEvents();
        this._bindAlibiEvents();
        this._bindTestimonyEvents();
    }

    _focusSourceInquiry(inquiryId) {
        const inquiry = this.board?.sourceInquiries?.find(item => item.id === inquiryId && item.status === 'open');
        if (!inquiry || !this.board?.hypotheses?.some(item => item.id === inquiry.hypothesisId)) return false;
        const tool = this.container?.querySelector('.board-tool[data-tool="hypotheses"]');
        const entry = [...(tool?.querySelectorAll('[data-hypothesis-id]') || [])]
            .find(item => item.dataset.hypothesisId === inquiry.hypothesisId);
        if (!tool || !entry) return false;
        tool.open = true;
        this._expandedTools?.add('hypotheses');
        entry.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
        entry.focus?.({ preventScroll: true });
        return true;
    }

    _availableEvidence() {
        return this.board?.getAvailableEvidence(this.inventory?.evidence || []) || [];
    }

    _knownEvidence() {
        return [...new Set([...(this.inventory?.evidence || []), ...(this.board?.evidenceOnBoard || [])])];
    }

    _renderQuickLink() {
        const versions = (this.board?.hypotheses || []).filter(version => version.status === 'open');
        if (!versions.length) {
            return '<p class="board-link-hint">Чтобы оценить улику, сначала сформулируйте свою версию.</p><button id="board-create-version" type="button" class="terminal-btn btn-sm">Написать версию</button>';
        }
        return `<form id="board-quick-link" class="board-link-form">
            <label for="board-link-version">Связать с версией</label>
            <select id="board-link-version" required>
                <option value="">Выберите версию</option>
                ${versions.map(version => `<option value="${this._escapeHTML(version.id)}">${this._escapeHTML(version.title)}</option>`).join('')}
            </select>
            <label for="board-link-stance">Что говорит улика?</label>
            <select id="board-link-stance" required>
                <option value="pending">Нужно проверить</option><option value="for">Поддерживает версию</option><option value="against">Противоречит версии</option>
            </select>
            <button type="submit" class="terminal-btn">Связать</button>
            <small>Это ваша оценка, а не подтверждение игры.</small>
        </form>`;
    }

    _syncEvidenceSelection(message = '') {
        const id = this._selectedEvidenceId;
        this.container?.querySelectorAll('.evidence-pool-item').forEach(item => {
            const selected = id === item.dataset.evidenceId;
            item.classList.toggle('is-selected', selected);
            item.setAttribute('aria-pressed', String(selected));
        });
        this.container?.querySelectorAll('.board-slot').forEach(slot => {
            const state = this.board?.slots.find(entry => entry.id === slot.dataset.slotId);
            slot.classList.toggle('is-chosen-clue', Boolean(id && state?.evidenceId === id));
        });
        const help = this.container?.querySelector('#board-selection-help');
        const name = id ? getObjectById(id)?.name || id : '';
        if (help) help.textContent = message || (name
            ? `Выбрано: «${name}». ${this._availableEvidence().includes(id) ? 'Разместите её или свяжите с версией.' : 'Можно связать её с версией.'}`
            : 'Выберите улику в картотеке или на доске. Размещение и оценка версии — разные действия.');
        const actions = this.container?.querySelector('#board-selected-actions');
        const placement = this.container?.querySelector('#board-quick-placement');
        if (actions) actions.hidden = !id;
        if (placement) placement.hidden = !id || !this._availableEvidence().includes(id);
    }

    _selectEvidence(evidenceId) {
        if (!this._knownEvidence().includes(evidenceId)) return;
        this._selectionCase = this.board?.caseId;
        this._selectedEvidenceId = this._selectedEvidenceId === evidenceId ? null : evidenceId;
        const slot = this.container?.querySelector('#board-quick-slot');
        if (slot) slot.value = '';
        this._syncEvidenceSelection();
    }

    _activateSlot(slotId) {
        const slot = this.board?.slots.find(entry => entry.id === slotId);
        if (!slot) return false;
        if (this._availableEvidence().includes(this._selectedEvidenceId)) return this._placeSelectedEvidence(slotId);
        if (slot.evidenceId) {
            this._selectEvidence(slot.evidenceId);
            if (this._selectedEvidenceId) this.container?.querySelector('#board-link-version, #board-create-version')?.focus();
        } else {
            this._syncEvidenceSelection('Сначала выберите улику в картотеке, затем нажмите на свободное место.');
        }
        return false;
    }

    _placeEvidence(evidenceId, slotId) {
        const slot = this.board?.slots.find(entry => entry.id === slotId);
        if (!slot || !this._availableEvidence().includes(evidenceId)) return false;
        if (slot.evidenceId && !confirm('Заменить улику? Старая вернётся в картотеку.')) return false;
        const name = getObjectById(evidenceId)?.name || evidenceId;
        if (!this.board.placeEvidence(evidenceId, slotId)) return false;
        this._selectEvidenceAfterPlacement(evidenceId, name);
        return true;
    }

    _selectEvidenceAfterPlacement(id, name) {
        this._selectionCase = this.board.caseId;
        this._selectedEvidenceId = id;
        this._syncEvidenceSelection(`«${name}» на доске. Теперь можно связать её с версией.`);
        this.container?.querySelector('#board-link-version, #board-create-version')?.focus();
    }

    _placeSelectedEvidence(slotId) {
        return this._placeEvidence(this._selectedEvidenceId, slotId);
    }

    _linkSelectedEvidence(versionId, stance) {
        const id = this._selectedEvidenceId;
        if (!this._knownEvidence().includes(id)) return false;
        const version = this.board?.hypotheses?.find(entry => entry.id === versionId && entry.status === 'open');
        if (!version) return false;
        const name = getObjectById(id)?.name || id;
        if (!this.board.linkHypothesis(versionId, 'evidence', id, stance)) {
            this._syncEvidenceSelection('Эта улика уже связана с версией. Оценку можно изменить в разделе «Гипотезы»: уберите старую связь и добавьте новую.');
            return false;
        }
        this._syncEvidenceSelection(`«${name}» связана с версией «${version.title}».`);
        this.container?.querySelector('#board-link-version')?.focus();
        return true;
    }

    _escapeHTML(value) {
        return String(value ?? '').replace(/[&<>"']/g, char => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        })[char]);
    }

    _renderChronology() {
        const ids = [...new Set([...(this.inventory?.evidence || []), ...(this.board?.evidenceOnBoard || [])])];
        const facts = this.board?.getEvidenceChronology(ids) || [];
        const fmt = minute => String(Math.floor(minute / 60)).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0');
        const timeLabel = fact => fact.minute === null ? 'Время неизвестно' : (fact.certainty === 'approximate' ? 'Около ' : '') + fmt(fact.minute);
        const timed = facts.filter(fact => fact.minute !== null);
        const timeClass = fact => fact.minute === null ? 'unknown' : fact.certainty === 'approximate' ? 'approximate' : 'recorded';
        const badge = fact => fact.minute === null ? 'НЕ УСТАНОВЛЕНО' : fact.certainty === 'approximate' ? 'ПРИБЛИЗИТЕЛЬНО' : 'ПО ДОКУМЕНТУ';
        const uncertaintyLabel = fact => Number.isInteger(fact.uncertaintyMinutes)
            ? `ОКНО ±${fact.uncertaintyMinutes} МИН.` : '';
        const chronologyReviews = (this.board?.hypotheses || []).flatMap(h => (h.history || [])
            .filter(event => event.action === 'chronology_reviewed').map(event => ({ ...event, title: h.title, active: h.status !== 'abandoned' })));
        const causalReviews = (this.board?.hypotheses || []).flatMap(h => (h.history || [])
            .filter(event => event.action === 'causal_link_proposed').map(event => ({ ...event, id: h.id,
                title: h.title, active: h.status !== 'abandoned', assessment: this.board.getChronologyCauseAssessment(h.id) })));
        const independentSources = ids.filter(id => getObjectById(id)?.isEvidence);
        const availableWitnesses = [...new Map((this.memoryService?.getStatements?.() || [])
            .filter(statement => statement.status !== 'superseded' && statement.npcId)
            .map(statement => [statement.npcId, statement.sourceName || statement.npcId])).entries()];
        this._chronologySelection = (this._chronologySelection || []).filter(id => facts.some(f => f.id === id));
        return `<section class="testimony-journal" aria-labelledby="chronology-title">
            <div class="testimony-journal-header"><div><span class="testimony-journal-kicker">СВЕРКА ВРЕМЕНИ</span>
            <h3 id="chronology-title">🕰️ ХРОНОЛОГИЯ УЛИК</h3></div><span class="testimony-count">${facts.length} отметок</span></div>
            <p class="hypothesis-help">Показаны события только из обнаруженных улик: точные, приблизительные и без установленного времени. Неизвестное время нельзя выводить из соседних отметок.</p>
            ${facts.length > 1 ? '<p class="hypothesis-help">Выберите две карточки нажатием или клавишей Enter — они появятся в форме версии ниже.</p><p id="chronology-selection-status" class="noir-timeline-selection-status" role="status" aria-live="polite"></p>' : ''}
            ${facts.length ? `<ol class="noir-timeline" aria-label="Хронология обнаруженных событий">${facts.map(f => `<li class="noir-timeline-card noir-timeline-card--${timeClass(f)}${this._chronologySelection.includes(f.id) ? ' is-selected' : ''}">
                <button class="noir-timeline-select" type="button" data-timeline-id="${this._escapeHTML(f.id)}" aria-pressed="${this._chronologySelection.includes(f.id)}" aria-label="Выбрать событие: ${this._escapeHTML(f.label)}">${this._chronologySelection.indexOf(f.id) === 0 ? '01 · ВЫБРАНО' : this._chronologySelection.indexOf(f.id) === 1 ? '02 · ВЫБРАНО' : 'ВЫБРАТЬ'}</button>
                <div class="noir-timeline-card-top"><time>${this._escapeHTML(timeLabel(f))}</time><span class="noir-timeline-badge">${badge(f)}</span></div>
                ${uncertaintyLabel(f) ? `<span class="noir-timeline-uncertainty">${uncertaintyLabel(f)}</span>` : ''}
                <strong class="noir-timeline-event">${this._escapeHTML(f.label)}</strong>
                <span class="noir-timeline-source">ИСТОЧНИК · ${this._escapeHTML(getObjectById(f.evidenceId)?.name || f.evidenceId)}</span>
                ${f.caveat ? `<p class="noir-timeline-caveat">${this._escapeHTML(f.caveat)}</p>` : ''}
                </li>`).join('')}</ol>` : '<p>Найдите документ с временными отметками, чтобы начать реконструкцию.</p>'}
            ${chronologyReviews.length ? `<div class="noir-timeline-reviews" aria-label="Записанные версии хронологии"><h4>АРХИВ ВЕРСИЙ</h4>
                ${chronologyReviews.map(review => `<article class="noir-timeline-review noir-timeline-review--${review.status}">
                    <span>${review.status === 'consistent' ? 'СОГЛАСУЕТСЯ С ОТМЕТКАМИ' : review.status === 'conflicts' ? 'РАСХОЖДЕНИЕ ВРЕМЕНИ' : 'НЕДОСТАТОЧНО ДАННЫХ'}${review.active ? '' : ' · СНЯТА'}</span>
                    <p>${this._escapeHTML(review.title)}</p></article>`).join('')}</div>` : ''}
            ${causalReviews.length ? `<div class="noir-timeline-reviews" aria-label="Гипотезы о причинах"><h4>ВОЗМОЖНЫЕ ПРИЧИННЫЕ СВЯЗИ</h4>
                ${causalReviews.map(review => `<article class="noir-timeline-review noir-timeline-review--unverified">
                    <span>НЕ ДОКАЗАНО${review.supportEvidenceId ? ' · ЕСТЬ ДОПОЛНИТЕЛЬНЫЙ ИСТОЧНИК' : ' · НУЖНА НЕЗАВИСИМАЯ ПРОВЕРКА'}${review.active ? '' : ' · СНЯТА'}</span>
                    <p>${this._escapeHTML(review.title)}</p><p>${this._escapeHTML(review.explanation || '')}</p>
                    <p class="hypothesis-help">Оценено: за — ${review.assessment?.supporting || 0}; против — ${review.assessment?.challenging || 0}. Вывод о причине пока не установлен.</p>
                    ${(review.assessment?.assessments || []).map(item => `<p class="hypothesis-help">${item.stance === 'for' ? 'ЗА' : 'ПРОТИВ'} · ${this._escapeHTML(getObjectById(item.evidenceId)?.name || item.evidenceId)}: ${this._escapeHTML(item.note)}</p>`).join('')}
                    ${review.active ? `<form class="chronology-cause-assess" data-hypothesis="${this._escapeHTML(review.id)}">
                        <label>Независимая улика <select class="terminal-input causal-assess-source" required><option value="">Выберите улику</option>${independentSources.filter(id => {
                            const factSources = facts.filter(f => f.id === review.causeId || f.id === review.effectId).map(f => f.evidenceId);
                            return !factSources.includes(id) && !(review.assessment?.assessments || []).some(item => item.evidenceId === id);
                        }).map(id => `<option value="${this._escapeHTML(id)}">${this._escapeHTML(getObjectById(id)?.name || id)}</option>`).join('')}</select></label>
                        <label>Оценка <select class="terminal-input causal-assess-stance"><option value="for">Поддерживает версию</option><option value="against">Противоречит версии</option></select></label>
                        <label>Почему? <textarea class="terminal-input causal-assess-note" maxlength="500" rows="2" required></textarea></label>
                        <button type="submit" class="terminal-btn">ПРОВЕРИТЬ ИСТОЧНИК</button>
                    </form>` : ''}
                    ${review.active && review.assessment?.challenging > 0 && availableWitnesses.length ? `<form class="chronology-cause-question" data-hypothesis="${this._escapeHTML(review.id)}">
                        <label>Кого спросить о расхождении? <select class="terminal-input causal-question-npc">${availableWitnesses.map(([id, name]) => `<option value="${this._escapeHTML(id)}">${this._escapeHTML(name)}</option>`).join('')}</select></label>
                        <button type="submit" class="terminal-btn">ПОДГОТОВИТЬ ВОПРОС</button>
                    </form>` : ''}</article>`).join('')}</div>` : ''}
            ${timed.length > 1 ? `<div class="testimony-compare"><label for="chronology-first">Первая отметка</label>
                <select id="chronology-first" class="terminal-input">${timed.map(f => `<option value="${this._escapeHTML(f.id)}">${this._escapeHTML(timeLabel(f))} · ${this._escapeHTML(f.label)}</option>`).join('')}</select>
                <label for="chronology-second">Вторая отметка</label>
                <select id="chronology-second" class="terminal-input">${timed.map(f => `<option value="${this._escapeHTML(f.id)}">${this._escapeHTML(timeLabel(f))} · ${this._escapeHTML(f.label)}</option>`).join('')}</select>
                <button id="chronology-compare" type="button" class="terminal-btn">СОПОСТАВИТЬ ВРЕМЯ</button><div id="chronology-result" aria-live="polite"></div></div>` : ''}
            ${facts.length > 1 ? `<div class="testimony-compare"><h4>Моя версия порядка событий</h4>
                <label for="chronology-order-first">Первое событие</label>
                <select id="chronology-order-first" class="terminal-input">${facts.map(f => `<option value="${this._escapeHTML(f.id)}">${this._escapeHTML(timeLabel(f))} · ${this._escapeHTML(f.label)}</option>`).join('')}</select>
                <label for="chronology-order-relation">Предполагаемый порядок</label>
                <select id="chronology-order-relation" class="terminal-input"><option value="before">Произошло раньше</option><option value="after">Произошло позже</option></select>
                <label for="chronology-order-second">Второе событие</label>
                <select id="chronology-order-second" class="terminal-input">${facts.map(f => `<option value="${this._escapeHTML(f.id)}">${this._escapeHTML(timeLabel(f))} · ${this._escapeHTML(f.label)}</option>`).join('')}</select>
                <button id="chronology-order-save" type="button" class="terminal-btn">ЗАПИСАТЬ ВЕРСИЮ</button>
                <p class="hypothesis-help">Версия попадёт в журнал гипотез и останется доступной после загрузки. Согласование времени ещё не доказывает причинную связь.</p>
                <div id="chronology-order-result" aria-live="polite"></div></div>` : ''}
            ${facts.length > 1 ? `<div class="testimony-compare"><h4>Могло ли одно событие вызвать другое?</h4>
                <p class="hypothesis-help">Порядок во времени ещё не доказывает причину. Запишите объяснение и, если есть, независимую улику для дальнейшей проверки.</p>
                <label for="chronology-cause-first">Предполагаемая причина</label>
                <select id="chronology-cause-first" class="terminal-input">${facts.map(f => `<option value="${this._escapeHTML(f.id)}">${this._escapeHTML(f.label)}</option>`).join('')}</select>
                <label for="chronology-cause-second">Предполагаемое следствие</label>
                <select id="chronology-cause-second" class="terminal-input">${facts.map(f => `<option value="${this._escapeHTML(f.id)}">${this._escapeHTML(f.label)}</option>`).join('')}</select>
                <label for="chronology-cause-reason">Почему вы предполагаете связь?</label>
                <textarea id="chronology-cause-reason" class="terminal-input" maxlength="500" rows="3" placeholder="Что могло связать эти события?" ></textarea>
                <label for="chronology-cause-support">Дополнительная независимая улика (необязательно)</label>
                <select id="chronology-cause-support" class="terminal-input"><option value="">Пока нет</option>${independentSources.map(id => `<option value="${this._escapeHTML(id)}">${this._escapeHTML(getObjectById(id)?.name || id)}</option>`).join('')}</select>
                <button id="chronology-cause-save" type="button" class="terminal-btn">СОХРАНИТЬ ПРИЧИННУЮ ГИПОТЕЗУ</button>
                <div id="chronology-cause-result" aria-live="polite"></div></div>` : ''}
        </section>`;
    }

    _bindChronologyEvents() {
        if (!Array.isArray(this._chronologySelection)) this._chronologySelection = [];
        this.container.querySelectorAll('.chronology-cause-question').forEach(form => form.addEventListener('submit', event => {
            event.preventDefault();
            const npcId = form.querySelector('.causal-question-npc')?.value;
            const ok = this.board.prepareCausalQuestion(form.dataset.hypothesis, npcId, this.memoryService?.getStatements?.() || []);
            events.emit('notification:show', { message: ok ? 'Вопрос подготовлен. Вернитесь к свидетелю и предъявите его в разговоре.' :
                'Этот вопрос уже подготовлен или у свидетеля нет актуальных показаний.', type: ok ? 'success' : 'warning', duration: 3600 });
        }));
        this.container.querySelectorAll('.chronology-cause-assess').forEach(form => form.addEventListener('submit', event => {
            event.preventDefault();
            const ids = [...new Set([...(this.inventory?.evidence || []), ...(this.board?.evidenceOnBoard || [])])];
            const result = this.board.assessChronologyCause(form.dataset.hypothesis,
                form.querySelector('.causal-assess-source')?.value,
                form.querySelector('.causal-assess-stance')?.value,
                form.querySelector('.causal-assess-note')?.value, ids);
            if (!result) events.emit('notification:show', { message: 'Нужна новая независимая улика и объяснение её значения.', type: 'warning', duration: 3000 });
        }));
        const synchronize = () => {
            const selected = this._chronologySelection;
            this.container.querySelectorAll('.noir-timeline-select').forEach(button => {
                const index = selected.indexOf(button.dataset.timelineId);
                button.setAttribute('aria-pressed', String(index !== -1));
                button.textContent = index === 0 ? '01 · ВЫБРАНО' : index === 1 ? '02 · ВЫБРАНО' : 'ВЫБРАТЬ';
                button.closest('.noir-timeline-card')?.classList.toggle('is-selected', index !== -1);
            });
            if (selected.length === 2) {
                for (const [first, second] of [['chronology-order-first', 'chronology-order-second'], ['chronology-first', 'chronology-second'], ['chronology-cause-first', 'chronology-cause-second']]) {
                    const a = this.container.querySelector('#' + first), b = this.container.querySelector('#' + second);
                    if (a && b && [...a.options].some(option => option.value === selected[0]) && [...b.options].some(option => option.value === selected[1])) {
                        a.value = selected[0]; b.value = selected[1];
                    }
                }
            }
            const status = this.container.querySelector('#chronology-selection-status');
            if (status) status.textContent = selected.length === 2 ? 'Два события выбраны. Укажите порядок и запишите версию ниже.' :
                selected.length ? 'Первое событие выбрано. Теперь выберите второе.' : 'Выберите первое событие.';
        };
        this.container.querySelectorAll('.noir-timeline-select').forEach(button => button.addEventListener('click', () => {
            const id = button.dataset.timelineId;
            if (this._chronologySelection.includes(id)) this._chronologySelection = this._chronologySelection.filter(value => value !== id);
            else this._chronologySelection = this._chronologySelection.length < 2 ? [...this._chronologySelection, id] : [this._chronologySelection[1], id];
            synchronize();
        }));
        synchronize();
        this.container.querySelector('#chronology-order-save')?.addEventListener('click', () => {
            const ids = [...new Set([...(this.inventory?.evidence || []), ...(this.board?.evidenceOnBoard || [])])];
            const result = this.board.proposeChronologyOrder(
                this.container.querySelector('#chronology-order-first')?.value,
                this.container.querySelector('#chronology-order-second')?.value,
                this.container.querySelector('#chronology-order-relation')?.value, ids);
            const target = this.container.querySelector('#chronology-order-result');
            if (target) target.textContent = !result ? 'Выберите два разных доступных события.' :
                result.status === 'consistent' ? 'Версия сохранена: порядок согласуется с точными отметками, но связь событий не доказана.' :
                result.status === 'conflicts' ? 'Версия сохранена: порядок расходится с точными отметками. Пересмотрите источники.' :
                'Версия сохранена как непроверенная: время одного из событий неизвестно или приблизительно.';
        });
        this.container.querySelector('#chronology-cause-save')?.addEventListener('click', () => {
            const ids = [...new Set([...(this.inventory?.evidence || []), ...(this.board?.evidenceOnBoard || [])])];
            const result = this.board.proposeChronologyCause(
                this.container.querySelector('#chronology-cause-first')?.value,
                this.container.querySelector('#chronology-cause-second')?.value,
                this.container.querySelector('#chronology-cause-reason')?.value,
                this.container.querySelector('#chronology-cause-support')?.value, ids);
            const target = this.container.querySelector('#chronology-cause-result');
            if (target) target.textContent = !result ? 'Выберите разные события, объясните связь и укажите только независимую доступную улику.' :
                result.hasIndependentLead ? 'Гипотеза сохранена. Дополнительная улика — повод для проверки, не доказательство причины.' :
                'Гипотеза сохранена как непроверенная. Найдите независимое подтверждение.';
        });
        this.container.querySelector('#chronology-compare')?.addEventListener('click', () => {
            const ids = [...new Set([...(this.inventory?.evidence || []), ...(this.board?.evidenceOnBoard || [])])];
            const comparison = this.board.compareChronologyFacts(
                this.container.querySelector('#chronology-first')?.value,
                this.container.querySelector('#chronology-second')?.value, ids);
            const target = this.container.querySelector('#chronology-result');
            if (target) target.textContent = comparison
                ? `${comparison.temporalRelation === 'first_before_second' ? 'Первое окно раньше второго.' :
                    comparison.temporalRelation === 'first_after_second' ? 'Первое окно позже второго.' :
                    comparison.temporalRelation === 'overlap_possible' ? 'Временные окна пересекаются.' : 'Порядок событий не установлен.'} ${comparison.minutesApart === null ? '' : comparison.minutesApart + ' мин. между точными отметками. '} ${comparison.warning}`
                : 'Выберите две разные доступные отметки.';
        });
    }

    _renderAlibiReconstruction() {
        const statements = this.memoryService?.getStatements?.() || [];
        const evidenceIds = [...new Set([...(this.inventory?.evidence || []), ...(this.board?.evidenceOnBoard || [])])];
        const sources = [
            ...statements.filter(s => s.status !== 'superseded').map(s => ({ id: 'statement:' + s.id, label: 'Показание: ' + (s.sourceName || s.npcId) })),
            ...evidenceIds.map(id => ({ id: 'evidence:' + id, label: 'Улика: ' + (getObjectById(id)?.name || id) }))
        ];
        const fmt = minute => String(Math.floor(minute / 60)).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0');
        const claims = this.board?.alibiClaims || [];
        const knownLocations = this._knownAlibiLocations();
        const warnings = [
            ...(this.board?.reviewAlibiClaims(CONFIG?.time?.costs?.travel) || []),
            ...(this.board?.reviewAlibiLocationHours(knownLocations) || []),
            ...(this.board?.reviewAlibiAccessRestrictions(knownLocations) || []),
            ...(this.board?.reviewAlibiRoutes(this.locationManager?.activeCaseData?.alibiRoutes, knownLocations) || []),
            ...(this.board?.reviewAlibiRouteWindows(this.locationManager?.activeCaseData?.alibiRoutes, knownLocations, evidenceIds) || [])
        ];
        const questionReady = this.board?.caseId === 'case-002' && this.board?.hasPreparedRouteQuestion('business_rival');
        const questionDiscussed = this.board?.caseId === 'case-002' && this.board?.hasDiscussedRouteQuestion?.('business_rival');
        return `<section class="testimony-journal" aria-labelledby="alibi-title">
            <div class="testimony-journal-header"><div><span class="testimony-journal-kicker">ВЕРСИИ ДЕТЕКТИВА</span><h3 id="alibi-title">📍 ПРОВЕРКА АЛИБИ</h3></div><span class="testimony-count">${claims.length} записей</span></div>
            <p class="hypothesis-help">Это ваша реконструкция по найденным источникам, а не подтверждённый маршрут NPC. Указывайте время, место и степень точности из показания или документа. Интервалы через полночь пока нужно разбивать на две записи.</p>
            ${questionReady ? `<div class="alibi-followup-ready" role="status"><strong>ВОПРОС КЕЙНУ ПОДГОТОВЛЕН</strong><p>Вернитесь к Виктору Кейну и начните разговор заново. Вариант о маршруте появится в допросе. Подготовка вопроса не подтверждает его вину.</p><button type="button" class="terminal-btn btn-sm route-question-cancel">ОТМЕНИТЬ ВОПРОС</button></div>` : ''}
            ${questionDiscussed ? `<div class="alibi-followup-ready"><strong>ВОПРОС КЕЙНУ ЗАДАН</strong><p>Кейн оспорил предположение о маршруте. Найдите независимые подтверждения отдельных переходов; его ответ не доказывает ни вину, ни невиновность.</p></div>` : ''}
            <form id="alibi-form" class="hypothesis-form">
                <input class="terminal-input" name="subject" maxlength="100" required placeholder="Персонаж (одно имя для разных записей)" aria-label="Персонаж">
                <input class="terminal-input" name="location" maxlength="120" required placeholder="Предполагаемое место" aria-label="Место">
                <select class="terminal-input" name="locationId" aria-label="Известная локация (необязательно)"><option value="">Не привязывать к известной локации</option>${knownLocations.map(loc => `<option value="${this._escapeHTML(loc.id)}">${this._escapeHTML(loc.name || loc.id)}</option>`).join('')}</select>
                <p class="hypothesis-help">Привязка доступна только для посещённых мест и позволяет проверить обычные часы работы. Закрытая локация не означает невозможность проникновения.</p>
                <label>С <input class="terminal-input" type="time" name="start" required></label>
                <label>По <input class="terminal-input" type="time" name="end" required></label>
                <select class="terminal-input" name="precision" aria-label="Точность"><option value="approximate">Время приблизительное</option><option value="exact">Время указано точно</option></select>
                <label>Погрешность в минутах (если известна) <input class="terminal-input" type="number" name="uncertaintyMinutes" min="0" max="720" step="1" placeholder="Не указана"></label>
                <select class="terminal-input" name="source" required aria-label="Источник"><option value="">Выберите обнаруженный источник</option>${sources.map(s => `<option value="${this._escapeHTML(s.id)}">${this._escapeHTML(s.label)}</option>`).join('')}</select>
                <button class="terminal-btn btn-sm" type="submit">ДОБАВИТЬ В РЕКОНСТРУКЦИЮ</button>
            </form>
            <ol>${claims.map(c => `<li><strong>${this._escapeHTML(c.subject)}</strong>: ${fmt(c.startMinute)}–${fmt(c.endMinute)} · ${this._escapeHTML(c.location)}
                (${c.precision === 'exact' ? 'точное' : 'приблизительное'} время, ${this._escapeHTML(c.sourceId)}${c.locationId ? ' · привязано к посещённой локации' : ''})
                <button class="terminal-btn btn-sm alibi-remove" data-id="${this._escapeHTML(c.id)}" type="button" aria-label="Удалить версию">✕</button></li>`).join('') || '<li>Пока нет версий местонахождения.</li>'}</ol>
            ${warnings.length ? `<div class="hypothesis-source-review"><strong>ТРЕБУЮТ ПРОВЕРКИ</strong><ul>${warnings.map(w => `<li><strong>${w.status === 'plausible' ? 'ВОЗМОЖНО' : w.status === 'uncertain' || w.status === 'insufficient_data' ? 'НЕДОСТАТОЧНО ДАННЫХ' : w.status === 'route_time_tight' ? 'ТРЕБУЕТ ПРОВЕРКИ' : ''}</strong> ${this._escapeHTML(w.subject)}: ${this._escapeHTML(w.reason)}${
                w.status === 'route_time_tight' && this.board?.caseId === 'case-002' &&
                ['кейн', 'виктор кейн'].includes(w.subject.trim().toLocaleLowerCase()) &&
                !this.board.hasPreparedRouteQuestion('business_rival') && !this.board.hasDiscussedRouteQuestion?.('business_rival')
                    ? ` <button type="button" class="terminal-btn btn-sm route-question-prepare" data-claim-a="${this._escapeHTML(w.ids[0])}" data-claim-b="${this._escapeHTML(w.ids[1])}">ПОДГОТОВИТЬ ВОПРОС КЕЙНУ</button>` : ''}</li>`).join('')}</ul></div>` : ''}
        </section>`;
    }

    _bindAlibiEvents() {
        this.container.querySelector('#alibi-form')?.addEventListener('submit', e => {
            e.preventDefault();
            const form = e.currentTarget;
            const minutes = value => /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
                ? Number(value.slice(0, 2)) * 60 + Number(value.slice(3)) : NaN;
            const [kind, ...sourceParts] = form.elements.source.value.split(':');
            const result = this.board?.addAlibiClaim({
                subject: form.elements.subject.value, location: form.elements.location.value,
                locationId: form.elements.locationId.value || null,
                startMinute: minutes(form.elements.start.value), endMinute: minutes(form.elements.end.value),
                precision: form.elements.precision.value,
                uncertaintyMinutes: form.elements.uncertaintyMinutes.value === '' ? null : Number(form.elements.uncertaintyMinutes.value),
                kind, sourceId: sourceParts.join(':')
            }, { statements: this.memoryService?.getStatements?.() || [],
                evidenceIds: [...new Set([...(this.inventory?.evidence || []), ...(this.board?.evidenceOnBoard || [])])],
                locations: this._knownAlibiLocations() });
            if (!result) events.emit('notification:show', { message: 'Проверьте интервал, источник и отсутствие дублей.', type: 'warning', duration: 3000 });
        });
        this.container.querySelectorAll('.alibi-remove').forEach(button => button.addEventListener('click', () =>
            this.board?.removeAlibiClaim(button.dataset.id)));
        this.container.querySelectorAll('.route-question-prepare').forEach(button => button.addEventListener('click', () => {
            const finding = this.board?.reviewAlibiRoutes(this.locationManager?.activeCaseData?.alibiRoutes,
                this._knownAlibiLocations()).find(w => w.ids[0] === button.dataset.claimA && w.ids[1] === button.dataset.claimB);
            if (finding && this.board.prepareRouteQuestion(finding, 'business_rival'))
                events.emit('notification:show', { message: 'Вопрос о маршруте подготовлен. Вернитесь к Кейну для повторного допроса.', type: 'info', duration: 5000 });
        }));
        this.container.querySelector('.route-question-cancel')?.addEventListener('click', () =>
            this.board?.cancelRouteQuestion('business_rival'));
    }

    _renderHypotheses() {
        const hypotheses = this.board?.hypotheses || [];
        const evidenceIds = [...new Set([...(this.inventory?.evidence || []), ...(this.board?.evidenceOnBoard || [])])];
        const evidenceOptions = evidenceIds.map(id => {
            const obj = getObjectById(id);
            return obj ? '<option value="evidence:' + this._escapeHTML(id) + '">' + this._escapeHTML(obj.name || id) + '</option>' : '';
        }).join('');
        const statements = this.memoryService?.getStatements?.() || [];
        const statementOptions = statements.map(item =>
            '<option value="statement:' + this._escapeHTML(item.id) + '"' + (item.status === 'superseded' ? ' disabled' : '') + '>' +
            this._escapeHTML((item.sourceName || item.npcId) + ' — ' + (item.summary || item.value) + (item.status === 'superseded' ? ' (архив)' : '')) +
            '</option>'
        ).join('');
        const sourceOptions = evidenceOptions + statementOptions;
        const names = { for: 'Поддерживает', against: 'Противоречит', pending: 'Требует проверки' };
        const labels = { evidence: 'Улика', statement: 'Показание', assumption: 'Допущение' };
        const sourceKinds = { firsthand_claim: 'Заявлено личное наблюдение', unverified: 'Способ получения сведений не установлен', unknown: 'Источник не найден' };
        return `
            <section class="testimony-journal hypothesis-journal" aria-labelledby="hypothesis-title">
                <div class="testimony-journal-header"><div>
                    <span class="testimony-journal-kicker">РАБОЧИЕ ВЕРСИИ ДЕТЕКТИВА</span>
                    <h3 id="hypothesis-title">🧩 ГИПОТЕЗЫ</h3>
                </div><span class="testimony-count">${hypotheses.length} версий</span></div>
                <p class="hypothesis-help">Записи отражают ваши предположения. Игра не подтверждает их автоматически.</p>
                ${this._renderEvidenceComparison(evidenceIds, statements)}
                <form id="hypothesis-create-form" class="hypothesis-form">
                    <label for="hypothesis-new-text">Новая версия событий</label>
                    <textarea id="hypothesis-new-text" class="terminal-input" maxlength="240" rows="2" required placeholder="Что, по-вашему, произошло?"></textarea>
                    <button type="submit" class="terminal-btn">ДОБАВИТЬ ВЕРСИЮ</button>
                </form>
                ${hypotheses.map(h => {
                    const currentLinks = h.links.filter(link => link.kind !== 'statement' ||
                        statements.some(item => item.id === link.sourceId && item.status !== 'superseded'));
                    const outdatedCount = h.links.length - currentLinks.length;
                    return `
                    <article class="testimony-entry hypothesis-entry" data-hypothesis-id="${this._escapeHTML(h.id)}" tabindex="-1">
                        <div class="testimony-entry-heading"><strong>${this._escapeHTML(h.title)}</strong>
                            <span>${h.status === 'abandoned' ? 'ОТКЛОНЕНА' : 'НА ПРОВЕРКЕ'}</span></div>
                        ${(() => {
                            const alternatives = this.board.getHypothesisAlternatives?.(h.id) || [];
                            if (alternatives.length < 2) return '';
                            return `<div class="hypothesis-alternatives" aria-label="Альтернативные версии">
                                <strong>СРАВНЕНИЕ ВЕРСИЙ</strong>
                                <ul>${alternatives.map(item => `<li class="${item.id === h.id ? 'is-current' : ''}">
                                    <span>${this._escapeHTML(item.title)}</span>
                                    <small>${item.status === 'abandoned' ? 'Отклонена' : 'На проверке'} · ${item.links.length} связей</small>
                                </li>`).join('')}</ul>
                                <p>Версии независимы. Общая группа не определяет, какая из них верна.</p>
                                ${(this.board.compareHypothesisAlternatives?.(h.id) || []).map(comparison => {
                                    const sourceName = link => {
                                        const object = link.kind === "evidence" ? getObjectById(link.sourceId) : null;
                                        const statement = link.kind === "statement" ? statements.find(item => item.id === link.sourceId) : null;
                                        return object?.name || (statement ? (statement.sourceName || statement.npcId) + ": " + (statement.summary || statement.value) : link.sourceId);
                                    };
                                    const shared = comparison.sharedSources.map(item => labels[item.kind] + ": " + sourceName(item) + (item.differingAssessment ? " — оценки различаются" : " — общий источник"));
                                    const currentOnly = comparison.currentOnly.map(sourceName);
                                    const otherOnly = comparison.otherOnly.map(sourceName);
                                    const pending = comparison.pendingAssumptions.map(item => item.sourceId);
                                    return `<div class="hypothesis-comparison-detail">
                                        <strong>СОПОСТАВЛЕНИЕ С «${this._escapeHTML(comparison.title)}»</strong>
                                        <p>Общие источники: ${shared.length}. Повторное использование не создаёт независимого подтверждения.</p>
                                        ${shared.length ? "<ul>" + shared.map(item => "<li>" + this._escapeHTML(item) + "</li>").join("") + "</ul>" : "<small>Общих источников пока нет.</small>"}
                                        <div class="hypothesis-comparison-columns">
                                            <div><b>Только в этой версии</b><ul>${currentOnly.map(item => "<li>" + this._escapeHTML(item) + "</li>").join("") || "<li>Нет отдельных источников</li>"}</ul></div>
                                            <div><b>Только в альтернативе</b><ul>${otherOnly.map(item => "<li>" + this._escapeHTML(item) + "</li>").join("") || "<li>Нет отдельных источников</li>"}</ul></div>
                                        </div>
                                        ${pending.length ? "<p class=\"hypothesis-comparison-pending\">Требуют проверки: " + this._escapeHTML(pending.join("; ")) + "</p>" : ""}
                                        <small>Различие оценок — позиция детектива, а не установленное противоречие.</small>
                                    </div>`;
                                }).join("")}
                            </div>`;
                        })()}
                        <div class="hypothesis-stance-summary" aria-label="Оценки игрока, а не подтверждённые выводы">
                            <span class="stance-for">+ ${currentLinks.filter(link => link.stance === 'for').length} за</span>
                            <span class="stance-against">− ${currentLinks.filter(link => link.stance === 'against').length} против</span>
                            <span class="stance-pending">? ${currentLinks.filter(link => link.stance === 'pending').length} проверить</span>
                        </div>
                        ${outdatedCount ? `<p class="hypothesis-stale-summary" role="status">⚠ ${outdatedCount} архивных или недоступных показаний не учитываются в текущей оценке. Проверьте новые версии ниже.</p>` : ''}
                        <div class="hypothesis-source-balance" aria-label="Типы прикреплённых источников, без оценки правдивости версии">
                            <span class="source-evidence">▣ Документы и улики: ${h.links.filter(link => link.kind === 'evidence').length}</span>
                            <span class="source-statement">◈ Показания: ${h.links.filter(link => link.kind === 'statement').length}</span>
                            <span class="source-assumption">◇ Допущения: ${h.links.filter(link => link.kind === 'assumption').length}</span>
                        </div>
                        <p class="hypothesis-source-disclaimer">Количество ссылок не означает количество независимых подтверждений. Проверяйте происхождение каждого сообщения.</p>
                        <ul class="hypothesis-links">
                            ${h.links.map((link, index) => {
                                const object = link.kind === 'evidence' ? getObjectById(link.sourceId) : null;
                                const statement = link.kind === 'statement' ? statements.find(s => s.id === link.sourceId) : null;
                                const title = object?.name || (statement ? (statement.sourceName || statement.npcId) + ': ' + (statement.summary || statement.value) : link.sourceId);
                                const archived = statement?.status === 'superseded';
                                const missing = link.kind === 'statement' && !statement;
                                const caution = archived ? ' · Показание пересмотрено — проверьте новую версию' : (missing ? ' · Источник недоступен' : '');
                                const provenance = statement ? (statement.directObservation === true ? ' · Со слов свидетеля: видел лично' : ' · Источник сведений не подтверждён') : '';
                                const stanceClass = ['for', 'against', 'pending'].includes(link.stance) ? 'stance-' + link.stance : 'stance-pending';
                                return `<li class="${stanceClass} ${archived || missing ? 'hypothesis-source-caution' : ''}"><span>${this._escapeHTML(names[link.stance] || link.stance)} · ${this._escapeHTML(labels[link.kind] || link.kind)}: ${this._escapeHTML(title)}${this._escapeHTML(caution)}${this._escapeHTML(provenance)}</span>
                                  ${h.status === 'open' ? `<button type="button" class="terminal-btn btn-sm hypothesis-unlink" data-id="${this._escapeHTML(h.id)}" data-index="${index}" aria-label="Убрать связь">✕</button>` : ''}</li>`;
                            }).join('') || '<li>Пока нет подтверждений или возражений.</li>'}
                        </ul>
                        ${(() => {
                            const overlaps = this.board.reviewHypothesisOverlaps?.(h.id) || [];
                            if (!overlaps.length) return '';
                            return `<div class="hypothesis-overlap-review">
                                <strong>ОБЩИЕ ИСТОЧНИКИ ДЛЯ РАЗНЫХ ВЕРСИЙ</strong>
                                <p>Повторное использование улики или показания не является независимым подтверждением. Разные оценки сами по себе не доказывают противоречие.</p>
                                <ul>${overlaps.map(item => {
                                    const object = item.kind === 'evidence' ? getObjectById(item.sourceId) : null;
                                    const statement = item.kind === 'statement' ? statements.find(s => s.id === item.sourceId) : null;
                                    const sourceTitle = object?.name || (statement ? (statement.sourceName || statement.npcId) + ': ' + (statement.summary || statement.value) : item.sourceId);
                                    return `<li>${this._escapeHTML(labels[item.kind])}: ${this._escapeHTML(sourceTitle)} — также в версии «${this._escapeHTML(item.otherTitle)}»${item.differingAssessment ? ' (оценки различаются)' : ''}.</li>`;
                                }).join('')}</ul>
                            </div>`;
                        })()}
                        ${(() => {
                            const review = this.board.reviewHypothesisSources(h.id, statements);
                            if (!review?.sources.length) return '<p class="hypothesis-help">Прикрепите показания, чтобы проверить происхождение свидетельств.</p>';
                            const grouped = review.sources.filter(item => item.origin === 'firsthand_claim').length;
                            const notices = review.warnings.map(item => {
                                if (item.type === 'missing') return 'Источник записи недоступен: ' + item.ids.join(', ');
                                if (item.type === 'superseded') return 'Показание пересмотрено: ' + item.ids.join(', ');
                                if (item.type === 'same_witness') return 'Две записи принадлежат одному свидетелю — это не независимые источники.';
                                if (item.type === 'shared_rumor_reference') return 'Записи ссылаются на общий слух — повторение не является независимым подтверждением.';
                                return '';
                            }).filter(Boolean);
                            return `<div class="hypothesis-source-review">
                                <strong>ПРОВЕРКА ИСТОЧНИКОВ</strong>
                                <p>Показаний: ${review.sources.length}. Заявлены как личное наблюдение: ${grouped}. Остальные требуют выяснения происхождения.</p>
                                ${notices.length ? '<ul>' + [...new Set(notices)].map(note => '<li>' + this._escapeHTML(note) + '</li>').join('') + '</ul>' : '<small>Совпадение источников пока не обнаружено. Это не доказательство независимости.</small>'}
                            </div>`;
                        })()}
                        ${this._renderSourceInquiries(h, statements, evidenceIds)}
                        ${h.status === 'open' ? `
                            <form class="hypothesis-link-form hypothesis-form" data-id="${this._escapeHTML(h.id)}">
                                <select class="terminal-input hypothesis-source" aria-label="Источник"><option value="">Выберите улику или показание</option>${sourceOptions}<option value="assumption:">Собственное допущение</option></select>
                                <input class="terminal-input hypothesis-assumption" maxlength="240" placeholder="Текст допущения" aria-label="Допущение">
                                <select class="terminal-input hypothesis-stance" aria-label="Оценка"><option value="for">Поддерживает</option><option value="against">Противоречит</option><option value="pending">Требует проверки</option></select>
                                <button class="terminal-btn btn-sm" type="submit">ПРИКРЕПИТЬ</button>
                            </form>
                            <button type="button" class="terminal-btn btn-sm hypothesis-alternative" data-id="${this._escapeHTML(h.id)}">СОЗДАТЬ АЛЬТЕРНАТИВУ</button>
                            <button type="button" class="terminal-btn btn-sm hypothesis-revise" data-id="${this._escapeHTML(h.id)}">ИЗМЕНИТЬ ТЕКСТ</button>
                            <button type="button" class="terminal-btn btn-sm hypothesis-abandon" data-id="${this._escapeHTML(h.id)}">ОТКЛОНИТЬ ВЕРСИЮ</button>
                        ` : ''}
                        ${(() => {
                            const history = this.board.getHypothesisHistory?.(h.id) || [];
                            if (!history.length) return '';
                            const stanceLabels = { for: 'Поддерживает', against: 'Противоречит', pending: 'Требует проверки' };
                            const kindLabels = { evidence: 'Улика', statement: 'Показание', assumption: 'Допущение' };
                            return '<details class="hypothesis-history"><summary>История версии (' + history.length + ' изменений)</summary>' +
                                '<p class="hypothesis-help">Порядок действий сохранён. Точные даты и время не показываются, поскольку журнал их не фиксирует.</p><ol>' +
                                history.map(item => '<li class="hypothesis-history-event"><strong>' + item.index + '. ' + this._escapeHTML(item.label) + '</strong>' +
                                    '<span>' + this._escapeHTML(item.title) + '</span>' +
                                    (item.previousTitle ? '<small>Предыдущая формулировка: ' + this._escapeHTML(item.previousTitle) + '</small>' : '') +
                                    (item.source ? '<small>' + this._escapeHTML(kindLabels[item.kind] || item.kind || 'Источник') + ': ' + this._escapeHTML(item.source) + ' · ' + this._escapeHTML(stanceLabels[item.stance] || '') + '</small>' : '') +
                                    '<small>Состояние после действия: ' + (item.status === 'abandoned' ? 'версия отложена' : 'рабочая версия') + '</small>' +
                                    '<details><summary>Состав версии на этот момент (' + item.links.length + ' связей)</summary><ul>' +
                                    (item.links.map(link => '<li>' + this._escapeHTML(kindLabels[link.kind] || link.kind) + ': ' + this._escapeHTML(link.sourceId) + ' — ' + this._escapeHTML(stanceLabels[link.stance] || link.stance) + '</li>').join('') || '<li>Источников ещё нет</li>') +
                                    '</ul></details></li>').join('') + '</ol></details>';
                        })()}
                    </article>
                `; }).join('')}
            </section>
        `;
    }

    _renderEvidenceComparison(evidenceIds, statements) {
        const validStatements = statements.filter(item => item.status !== 'superseded');
        if (!evidenceIds.length || !validStatements.length) return '<p class="hypothesis-help">Для сопоставления нужны найденная улика и действующее показание свидетеля.</p>';
        return `<section class="hypothesis-source-review evidence-comparison" aria-label="Сопоставление двух источников">
            <strong>СОПОСТАВИТЬ ИСТОЧНИКИ</strong>
            <p>Выберите найденную улику и действующее показание. Сформулируйте свою версию: совпадение, расхождение или нехватка сведений — это оценка детектива, не вердикт игры.</p>
            <form id="evidence-comparison-form" class="hypothesis-form">
                <label for="comparison-evidence">Улика</label>
                <select id="comparison-evidence" class="terminal-input" required><option value="">Выберите улику</option>${evidenceIds.map(id => `<option value="${this._escapeHTML(id)}">${this._escapeHTML(getObjectById(id)?.name || id)}</option>`).join('')}</select>
                <div id="comparison-photo-detail" hidden>
                    <label for="comparison-photo-focus">Деталь изученного снимка (необязательно)</label>
                    <select id="comparison-photo-focus" class="terminal-input">
                        <option value="">Фотография целиком</option>
                        ${[['counter', 'У стойки'], ['woman', 'Посетительница'], ['waiter', 'Официант']].filter(([id]) => this.inventory?.hasInsight?.(`bar_photo_observed_${id}`)).map(([id, label]) => `<option value="${id}">${label}</option>`).join('')}
                    </select>
                </div>
                <label for="comparison-statement">Показание</label>
                <select id="comparison-statement" class="terminal-input" required><option value="">Выберите показание</option>${validStatements.map(item => `<option value="${this._escapeHTML(item.id)}">${this._escapeHTML((item.sourceName || item.npcId) + ' — ' + (item.summary || item.value))}</option>`).join('')}</select>
                <label for="comparison-result">Предварительный вывод</label>
                <select id="comparison-result" class="terminal-input"><option value="pending">Недостаточно информации</option><option value="for">Согласуются</option><option value="against">Есть расхождение</option></select>
                <label for="comparison-note">Ваша формулировка</label>
                <textarea id="comparison-note" class="terminal-input" maxlength="240" rows="2" required placeholder="Что именно совпадает, расходится или пока неизвестно?"></textarea>
                <button class="terminal-btn" type="submit">СОХРАНИТЬ СОПОСТАВЛЕНИЕ</button>
            </form>
        </section>`;
    }

    _saveEvidenceComparison(evidenceId, statementId, stance, note, photoFocus = '') {
        const available = new Set([...(this.inventory?.evidence || []), ...(this.board?.evidenceOnBoard || [])]);
        const statement = (this.memoryService?.getStatements?.() || []).find(item => item.id === statementId && item.status !== 'superseded');
        if (!available.has(evidenceId) || !getObjectById(evidenceId) || !statement || !['for', 'against', 'pending'].includes(stance) || !String(note || '').trim()) return false;
        const focusLabels = { counter: 'У стойки', woman: 'Посетительница', waiter: 'Официант' };
        if (photoFocus && (evidenceId !== 'bar_photo' || !Object.hasOwn(focusLabels, photoFocus) || !this.inventory?.hasInsight?.(`bar_photo_observed_${photoFocus}`))) return false;
        const description = photoFocus ? `[Фото: ${focusLabels[photoFocus]}] ${String(note).trim()}` : String(note).trim();
        const id = this.board?.addHypothesis(description);
        if (!id) return false;
        this.board.linkHypothesis(id, 'evidence', evidenceId, 'pending');
        this.board.linkHypothesis(id, 'statement', statementId, stance);
        this._expandedTools?.add('hypotheses');
        return true;
    }

    _bindHypothesisEvents() {
        const comparisonForm = this.container.querySelector('#evidence-comparison-form');
        comparisonForm?.querySelector('#comparison-evidence')?.addEventListener('change', e => {
            const detail = comparisonForm.querySelector('#comparison-photo-detail');
            if (detail) detail.hidden = e.currentTarget.value !== 'bar_photo';
            const focus = comparisonForm.querySelector('#comparison-photo-focus');
            if (focus) focus.value = '';
        });
        comparisonForm?.addEventListener('submit', e => {
            e.preventDefault();
            const form = e.currentTarget;
            const evidenceId = form.querySelector('#comparison-evidence')?.value;
            const statementId = form.querySelector('#comparison-statement')?.value;
            const stance = form.querySelector('#comparison-result')?.value;
            const note = form.querySelector('#comparison-note')?.value;
            const focus = evidenceId === 'bar_photo' ? form.querySelector('#comparison-photo-focus')?.value : '';
            if (!this._saveEvidenceComparison(evidenceId, statementId, stance, note, focus))
                events.emit('notification:show', { message: 'Выберите найденную улику и действующее показание, затем сформулируйте вывод.', type: 'warning', duration: 3000 });
        });
        this.container.querySelectorAll('.inquiry-start').forEach(button => button.addEventListener('click', () => {
            const statements = this.memoryService?.getStatements?.() || [];
            this.board?.startSourceInquiry(button.dataset.hypothesis, button.dataset.rumor, statements);
        }));
        this.container.querySelectorAll('.inquiry-lead-form').forEach(form => form.addEventListener('submit', e => {
            e.preventDefault();
            const choice = form.querySelector('select')?.value || '';
            const separator = choice.indexOf(':');
            const kind = choice.slice(0, separator), sourceId = choice.slice(separator + 1);
            const ok = this.board?.addSourceInquiryLead(form.dataset.id, kind, sourceId,
                form.querySelector('input')?.value, {
                    statements: this.memoryService?.getStatements?.() || [],
                    evidenceIds: [...new Set([...(this.inventory?.evidence || []), ...(this.board?.evidenceOnBoard || [])])]
                });
            if (!ok) events.emit('notification:show', { message: 'Выберите доступный источник, добавьте заметку. Повторные записи не принимаются.', type: 'warning', duration: 3000 });
        }));
        this.container.querySelectorAll('.inquiry-close-form').forEach(form => form.addEventListener('submit', e => {
            e.preventDefault();
            if (!this.board?.closeSourceInquiry(form.dataset.id, form.querySelector('input')?.value))
                events.emit('notification:show', { message: 'Для вывода нужна хотя бы одна проверенная запись и ваша формулировка.', type: 'warning', duration: 3000 });
        }));
        this.container.querySelector('#hypothesis-create-form')?.addEventListener('submit', e => {
            e.preventDefault();
            const id = this.board?.addHypothesis(this.container.querySelector('#hypothesis-new-text')?.value);
            const version = this.container.querySelector('#board-link-version');
            if (id && this._selectedEvidenceId && version) {
                version.value = id;
                this.container.querySelector('#board-link-stance')?.focus();
            }
        });
        this.container.querySelectorAll('.hypothesis-link-form').forEach(form => form.addEventListener('submit', e => {
            e.preventDefault();
            const selection = form.querySelector('.hypothesis-source')?.value || '';
            const separator = selection.indexOf(':');
            const kind = separator >= 0 ? selection.slice(0, separator) : '';
            const sourceId = kind === 'assumption' ? form.querySelector('.hypothesis-assumption')?.value : selection.slice(separator + 1);
            if (!this.board?.linkHypothesis(form.dataset.id, kind, sourceId, form.querySelector('.hypothesis-stance')?.value)) {
                events.emit('notification:show', { message: 'Выберите источник или напишите допущение. Повторная связь не добавлена.', type: 'warning', duration: 3000 });
            }
        }));
        this.container.querySelectorAll('.hypothesis-unlink').forEach(button => button.addEventListener('click', () =>
            this.board?.unlinkHypothesis(button.dataset.id, Number(button.dataset.index))));
        this.container.querySelectorAll('.hypothesis-abandon').forEach(button => button.addEventListener('click', () => {
            if (confirm('Отклонить версию? История останется в журнале.')) this.board?.abandonHypothesis(button.dataset.id);
        }));
        this.container.querySelectorAll('.hypothesis-alternative').forEach(button => button.addEventListener('click', () => {
            const current = this.board?.hypotheses.find(h => h.id === button.dataset.id);
            if (!current || current.status !== 'open') return;
            const title = prompt('Сформулируйте альтернативную версию:', '');
            if (title === null) return;
            if (!this.board.createAlternativeHypothesis(current.id, title)) {
                events.emit('notification:show', { message: 'Введите название альтернативной версии (до 240 символов).', type: 'warning', duration: 3000 });
            }
        }));
        this.container.querySelectorAll('.hypothesis-revise').forEach(button => button.addEventListener('click', () => {
            const current = this.board?.hypotheses.find(h => h.id === button.dataset.id);
            if (!current) return;
            const next = prompt('Уточните вашу версию:', current.title);
            if (next !== null) this.board.reviseHypothesis(current.id, next);
        }));
    }

    _renderSourceInquiries(hypothesis, statements, evidenceIds) {
        const review = this.board.reviewHypothesisSources(hypothesis.id, statements);
        const rumors = [...new Set(review.sources.flatMap(source => source.linkedRumorIds))];
        const inquiries = (this.board.sourceInquiries || []).filter(i => i.hypothesisId === hypothesis.id);
        const renderInquiryOptions = inquiry => {
            const originNpcIds = new Set(review.sources
                .filter(source => source.status === 'active' &&
                    source.linkedRumorIds.includes(inquiry.rumorId))
                .map(source => source.npcId).filter(Boolean));
            const alreadyUsedWitnessIds = new Set(inquiry.leads
                .filter(lead => lead.kind === 'statement')
                .map(lead => lead.npcId).filter(Boolean));
            return [
                ...statements.filter(statement => statement.status !== 'superseded' &&
                    statement.directObservation === true &&
                    !statement.referencesRumorIds?.includes(inquiry.rumorId) &&
                    !originNpcIds.has(statement.npcId) &&
                    !alreadyUsedWitnessIds.has(statement.npcId))
                    .map(statement => ({
                        key: 'statement:' + statement.id,
                        label: 'Личное наблюдение: ' + (statement.sourceName || statement.npcId) + ' — ' + (statement.summary || statement.value)
                    })),
                ...evidenceIds.map(id => ({ key: 'evidence:' + id, label: 'Улика: ' + (getObjectById(id)?.name || id) }))
            ].map(option => `<option value="${this._escapeHTML(option.key)}">${this._escapeHTML(option.label)}</option>`).join('');
        };
        if (!rumors.length && !inquiries.length) return '';
        return `<div class="hypothesis-source-review"><strong>РАССЛЕДОВАНИЕ ЦЕПОЧКИ СЛУХА</strong>
            <p>Найдите независимый источник, сопоставьте сведения с уликами и запишите собственный вывод. Показания того же свидетеля не считаются независимым подтверждением. Даже личное наблюдение требует проверки.</p>
            ${hypothesis.status === 'open' ? rumors.filter(r => !inquiries.some(i => i.rumorId === r)).map(r =>
                `<button type="button" class="terminal-btn btn-sm inquiry-start" data-hypothesis="${this._escapeHTML(hypothesis.id)}" data-rumor="${this._escapeHTML(r)}">ПРОВЕРИТЬ СЛУХ ${this._escapeHTML(r)}</button>`).join('') : ''}
            ${inquiries.map(i => `<section class="testimony-entry">
                <strong>${this._escapeHTML(i.rumorId)} · ${i.status === 'closed' ? 'ВЫВОД ЗАПИСАН' : 'ПРОВЕРЯЕТСЯ'}</strong>
                <ul>${i.leads.map(l => {
                    const origin = l.kind === 'statement'
                        ? `${this._escapeHTML(l.sourceName || l.npcId || l.sourceId)} · ${l.directObservation === true ? 'личное наблюдение' : 'непроверенное сообщение'}`
                        : this._escapeHTML(l.sourceId);
                    return `<li>${l.kind === 'statement' ? 'Свидетель' : 'Улика'} ${origin}: ${this._escapeHTML(l.note)}</li>`;
                }).join('') || '<li>Пока нет проверенных связей.</li>'}</ul>
                ${i.conclusion ? `<p>Вывод детектива: ${this._escapeHTML(i.conclusion)}</p>` : ''}
                ${i.status === 'open' && hypothesis.status === 'open' ? `
                    <form class="hypothesis-form inquiry-lead-form" data-id="${this._escapeHTML(i.id)}">
                        <select class="terminal-input" required><option value="">Выберите независимый источник</option>${renderInquiryOptions(i)}</select>
                        <input class="terminal-input" maxlength="500" required placeholder="Что именно вы выяснили?">
                        <button class="terminal-btn btn-sm" type="submit">ЗАПИСАТЬ СВЯЗЬ</button>
                    </form>
                    <form class="hypothesis-form inquiry-close-form" data-id="${this._escapeHTML(i.id)}">
                        <input class="terminal-input" maxlength="500" required placeholder="Ваш вывод (не вердикт игры)">
                        <button class="terminal-btn btn-sm" type="submit">ЗАКРЫТЬ ПРОВЕРКУ</button>
                    </form>` : ''}
                <details><summary>История проверки (${i.history.length})</summary><ol>${i.history.map(h => `<li>${this._escapeHTML(h.action)}${h.note ? ': ' + this._escapeHTML(h.note) : ''}</li>`).join('')}</ol></details>
            </section>`).join('')}
        </div>`;
    }

    _renderTestimonyJournal() {
        const statements = this.memoryService?.getStatements?.() || [];
        const prepared = this.memoryService?.getPreparedConfrontation?.() || null;
        const options = statements.map(statement => {
            const label = `${statement.sourceName || statement.npcId}: ${statement.summary || statement.value}`;
            const disabled = statement.status === 'superseded' ? 'disabled' : '';
            const suffix = statement.status === 'superseded' ? ' · ПРЕДЫДУЩАЯ ВЕРСИЯ' : '';
            return `<option value="${this._escapeHTML(statement.id)}" ${disabled}>${this._escapeHTML(label + suffix)}</option>`;
        }).join('');
        const preparedTarget = prepared
            ? (prepared.contradiction.first.npcId === prepared.targetNpcId
                ? prepared.contradiction.first.sourceName
                : prepared.contradiction.second.sourceName)
            : '';

        return `
            <section class="testimony-journal" aria-labelledby="testimony-journal-title">
                <div class="testimony-journal-header">
                    <div>
                        <span class="testimony-journal-kicker">АРХИВ РАССЛЕДОВАНИЯ</span>
                        <h3 id="testimony-journal-title">📜 ЖУРНАЛ ПОКАЗАНИЙ</h3>
                    </div>
                    <span class="testimony-count">${statements.length} записей</span>
                </div>
                ${statements.length ? `
                    <div class="testimony-list">
                        ${statements.map(statement => `
                            <article class="testimony-entry">
                                <div class="testimony-entry-heading">
                                    <strong>${this._escapeHTML(statement.sourceName || statement.npcId)}</strong>
                                    <span>${this._escapeHTML(statement.timeLabel || 'Время не указано')} · ${statement.status === 'superseded' ? 'ПРЕДЫДУЩАЯ ВЕРСИЯ' : 'АКТУАЛЬНАЯ · ВЕРСИЯ ' + (statement.version || 1)}</span>
                                </div>
                                <p>${this._escapeHTML(statement.summary || statement.value)}</p>
                                <div class="testimony-entry-meta">
                                    <span>📍 ${this._escapeHTML(statement.location || 'Место не указано')}</span>
                                    ${statement.circumstances ? `<span>${this._escapeHTML(statement.circumstances)}</span>` : ''}
                                    ${statement.revisionReason ? `<span>Основание уточнения: ${this._escapeHTML(statement.revisionReason)}</span>` : ''}
                                </div>
                            </article>
                        `).join('')}
                    </div>
                    <div class="testimony-compare">
                        <div class="testimony-compare-title">СОПОСТАВИТЬ ДВА ПОКАЗАНИЯ</div>
                        <label for="testimony-first">Первое показание</label>
                        <select id="testimony-first" class="terminal-input">
                            <option value="">Выберите запись...</option>${options}
                        </select>
                        <label for="testimony-second">Второе показание</label>
                        <select id="testimony-second" class="terminal-input">
                            <option value="">Выберите запись...</option>${options}
                        </select>
                        <button id="btn-compare-testimony" class="terminal-btn" type="button">СОПОСТАВИТЬ</button>
                        <div id="testimony-comparison-result" aria-live="polite"></div>
                    </div>
                    ${prepared ? `
                        <div class="testimony-prepared">
                            <strong>ДОПРОС ПОДГОТОВЛЕН</strong>
                            <span>Противоречие готово к предъявлению: ${this._escapeHTML(preparedTarget || prepared.targetNpcId)}.</span>
                            <small>Начните разговор с выбранным персонажем — кнопка предъявления появится в окне диалога.</small>
                        </div>
                    ` : ''}
                ` : `
                    <div class="testimony-empty">Показаний пока нет. Разговаривайте со свидетелями и фиксируйте их утверждения.</div>
                `}
            </section>
        `;
    }

    _bindTestimonyEvents() {
        const compareButton = this.container.querySelector('#btn-compare-testimony');
        compareButton?.addEventListener('click', () => {
            const firstId = this.container.querySelector('#testimony-first')?.value;
            const secondId = this.container.querySelector('#testimony-second')?.value;
            const result = this.memoryService?.compareStatements(firstId, secondId);
            const output = this.container.querySelector('#testimony-comparison-result');
            if (!output || !result) return;

            const messages = {
                missing_selection: 'Выберите оба показания.',
                same_statement: 'Нельзя сопоставить одну запись с самой собой.',
                statement_not_found: 'Одна из записей больше недоступна.',
                superseded_statement: 'Это предыдущая версия показания. Сопоставляйте актуальную запись.',
                different_topics: 'Эти показания относятся к разным обстоятельствам.',
                corroboration: 'Показания совпадают и подтверждают друг друга.'
            };
            if (result.status !== 'contradiction') {
                output.innerHTML = `<div class="testimony-result-note">${this._escapeHTML(messages[result.status] || 'Не удалось сопоставить записи.')}</div>`;
                return;
            }

            const { first, second } = result.contradiction;
            const targets = [first, second].filter((item, index, all) =>
                all.findIndex(candidate => candidate.npcId === item.npcId) === index
            );
            output.innerHTML = `
                <div class="testimony-conflict">
                    <strong>ОБНАРУЖЕНЫ НЕСОВМЕСТИМЫЕ ПОКАЗАНИЯ</strong>
                    <div>«${this._escapeHTML(first.summary)}»</div>
                    <div>«${this._escapeHTML(second.summary)}»</div>
                    <label for="testimony-target">Кому предъявить противоречие?</label>
                    <select id="testimony-target" class="terminal-input">
                        <option value="">Выберите персонажа...</option>
                        ${targets.map(item => `<option value="${this._escapeHTML(item.npcId)}">${this._escapeHTML(item.sourceName || item.npcId)}</option>`).join('')}
                    </select>
                    <button id="btn-prepare-confrontation" class="terminal-btn" type="button">ПОДГОТОВИТЬ ПРЕДЪЯВЛЕНИЕ</button>
                </div>
            `;

            output.querySelector('#btn-prepare-confrontation')?.addEventListener('click', () => {
                const targetNpcId = output.querySelector('#testimony-target')?.value;
                const prepared = this.memoryService.prepareConfrontation(first.id, second.id, targetNpcId);
                if (!prepared.prepared) {
                    const text = prepared.reason === 'already_confronted'
                        ? 'Эти показания уже предъявлялись этому персонажу.'
                        : 'Выберите одного из участников показаний.';
                    events.emit('notification:show', { message: text, type: 'warning', duration: 2800 });
                    return;
                }
                events.emit('notification:show', {
                    message: 'Противоречие подготовлено. Предъявите его во время разговора с выбранным персонажем.',
                    type: 'success',
                    duration: 4000
                });
                events.emit('npc:memory_changed', this.memoryService.toJSON());
            });
        });
    }
    
    _drawConnections() {
        const svg = this.container?.querySelector('#board-connections');
        if (!svg || !this.board) return;
        
        const canvas = this.container.querySelector('#board-canvas');
        if (!canvas) return;
        
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;
        
        svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
        svg.style.width = width + 'px';
        svg.style.height = height + 'px';
        
        let linesHTML = '';
        
        this.board.connections.forEach(conn => {
            const slotFrom = this.board.slots.find(s => s.id === conn.from);
            const slotTo = this.board.slots.find(s => s.id === conn.to);
            
            if (slotFrom && slotTo) {
                const x1 = (slotFrom.x / 100) * width;
                const y1 = (slotFrom.y / 100) * height;
                const x2 = (slotTo.x / 100) * width;
                const y2 = (slotTo.y / 100) * height;
                
                const isActive = slotFrom.evidenceId && slotTo.evidenceId;
                
                linesHTML += `
                    <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"
                          class="connection-line ${conn.type} ${isActive ? 'active' : ''}"
                          stroke-dasharray="${conn.type === 'dashed' ? '8,6' : 'none'}"/>
                `;
            }
        });
        
        svg.innerHTML = linesHTML;
    }
}

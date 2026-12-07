class NPCListUI {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.npcManager = null;
        this.dialogueEngine = null;
        this._init();
    }

    setDialogueEngine(engine) {
        this.dialogueEngine = engine || null;
        this.render();
    }
    
    setNPCManager(manager) {
        this.npcManager = manager;
        events.on('npcs:loaded', () => this.render());
        events.on('time:changed', () => this.render());
        events.on('npc:memory_changed', () => this.render());
        events.on('npc:social_network_changed', () => this.render());
        events.on('npc:contradiction_presented', () => this.render());
        this.render();
    }
    
    _init() {
        if (!this.container) {
            console.error('❌ Контейнер NPC не найден');
            return;
        }
        this.render();
    }
    
    render() {
        if (!this.container) return;
        
        // Если менеджера нет — показываем заглушку
        if (!this.npcManager) {
            this.container.innerHTML = `
                <div class="npcs-empty">
                    <span class="npc-empty-stamp" aria-hidden="true">ДОСЬЕ</span>
                    <p>Откройте дело, чтобы увидеть контакты.</p>
                </div>
            `;
            return;
        }
        
        const npcs = this.npcManager.getAllNPCStatuses();
        
        if (!npcs || npcs.length === 0) {
            this.container.innerHTML = `
                <div class="npcs-empty">
                    <span class="npc-empty-stamp" aria-hidden="true">ДОСЬЕ</span>
                    <p>В этом деле пока нет контактов.</p>
                </div>
            `;
            return;
        }
        
        // Хроника контактов идёт перед карточками и обновляется вместе с социальной сетью.
        const socialEvents = this.npcManager.getSocialEventLog?.(10) || [];
        this.container.innerHTML = this._createSocialEventLog(socialEvents) + npcs.map(npc => this._createNPCCard(npc)).join('');
        
        // Вешаем обработчики
        this._bindEvents();
    }
    
    _escapeHTML(value) {
        return String(value ?? '').replace(/[&<>"']/g, char => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        })[char]);
    }

    _createSocialEventLog(socialEvents) {
        const labels = {
            reported: 'ЗАПИСАНО',
            scheduled: 'ОЖИДАЕТ ПЕРЕДАЧИ',
            delivered: 'ПЕРЕДАНО',
            withheld: 'СКРЫТО',
            betrayal: 'НАРУШЕНА ЛОЯЛЬНОСТЬ',
            delayed: 'ОТЛОЖЕНО',
            expired: 'НЕ ДОШЛО',
            cancelled: 'ОТМЕНЕНО',
            duplicate: 'ПОВТОР',
            relationship_support: 'ОТНОШЕНИЯ УКРЕПИЛИСЬ',
            relationship_conflict: 'КОНФЛИКТ',
            relationship_reconciled: 'ПРИМИРЕНИЕ',
            relationship_avoidance: 'ДИСТАНЦИЯ'
        };
        const channelLabels = { in_person: 'личная встреча', phone: 'звонок', message: 'сообщение' };
        const discoveryLabels = {
            dialogue: 'из разговора', observation: 'из наблюдения',
            document: 'из документа', evidence: 'из улики'
        };
        const entries = (socialEvents || []).map(item => {
            const from = this._escapeHTML(item.fromName || 'Неизвестный');
            const to = this._escapeHTML(item.toName || 'неизвестному адресату');
            const protectedName = this._escapeHTML(item.protectedNpcName || 'близкого человека');
            const channel = this._escapeHTML(channelLabels[item.channel] || 'контакт');
            const time = this._escapeHTML(`ДЕНЬ ${item.day || 1} · ${item.time || '--:--'}`);
            const status = this._escapeHTML(labels[item.type] || 'СОБЫТИЕ');
            const discovery = item.discovery;
            const discoveredAt = Number.isFinite(discovery?.atGameMinute)
                ? ` · день ${Math.floor(discovery.atGameMinute / 1440) + 1}, ${String(Math.floor((discovery.atGameMinute % 1440) / 60)).padStart(2, '0')}:${String(discovery.atGameMinute % 60).padStart(2, '0')}`
                : '';
            const provenance = discoveryLabels[discovery?.method]
                ? `Стало известно ${discoveryLabels[discovery.method]}${discoveredAt}`
                : 'Источник обнаружения не указан';
            let headline = '';
            let detail = '';

            if (item.type === 'reported') {
                headline = `${from} сообщил о поведении детектива`;
            } else if (item.type === 'scheduled') {
                headline = `${from} → ${to} · ${channel}`;
                detail = 'Передача запланирована, ожидает подходящего времени и доступности участников.';
            } else if (item.type === 'delivered') {
                headline = `${from} передал сведения: ${to}`;
                detail = item.summary || 'Содержание сообщения не записано.';
            } else if (item.type === 'withheld') {
                headline = `${from} скрыл сведения от ${to}`;
                detail = `Затрагивался ${protectedName}. Причина: защита отношений.`;
            } else if (item.type === 'betrayal') {
                headline = `${from} нарушил защиту ${protectedName}`;
                detail = 'Под давлением персонаж перестал хранить сведения в тайне и передал их дальше.';
            } else if (item.type === 'delayed') {
                headline = `${from} → ${to} · передача отложена`;
                detail = item.summary || 'Участники пока не могут связаться.';
            } else if (item.type.startsWith('relationship_')) {
                const actions = {
                    relationship_support: 'поддержали друг друга',
                    relationship_conflict: 'поссорились',
                    relationship_reconciled: 'помирились',
                    relationship_avoidance: 'отдалились'
                };
                headline = `${from} и ${to} · ${actions[item.type] || 'изменили отношения'}`;
                detail = item.summary || 'Между персонажами произошли изменения.';
            } else if (item.type === 'expired') {
                headline = `${from} → ${to} · сообщение не дошло`;
                detail = 'Окно доставки истекло до того, как контакт состоялся.';
            } else if (item.type === 'cancelled') {
                headline = `${from} передумал делиться сведениями с ${to}`;
                detail = 'Передача отменена после потери доверия между персонажами.';
            } else {
                headline = `${from} → ${to} · повторная передача не выполнена`;
                detail = 'Получатель уже располагал этими сведениями.';
            }

            return `
                <article class="npc-social-event event-${this._escapeHTML(item.type)}">
                    <div class="npc-social-event-meta">
                        <span>${time}</span><strong>${status}</strong>
                    </div>
                    <div class="npc-social-event-title">${this._escapeHTML(headline)}</div>
                    ${detail ? `<p>${this._escapeHTML(detail)}</p>` : ''}
                    <p class="npc-social-event-source">${this._escapeHTML(provenance)}</p>
                </article>
            `;
        }).join('');

        return `
            <section class="npc-social-log" aria-label="Хроника социальных контактов">
                <header class="npc-social-log-header">
                    <div>
                        <span class="npc-social-log-kicker">ДЕЛО · СОЦИАЛЬНАЯ СЕТЬ</span>
                        <h3>ИЗВЕСТНЫЕ КОНТАКТЫ</h3>
                    </div>
                    <span class="npc-social-log-count">${socialEvents.length}</span>
                </header>
                <p class="npc-social-log-caption">Только события, подтверждённые разговором, наблюдением или документом.</p>
                ${entries || '<div class="npc-social-log-empty">Пока нет подтверждённых сведений о контактах между персонажами.</div>'}
            </section>
        `;
    }

    _createNPCCard(npc) {
        const initiative = npc.dialogueId && this.dialogueEngine?.getPendingInitiative(npc.dialogueId);
        const statusLabels = {
            at_work: ['status-work', 'На работе'],
            at_home: ['status-home', 'Дома'],
            sleeping: ['status-sleep', 'Сейчас спит'],
            unavailable: ['status-offline', 'Нет на связи'],
            awake: ['status-open', 'На связи'],
            temporary_leave: ['status-home', 'Временный отпуск'],
            extended_leave: ['status-home', 'Отпуск продлён'],
            not_found: ['status-offline', 'Местоположение неизвестно']
        };
        const moodLabels = {
            nervous: 'Нервозность', friendly: 'Доброжелательность', anxious: 'Тревога',
            professional: 'Деловой тон', suspicious: 'Подозрительность', angry: 'Гнев',
            sad: 'Печаль', crying: 'Слёзы', scared: 'Испуг', cold: 'Холодность',
            arrogant: 'Высокомерие', defensive: 'Защита', hopeful: 'Надежда',
            broken: 'Подавленность', sharp: 'Проницательность', confident: 'Уверенность',
            cautious: 'Осторожность', wary: 'Настороженность', guarded: 'Закрытость',
            ambitious: 'Целеустремлённость', cynical: 'Цинизм'
        };
        const [statusClass, statusLabel] = statusLabels[npc.reason] ||
            (npc.available ? ['status-open', 'На связи'] : ['status-offline', 'Нет на связи']);
        const mood = moodLabels[npc.mood];
        const initials = this._escapeHTML(String(npc.name || '').trim().split(/\s+/)
            .slice(0, 2).map(part => [...part][0]).join('').toUpperCase() || '—');
        const avatar = npc.portrait
            ? `<img src="${this._escapeHTML(npc.portrait)}" alt="" loading="lazy" decoding="async" data-fallback-initials="${initials}">`
            : `<span class="npc-avatar-initials">${initials}</span>`;

        return `
            <div class="npc-card ${npc.available ? '' : 'npc-unavailable'}">
                <div class="npc-header">
                    <span class="npc-avatar" aria-hidden="true">${avatar}</span>
                    <div class="npc-info">
                        <span class="npc-name">${this._escapeHTML(npc.name || 'Неизвестно')}</span>
                        <span class="npc-role">${this._escapeHTML(npc.role || '')}</span>
                        ${mood ? `<span class="npc-mood"><span class="npc-mood-label">Настрой</span> ${mood}</span>` : ''}
                    </div>
                </div>
                
                <div class="npc-status ${statusClass}">${statusLabel}</div>
                ${initiative ? `<div class="npc-initiative" role="status">${this._escapeHTML(initiative.label)}</div>` : ''}
                
                ${npc.description ? `<div class="npc-description">${this._escapeHTML(npc.description)}</div>` : ''}
                
                <div class="npc-actions">
                    ${npc.canCall ? `<button class="terminal-btn npc-call-btn" data-npc-id="${npc.id}">Звонок</button>` : ''}
                    ${npc.canChat ? `<button class="terminal-btn npc-chat-btn" data-npc-id="${npc.id}">Чат</button>` : ''}
                    ${npc.location ? `<button class="terminal-btn npc-visit-btn" data-location="${npc.location}">Навестить</button>` : ''}
                    ${npc.available ? `<button class="terminal-btn npc-talk-btn" data-npc-id="${npc.id}">Поговорить</button>` : ''}
                    ${!npc.available ? `<button class="terminal-btn npc-wait-btn" disabled>Нет на связи</button>` : ''}
                </div>
                
                ${npc.memory ? `
                    <div class="npc-memory">
                        <div class="npc-memory-heading"><span>ДОВЕРИЕ</span><strong>${npc.memory.trust}%</strong></div>
                        <div class="npc-trust-track"><span style="width: ${npc.memory.trust}%;"></span></div>
                        <div class="npc-memory-meta">Разговоров: ${npc.memory.conversations} · Улик предъявлено: ${npc.memory.presentedEvidence.length}</div>
                        ${npc.psychology ? `
                            <div class="npc-psychology-state state-${npc.psychology.disposition}">
                                <span>СОСТОЯНИЕ</span><strong>${npc.psychology.label}</strong>
                            </div>
                            ${npc.psychology.cooperation ? `
                                <div class="npc-psychology-state npc-cooperation-state cooperation-${npc.psychology.cooperation.state}">
                                    <span>СОТРУДНИЧЕСТВО</span><strong>${npc.psychology.cooperation.label}</strong>
                                </div>
                            ` : ''}
                        ` : ''}
                        ${npc.memory.liesExposed?.length ? `
                            <div class="npc-lies-exposed">Выявлено ложных показаний: ${npc.memory.liesExposed.length}</div>
                        ` : ''}
                        ${npc.memory.accusations?.length ? `
                            <div class="npc-accusations">
                                <div class="npc-accusations-heading">ОБВИНЕНИЯ ДЕТЕКТИВА</div>
                                ${[...npc.memory.accusations].slice(-2).reverse().map(accusation => {
                                    const labels = { pending: 'НЕ СНЯТО', false: 'ЛОЖНОЕ ОБВИНЕНИЕ', retracted: 'ОТОЗВАНО', substantiated: 'ПОДТВЕРЖДЕНО' };
                                    return `<div class="npc-accusation accusation-${accusation.status}">
                                        <span>${labels[accusation.status] || 'ЗАПИСАНО'}</span>
                                        <p>${accusation.text}</p>
                                    </div>`;
                                }).join('')}
                            </div>
                        ` : ''}
                        ${npc.promises?.length ? `
                            <div class="npc-promises">
                                <div class="npc-promises-heading">ОБЕЩАНИЯ ДЕТЕКТИВА</div>
                                ${[...npc.promises].slice(-2).reverse().map(promise => {
                                    const labels = { pending: 'ОЖИДАЕТ', fulfilled: 'ВЫПОЛНЕНО', broken: 'НАРУШЕНО' };
                                    return `<div class="npc-promise promise-${promise.status}">
                                        <span>${labels[promise.status] || 'ЗАПИСАНО'}</span>
                                        <p>${promise.text}</p>
                                    </div>`;
                                }).join('')}
                            </div>
                        ` : ''}
                    </div>
                ` : ''}
                ${npc.relationships?.length ? `
                    <div class="npc-relationships">
                        <div class="npc-relationships-heading">ПОДТВЕРЖДЁННЫЕ СВЯЗИ</div>
                        ${npc.relationships.slice(0, 4).map(relationship => `
                            <div class="npc-relationship relationship-${this._escapeHTML(relationship.status)}">
                                <span>${this._escapeHTML(relationship.name)}</span>
                                <small>${this._escapeHTML(relationship.label)} · ${this._escapeHTML(relationship.statusLabel)}</small>
                            </div>
                        `).join('')}
                    </div>
                ` : ''}
                ${npc.insightsGiven && npc.insightsGiven.length > 0 ? `
                    <div class="npc-insights">Передано сведений: ${npc.insightsGiven.length}</div>
                ` : ''}
            </div>
        `;
    }
    
    _bindEvents() {
        if (!this.container) return;

        this.container.querySelectorAll('.npc-avatar img').forEach(image => {
            const showInitials = () => {
                if (!image.parentElement) return;
                const initials = document.createElement('span');
                initials.className = 'npc-avatar-initials';
                initials.textContent = image.dataset.fallbackInitials || '—';
                image.replaceWith(initials);
            };
            image.addEventListener('error', showInitials, { once: true });
            if (image.complete && !image.naturalWidth) showInitials();
        });
        
        this.container.querySelectorAll('.npc-call-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const npcId = btn.dataset.npcId;
                if (npcId) events.emit('npc:call', npcId);
            });
        });
        
        this.container.querySelectorAll('.npc-chat-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const npcId = btn.dataset.npcId;
                if (npcId) events.emit('npc:chat', npcId);
            });
        });
        
        this.container.querySelectorAll('.npc-visit-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const locationId = btn.dataset.location;
                if (locationId) events.emit('location:travel', locationId);
            });
        });
        
        this.container.querySelectorAll('.npc-talk-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const npcId = btn.dataset.npcId;
                const npc = getNPCById(npcId);
                if (npc?.availableForChat) {
                    events.emit('npc:chat', npcId);
                } else {
                    events.emit('npc:call', npcId);
                }
            });
        });
    }
}

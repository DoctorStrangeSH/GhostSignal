class SceneRenderer {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.currentScene = null;
        this.locationManager = null;
        this.inventory = null;

        if (!this.container) {
            console.error('❌ Контейнер сцены не найден:', containerId);
        } else {
            console.log('✅ SceneRenderer готов');
        }
    }

    setLocationManager(manager) { this.locationManager = manager; }
    setInventory(inventory) { this.inventory = inventory; }

    renderLocation(locationId) {
        if (!this.container) return;

        const location = getLocationById(locationId);
        if (!location) {
            this._showError('Локация не найдена: ' + locationId);
            return;
        }

        const newScene = this.currentScene !== location;
        this.currentScene = location;

        // Очищаем и рендерим
        this.container.innerHTML = '';
        this._renderPlaceholder(location);
        if (newScene) this.container.scrollTop = 0;

        // Анимация появления
        this.container.style.opacity = '0';
        this.container.style.transition = 'opacity 0.3s ease';
        requestAnimationFrame(() => {
            this.container.style.opacity = '1';
        });

        events.emit('scene:rendered', { locationId, location });
    }

    _renderPlaceholder(location) {
        const wrapper = document.createElement('div');
        wrapper.className = 'scene-placeholder-wrapper';

        const isNight = this.locationManager?.gameTime?.isNighttime() || false;
        const timeIcon = isNight ? 'moon' : 'sun';
        const periodName = isNight ? 'Ночь' : 'День';

        let items = [];
        try {
            items = this.locationManager?.getLocationItems(location.id) || location.defaultItems || [];
        } catch (e) {
            items = location.defaultItems || [];
        }

        const subLocations = getSubLocations(location.id) || [];
        const npcsHere = this._getNPCsHere(location.id);

        // === НАВИГАЦИОННАЯ ПАНЕЛЬ ===
        const navBar = document.createElement('div');
        navBar.className = 'scene-nav-bar';

        // Кнопка "Выйти" для подлокаций
        if (location.parentLocation) {
            const exitBtn = document.createElement('button');
            exitBtn.className = 'scene-nav-btn exit-btn';
            exitBtn.innerHTML = '← ВЫЙТИ';
            exitBtn.addEventListener('click', () => {
                if (this.locationManager) {
                    this.locationManager.travelTo(location.parentLocation);
                }
                this.renderLocation(location.parentLocation);
            });
            navBar.appendChild(exitBtn);
        }

        if (navBar.childElementCount) wrapper.appendChild(navBar);

        // Атмосферная панель сцены: тип локации и время суток задают визуальный тон.
        const sceneType = String(location.type || 'default').replace(/[^a-z0-9_-]/gi, '');
        // Уникальная художественная сцена может быть привязана к ID локации,
        // не затрагивая её игровые свойства или существующие типовые оформления.
        const sceneLocation = String(location.id || '').replace(/[^a-z0-9_-]/gi, '');
        const sceneArt = document.createElement('div');
        sceneArt.className = `scene-art scene-art-${sceneType} scene-location-${sceneLocation} ${isNight ? 'is-night' : 'is-day'}`;
        sceneArt.setAttribute('role', 'img');
        sceneArt.setAttribute('aria-label', `${location.name}, ${periodName.toLowerCase()}`);

        const artIcon = document.createElement('img');
        artIcon.className = 'scene-art-icon';
        artIcon.alt = '';
        artIcon.src = 'assets/icons/terminal/scene.png';

        const artCaption = document.createElement('span');
        artCaption.className = 'scene-art-caption';
        artCaption.textContent = periodName.toUpperCase();

        sceneArt.append(artIcon, artCaption);
        const folio = document.createElement('div');
        folio.className = 'scene-folio';
        folio.appendChild(sceneArt);
        wrapper.appendChild(folio);

        // === ЗАГОЛОВОК ===
        const header = document.createElement('div');
        header.className = 'scene-placeholder-header';
        header.innerHTML = `
            <div class="scene-overline">Осмотр места</div>
            <h2 class="scene-title">${location.name}</h2>
            <p class="scene-description">${location.description || ''}</p>
        `;
        folio.appendChild(header);

        // === ИНФО-ПАНЕЛЬ ===
        const infoPanel = document.createElement('div');
        infoPanel.className = 'scene-info-panel';
        infoPanel.innerHTML = `
            <div class="scene-info-badge time-badge">
                ${this._icon(timeIcon)}
                <span>${periodName}</span>
            </div>
        `;
        const typeInfo = this._getTypeInfo(location.type);
        if (typeInfo) {
            infoPanel.innerHTML += `
                <div class="scene-info-badge type-badge">
                    ${this._icon(typeInfo.icon)}
                    <span>${typeInfo.label}</span>
                </div>
            `;
        }
        if (location.hours && !(location.hours.open === 0 && location.hours.close === 24)) {
            infoPanel.innerHTML += `
                <div class="scene-info-badge hours-badge open">
                    ${this._icon('clock')}
                    <span>${location.hours.open}:00–${location.hours.close}:00</span>
                </div>
            `;
        }
        header.appendChild(infoPanel);

        // === NPC ===
        if (npcsHere.length > 0) {
            const sec = document.createElement('div');
            sec.className = 'scene-section';
            sec.innerHTML = this._sectionTitle('contacts', 'Кого можно встретить', npcsHere.length) + '<div class="scene-npc-chips"></div>';
            const list = sec.querySelector('.scene-npc-chips');
            npcsHere.forEach(npc => {
                const chip = document.createElement('button');
                chip.type = 'button';
                chip.className = 'scene-npc-chip';
                const portrait = document.createElement('span');
                portrait.className = 'npc-chip-icon';
                portrait.setAttribute('aria-hidden', 'true');
                const showInitials = () => {
                    portrait.textContent = String(npc.name || '').trim().split(/\s+/)
                        .slice(0, 2).map(part => [...part][0]).join('').toUpperCase() || '—';
                };
                if (npc.portrait) {
                    const image = document.createElement('img');
                    image.alt = '';
                    image.decoding = 'async';
                    image.addEventListener('error', showInitials, { once: true });
                    portrait.appendChild(image);
                    image.src = npc.portrait;
                } else {
                    showInitials();
                }
                const name = document.createElement('span');
                name.className = 'npc-chip-name';
                name.textContent = npc.name || 'Неизвестно';
                const role = document.createElement('span');
                role.className = 'npc-chip-role';
                role.textContent = npc.role || '';
                chip.append(portrait, name, role);
                chip.addEventListener('click', () => {
                    if (npc.availableForChat) events.emit('npc:chat', npc.id);
                    else events.emit('npc:call', npc.id);
                });
                list.appendChild(chip);
            });
            wrapper.appendChild(sec);
        }

        // === ОБЪЕКТЫ ===
        if (items.length > 0) {
            const sec = document.createElement('div');
            sec.className = 'scene-section';
            sec.innerHTML = this._sectionTitle('search', 'Объекты для осмотра', items.length) + '<div class="scene-objects-grid"></div>';
            const grid = sec.querySelector('.scene-objects-grid');

            items.forEach(itemId => {
                const obj = getObjectById(itemId);
                if (!obj) return;

                const card = document.createElement('button');
                card.type = 'button';
                card.className = 'scene-object-card';
                card.innerHTML = `
                    ${this._icon(obj.isEvidence ? 'archive' : 'search')}
                    <span class="object-card-name">${obj.name || itemId}</span>
                    ${obj.isEvidence ? '<span class="object-card-badge">УЛИКА</span>' : ''}
                `;
                card.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    this._onObjectClick(itemId, obj);
                });
                grid.appendChild(card);
            });
            wrapper.appendChild(sec);
        }

        // === ПОДЛОКАЦИИ ===
        if (subLocations.length > 0) {
            const sec = document.createElement('div');
            sec.className = 'scene-section';
            sec.innerHTML = this._sectionTitle('scene', 'Куда пройти', subLocations.length) + '<div class="scene-sublocations-list"></div>';
            const list = sec.querySelector('.scene-sublocations-list');
            subLocations.forEach(sub => {
                const btn = document.createElement('button');
                btn.className = 'scene-sublocation-btn';
                btn.innerHTML = `
                    ${this._icon('scene')}
                    <span class="sublocation-name">${sub.name}</span>
                    <span class="sublocation-arrow" aria-hidden="true">→</span>
                `;
                btn.addEventListener('click', () => {
                    if (this.locationManager) this.locationManager.travelTo(sub.id);
                    this.renderLocation(sub.id);
                });
                list.appendChild(btn);
            });
            wrapper.appendChild(sec);
        }

        this.container.appendChild(wrapper);
    }

    _icon(name) {
        return `<img class="terminal-icon" src="assets/icons/terminal/${name}.png" width="64" height="64" alt="">`;
    }

    _sectionTitle(icon, text, count) {
        return `<h3 class="scene-section-title">${this._icon(icon)} <span>${text}</span><small aria-hidden="true">${count}</small></h3>`;
    }

    _onObjectClick(itemId, obj) {
        if (!obj) obj = getObjectById(itemId);
        if (!obj) return;

        const name = obj.name || itemId;
        events.emit('object:interact', { itemId, locationId: this.currentScene?.id });

        const description = obj.description || 'Описание отсутствует.';
        const examineText = obj.interactions?.examine?.text || description;

        events.emit('modal:show', {
            title: name,
            body: `
                <div style="font-family: var(--font-serif); font-size: 15px; color: var(--text-primary); line-height: 1.8;">
                    <p>${examineText}</p>
                    ${obj.isEvidence ? '<p style="color: var(--accent-amber); margin-top: 10px; padding: 8px 12px; background: rgba(212, 160, 23, 0.05); border-left: 3px solid var(--accent-amber);">📌 <strong>Это улика.</strong></p>' : ''}
                    ${obj.takeable ? '<p style="color: var(--accent-amber-glow); margin-top: 6px;">✋ Можно взять с собой.</p>' : '<p style="color: var(--text-dim); margin-top: 6px; font-style: italic;">👁️ Нельзя унести.</p>'}
                </div>
            `,
            footer: `
                ${obj.takeable ? '<span style="font-size: 11px; color: var(--text-dim); margin-right: auto;">Добавлено в инвентарь</span>' : ''}
                <button class="terminal-btn" data-bs-dismiss="modal">ЗАКРЫТЬ</button>
            `
        });
    }

    _showError(msg) {
        this.container.innerHTML = `<div class="scene-error"><span class="scene-error-icon">⚠️</span><p>${msg}</p></div>`;
    }

    _getNPCsHere(locId) {
        try { return window.app?.npcManager?.getNPCsAtLocation(locId) || []; }
        catch (e) { return []; }
    }

    _getTypeInfo(type) {
        const t = {
            'public': { icon: 'scene', label: 'Публичное место' },
            'private': { icon: 'scene', label: 'Частная территория' },
            'crime_scene': { icon: 'warning', label: 'Место преступления' },
            'evening_venue': { icon: 'moon', label: 'Вечернее заведение' },
            'street': { icon: 'map', label: 'Улица' }
        };
        return t[type] || null;
    }
}

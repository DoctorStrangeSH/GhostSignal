const ATLAS_ICON_COLUMNS = {
    police_station: 0, hotel_grand: 1, bar_joe: 2, alley: 3, victim_apartment: 4,
    blackwood_mansion: 5, morgue: 6, train_station: 7, anna_apartment: 4, pharmacy: 8,
    newspaper_office: 9, rival_office: 10, labour_inspection_office: 11, tram_depot: 12,
    old_textile_mill: 13, night_diner: 14, textile_phone_booth: 15, telephone_exchange: 16,
    telephone_maintenance_depot: 17, bank: 18
};
const ATLAS_ICON_FALLBACK = 19;
const ATLAS_ICON_COUNT = 20;
const ATLAS_PIN_SIZE = 44;

// Move only the hit target when destinations are near one another. The authored
// point stays put, with a leader line back to it. Try the nearest open spot,
// reserving a little space between buttons even at narrow viewport widths.
function layoutAtlasMarkers(locations, width, height, pinSize = ATLAS_PIN_SIZE) {
    if (width <= 0 || height <= 0) return [];
    const radius = Math.min(pinSize / 2 + 3, width / 2, height / 2);
    const gap = radius * 2;
    const step = Math.max(4, Math.floor(radius / 2));
    const clamp = (n, extent) => Math.min(extent - radius, Math.max(radius, n));
    const candidates = [];
    for (let y = -6; y <= 6; y++) {
        for (let x = -6; x <= 6; x++) candidates.push([x * step, y * step]);
    }
    candidates.sort(([ax, ay], [bx, by]) => (ax * ax + ay * ay) - (bx * bx + by * by));
    const placed = [];
    const clear = (x, y) => placed.every(pin => !pin.found || Math.abs(x - pin.x) >= gap || Math.abs(y - pin.y) >= gap);
    // Keep an atlas point permanently aligned to its original position wherever possible.
    // Prioritise locations that are open; unavailable spots never steal an open target.
    const ordered = locations.map((loc, index) => ({ loc, index, priority: loc.isCurrent ? 2 : Number(Boolean(loc.isAvailable)) }));
    ordered.sort((a, b) => b.priority - a.priority || a.index - b.index);

    for (const { loc, index } of ordered) {
        const anchorX = width * loc.mapPosition.x / 100;
        const anchorY = height * loc.mapPosition.y / 100;
        let x = clamp(anchorX, width);
        let y = clamp(anchorY, height);
        let found = false;
        for (const [dx, dy] of candidates) {
            const cx = clamp(anchorX + dx, width);
            const cy = clamp(anchorY + dy, height);
            if (clear(cx, cy)) {
                x = cx;
                y = cy;
                found = true;
                break;
            }
        }
        if (!found) {
            // Densely packed case packs can still use any remaining cell in
            // the atlas. The location index is usable even if no cells fit.
            let distance = Infinity;
            for (let cy = radius; cy <= height - radius; cy += gap) {
                for (let cx = radius; cx <= width - radius; cx += gap) {
                    const d = (cx - anchorX) ** 2 + (cy - anchorY) ** 2;
                    if (d >= distance || !clear(cx, cy)) continue;
                    x = cx;
                    y = cy;
                    distance = d;
                    found = true;
                }
            }
        }
        placed.push({ x, y, anchorX, anchorY, index, found });
    }
    if (placed.some(pin => !pin.found)) {
        // Greedy placement can use up free area with uneven spacing. If the
        // atlas can fit everyone on a grid, use its closest vacant cells.
        const columns = Math.floor(width / gap);
        const rows = Math.floor(height / gap);
        if (columns * rows >= placed.length) {
            const slots = [];
            const startX = (width - (columns - 1) * gap) / 2;
            const startY = (height - (rows - 1) * gap) / 2;
            for (let row = 0; row < rows; row++) {
                for (let column = 0; column < columns; column++) {
                    slots.push({ x: startX + column * gap, y: startY + row * gap });
                }
            }
            for (const pin of placed) {
                let best = 0;
                let distance = Infinity;
                slots.forEach(({ x, y }, index) => {
                    const d = (x - pin.anchorX) ** 2 + (y - pin.anchorY) ** 2;
                    if (d >= distance) return;
                    best = index;
                    distance = d;
                });
                const [slot] = slots.splice(best, 1);
                Object.assign(pin, slot, { found: true });
            }
        }
    }
    return placed.sort((a, b) => a.index - b.index);
}

const atlasStatus = location => location.isCurrent ? 'Вы здесь' : location.isAvailable ? 'Доступно' : 'Закрыто';
const atlasState = location => location.isCurrent ? 'current' : location.isAvailable ? 'available' : 'locked';

class MapRenderer {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.locationManager = null;
        this._markers = [];
        this._hovered = null;
        this._focused = null;
        this._input = 'focus';
        this._defaultLocation = null;
        this._init();
    }

    setLocationManager(manager) {
        this.locationManager = manager;
    }

    _init() {
        if (!this.container) return;

        this.container.innerHTML = `
            <div class="map-wrapper">
                <div class="atlas-sidebar">
                    <section class="atlas-card" aria-label="Сведения о месте">
                        <div class="atlas-kicker">ГОРОДСКОЙ АТЛАС</div>
                        <div class="atlas-readout">
                            <span class="marker-icon atlas-detail-icon" aria-hidden="true"></span>
                            <div>
                                <h3 class="atlas-location-name">Карта города</h3>
                                <div class="atlas-location-status"></div>
                            </div>
                        </div>
                        <div class="atlas-hint">Нажмите на метку, чтобы перейти. Все места есть в списке ниже.</div>
                    </section>
                    <details class="atlas-directory">
                        <summary>Список мест <span class="atlas-count"></span></summary>
                        <ul class="atlas-locations"></ul>
                    </details>
                </div>
                <div class="atlas-plate">
                    <div class="map-background">
                        <div class="atlas-leaders" aria-hidden="true"></div>
                        <div class="map-markers" aria-label="Отметки карты"></div>
                    </div>
                    <div class="map-legend" aria-label="Условные обозначения">
                        <span class="legend-item"><span class="legend-dot current"></span> Вы здесь</span>
                        <span class="legend-item"><span class="legend-dot available"></span> Доступно</span>
                        <span class="legend-item"><span class="legend-dot locked"></span> Закрыто</span>
                    </div>
                </div>
            </div>
        `;

        this.markersContainer = this.container.querySelector('.map-markers');
        this.leadersContainer = this.container.querySelector('.atlas-leaders');
        this.readoutName = this.container.querySelector('.atlas-location-name');
        this.readoutStatus = this.container.querySelector('.atlas-location-status');
        this.readoutIcon = this.container.querySelector('.atlas-detail-icon');
        this.directory = this.container.querySelector('.atlas-locations');
        this.count = this.container.querySelector('.atlas-count');
        this.resizeObserver = new ResizeObserver(() => this._position());
        this.resizeObserver.observe(this.markersContainer);
    }

    render() {
        if (!this.locationManager || !this.markersContainer) return;

        const locations = this.locationManager.getAvailableMapLocations();
        this._hovered = this._focused = null;
        this._input = 'focus';
        this._defaultLocation = locations.find(location => location.isCurrent) ?? null;
        this.markersContainer.replaceChildren();
        this.leadersContainer.replaceChildren();
        this.directory.replaceChildren();
        this._markers = locations.map(location => this._createMarker(location));
        this.count.textContent = String(locations.length);
        this._showLocation();
        this._position();
    }

    _showLocation() {
        const active = this._input === 'hover' ? this._hovered ?? this._focused : this._focused ?? this._hovered;
        const location = active ?? this._defaultLocation;
        const state = location ? atlasState(location) : 'default';
        this.readoutName.textContent = location?.name ?? 'Карта города';
        this.readoutStatus.textContent = location ? atlasStatus(location) : 'Выберите место';
        this.readoutStatus.dataset.state = state;
        this._setIcon(this.readoutIcon, location);
        for (const { element, location: item } of this._markers) {
            element.classList.toggle('marker-inspected', item === location);
        }
    }

    _setIcon(icon, location) {
        const column = ATLAS_ICON_COLUMNS[location?.id] ?? ATLAS_ICON_FALLBACK;
        icon.style.setProperty('--atlas-icon-x', `${100 * column / (ATLAS_ICON_COUNT - 1)}%`);
    }

    _position() {
        const locations = this._markers.map(marker => marker.location);
        const width = this.markersContainer.clientWidth;
        const height = this.markersContainer.clientHeight;
        for (const { x, y, anchorX, anchorY, index, found } of layoutAtlasMarkers(locations, width, height)) {
            const { element, leader } = this._markers[index];
            element.hidden = !found;
            const distance = Math.hypot(anchorX - x, anchorY - y);
            leader.hidden = !found || distance < 3;
            element.style.left = `${x}px`;
            element.style.top = `${y}px`;
            leader.style.left = `${anchorX}px`;
            leader.style.top = `${anchorY}px`;
            leader.style.width = `${distance}px`;
            leader.style.transform = `rotate(${Math.atan2(y - anchorY, x - anchorX)}rad)`;
        }
    }

    _activateLocation(location) {
        if (location.isCurrent) {
            events.emit('navigation:go', 'screen-case-active');
            return;
        }
        // travelTo validates opening hours as well as gates. Never leave the
        // map when it fails; its existing notice remains visible.
        if (this.locationManager.travelTo(location.id)) {
            events.emit('navigation:go', 'screen-case-active');
        }
    }

    _createMarker(location) {
        const state = atlasState(location);
        const el = document.createElement('button');
        el.type = 'button';
        el.className = `map-marker marker-${state}`;
        el.dataset.location = location.id;
        el.setAttribute('aria-label', `${location.name}: ${atlasStatus(location).toLowerCase()}`);
        if (location.isCurrent) el.setAttribute('aria-current', 'location');

        const icon = document.createElement('span');
        icon.className = 'marker-icon';
        icon.setAttribute('aria-hidden', 'true');
        this._setIcon(icon, location);

        const label = document.createElement('span');
        label.className = 'atlas-sr-only';
        label.textContent = location.name;
        el.append(icon, label);

        const line = document.createElement('span');
        line.className = `atlas-leader atlas-leader-${state}`;
        line.hidden = true;

        const listItem = document.createElement('li');
        const listButton = document.createElement('button');
        listButton.type = 'button';
        listButton.className = 'atlas-list-button';
        listButton.dataset.state = state;
        if (location.isCurrent) listButton.setAttribute('aria-current', 'location');
        const listName = document.createElement('span');
        listName.textContent = location.name;
        const listStatus = document.createElement('small');
        listStatus.textContent = atlasStatus(location);
        listButton.append(listName, listStatus);
        listItem.append(listButton);

        for (const button of [el, listButton]) {
            button.addEventListener('pointerenter', event => {
                if (event.pointerType === 'touch') return;
                this._hovered = location;
                this._input = 'hover';
                this._showLocation();
            });
            button.addEventListener('pointerleave', () => {
                if (this._hovered === location) this._hovered = null;
                this._showLocation();
            });
            button.addEventListener('focus', () => {
                this._focused = location;
                this._input = 'focus';
                this._showLocation();
            });
            button.addEventListener('blur', () => {
                if (this._focused === location) this._focused = null;
                this._showLocation();
            });
            button.addEventListener('click', () => {
                this._focused = location;
                this._input = 'focus';
                this._showLocation();
                this._activateLocation(location);
            });
        }
        this.markersContainer.append(el);
        this.leadersContainer.append(line);
        this.directory.append(listItem);
        return { element: el, leader: line, location };
    }
}

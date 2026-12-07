class NotificationManager {
    constructor() {
        this.container = null;
        this.queue = [];
        this._createContainer();
        this._bindEvents();
        this.active = false;
        this.pendingTimer = null;
        document.addEventListener('hidden.bs.modal', () => this._schedule());
    }

    _createContainer() {
        this.container = document.createElement('div');
        this.container.id = 'notifications-container';
        this.container.setAttribute('role', 'status');
        this.container.setAttribute('aria-live', 'polite');
        this.container.setAttribute('aria-atomic', 'false');
        document.body.appendChild(this.container);
    }

    _bindEvents() {
        events.on('notification:show', (data) => {
            this.show(data.message, data.type || 'info', data.duration || 3000);
        });
        events.on('npc:contradiction_detected', (data) => {
            if (!data?.contradictions?.length) return;
            this.show('Обнаружено расхождение в показаниях. Проверьте источники на доске расследования.', 'discovery', 5500);
        });
        events.on('npc:social_event_discovered', (data) => {
            if (!Number.isInteger(data?.count) || data.count <= 0) return;
            this.show(data.count === 1
                ? 'Раскрыто новое событие между персонажами. Подробности доступны в досье.'
                : `Раскрыты новые события между персонажами (${data.count}). Подробности доступны в досье.`,
            'discovery', 5200);
        });
    }

    show(message, type = 'info', duration = 3000) {
        this.queue.push({ message, type, duration });
        if (this.queue.length > 12) this.queue.shift();
        this._schedule();
    }

    _schedule() {
        if (this.active || this.pendingTimer !== null || !this.queue.length) return;
        // A case-opening event often queues a dialog in the same frame.
        this.pendingTimer = setTimeout(() => {
            this.pendingTimer = null;
            if (document.body.classList.contains('modal-open') ||
                document.querySelector('#universal-modal.show')) return;
            this._render(this.queue.shift());
        }, 100);
    }

    _render({ message, type, duration }) {
        const icons = {
            info: 'info', success: 'check', warning: 'warning',
            error: 'warning', system: 'system', evidence: 'search', discovery: 'discovery'
        };
        const category = Object.hasOwn(icons, type) ? type : 'info';
        const notification = document.createElement('div');
        notification.className = `notification notification--${category}`;

        const icon = document.createElement('img');
        icon.className = 'notification-icon';
        icon.setAttribute('alt', '');
        icon.setAttribute('aria-hidden', 'true');
        icon.src = `assets/icons/terminal/${icons[category]}.png`;
        const content = document.createElement('span');
        content.className = 'notification-text';
        content.textContent = String(message ?? '');
        notification.append(icon, content);

        this.active = true;
        this.container.appendChild(notification);
        setTimeout(() => {
            notification.remove();
            this.active = false;
            this._schedule();
        }, duration);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.notifications = new NotificationManager();
});

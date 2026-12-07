class LoadingScreen {
    constructor() {
        this._create();
    }
    
    _create() {
        const overlay = document.createElement('div');
        overlay.id = 'loading-screen';
        overlay.style.cssText = `
            position: fixed;
            top: 0; left: 0; right: 0; bottom: 0;
            background: var(--bg-primary);
            z-index: 10000;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            transition: opacity 0.5s ease;
            font-family: var(--font-mono);
        `;
        
        overlay.innerHTML = `
            <img class="boot-mark" src="assets/art/brand/signal-mark.png" width="192" height="192" alt="">
            <strong class="boot-title">GHOST SIGNAL</strong>
            <div class="boot-status" role="status"><span id="loading-text">Инициализация терминала</span></div>
            <div class="boot-track" aria-hidden="true"><div id="loading-bar"></div></div>
        `;

        document.body.appendChild(overlay);
        this.overlay = overlay;
        this.bar = overlay.querySelector('#loading-bar');
        this.text = overlay.querySelector('#loading-text');
    }
    
    setProgress(percent, message) {
        if (this.bar) this.bar.style.width = percent + '%';
        if (this.text && message) this.text.textContent = message;
    }
    
    hide() {
        if (this.overlay) {
            this.overlay.style.opacity = '0';
            setTimeout(() => {
                this.overlay?.remove();
            }, 500);
        }
    }
}
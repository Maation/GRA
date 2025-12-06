export class MenuScene extends Phaser.Scene {
    constructor() {
        super({ key: 'MenuScene' });
    }

    create() {
        const centerX = this.scale.width / 2;
        const centerY = this.scale.height / 2;

        // Tło statyczne
        this.add.rectangle(0, 0, this.scale.width, this.scale.height, 0x050505).setOrigin(0);

        // TYTUŁ
        this.add
            .text(centerX, centerY - 150, 'ECHO', {
                font: '80px Courier',
                fill: '#00ffcc',
                fontStyle: 'bold',
            })
            .setOrigin(0.5);
        this.add
            .text(centerX, centerY - 80, 'VOID SCAVENGER', {
                font: '24px Courier',
                fill: '#ffffff',
                letterSpacing: 4,
            })
            .setOrigin(0.5);

        // --- EKWIPUNEK (DANE) ---
        let totalLoot = localStorage.getItem('echo_total_score') || 0;
        this.add
            .text(centerX, centerY + 80, `DATA STORAGE: ${totalLoot} MB`, {
                font: '18px Courier',
                fill: '#ffd700',
                backgroundColor: '#222222',
                padding: { x: 10, y: 5 },
            })
            .setOrigin(0.5);

        // --- WALUTA PREMIUM (CREDITS) ---
        let credits = parseInt(localStorage.getItem('echo_credits') || 0);

        this.creditsText = this.add
            .text(centerX, centerY - 20, `CREDITS: ${credits} 💎`, {
                font: '22px Courier',
                fill: '#ff00ff',
                fontStyle: 'bold',
            })
            .setOrigin(0.5);

        // --- SKLEP (SYMULACJA) ---
        const buyBtn = this.add
            .text(centerX, centerY + 20, '[ + BUY 500 ($4.99) ]', {
                font: '16px Courier',
                fill: '#000000',
                backgroundColor: '#ff00ff',
                padding: { x: 10, y: 5 },
            })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true });

        buyBtn.on('pointerdown', () => {
            credits += 500;
            localStorage.setItem('echo_credits', credits);
            this.creditsText.setText(`CREDITS: ${credits} 💎`);
            this.tweens.add({ targets: this.creditsText, scale: 1.5, duration: 100, yoyo: true });
        });

        // --- START GRY ---
        const startBtn = this.add
            .text(centerX, centerY + 160, '[ INITIALIZE SYSTEM ]', {
                font: '28px Courier',
                fill: '#00ffcc',
                backgroundColor: '#111111',
                padding: { x: 20, y: 10 },
            })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true });

        startBtn.on('pointerover', () =>
            startBtn.setStyle({ fill: '#000000', backgroundColor: '#00ffcc' })
        );
        startBtn.on('pointerout', () =>
            startBtn.setStyle({ fill: '#00ffcc', backgroundColor: '#111111' })
        );
        startBtn.on('pointerdown', () => this.scene.start('GameScene'));

        this.tweens.add({ targets: startBtn, alpha: 0.7, duration: 800, yoyo: true, repeat: -1 });
    }
}

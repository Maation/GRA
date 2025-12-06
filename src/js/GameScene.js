import { GameLogic, CELL_TYPE } from './GameLogic.js';

export class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameScene' });
        // --- KONFIGURACJA ---
        this.tileSize = 65;
        this.gap = 6;
        this.holdTime = 800; // Czas wiercenia (ms)
        this.reviveCost = 100; // Koszt wskrzeszenia

        this.isHolding = false;
        this.activeTile = null;
        this.holdTimer = 0;

        // ZMIENNA DO PRZECHOWYWANIA KAFELKA, KTÓRY NAS ZABIŁ
        this.deadTile = null;

        // Grupa do popupu
        this.popupGroup = null;
    }

    // ----------------------------------------------------------------
    // 1. PRELOAD
    // ----------------------------------------------------------------
    preload() {
        let g = this.make.graphics({ x: 0, y: 0, add: false });

        // TŁO
        g.clear();
        g.lineStyle(2, 0x4a0072, 0.3);
        g.strokeRect(0, 0, 60, 60);
        g.generateTexture('cyber_grid', 60, 60);
        // KAFELEK
        g.clear();
        g.fillStyle(0x111111);
        g.lineStyle(2, 0x00ffcc, 1);
        g.fillRect(0, 0, this.tileSize, this.tileSize);
        g.strokeRect(0, 0, this.tileSize, this.tileSize);
        g.generateTexture('tile_hidden', this.tileSize, this.tileSize);
        // ODŁAMKI
        g.clear();
        g.fillStyle(0x00ffcc);
        g.fillRect(0, 0, 5, 5);
        g.generateTexture('shard_cyan', 5, 5);
        g.clear();
        g.fillStyle(0xff0000);
        g.fillRect(0, 0, 5, 5);
        g.generateTexture('shard_red', 5, 5);
        // DRON
        g.clear();
        g.lineStyle(4, 0x333333);
        g.beginPath();
        g.moveTo(10, 10);
        g.lineTo(90, 90);
        g.moveTo(90, 10);
        g.lineTo(10, 90);
        g.strokePath();
        g.lineStyle(2, 0x00ffcc);
        g.strokeCircle(10, 10, 12);
        g.strokeCircle(90, 10, 12);
        g.strokeCircle(10, 90, 12);
        g.strokeCircle(90, 90, 12);
        g.fillStyle(0x111111);
        g.lineStyle(2, 0xff00ff);
        g.beginPath();
        g.moveTo(50, 20);
        g.lineTo(80, 50);
        g.lineTo(50, 80);
        g.lineTo(20, 50);
        g.closePath();
        g.fillPath();
        g.strokePath();
        g.fillStyle(0xff0000);
        g.fillCircle(50, 50, 5);
        g.generateTexture('drone_icon', 100, 100);
        // IKONY
        g.clear();
        g.fillStyle(0x00ffcc);
        g.lineStyle(2, 0xffffff);
        g.beginPath();
        g.moveTo(25, 5);
        g.lineTo(45, 25);
        g.lineTo(25, 45);
        g.lineTo(5, 25);
        g.closePath();
        g.fillPath();
        g.strokePath();
        g.generateTexture('icon_gem_small', 50, 50);
        g.clear();
        g.fillStyle(0xffd700);
        g.lineStyle(2, 0xffaa00);
        g.beginPath();
        g.moveTo(15, 0);
        g.lineTo(35, 0);
        g.lineTo(50, 15);
        g.lineTo(25, 50);
        g.lineTo(0, 15);
        g.closePath();
        g.fillPath();
        g.strokePath();
        g.fillStyle(0xffffff, 0.5);
        g.beginPath();
        g.moveTo(15, 5);
        g.lineTo(25, 5);
        g.lineTo(25, 20);
        g.closePath();
        g.fillPath();
        g.generateTexture('icon_gem_big', 50, 50);
        g.clear();
        g.fillStyle(0xcc0000);
        g.lineStyle(2, 0xff0000);
        g.beginPath();
        g.arc(25, 25, 12, 0, Math.PI * 2);
        g.fillPath();
        g.strokePath();
        g.beginPath();
        g.moveTo(18, 18);
        g.lineTo(5, 5);
        g.lineTo(10, 0);
        g.moveTo(32, 18);
        g.lineTo(45, 5);
        g.lineTo(40, 0);
        g.moveTo(25, 37);
        g.lineTo(30, 45);
        g.lineTo(20, 50);
        g.moveTo(13, 25);
        g.lineTo(0, 25);
        g.moveTo(37, 25);
        g.lineTo(50, 25);
        g.strokePath();
        g.fillStyle(0x000000);
        g.fillCircle(21, 22, 2);
        g.fillCircle(29, 22, 2);
        g.generateTexture('icon_virus', 50, 50);
    }

    // ----------------------------------------------------------------
    // 2. CREATE
    // ----------------------------------------------------------------
    create() {
        // !!! CHEAT - Dajemy kasę na start do testów (Usuń to w finalnej wersji) !!!
        if (!localStorage.getItem('echo_credits')) {
            localStorage.setItem('echo_credits', 1000);
        }

        this.background = this.add
            .tileSprite(0, 0, this.scale.width, this.scale.height, 'cyber_grid')
            .setOrigin(0);
        let overlay = this.add.graphics();
        overlay.fillGradientStyle(0x000000, 0x000000, 0x000000, 0x000000, 1, 1, 0, 0);
        overlay.fillRect(0, 0, this.scale.width, this.scale.height);

        this.logic = new GameLogic(6, 6);
        this.logic.initGame();

        this.laserGraphics = this.add.graphics();
        this.laserGraphics.setDepth(25);
        this.drone = this.add.image(this.scale.width / 2, 80, 'drone_icon');
        this.drone.setDepth(30);
        this.tweens.add({
            targets: this.drone,
            y: 90,
            duration: 2000,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
        });

        this.explosionEmitter = this.add.particles(0, 0, 'shard_cyan', {
            speed: { min: 150, max: 350 },
            angle: { min: 0, max: 360 },
            scale: { start: 1, end: 0 },
            lifespan: 600,
            gravityY: 500,
            quantity: 20,
            emitting: false,
        });
        this.explosionEmitter.setDepth(20);

        this.tilesGroup = this.add.group();
        const gridWidth = this.logic.cols * (this.tileSize + this.gap);
        const startX = (this.scale.width - gridWidth) / 2 + this.tileSize / 2;
        const startY = 180;

        for (let y = 0; y < this.logic.rows; y++) {
            for (let x = 0; x < this.logic.cols; x++) {
                let tile = this.add
                    .image(
                        startX + x * (this.tileSize + this.gap),
                        startY + y * (this.tileSize + this.gap),
                        'tile_hidden'
                    )
                    .setInteractive();
                tile.gridX = x;
                tile.gridY = y;
                tile.isRevealed = false;
                tile.on('pointerdown', () => this.startScan(tile));
                tile.on('pointerup', () => this.stopScan());
                tile.on('pointerout', () => this.stopScan());
                this.tilesGroup.add(tile);
            }
        }

        // UI
        this.scoreText = this.add.text(20, this.scale.height - 80, 'SESSION: 0 MB', {
            font: '24px Courier',
            fill: '#00ffcc',
            fontStyle: 'bold',
        });
        this.statusText = this.add.text(20, this.scale.height - 40, 'STATUS: IDLE', {
            font: '18px Courier',
            fill: '#aaaaaa',
        });
        this.scoreText.setDepth(40);
        this.statusText.setDepth(40);

        this.cashOutBtn = this.add
            .text(this.scale.width - 20, this.scale.height - 60, '[ UPLOAD & EXIT ]', {
                font: '20px Courier',
                fill: '#000000',
                backgroundColor: '#00ffcc',
                padding: { x: 10, y: 10 },
                fontStyle: 'bold',
            })
            .setOrigin(1, 0)
            .setInteractive({ useHandCursor: true });
        this.cashOutBtn.on('pointerdown', () => this.cashOut());

        // GENERUJEMY POPUP
        this.createRevivePopup();
    }

    createRevivePopup() {
        this.popupGroup = this.add.group();

        const centerX = this.scale.width / 2;
        const centerY = this.scale.height / 2;

        let blocker = this.add
            .rectangle(centerX, centerY, this.scale.width, this.scale.height, 0x000000, 0.85)
            .setDepth(100)
            .setInteractive();

        let windowBg = this.add
            .rectangle(centerX, centerY, 360, 280, 0x111111)
            .setStrokeStyle(4, 0xff00ff)
            .setDepth(101);

        let title = this.add
            .text(centerX, centerY - 70, 'SYSTEM CRITICAL!', {
                font: '28px Courier',
                fill: '#ff0000',
                fontStyle: 'bold',
            })
            .setOrigin(0.5)
            .setDepth(102);
        let desc = this.add
            .text(centerX, centerY - 20, 'USE ANTI-VIRUS?', {
                font: '20px Courier',
                fill: '#ffffff',
            })
            .setOrigin(0.5)
            .setDepth(102);
        this.costText = this.add
            .text(centerX, centerY + 20, `COST: ${this.reviveCost} CREDITS`, {
                font: '18px Courier',
                fill: '#ff00ff',
            })
            .setOrigin(0.5)
            .setDepth(102);

        // YES BUTTON
        let btnYesBg = this.add
            .rectangle(centerX - 80, centerY + 90, 120, 50, 0x00ff00)
            .setDepth(103)
            .setInteractive({ useHandCursor: true });

        let btnYesText = this.add
            .text(centerX - 80, centerY + 90, 'YES', {
                font: '24px Courier',
                fill: '#000000',
                fontStyle: 'bold',
            })
            .setOrigin(0.5)
            .setDepth(103);

        btnYesBg.on('pointerover', () => btnYesBg.setFillStyle(0x00cc00));
        btnYesBg.on('pointerout', () => btnYesBg.setFillStyle(0x00ff00));
        btnYesBg.on('pointerdown', () => {
            console.log('KLIKNIĘTO YES');
            this.tryRevive();
        });

        // NO BUTTON
        let btnNoBg = this.add
            .rectangle(centerX + 80, centerY + 90, 120, 50, 0xff0000)
            .setDepth(103)
            .setInteractive({ useHandCursor: true });

        let btnNoText = this.add
            .text(centerX + 80, centerY + 90, 'NO', {
                font: '24px Courier',
                fill: '#000000',
                fontStyle: 'bold',
            })
            .setOrigin(0.5)
            .setDepth(103);

        btnNoBg.on('pointerover', () => btnNoBg.setFillStyle(0xcc0000));
        btnNoBg.on('pointerout', () => btnNoBg.setFillStyle(0xff0000));
        btnNoBg.on('pointerdown', () => {
            console.log('KLIKNIĘTO NO');
            this.gameOver();
        });

        this.popupGroup.addMultiple([
            blocker,
            windowBg,
            title,
            desc,
            this.costText,
            btnYesBg,
            btnYesText,
            btnNoBg,
            btnNoText,
        ]);
        this.popupGroup.setVisible(false);
    }

    // ----------------------------------------------------------------
    // 3. UPDATE & LOGIKA
    // ----------------------------------------------------------------
    update(time, delta) {
        this.background.tilePositionY -= 0.5;
        this.background.tilePositionX += 0.2;
        this.laserGraphics.clear();

        if (this.isHolding && this.activeTile && !this.activeTile.isRevealed) {
            this.holdTimer += delta;
            let angle = Phaser.Math.Angle.Between(
                this.drone.x,
                this.drone.y,
                this.activeTile.x,
                this.activeTile.y
            );
            this.drone.setRotation(angle + Math.PI / 2);
            const lineWidth = Phaser.Math.Between(2, 6);
            this.laserGraphics.lineStyle(lineWidth, 0x00ffcc, 0.8);
            this.laserGraphics.lineBetween(
                this.drone.x,
                this.drone.y,
                this.activeTile.x,
                this.activeTile.y
            );
            this.laserGraphics.lineStyle(1, 0xffffff, 1);
            this.laserGraphics.lineBetween(
                this.drone.x,
                this.drone.y,
                this.activeTile.x,
                this.activeTile.y
            );
            if (!this.activeTile.origX) {
                this.activeTile.origX = this.activeTile.x;
                this.activeTile.origY = this.activeTile.y;
            }
            this.activeTile.x = this.activeTile.origX + (Math.random() * 6 - 3);
            this.activeTile.y = this.activeTile.origY + (Math.random() * 6 - 3);
            if (this.holdTimer >= this.holdTime) this.completeScan();
        } else {
            this.drone.rotation = Phaser.Math.Angle.RotateTo(this.drone.rotation, 0, 0.05);
        }
    }

    startScan(tile) {
        if (tile.isRevealed || this.logic.isGameOver) return;
        this.isHolding = true;
        this.activeTile = tile;
        this.holdTimer = 0;
        this.statusText.setText('STATUS: LASER DRILLING...');
    }

    stopScan() {
        if (this.activeTile && this.activeTile.origX) {
            this.activeTile.x = this.activeTile.origX;
            this.activeTile.y = this.activeTile.origY;
        }
        this.isHolding = false;
        this.activeTile = null;
        this.laserGraphics.clear();
        if (!this.logic.isGameOver) this.statusText.setText('STATUS: IDLE');
    }

    completeScan() {
        this.isHolding = false;
        this.laserGraphics.clear();
        const tile = this.activeTile;
        const result = this.logic.scanCell(tile.gridX, tile.gridY);
        this.handleScanResult(tile, result);
    }

    handleScanResult(tile, result) {
        tile.isRevealed = true;
        if (tile.origX) {
            tile.x = tile.origX;
            tile.y = tile.origY;
        }

        if (result.status === 'DEAD') this.explosionEmitter.setTexture('shard_red');
        else this.explosionEmitter.setTexture('shard_cyan');
        this.explosionEmitter.emitParticleAt(tile.x, tile.y, 30);
        tile.setVisible(false);

        let iconKey = '';
        if (result.status === 'DEAD') iconKey = 'icon_virus';
        else if (result.type === CELL_TYPE.LOOT_BIG) iconKey = 'icon_gem_big';
        else if (result.type === CELL_TYPE.LOOT_SMALL) iconKey = 'icon_gem_small';

        if (iconKey !== '') {
            this.currentIcon = this.add.image(tile.x, tile.y, iconKey);
            this.currentIcon.setScale(0);
            this.tweens.add({
                targets: this.currentIcon,
                scaleX: 0.8,
                scaleY: 0.8,
                duration: 400,
                ease: 'Back.out',
            });
            if (result.status === 'DEAD')
                this.tweens.add({
                    targets: this.currentIcon,
                    angle: 10,
                    duration: 100,
                    yoyo: true,
                    repeat: -1,
                });
        }

        if (result.status === 'DEAD') {
            // ZAPISUJEMY KAFELEK ŚMIERCI, ŻEBY GO UŻYĆ PRZY WSKRZESZENIU
            this.deadTile = tile;

            this.cameras.main.shake(600, 0.03);
            this.statusText.setText('STATUS: MALWARE DETECTED!');
            this.statusText.setColor('#ff0000');
            this.cashOutBtn.setVisible(false);

            this.time.delayedCall(1000, () => this.popupGroup.setVisible(true));
        } else {
            if (result.type === CELL_TYPE.LOOT_BIG) this.statusText.setText('STATUS: JACKPOT!');
            else if (result.type === CELL_TYPE.LOOT_SMALL)
                this.statusText.setText('STATUS: DATA MINED');
            else this.statusText.setText('STATUS: EMPTY SECTOR');
            this.scoreText.setText(`SESSION: ${result.totalScore} MB`);
        }
    }

    tryRevive() {
        let credits = parseInt(localStorage.getItem('echo_credits') || 0);
        console.log(`Próba wskrzeszenia. Masz: ${credits}, Koszt: ${this.reviveCost}`);

        if (credits >= this.reviveCost) {
            credits -= this.reviveCost;
            localStorage.setItem('echo_credits', credits);

            // UŻYWAMY ZAPISANEGO DEAD TILE
            const tile = this.deadTile;

            if (tile) {
                this.logic.revivePlayer(tile.gridX, tile.gridY);
                if (this.currentIcon) this.currentIcon.destroy();

                tile.setVisible(true);
                tile.setTexture('tile_hidden');
                tile.setAlpha(0.3);
                tile.setTint(0xffffff);
                tile.isRevealed = true;
            }

            this.popupGroup.setVisible(false);
            this.statusText.setText('SYSTEM RESTORED');
            this.statusText.setColor('#00ff00');
            this.cashOutBtn.setVisible(true);
        } else {
            console.log('BRAK KREDYTÓW');
            this.cameras.main.shake(100);
            this.costText.setText('NO CREDITS!');
            this.costText.setColor('#ff0000');
            this.time.delayedCall(1000, () => {
                this.costText.setText(`COST: ${this.reviveCost} CREDITS`);
                this.costText.setColor('#ff00ff');
            });
        }
    }

    gameOver() {
        this.scene.start('MenuScene');
    }

    cashOut() {
        if (this.logic.score === 0) {
            this.statusText.setText('NO DATA TO UPLOAD!');
            return;
        }
        let totalSaved = parseInt(localStorage.getItem('echo_total_score') || 0);
        localStorage.setItem('echo_total_score', totalSaved + this.logic.score);
        this.statusText.setText('UPLOADING DATA...');
        this.statusText.setColor('#00ffcc');
        this.cashOutBtn.setVisible(false);
        this.cameras.main.fade(1000, 0, 0, 0);
        this.time.delayedCall(1000, () => this.scene.start('MenuScene'));
    }
}

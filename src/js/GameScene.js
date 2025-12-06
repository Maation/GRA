import { GameLogic, CELL_TYPE } from './GameLogic.js';
import { FakeSocket } from './FakeSocket.js';

export class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameScene' });

        // --- KONFIGURACJA WIZUALNA ---
        this.tileSize = 55; // Rozmiar kafelka
        this.gap = 4; // Przerwa między kafelkami
        this.holdTime = 800; // Ile ms trzeba trzymać (0.8 sekundy)

        // Stan inputu
        this.isHolding = false;
        this.activeTile = null;
        this.holdTimer = 0;
    }

    // 1. GENEROWANIE GRAFIKI W KODZIE (Bo nie mamy plików PNG)
    preload() {
        // Generujemy teksturę kafelka (Ukryty)
        let g = this.make.graphics({ x: 0, y: 0, add: false });
        g.fillStyle(0x111111); // Ciemne tło
        g.lineStyle(2, 0x00ffcc, 1); // Neonowa ramka (Cyan)
        g.fillRect(0, 0, this.tileSize, this.tileSize);
        g.strokeRect(0, 0, this.tileSize, this.tileSize);
        g.generateTexture('tile_hidden', this.tileSize, this.tileSize);

        // Generujemy Sonar (Kółko skanowania)
        g.clear();
        g.lineStyle(4, 0xffffff, 1);
        g.strokeCircle(this.tileSize / 2, this.tileSize / 2, this.tileSize / 2 - 5);
        g.generateTexture('sonar_ring', this.tileSize, this.tileSize);

        // Generujemy "Ducha" (Inny gracz)
        g.clear();
        g.fillStyle(0xffaa00, 0.5); // Pomarańczowy, półprzezroczysty
        g.fillRect(0, 0, this.tileSize, this.tileSize);
        g.generateTexture('ghost_overlay', this.tileSize, this.tileSize);
    }

    create() {
        // --- INICJALIZACJA LOGIKI (Od Programisty A) ---
        this.logic = new GameLogic(10, 10);
        this.logic.initGame();

        // --- INICJALIZACJA FAKE SOCKETU ---
        this.socket = new FakeSocket();
        this.socket.start();

        // Obsługa "duchów" (Fake Multiplayer)
        this.socket.on('remote_player_action', data => {
            this.showGhostEffect(data.x, data.y, data.action);
        });

        // --- RYSOWANIE PLANSZY ---
        this.tilesGroup = this.add.group(); // Grupa do trzymania kafelków

        // Centrowanie planszy na ekranie
        const gridWidth = 10 * (this.tileSize + this.gap);
        const startX = (this.scale.width - gridWidth) / 2 + this.tileSize / 2;
        const startY = 150; // Trochę miejsca od góry na UI

        for (let y = 0; y < 10; y++) {
            for (let x = 0; x < 10; x++) {
                // Tworzymy kafelek
                let tile = this.add
                    .image(
                        startX + x * (this.tileSize + this.gap),
                        startY + y * (this.tileSize + this.gap),
                        'tile_hidden'
                    )
                    .setInteractive();

                // Zapisujemy dane logiczne w obiekcie graficznym
                tile.gridX = x;
                tile.gridY = y;
                tile.isRevealed = false;

                // PODPINANIE ZDARZEŃ (INPUT)
                tile.on('pointerdown', () => this.startScan(tile));
                tile.on('pointerup', () => this.stopScan());
                tile.on('pointerout', () => this.stopScan());

                this.tilesGroup.add(tile);
            }
        }

        // --- UI ---
        this.scoreText = this.add.text(20, 40, 'DATA: 0 MB', {
            font: '24px Courier',
            fill: '#00ffcc',
        });

        this.statusText = this.add.text(20, 80, 'STATUS: SEARCHING...', {
            font: '16px Courier',
            fill: '#aaaaaa',
        });

        // Obiekt Sonaru (domyślnie ukryty)
        this.sonarRing = this.add.image(0, 0, 'sonar_ring');
        this.sonarRing.setVisible(false);
    }

    // Pętla gry (60 klatek na sekundę)
    update(time, delta) {
        if (this.isHolding && this.activeTile && !this.activeTile.isRevealed) {
            this.holdTimer += delta;

            // Oblicz postęp (0.0 do 1.0)
            let progress = this.holdTimer / this.holdTime;

            // ANIMACJA SKANOWANIA
            // Skaluj pierścień i zmieniaj przezroczystość
            this.sonarRing.setScale(progress);
            this.sonarRing.setAlpha(1 - progress * 0.5);

            // Wibracje pod koniec (Haptic Feedback)
            if (progress > 0.8 && navigator.vibrate) {
                // navigator.vibrate(5); // Zakomentowane, żeby nie irytowało przy testach na PC
            }

            // SKANOWANIE ZAKOŃCZONE?
            if (this.holdTimer >= this.holdTime) {
                this.completeScan();
            }
        }
    }

    // --- LOGIKA INTERAKCJI ---

    startScan(tile) {
        if (tile.isRevealed || this.logic.isGameOver) return;

        this.isHolding = true;
        this.activeTile = tile;
        this.holdTimer = 0;

        // Pokaż sonar w miejscu kafelka
        this.sonarRing.setPosition(tile.x, tile.y);
        this.sonarRing.setVisible(true);
        this.sonarRing.setScale(0);

        this.statusText.setText('STATUS: SCANNING...');
    }

    stopScan() {
        this.isHolding = false;
        this.activeTile = null;
        this.sonarRing.setVisible(false);
        if (!this.logic.isGameOver) this.statusText.setText('STATUS: IDLE');
    }

    completeScan() {
        this.isHolding = false;
        this.sonarRing.setVisible(false);

        // 1. Zapytaj Logikę co tu jest
        const tile = this.activeTile;
        const result = this.logic.scanCell(tile.gridX, tile.gridY);

        // 2. Zaktualizuj wizualia
        this.handleScanResult(tile, result);
    }

    handleScanResult(tile, result) {
        tile.isRevealed = true;

        if (result.status === 'DEAD') {
            // --- GAME OVER (ANOMALIA) ---
            tile.setTint(0xff0000); // Czerwony
            this.cameras.main.shake(500, 0.02); // Trzęsienie ziemi
            this.statusText.setText('STATUS: CRITICAL FAILURE!');
            this.statusText.setColor('#ff0000');
        } else {
            // --- SUKCES ---
            // Zmień kolor w zależności od nagrody
            if (result.type === CELL_TYPE.LOOT_BIG) {
                tile.setTint(0xffd700); // Złoty
                this.statusText.setText('STATUS: HUGE DATA FOUND!');
            } else if (result.type === CELL_TYPE.LOOT_SMALL) {
                tile.setTint(0x00ffcc); // Cyan
            } else {
                tile.setTint(0x555555); // Pusto (Szary)
            }

            // Animacja "obrotu"
            this.tweens.add({
                targets: tile,
                scaleX: 0,
                duration: 100,
                yoyo: true,
                onYoyo: () => {
                    tile.setTexture('tile_hidden');
                }, // Tutaj w przyszłości dasz ikonę
            });

            this.scoreText.setText(`DATA: ${result.totalScore} MB`);
        }
    }

    // Efekt "Ducha" (Inny gracz coś kliknął)
    showGhostEffect(gridX, gridY, action) {
        // Znajdź odpowiedni kafelek na podstawie gridX/gridY
        // (W prawdziwym projekcie trzymalibyśmy kafelki w tablicy 2D, tu szukamy w grupie dla uproszczenia)
        const targetTile = this.tilesGroup
            .getChildren()
            .find(t => t.gridX === gridX && t.gridY === gridY);

        if (targetTile && !targetTile.isRevealed) {
            let ghost = this.add.image(targetTile.x, targetTile.y, 'ghost_overlay');
            ghost.setAlpha(0);

            // Błyśnij i zniknij
            this.tweens.add({
                targets: ghost,
                alpha: 1,
                duration: 200,
                yoyo: true,
                onComplete: () => ghost.destroy(),
            });
        }
    }
}

// src/GameLogic.js

// Eksportujemy stałe, żeby Programista B wiedział co jest czym
export const CELL_TYPE = {
    EMPTY: 0, // Pusto (bezpiecznie)
    LOOT_SMALL: 1, // Małe dane (50 pkt)
    LOOT_BIG: 2, // Duże dane (250 pkt)
    ANOMALY: 3, // Potwór (GAME OVER)
};

export class GameLogic {
    constructor(rows = 10, cols = 10) {
        this.rows = rows;
        this.cols = cols;

        // Stan gry
        this.grid = [];
        this.score = 0;
        this.isGameOver = false;

        // BALANS GRY (Tu ustawiasz poziom trudności)
        this.config = {
            anomalies: 15, // 15% szans na śmierć
            lootBig: 5, // 5% szans na dużą wygraną
            lootSmall: 30, // 30% szans na małą wygraną
            // Pozostałe 50% to puste pola
        };
    }

    // Resetuje wynik i generuje nową mapę
    initGame() {
        this.score = 0;
        this.isGameOver = false;
        this.grid = new Array(this.rows * this.cols).fill(CELL_TYPE.EMPTY);

        this._generateLevel();
        console.log('LOGIC: Mapa wygenerowana (10x10).');
    }

    // Algorytm "Worek" (Shuffle Bag) - gwarantuje uczciwą liczbę min
    _generateLevel() {
        let i = 0;

        // 1. Wrzucamy elementy do wora
        for (let k = 0; k < this.config.anomalies; k++) this.grid[i++] = CELL_TYPE.ANOMALY;
        for (let k = 0; k < this.config.lootBig; k++) this.grid[i++] = CELL_TYPE.LOOT_BIG;
        for (let k = 0; k < this.config.lootSmall; k++) this.grid[i++] = CELL_TYPE.LOOT_SMALL;

        // 2. Mieszamy wór (Fisher-Yates Shuffle)
        for (let j = this.grid.length - 1; j > 0; j--) {
            const r = Math.floor(Math.random() * (j + 1));
            [this.grid[j], this.grid[r]] = [this.grid[r], this.grid[j]];
        }
    }

    // Główne API dla Programisty B
    // Wywoływane, gdy gracz puści palec po skanowaniu
    scanCell(x, y) {
        if (this.isGameOver) return { status: 'GAME_OVER' };

        const index = y * this.cols + x;
        const type = this.grid[index];

        // Domyślny wynik
        let result = {
            x: x,
            y: y,
            type: type,
            scoreAdded: 0,
            status: 'SAFE',
            totalScore: this.score,
        };

        // Logika punktacji
        if (type === CELL_TYPE.ANOMALY) {
            this.isGameOver = true;
            result.status = 'DEAD';
        } else if (type === CELL_TYPE.LOOT_SMALL) {
            this.score += 50;
            result.scoreAdded = 50;
        } else if (type === CELL_TYPE.LOOT_BIG) {
            this.score += 250;
            result.scoreAdded = 250;
        }

        result.totalScore = this.score;
        return result;
    }
}
    
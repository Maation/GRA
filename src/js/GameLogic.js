export const CELL_TYPE = {
    EMPTY: 0,
    LOOT_SMALL: 1, // Mały Gem (50 MB)
    LOOT_BIG: 2, // Duży Gem (250 MB)
    ANOMALY: 3, // Wirus (Game Over)
};

export class GameLogic {
    constructor(rows = 6, cols = 6) {
        this.rows = rows;
        this.cols = cols;
        this.grid = [];
        this.score = 0;
        this.isGameOver = false;

        // BALANS GRY (Dla 36 pól)
        this.config = {
            anomalies: 5, // 5 Wirusów
            lootBig: 2, // 2 Duże Skarby
            lootSmall: 10, // 10 Małych Skarbów
        };
    }

    initGame() {
        this.score = 0;
        this.isGameOver = false;
        this.grid = new Array(this.rows * this.cols).fill(CELL_TYPE.EMPTY);
        this._generateLevel();
        console.log(`LOGIC: Mapa ${this.rows}x${this.cols} wygenerowana.`);
    }

    _generateLevel() {
        let i = 0;
        for (let k = 0; k < this.config.anomalies; k++) this.grid[i++] = CELL_TYPE.ANOMALY;
        for (let k = 0; k < this.config.lootBig; k++) this.grid[i++] = CELL_TYPE.LOOT_BIG;
        for (let k = 0; k < this.config.lootSmall; k++) this.grid[i++] = CELL_TYPE.LOOT_SMALL;

        // Tasowanie (Fisher-Yates)
        for (let j = this.grid.length - 1; j > 0; j--) {
            const r = Math.floor(Math.random() * (j + 1));
            [this.grid[j], this.grid[r]] = [this.grid[r], this.grid[j]];
        }
    }

    scanCell(x, y) {
        if (this.isGameOver) return { status: 'GAME_OVER' };

        const index = y * this.cols + x;
        const type = this.grid[index];
        let result = { x, y, type, scoreAdded: 0, status: 'SAFE', totalScore: this.score };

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

    // Funkcja Wskrzeszania (Revive)
    revivePlayer(x, y) {
        const index = y * this.cols + x;
        // Usuwamy wirusa z logiki
        if (this.grid[index] === CELL_TYPE.ANOMALY) {
            this.grid[index] = CELL_TYPE.EMPTY;
        }
        this.isGameOver = false;
    }
}

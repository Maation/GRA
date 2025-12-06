import { MenuScene } from './MenuScene.js'; // <--- 1. Importujemy Menu
import { GameScene } from './GameScene.js';

const config = {
    type: Phaser.AUTO,
    width: 600,
    height: 800,
    backgroundColor: '#050505',
    parent: 'game-container',
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    // <--- 2. WAŻNE: MenuScene musi być pierwsze na liście!
    scene: [MenuScene, GameScene],
};

const game = new Phaser.Game(config);

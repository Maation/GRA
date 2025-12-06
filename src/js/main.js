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
    scene: [GameScene],
};

const game = new Phaser.Game(config);

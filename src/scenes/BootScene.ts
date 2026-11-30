import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';

/** Loads assets and validates content, then starts the first scene. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2, "Maya's Adventuretrip\nprototype setup OK", {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#F4ECD8',
        align: 'center',
      })
      .setOrigin(0.5);
  }
}

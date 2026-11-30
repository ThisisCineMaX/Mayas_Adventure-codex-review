import Phaser from 'phaser';
import { BACKGROUND_COLOR, GAME_HEIGHT, GAME_WIDTH } from './config';
import { getSession } from './game/session';
import { AlbumScene } from './scenes/AlbumScene';
import { BagScene } from './scenes/BagScene';
import { BoardScene } from './scenes/BoardScene';
import { ShopScene } from './scenes/ShopScene';
import { BootScene } from './scenes/BootScene';
import { CutsceneScene } from './scenes/CutsceneScene';
import { PhotoShootScene } from './scenes/PhotoShootScene';
import { TitleScene } from './scenes/TitleScene';
import { ToastScene } from './scenes/ToastScene';
import { TownScene } from './scenes/TownScene';
import { UIScene } from './scenes/UIScene';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: BACKGROUND_COLOR,
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 0 }, debug: false } },
  // Tab opens the album and the intro tells players to press it: never let the browser move focus off the game.
  input: { keyboard: { capture: [Phaser.Input.Keyboard.KeyCodes.TAB] } },
  // Toast is last so it draws over every other scene.
  scene: [BootScene, TitleScene, CutsceneScene, TownScene, UIScene, PhotoShootScene, AlbumScene, BagScene, ShopScene, BoardScene, ToastScene],
});

// Dev only: lets browser automation and the console inspect the running game.
if (import.meta.env.DEV) Object.assign(window, { __game: game, __session: getSession });

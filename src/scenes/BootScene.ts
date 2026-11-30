import Phaser from 'phaser';
import { GAME_WIDTH } from '../config';
import { findMapErrors } from '../content/mapCheck';
import { findWorldErrors } from '../content/mapWorld';
import { ContentError, loadContent, type ContentDb } from '../content/registry';
import { findReferenceErrors } from '../content/validate';
import { initSfx } from '../audio/sfx';
import { registerAnimations } from '../entities/animations';
import { GameEvents, type SoundToggled } from '../game/events';
import { initSession } from '../game/session';

/** Shown only when ui.json itself failed to load, so the header can't come from data. */
const FALLBACK_ERROR_HEADER = 'CONTENT ERRORS — fix src/data/ and public/assets/maps/:';

/** Validates content, loads every asset in assets.json, then starts the title screen. Shows content errors on screen. */
export class BootScene extends Phaser.Scene {
  private db: ContentDb | null = null;
  private errors: string[] = [];

  constructor() {
    super('Boot');
  }

  preload(): void {
    try {
      this.db = loadContent();
      this.errors = findReferenceErrors(this.db);
    } catch (e) {
      this.errors = e instanceof ContentError ? e.errors : [String(e)];
    }
    if (!this.db || this.errors.length > 0) return;

    const { assets, sprites } = this.db;
    for (const [key, path] of Object.entries(assets.images)) this.load.image(key, path);
    for (const [key, path] of Object.entries(assets.tilesets)) this.load.image(key, path);
    for (const [key, path] of Object.entries(assets.tilemaps)) this.load.tilemapTiledJSON(key, path);
    for (const [key, path] of Object.entries(assets.spritesheets)) {
      const layout = [...sprites.values()].find((s) => s.texture === key);
      if (!layout) {
        this.errors.push(`assets.json: spritesheet "${key}" is not used by any sprite in src/data/sprites/`);
        continue;
      }
      this.load.spritesheet(key, path, { frameWidth: layout.frameWidth, frameHeight: layout.frameHeight });
    }
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => {
      this.errors.push(`could not load ${file.key} from public/${String(file.url)}`);
    });
  }

  create(): void {
    if (this.db) {
      const maps: Record<string, unknown> = {};
      for (const key of Object.keys(this.db.assets.tilemaps)) {
        maps[key] = this.cache.tilemap.get(key)?.data;
        this.errors.push(...findMapErrors(key, maps[key], this.db));
      }
      this.errors.push(...findWorldErrors(maps, this.db));
    }
    if (!this.db || this.errors.length > 0) {
      this.showErrors();
      return;
    }
    for (const sprite of this.db.sprites.values()) registerAnimations(this, sprite);
    initSession(this.db);
    const game = this.game;
    initSfx(this.db, (muted) => game.events.emit(GameEvents.SoundToggled, { muted } satisfies SoundToggled));
    this.scene.launch('Toast');
    this.scene.start('Title');
  }

  private showErrors(): void {
    console.error('Content errors:\n' + this.errors.join('\n'));
    this.add.text(8, 8, [this.db?.ui.errors.header ?? FALLBACK_ERROR_HEADER, '', ...this.errors].join('\n'), {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#FF6B6B',
      wordWrap: { width: GAME_WIDTH - 16 },
    });
  }
}

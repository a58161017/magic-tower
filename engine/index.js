/**
 * Magic Tower Engine - 核心引擎入口
 * 組裝所有引擎模組，提供統一的初始化介面
 */
export { EventBus } from './event-bus.js';
export { FlagSystem } from './flag-system.js';
export { InputHandler } from './input.js';
export { Renderer } from './renderer.js';
export { MapLoader } from './map-loader.js';
export { GameLoop } from './game-loop.js';
export { SaveSystem } from './save-system.js';
export { CombatEngine } from './combat-engine.js';
export { UIFramework } from './ui-framework.js';
export { DialogEngine } from './dialog-engine.js';
export { SpriteSheet } from './spritesheet.js';
export { SpriteManager } from './sprite-manager.js';
export { AudioEngine } from './audio-engine.js';
export { SynthSFX } from './synth-sfx.js';
export { HUD } from './hud.js';

import { EventBus } from './event-bus.js';
import { FlagSystem } from './flag-system.js';
import { InputHandler } from './input.js';
import { Renderer } from './renderer.js';
import { MapLoader } from './map-loader.js';
import { GameLoop } from './game-loop.js';
import { SaveSystem } from './save-system.js';
import { CombatEngine } from './combat-engine.js';
import { UIFramework } from './ui-framework.js';
import { DialogEngine } from './dialog-engine.js';
import { SpriteSheet } from './spritesheet.js';
import { SpriteManager } from './sprite-manager.js';
import { AudioEngine } from './audio-engine.js';
import { SynthSFX } from './synth-sfx.js';

/**
 * 建立並連接所有引擎模組
 * @param {object} options
 * @param {HTMLCanvasElement} options.canvas
 * @param {object} options.config - 遊戲配置
 * @returns {object} 引擎實例（所有模組的集合）
 */
export function createEngine(options) {
  const { canvas, config } = options;

  const eventBus = new EventBus();
  const flags = new FlagSystem(eventBus);
  const input = new InputHandler(eventBus);
  const renderer = new Renderer(canvas, config);
  const mapLoader = new MapLoader(eventBus);
  const gameLoop = new GameLoop();
  const saveSystem = new SaveSystem(config.gameId, config.saveSlots || 3);
  const combat = new CombatEngine(eventBus);
  const ui = new UIFramework(renderer, eventBus);
  const dialog = new DialogEngine(eventBus, flags);
  const sprites = new SpriteSheet(config.tileSize || 32);
  const spriteManager = new SpriteManager(sprites, eventBus);
  const audio = new AudioEngine(eventBus);
  const synth = new SynthSFX(audio, eventBus);

  return {
    eventBus,
    flags,
    input,
    renderer,
    mapLoader,
    gameLoop,
    saveSystem,
    combat,
    ui,
    dialog,
    sprites,
    spriteManager,
    audio,
    synth,
    config,
  };
}

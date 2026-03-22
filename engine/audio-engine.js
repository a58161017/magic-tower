/**
 * AudioEngine - 音效與背景音樂系統
 *
 * 功能：
 *  - BGM：載入、播放、停止、淡入淡出、循環、音量控制
 *  - SFX：載入、同時播放多個音效、事件驅動自動播放
 *  - 場景切換自動換曲（監聽 floor_changed 事件）
 *  - 全域靜音控制
 *
 * 依賴：EventBus（事件驅動音效觸發）
 *
 * 使用方式：
 *  1. const audio = new AudioEngine(eventBus)
 *  2. await audio.loadSoundMap(url, basePath)  // 載入音效映射表
 *  3. audio.playBGM('theme_name')              // 手動播放 BGM
 *  4. 事件觸發自動播放（combat_resolved → sfx_combat_hit 等）
 */
export class AudioEngine {
  /**
   * @param {import('./event-bus.js').EventBus} eventBus
   */
  constructor(eventBus) {
    this._eventBus = eventBus;

    /** @type {AudioContext|null} */
    this._ctx = null;

    /** @type {Map<string, AudioBuffer>} 已載入的音效 buffer */
    this._buffers = new Map();

    /** @type {AudioBufferSourceNode|null} 當前 BGM source */
    this._bgmSource = null;

    /** @type {GainNode|null} BGM 音量節點 */
    this._bgmGain = null;

    /** @type {GainNode|null} SFX 音量節點 */
    this._sfxGain = null;

    /** @type {GainNode|null} 總音量節點 */
    this._masterGain = null;

    /** @type {string|null} 當前播放的 BGM 名稱 */
    this._currentBGM = null;

    /** @type {boolean} 是否靜音 */
    this._muted = false;

    /** BGM 音量 (0-1) */
    this._bgmVolume = 0.5;

    /** SFX 音量 (0-1) */
    this._sfxVolume = 0.7;

    /** @type {object|null} 音效映射表 */
    this._soundMap = null;

    /**
     * 事件 → SFX 映射
     * @type {Map<string, string>}
     */
    this._eventSfxMap = new Map();

    /**
     * 主題 → BGM 映射
     * @type {Map<string, string>}
     */
    this._themeBgmMap = new Map();

    /** 淡入淡出時間 (秒) */
    this.fadeDuration = 1.0;

    /** @type {string} 素材基底路徑 */
    this._basePath = './';

    /** @type {boolean} AudioContext 是否已初始化 */
    this._initialized = false;

    // 綁定事件
    this._bindEvents();
  }

  // ── 初始化 ──────────────────────────────────────────────

  /**
   * 初始化 AudioContext（需要在使用者互動後呼叫）
   * 瀏覽器要求第一次播放必須來自使用者動作
   */
  _ensureContext() {
    if (this._initialized) return true;

    try {
      this._ctx = new (window.AudioContext || window.webkitAudioContext)();

      // 建立音量控制鏈：source → gain → master → destination
      this._masterGain = this._ctx.createGain();
      this._masterGain.connect(this._ctx.destination);

      this._bgmGain = this._ctx.createGain();
      this._bgmGain.gain.value = this._bgmVolume;
      this._bgmGain.connect(this._masterGain);

      this._sfxGain = this._ctx.createGain();
      this._sfxGain.gain.value = this._sfxVolume;
      this._sfxGain.connect(this._masterGain);

      this._initialized = true;
      return true;
    } catch (e) {
      console.warn('AudioEngine: Web Audio API not available', e);
      return false;
    }
  }

  /**
   * 恢復被暫停的 AudioContext（瀏覽器自動暫停策略）
   */
  async resume() {
    if (this._ctx && this._ctx.state === 'suspended') {
      await this._ctx.resume();
    }
  }

  /**
   * 載入音效映射表
   * @param {string} url - sound-map.json 路徑
   * @param {string} [basePath] - 素材基底路徑
   * @returns {Promise<boolean>}
   */
  async loadSoundMap(url, basePath) {
    if (basePath) this._basePath = basePath;

    try {
      const resp = await fetch(url);
      if (!resp.ok) {
        console.warn(`AudioEngine: sound-map not found at ${url}, audio disabled`);
        return false;
      }
      this._soundMap = await resp.json();
    } catch (e) {
      console.warn('AudioEngine: failed to load sound-map', e);
      return false;
    }

    // 設定事件→SFX 映射
    if (this._soundMap.eventMap) {
      for (const [event, sfxName] of Object.entries(this._soundMap.eventMap)) {
        this._eventSfxMap.set(event, sfxName);
      }
    }

    // 設定主題→BGM 映射
    if (this._soundMap.themeBgm) {
      for (const [theme, bgmName] of Object.entries(this._soundMap.themeBgm)) {
        this._themeBgmMap.set(theme, bgmName);
      }
    }

    // 預載 SFX
    if (this._soundMap.sfx) {
      await this._preloadSounds(this._soundMap.sfx);
    }

    // 預載 BGM
    if (this._soundMap.bgm) {
      await this._preloadSounds(this._soundMap.bgm);
    }

    return true;
  }

  /**
   * 預載音效檔案
   * @param {Object<string, string>} sounds - { name: relativePath }
   */
  async _preloadSounds(sounds) {
    if (!this._ensureContext()) return;

    const promises = [];
    for (const [name, path] of Object.entries(sounds)) {
      if (this._buffers.has(name)) continue;
      const fullPath = this._basePath + path;
      promises.push(this._loadBuffer(name, fullPath));
    }
    await Promise.all(promises);
  }

  /**
   * 載入單個音效檔案為 AudioBuffer
   */
  async _loadBuffer(name, url) {
    try {
      const resp = await fetch(url);
      if (!resp.ok) {
        console.warn(`AudioEngine: failed to fetch ${url}`);
        return;
      }
      const arrayBuf = await resp.arrayBuffer();
      const audioBuf = await this._ctx.decodeAudioData(arrayBuf);
      this._buffers.set(name, audioBuf);
    } catch (e) {
      // 靜默失敗：音效檔案不存在時不影響遊戲
      console.warn(`AudioEngine: failed to decode ${name}`, e);
    }
  }

  // ── BGM ─────────────────────────────────────────────────

  /**
   * 播放背景音樂
   * @param {string} name - BGM 名稱
   * @param {boolean} [fade=true] - 是否淡入
   */
  playBGM(name, fade = true) {
    if (!this._ensureContext()) return;
    if (this._currentBGM === name) return;

    const buffer = this._buffers.get(name);
    if (!buffer) {
      console.warn(`AudioEngine: BGM "${name}" not loaded`);
      return;
    }

    // 淡出舊 BGM
    if (this._bgmSource) {
      this._fadeOutAndStop(this._bgmSource, this._bgmGain);
    }

    // 建立新 source
    const source = this._ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(this._bgmGain);

    if (fade) {
      this._bgmGain.gain.setValueAtTime(0, this._ctx.currentTime);
      this._bgmGain.gain.linearRampToValueAtTime(
        this._bgmVolume,
        this._ctx.currentTime + this.fadeDuration
      );
    } else {
      this._bgmGain.gain.setValueAtTime(this._bgmVolume, this._ctx.currentTime);
    }

    source.start(0);
    this._bgmSource = source;
    this._currentBGM = name;
  }

  /**
   * 停止背景音樂
   * @param {boolean} [fade=true]
   */
  stopBGM(fade = true) {
    if (!this._bgmSource) return;

    if (fade) {
      this._fadeOutAndStop(this._bgmSource, this._bgmGain);
    } else {
      try { this._bgmSource.stop(); } catch (e) { /* ignore */ }
    }

    this._bgmSource = null;
    this._currentBGM = null;
  }

  /**
   * 淡出並停止一個 source
   */
  _fadeOutAndStop(source, gainNode) {
    const now = this._ctx.currentTime;
    gainNode.gain.setValueAtTime(gainNode.gain.value, now);
    gainNode.gain.linearRampToValueAtTime(0, now + this.fadeDuration);

    // 淡出完成後停止
    setTimeout(() => {
      try { source.stop(); } catch (e) { /* ignore */ }
    }, this.fadeDuration * 1000 + 100);
  }

  // ── SFX ─────────────────────────────────────────────────

  /**
   * 播放音效
   * @param {string} name - SFX 名稱
   */
  playSFX(name) {
    if (!this._ensureContext()) return;

    const buffer = this._buffers.get(name);
    if (!buffer) return; // 靜默失敗

    const source = this._ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(this._sfxGain);
    source.start(0);
  }

  // ── 音量控制 ────────────────────────────────────────────

  /**
   * 設定 BGM 音量
   * @param {number} vol - 0 到 1
   */
  setBGMVolume(vol) {
    this._bgmVolume = Math.max(0, Math.min(1, vol));
    if (this._bgmGain) {
      this._bgmGain.gain.setValueAtTime(this._bgmVolume, this._ctx.currentTime);
    }
  }

  /**
   * 設定 SFX 音量
   * @param {number} vol - 0 到 1
   */
  setSFXVolume(vol) {
    this._sfxVolume = Math.max(0, Math.min(1, vol));
    if (this._sfxGain) {
      this._sfxGain.gain.setValueAtTime(this._sfxVolume, this._ctx.currentTime);
    }
  }

  /**
   * 切換靜音
   */
  toggleMute() {
    this._muted = !this._muted;
    if (this._masterGain) {
      this._masterGain.gain.setValueAtTime(
        this._muted ? 0 : 1,
        this._ctx.currentTime
      );
    }
    return this._muted;
  }

  /** 取得靜音狀態 */
  get muted() {
    return this._muted;
  }

  // ── 事件綁定 ────────────────────────────────────────────

  _bindEvents() {
    // 戰鬥完成
    this._eventBus.on('combat_resolved', () => {
      const sfx = this._eventSfxMap.get('combat_resolved');
      if (sfx) this.playSFX(sfx);
    });

    // 戰鬥失敗（無法打贏）
    this._eventBus.on('combat_failed', () => {
      const sfx = this._eventSfxMap.get('combat_failed');
      if (sfx) this.playSFX(sfx);
    });

    // 開門
    this._eventBus.on('door_opened', () => {
      const sfx = this._eventSfxMap.get('door_opened');
      if (sfx) this.playSFX(sfx);
    });

    // 撿道具
    this._eventBus.on('item_picked', () => {
      const sfx = this._eventSfxMap.get('item_picked');
      if (sfx) this.playSFX(sfx);
    });

    // 換層
    this._eventBus.on('floor_changed', (data) => {
      const sfx = this._eventSfxMap.get('floor_changed');
      if (sfx) this.playSFX(sfx);

      // 自動切換 BGM（根據主題）
      if (data.theme) {
        const bgmName = this._themeBgmMap.get(data.theme);
        if (bgmName) {
          this.playBGM(bgmName);
        }
      }
    });

    // 對話開始
    this._eventBus.on('dialog_started', () => {
      const sfx = this._eventSfxMap.get('dialog_started');
      if (sfx) this.playSFX(sfx);
    });

    // 敵人擊敗
    this._eventBus.on('enemy_defeated', () => {
      const sfx = this._eventSfxMap.get('enemy_defeated');
      if (sfx) this.playSFX(sfx);
    });
  }
}

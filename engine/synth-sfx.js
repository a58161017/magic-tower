/**
 * SynthSFX - 程式化 8-bit 復古音效生成器
 *
 * 使用 Web Audio API 的 OscillatorNode 即時合成音效，
 * 不依賴任何外部音檔。風格：chiptune / 8-bit retro。
 *
 * 依賴：AudioEngine（使用其 AudioContext 和音量節點）
 *       EventBus（事件驅動自動播放）
 */
export class SynthSFX {
  /**
   * @param {import('./audio-engine.js').AudioEngine} audioEngine
   * @param {import('./event-bus.js').EventBus} eventBus
   */
  constructor(audioEngine, eventBus) {
    this._audio = audioEngine;
    this._eventBus = eventBus;

    /** @type {boolean} 是否啟用程式化音效 */
    this.enabled = true;

    /** @type {OscillatorNode|null} 當前 BGM 振盪器群 */
    this._bgmOscs = [];
    this._bgmGain = null;
    this._bgmPlaying = false;
    this._bgmTimer = null;
    this._bgmName = null;

    // 綁定事件
    this._bindEvents();
  }

  /** 取得 AudioContext（從 AudioEngine） */
  _getCtx() {
    this._audio._ensureContext();
    return this._audio._ctx;
  }

  /** 取得 SFX GainNode */
  _getSfxOut() {
    return this._audio._sfxGain;
  }

  /** 取得 BGM GainNode */
  _getBgmOut() {
    return this._audio._bgmGain;
  }

  // ── 基礎合成工具 ────────────────────────────────────────

  /**
   * 播放單音
   * @param {number} freq - 頻率 Hz
   * @param {number} duration - 秒
   * @param {string} type - 'square'|'sawtooth'|'triangle'|'sine'
   * @param {number} volume - 0-1
   * @param {number} [delay=0] - 延遲秒數
   * @param {GainNode} [output] - 輸出節點（預設 SFX gain）
   */
  _playTone(freq, duration, type, volume, delay = 0, output = null) {
    const ctx = this._getCtx();
    if (!ctx) return;

    const out = output || this._getSfxOut();
    if (!out) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.value = freq;

    gain.gain.setValueAtTime(0, ctx.currentTime + delay);
    gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + delay + 0.005);
    gain.gain.setValueAtTime(volume, ctx.currentTime + delay + duration - 0.02);
    gain.gain.linearRampToValueAtTime(0, ctx.currentTime + delay + duration);

    osc.connect(gain);
    gain.connect(out);

    osc.start(ctx.currentTime + delay);
    osc.stop(ctx.currentTime + delay + duration);
  }

  /**
   * 播放頻率滑動音
   * @param {number} startFreq
   * @param {number} endFreq
   * @param {number} duration
   * @param {string} type
   * @param {number} volume
   * @param {number} [delay=0]
   */
  _playSweep(startFreq, endFreq, duration, type, volume, delay = 0) {
    const ctx = this._getCtx();
    if (!ctx) return;

    const out = this._getSfxOut();
    if (!out) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, ctx.currentTime + delay);
    osc.frequency.linearRampToValueAtTime(endFreq, ctx.currentTime + delay + duration);

    gain.gain.setValueAtTime(volume, ctx.currentTime + delay);
    gain.gain.linearRampToValueAtTime(0, ctx.currentTime + delay + duration);

    osc.connect(gain);
    gain.connect(out);

    osc.start(ctx.currentTime + delay);
    osc.stop(ctx.currentTime + delay + duration + 0.01);
  }

  /**
   * 播放噪音（用於打擊音效）
   * @param {number} duration
   * @param {number} volume
   * @param {number} [delay=0]
   */
  _playNoise(duration, volume, delay = 0) {
    const ctx = this._getCtx();
    if (!ctx) return;

    const out = this._getSfxOut();
    if (!out) return;

    const bufferSize = ctx.sampleRate * duration;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime + delay);
    gain.gain.linearRampToValueAtTime(0, ctx.currentTime + delay + duration);

    source.connect(gain);
    gain.connect(out);

    source.start(ctx.currentTime + delay);
  }

  // ── 音效定義 ────────────────────────────────────────────

  /** 戰鬥命中 - 短促方波下降 + 噪音 */
  sfxCombatHit() {
    if (!this.enabled) return;
    this._playSweep(400, 100, 0.08, 'square', 0.25);
    this._playNoise(0.06, 0.15, 0.02);
  }

  /** 戰鬥勝利 - 上升琶音 */
  sfxCombatVictory() {
    if (!this.enabled) return;
    const notes = [523, 659, 784, 1047]; // C5 E5 G5 C6
    notes.forEach((f, i) => {
      this._playTone(f, 0.12, 'square', 0.2, i * 0.08);
    });
  }

  /** 撿道具 - 雙音上升叮 */
  sfxItemPickup() {
    if (!this.enabled) return;
    this._playTone(880, 0.08, 'square', 0.18);
    this._playTone(1175, 0.12, 'square', 0.18, 0.06);
  }

  /** 撿鑰匙 - 三音叮噹 */
  sfxKeyPickup() {
    if (!this.enabled) return;
    this._playTone(660, 0.06, 'triangle', 0.2);
    this._playTone(880, 0.06, 'triangle', 0.2, 0.06);
    this._playTone(1100, 0.1, 'triangle', 0.2, 0.12);
  }

  /** 開門 - 低頻方波咔嗒 + 滑音 */
  sfxDoorOpen() {
    if (!this.enabled) return;
    this._playTone(200, 0.04, 'square', 0.2);
    this._playSweep(150, 400, 0.15, 'triangle', 0.15, 0.05);
  }

  /** 上樓 - 上升滑音 */
  sfxStairUp() {
    if (!this.enabled) return;
    this._playSweep(300, 800, 0.2, 'triangle', 0.18);
    this._playTone(800, 0.1, 'square', 0.12, 0.18);
  }

  /** 下樓 - 下降滑音 */
  sfxStairDown() {
    if (!this.enabled) return;
    this._playSweep(800, 300, 0.2, 'triangle', 0.18);
    this._playTone(300, 0.1, 'square', 0.12, 0.18);
  }

  /** 商店購買 - 硬幣叮+確認音 */
  sfxShopBuy() {
    if (!this.enabled) return;
    this._playTone(1200, 0.05, 'square', 0.15);
    this._playTone(1500, 0.05, 'square', 0.15, 0.05);
    this._playTone(1800, 0.1, 'triangle', 0.12, 0.1);
  }

  /** 對話開始 - 柔和提示音 */
  sfxDialogStart() {
    if (!this.enabled) return;
    this._playTone(600, 0.06, 'triangle', 0.12);
    this._playTone(800, 0.08, 'triangle', 0.12, 0.05);
  }

  /** 對話結束 - 低柔關閉音 */
  sfxDialogEnd() {
    if (!this.enabled) return;
    this._playTone(500, 0.06, 'triangle', 0.1);
    this._playTone(400, 0.08, 'triangle', 0.1, 0.05);
  }

  /** Boss 戰開始 - 警告音 + 低音震動 */
  sfxBossBattle() {
    if (!this.enabled) return;
    // 警告雙音
    for (let i = 0; i < 3; i++) {
      this._playTone(440, 0.08, 'square', 0.22, i * 0.15);
      this._playTone(220, 0.08, 'square', 0.18, i * 0.15 + 0.04);
    }
    // 低音衝擊
    this._playSweep(100, 50, 0.3, 'sawtooth', 0.2, 0.45);
  }

  /** 通關 - 勝利號角 fanfare */
  sfxGameClear() {
    if (!this.enabled) return;
    // 簡易 fanfare: C E G C' E' G' C''
    const fanfare = [
      { f: 523, d: 0.15 }, // C5
      { f: 659, d: 0.15 }, // E5
      { f: 784, d: 0.15 }, // G5
      { f: 1047, d: 0.25 }, // C6 (hold)
      { f: 880, d: 0.1 },  // A5
      { f: 1047, d: 0.1 },  // C6
      { f: 1319, d: 0.4 },  // E6 (hold long)
    ];
    let t = 0;
    for (const note of fanfare) {
      this._playTone(note.f, note.d, 'square', 0.2, t);
      // 和聲低八度
      this._playTone(note.f / 2, note.d, 'triangle', 0.1, t);
      t += note.d * 0.85;
    }
  }

  /** 戰鬥失敗（無法打贏）- 低沉 buzz */
  sfxCombatFail() {
    if (!this.enabled) return;
    this._playTone(150, 0.15, 'square', 0.2);
    this._playTone(120, 0.15, 'square', 0.15, 0.1);
  }

  /** 菜單/UI 選擇音 */
  sfxMenuSelect() {
    if (!this.enabled) return;
    this._playTone(700, 0.04, 'square', 0.12);
  }

  /** 菜單/UI 確認音 */
  sfxMenuConfirm() {
    if (!this.enabled) return;
    this._playTone(800, 0.05, 'square', 0.15);
    this._playTone(1200, 0.08, 'square', 0.15, 0.04);
  }

  /** 存檔成功 */
  sfxSave() {
    if (!this.enabled) return;
    this._playTone(600, 0.08, 'triangle', 0.15);
    this._playTone(900, 0.08, 'triangle', 0.15, 0.07);
    this._playTone(1200, 0.12, 'triangle', 0.12, 0.14);
  }

  // ── Chiptune BGM ────────────────────────────────────────

  /**
   * 播放程式化 chiptune BGM
   * @param {string} name - BGM 名稱 ('explore'|'boss'|'title')
   */
  playBGM(name) {
    if (!this.enabled) return;
    if (this._bgmName === name && this._bgmPlaying) return;

    this.stopBGM();

    const ctx = this._getCtx();
    if (!ctx) return;

    const bgmOut = this._getBgmOut();
    if (!bgmOut) return;

    // 建立 BGM 專用 gain
    this._bgmGain = ctx.createGain();
    this._bgmGain.gain.value = 0.3;
    this._bgmGain.connect(bgmOut);

    this._bgmName = name;
    this._bgmPlaying = true;

    // 根據名稱選擇曲目
    switch (name) {
      case 'explore': this._bgmExplore(); break;
      case 'boss': this._bgmBoss(); break;
      case 'title': this._bgmTitle(); break;
      case 'convenience': this._bgmConvenience(); break;
      case 'cybercafe': this._bgmCybercafe(); break;
      case 'nightmarket': this._bgmNightmarket(); break;
      case 'lobby': this._bgmLobby(); break;
      case 'office': this._bgmOffice(); break;
      case 'institution': this._bgmInstitution(); break;
      case 'tension': this._bgmTension(); break;
      case 'aquarium': this._bgmAquarium(); break;
      case 'spaceship': this._bgmSpaceship(); break;
      case 'alien': this._bgmAlien(); break;
      default: this._bgmExplore(); break;
    }
  }

  /** 停止程式化 BGM */
  stopBGM() {
    this._bgmPlaying = false;
    this._bgmName = null;
    if (this._bgmTimer) {
      clearTimeout(this._bgmTimer);
      this._bgmTimer = null;
    }
    for (const osc of this._bgmOscs) {
      try { osc.stop(); } catch (e) { /* ignore */ }
    }
    this._bgmOscs = [];
    if (this._bgmGain) {
      this._bgmGain.disconnect();
      this._bgmGain = null;
    }
  }

  /** 探索 BGM - 簡潔循環旋律 */
  _bgmExplore() {
    // C 大調簡單旋律循環
    const melody = [
      { f: 523, d: 0.25 }, // C5
      { f: 587, d: 0.25 }, // D5
      { f: 659, d: 0.25 }, // E5
      { f: 523, d: 0.25 }, // C5
      { f: 659, d: 0.25 }, // E5
      { f: 698, d: 0.25 }, // F5
      { f: 784, d: 0.5 },  // G5
      { f: 0, d: 0.25 },   // rest
      { f: 784, d: 0.25 }, // G5
      { f: 698, d: 0.25 }, // F5
      { f: 659, d: 0.25 }, // E5
      { f: 587, d: 0.25 }, // D5
      { f: 523, d: 0.25 }, // C5
      { f: 392, d: 0.25 }, // G4
      { f: 523, d: 0.5 },  // C5
      { f: 0, d: 0.25 },   // rest
    ];

    // 低音伴奏 pattern
    const bass = [
      { f: 131, d: 0.5 },  // C3
      { f: 131, d: 0.5 },
      { f: 175, d: 0.5 },  // F3
      { f: 175, d: 0.5 },
      { f: 196, d: 0.5 },  // G3
      { f: 196, d: 0.5 },
      { f: 131, d: 0.5 },  // C3
      { f: 131, d: 0.5 },
    ];

    this._loopPattern(melody, bass, 'explore');
  }

  /** Boss 戰 BGM - 緊張快節奏 */
  _bgmBoss() {
    const melody = [
      { f: 440, d: 0.15 }, // A4
      { f: 440, d: 0.15 },
      { f: 523, d: 0.15 }, // C5
      { f: 440, d: 0.15 },
      { f: 415, d: 0.15 }, // Ab4
      { f: 392, d: 0.15 }, // G4
      { f: 370, d: 0.3 },  // F#4
      { f: 0, d: 0.15 },
      { f: 370, d: 0.15 }, // F#4
      { f: 392, d: 0.15 }, // G4
      { f: 440, d: 0.15 }, // A4
      { f: 523, d: 0.15 }, // C5
      { f: 494, d: 0.15 }, // B4
      { f: 440, d: 0.15 }, // A4
      { f: 392, d: 0.3 },  // G4
      { f: 0, d: 0.15 },
    ];

    const bass = [
      { f: 110, d: 0.15 }, // A2
      { f: 0, d: 0.15 },
      { f: 110, d: 0.15 },
      { f: 0, d: 0.15 },
      { f: 93, d: 0.15 },  // F#2
      { f: 0, d: 0.15 },
      { f: 93, d: 0.15 },
      { f: 0, d: 0.15 },
      { f: 98, d: 0.15 },  // G2
      { f: 0, d: 0.15 },
      { f: 98, d: 0.15 },
      { f: 0, d: 0.15 },
      { f: 110, d: 0.15 }, // A2
      { f: 0, d: 0.15 },
      { f: 110, d: 0.15 },
      { f: 0, d: 0.15 },
    ];

    this._loopPattern(melody, bass, 'boss');
  }

  /** 標題畫面 BGM - 緩慢莊嚴 */
  _bgmTitle() {
    const melody = [
      { f: 330, d: 0.5 },  // E4
      { f: 392, d: 0.5 },  // G4
      { f: 494, d: 0.5 },  // B4
      { f: 523, d: 0.75 }, // C5
      { f: 0, d: 0.25 },
      { f: 494, d: 0.5 },  // B4
      { f: 440, d: 0.5 },  // A4
      { f: 392, d: 0.75 }, // G4
      { f: 0, d: 0.25 },
      { f: 330, d: 0.5 },  // E4
      { f: 294, d: 0.5 },  // D4
      { f: 330, d: 0.75 }, // E4
      { f: 0, d: 0.75 },
    ];

    const bass = [
      { f: 131, d: 1.0 },  // C3
      { f: 131, d: 1.0 },
      { f: 110, d: 1.0 },  // A2
      { f: 98, d: 1.0 },   // G2
      { f: 131, d: 1.0 },  // C3
      { f: 98, d: 1.0 },   // G2
    ];

    this._loopPattern(melody, bass, 'title');
  }

  // ── 場景專屬 BGM ────────────────────────────────────────

  /** 1F 便利商店 - 輕快明亮 C 大調 */
  _bgmConvenience() {
    const melody = [
      { f: 659, d: 0.2 },  // E5
      { f: 784, d: 0.2 },  // G5
      { f: 880, d: 0.2 },  // A5
      { f: 784, d: 0.2 },  // G5
      { f: 659, d: 0.4 },  // E5
      { f: 587, d: 0.2 },  // D5
      { f: 523, d: 0.2 },  // C5
      { f: 587, d: 0.2 },  // D5
      { f: 659, d: 0.4 },  // E5
      { f: 0, d: 0.2 },
      { f: 523, d: 0.2 },  // C5
      { f: 587, d: 0.2 },  // D5
      { f: 659, d: 0.2 },  // E5
      { f: 784, d: 0.2 },  // G5
      { f: 880, d: 0.3 },  // A5
      { f: 784, d: 0.3 },  // G5
      { f: 659, d: 0.4 },  // E5
      { f: 0, d: 0.2 },
    ];
    const bass = [
      { f: 131, d: 0.4 }, { f: 165, d: 0.4 }, // C3 E3
      { f: 175, d: 0.4 }, { f: 131, d: 0.4 }, // F3 C3
      { f: 196, d: 0.4 }, { f: 165, d: 0.4 }, // G3 E3
      { f: 131, d: 0.4 }, { f: 196, d: 0.4 }, // C3 G3
      { f: 175, d: 0.4 }, { f: 131, d: 0.4 }, // F3 C3
    ];
    this._loopPattern(melody, bass, 'convenience');
  }

  /** 2F 網咖 - 慵懶 lo-fi 低沉合成波 */
  _bgmCybercafe() {
    const melody = [
      { f: 330, d: 0.4 },  // E4
      { f: 0, d: 0.2 },
      { f: 294, d: 0.3 },  // D4
      { f: 262, d: 0.5 },  // C4
      { f: 0, d: 0.2 },
      { f: 294, d: 0.3 },  // D4
      { f: 330, d: 0.4 },  // E4
      { f: 392, d: 0.6 },  // G4
      { f: 0, d: 0.3 },
      { f: 350, d: 0.4 },  // ~F4
      { f: 330, d: 0.3 },  // E4
      { f: 262, d: 0.6 },  // C4
      { f: 0, d: 0.4 },
    ];
    const bass = [
      { f: 65, d: 0.8 },   // C2
      { f: 0, d: 0.4 },
      { f: 73, d: 0.8 },   // D2
      { f: 0, d: 0.4 },
      { f: 87, d: 0.8 },   // F2
      { f: 0, d: 0.4 },
      { f: 65, d: 0.8 },   // C2
      { f: 0, d: 0.4 },
    ];
    this._loopPattern(melody, bass, 'cybercafe');
  }

  /** 3F 夜市 - 熱鬧五聲音階快節奏 */
  _bgmNightmarket() {
    const melody = [
      { f: 587, d: 0.15 }, // D5
      { f: 659, d: 0.15 }, // E5
      { f: 784, d: 0.15 }, // G5
      { f: 880, d: 0.15 }, // A5
      { f: 784, d: 0.15 }, // G5
      { f: 659, d: 0.15 }, // E5
      { f: 587, d: 0.3 },  // D5
      { f: 0, d: 0.15 },
      { f: 880, d: 0.15 }, // A5
      { f: 784, d: 0.15 }, // G5
      { f: 659, d: 0.15 }, // E5
      { f: 587, d: 0.15 }, // D5
      { f: 440, d: 0.15 }, // A4
      { f: 587, d: 0.15 }, // D5
      { f: 659, d: 0.3 },  // E5
      { f: 0, d: 0.15 },
      { f: 784, d: 0.15 }, // G5
      { f: 880, d: 0.15 }, // A5
      { f: 1047, d: 0.15 },// C6
      { f: 880, d: 0.15 }, // A5
      { f: 784, d: 0.3 },  // G5
      { f: 0, d: 0.15 },
    ];
    const bass = [
      { f: 147, d: 0.3 }, { f: 0, d: 0.15 }, // D3
      { f: 196, d: 0.3 }, { f: 0, d: 0.15 }, // G3
      { f: 220, d: 0.3 }, { f: 0, d: 0.15 }, // A3
      { f: 147, d: 0.3 }, { f: 0, d: 0.15 }, // D3
      { f: 165, d: 0.3 }, { f: 0, d: 0.15 }, // E3
      { f: 196, d: 0.3 }, { f: 0, d: 0.15 }, // G3
    ];
    this._loopPattern(melody, bass, 'nightmarket');
  }

  /** 4F 辦公大廳 - 冷靜極簡緩慢和弦 */
  _bgmLobby() {
    const melody = [
      { f: 523, d: 0.6 },  // C5
      { f: 0, d: 0.3 },
      { f: 494, d: 0.6 },  // B4
      { f: 0, d: 0.3 },
      { f: 440, d: 0.6 },  // A4
      { f: 0, d: 0.3 },
      { f: 392, d: 0.9 },  // G4
      { f: 0, d: 0.3 },
      { f: 440, d: 0.6 },  // A4
      { f: 0, d: 0.3 },
      { f: 523, d: 0.9 },  // C5
      { f: 0, d: 0.6 },
    ];
    const bass = [
      { f: 131, d: 1.2 },  // C3
      { f: 110, d: 1.2 },  // A2
      { f: 98, d: 1.2 },   // G2
      { f: 131, d: 1.2 },  // C3
      { f: 110, d: 1.2 },  // A2
    ];
    this._loopPattern(melody, bass, 'lobby');
  }

  /** 5F 辦公室 - 壓抑小調機械感 */
  _bgmOffice() {
    const melody = [
      { f: 330, d: 0.25 }, // E4
      { f: 330, d: 0.25 }, // E4
      { f: 392, d: 0.25 }, // G4
      { f: 330, d: 0.25 }, // E4
      { f: 294, d: 0.25 }, // D4
      { f: 262, d: 0.25 }, // C4
      { f: 294, d: 0.5 },  // D4
      { f: 0, d: 0.25 },
      { f: 330, d: 0.25 }, // E4
      { f: 349, d: 0.25 }, // F4
      { f: 330, d: 0.25 }, // E4
      { f: 294, d: 0.25 }, // D4
      { f: 262, d: 0.5 },  // C4
      { f: 0, d: 0.25 },
    ];
    const bass = [
      { f: 110, d: 0.5 },  // A2
      { f: 110, d: 0.5 },
      { f: 131, d: 0.5 },  // C3
      { f: 131, d: 0.5 },
      { f: 98, d: 0.5 },   // G2
      { f: 110, d: 0.5 },  // A2
      { f: 131, d: 0.5 },  // C3
    ];
    this._loopPattern(melody, bass, 'office');
  }

  /** 6F 銀行法院 - 莊嚴威壓低音厚重 */
  _bgmInstitution() {
    const melody = [
      { f: 262, d: 0.5 },  // C4
      { f: 330, d: 0.5 },  // E4
      { f: 392, d: 0.5 },  // G4
      { f: 330, d: 0.75 }, // E4
      { f: 0, d: 0.25 },
      { f: 349, d: 0.5 },  // F4
      { f: 330, d: 0.5 },  // E4
      { f: 294, d: 0.5 },  // D4
      { f: 262, d: 0.75 }, // C4
      { f: 0, d: 0.5 },
      { f: 220, d: 0.5 },  // A3
      { f: 262, d: 0.75 }, // C4
      { f: 0, d: 0.5 },
    ];
    const bass = [
      { f: 65, d: 1.0 },   // C2
      { f: 65, d: 1.0 },
      { f: 87, d: 1.0 },   // F2
      { f: 65, d: 1.0 },   // C2
      { f: 55, d: 1.0 },   // A1
      { f: 65, d: 1.0 },   // C2
    ];
    this._loopPattern(melody, bass, 'institution');
  }

  /** 7F 警局醫院 - 緊張懸疑不協和音 */
  _bgmTension() {
    const melody = [
      { f: 311, d: 0.3 },  // Eb4
      { f: 0, d: 0.2 },
      { f: 330, d: 0.2 },  // E4
      { f: 311, d: 0.2 },  // Eb4
      { f: 0, d: 0.3 },
      { f: 277, d: 0.3 },  // C#4
      { f: 262, d: 0.4 },  // C4
      { f: 0, d: 0.3 },
      { f: 349, d: 0.2 },  // F4
      { f: 330, d: 0.2 },  // E4
      { f: 0, d: 0.2 },
      { f: 311, d: 0.3 },  // Eb4
      { f: 277, d: 0.5 },  // C#4
      { f: 0, d: 0.4 },
    ];
    const bass = [
      { f: 62, d: 0.5 },   // B1
      { f: 0, d: 0.5 },
      { f: 65, d: 0.5 },   // C2
      { f: 0, d: 0.5 },
      { f: 58, d: 0.5 },   // Bb1
      { f: 0, d: 0.5 },
      { f: 65, d: 0.5 },   // C2
      { f: 0, d: 0.5 },
    ];
    this._loopPattern(melody, bass, 'tension');
  }

  /** 8F 水族館 - 空靈水波慢速琶音 */
  _bgmAquarium() {
    const melody = [
      { f: 523, d: 0.4 },  // C5
      { f: 659, d: 0.4 },  // E5
      { f: 784, d: 0.4 },  // G5
      { f: 1047, d: 0.6 }, // C6
      { f: 0, d: 0.3 },
      { f: 988, d: 0.4 },  // B5
      { f: 784, d: 0.4 },  // G5
      { f: 659, d: 0.4 },  // E5
      { f: 523, d: 0.6 },  // C5
      { f: 0, d: 0.3 },
      { f: 587, d: 0.4 },  // D5
      { f: 698, d: 0.4 },  // F5
      { f: 880, d: 0.4 },  // A5
      { f: 698, d: 0.6 },  // F5
      { f: 0, d: 0.4 },
    ];
    const bass = [
      { f: 131, d: 1.2 },  // C3
      { f: 98, d: 1.2 },   // G2
      { f: 110, d: 1.2 },  // A2
      { f: 87, d: 1.2 },   // F2
      { f: 131, d: 1.2 },  // C3
    ];
    this._loopPattern(melody, bass, 'aquarium');
  }

  /** 9F 飛船 - 科幻電子脈衝 */
  _bgmSpaceship() {
    const melody = [
      { f: 440, d: 0.15 }, // A4
      { f: 0, d: 0.1 },
      { f: 554, d: 0.15 }, // C#5
      { f: 0, d: 0.1 },
      { f: 659, d: 0.15 }, // E5
      { f: 554, d: 0.15 }, // C#5
      { f: 440, d: 0.3 },  // A4
      { f: 0, d: 0.15 },
      { f: 494, d: 0.15 }, // B4
      { f: 0, d: 0.1 },
      { f: 659, d: 0.15 }, // E5
      { f: 0, d: 0.1 },
      { f: 740, d: 0.15 }, // F#5
      { f: 659, d: 0.15 }, // E5
      { f: 494, d: 0.3 },  // B4
      { f: 0, d: 0.15 },
      { f: 554, d: 0.2 },  // C#5
      { f: 440, d: 0.2 },  // A4
      { f: 370, d: 0.3 },  // F#4
      { f: 0, d: 0.2 },
    ];
    const bass = [
      { f: 110, d: 0.25 }, // A2
      { f: 0, d: 0.25 },
      { f: 110, d: 0.25 },
      { f: 0, d: 0.25 },
      { f: 123, d: 0.25 }, // B2
      { f: 0, d: 0.25 },
      { f: 123, d: 0.25 },
      { f: 0, d: 0.25 },
      { f: 139, d: 0.25 }, // C#3
      { f: 0, d: 0.25 },
      { f: 110, d: 0.25 }, // A2
      { f: 0, d: 0.25 },
    ];
    this._loopPattern(melody, bass, 'spaceship');
  }

  /** 10F 外星艦橋 - 詭異不規則異星氛圍 */
  _bgmAlien() {
    const melody = [
      { f: 277, d: 0.35 }, // C#4
      { f: 0, d: 0.25 },
      { f: 370, d: 0.2 },  // F#4
      { f: 350, d: 0.2 },  // ~F4 (detuned)
      { f: 0, d: 0.3 },
      { f: 466, d: 0.25 }, // Bb4
      { f: 440, d: 0.2 },  // A4
      { f: 415, d: 0.35 }, // Ab4
      { f: 0, d: 0.3 },
      { f: 311, d: 0.2 },  // Eb4
      { f: 277, d: 0.3 },  // C#4
      { f: 0, d: 0.25 },
      { f: 370, d: 0.2 },  // F#4
      { f: 415, d: 0.3 },  // Ab4
      { f: 466, d: 0.4 },  // Bb4
      { f: 0, d: 0.4 },
    ];
    const bass = [
      { f: 55, d: 0.7 },   // A1
      { f: 0, d: 0.5 },
      { f: 58, d: 0.7 },   // Bb1
      { f: 0, d: 0.5 },
      { f: 52, d: 0.7 },   // Ab1
      { f: 0, d: 0.5 },
      { f: 62, d: 0.7 },   // B1
      { f: 0, d: 0.5 },
    ];
    this._loopPattern(melody, bass, 'alien');
  }

  /**
   * 循環播放旋律+低音 pattern
   */
  _loopPattern(melody, bass, name) {
    if (!this._bgmPlaying || this._bgmName !== name) return;

    const ctx = this._getCtx();
    if (!ctx || !this._bgmGain) return;

    // 計算 pattern 總長度
    const melodyLen = melody.reduce((s, n) => s + n.d, 0);
    const bassLen = bass.reduce((s, n) => s + n.d, 0);
    const loopLen = Math.max(melodyLen, bassLen);

    // 播放旋律
    let t = 0;
    for (const note of melody) {
      if (note.f > 0) {
        this._bgmNote(note.f, note.d * 0.9, 'square', 0.15, t);
      }
      t += note.d;
    }

    // 播放低音
    t = 0;
    for (const note of bass) {
      if (note.f > 0) {
        this._bgmNote(note.f, note.d * 0.85, 'triangle', 0.12, t);
      }
      t += note.d;
    }

    // 循環
    this._bgmTimer = setTimeout(() => {
      this._loopPattern(melody, bass, name);
    }, loopLen * 1000);
  }

  /**
   * 播放 BGM 音符（使用 BGM gain 節點）
   */
  _bgmNote(freq, duration, type, volume, delay) {
    const ctx = this._getCtx();
    if (!ctx || !this._bgmGain) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.value = freq;

    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0, now + delay);
    gain.gain.linearRampToValueAtTime(volume, now + delay + 0.01);
    gain.gain.setValueAtTime(volume, now + delay + duration - 0.02);
    gain.gain.linearRampToValueAtTime(0, now + delay + duration);

    osc.connect(gain);
    gain.connect(this._bgmGain);

    osc.start(now + delay);
    osc.stop(now + delay + duration + 0.01);

    this._bgmOscs.push(osc);

    // 清理已停止的 osc（防止記憶體洩漏）
    osc.onended = () => {
      const idx = this._bgmOscs.indexOf(osc);
      if (idx >= 0) this._bgmOscs.splice(idx, 1);
    };
  }

  // ── 事件綁定 ────────────────────────────────────────────

  _bindEvents() {
    // 戰鬥結果
    this._eventBus.on('combat_resolved', (data) => {
      this.sfxCombatHit();
      // 延遲播放勝利音
      setTimeout(() => this.sfxCombatVictory(), 120);
    });

    this._eventBus.on('combat_failed', () => {
      this.sfxCombatFail();
    });

    // 撿道具
    this._eventBus.on('item_picked', (data) => {
      if (data.type === 'key') {
        this.sfxKeyPickup();
      } else {
        this.sfxItemPickup();
      }
    });

    // 開門
    this._eventBus.on('door_opened', () => {
      this.sfxDoorOpen();
    });

    // 換層
    this._eventBus.on('floor_changed', (data) => {
      if (data.from != null && data.to != null) {
        if (data.to > data.from) {
          this.sfxStairUp();
        } else {
          this.sfxStairDown();
        }
      }
    });

    // 對話
    this._eventBus.on('dialog_started', () => {
      this.sfxDialogStart();
    });

    this._eventBus.on('dialog_ended', () => {
      this.sfxDialogEnd();
    });

    // 敵人擊敗（Boss 特殊音效）
    this._eventBus.on('enemy_defeated', (data) => {
      if (data.enemy && data.enemy.isBoss) {
        this.sfxBossBattle();
      }
    });

    // 商店購買
    this._eventBus.on('shop_purchase', () => {
      this.sfxShopBuy();
    });

    // 通關
    this._eventBus.on('flag_changed', (data) => {
      if (data.key === 'game_clear' && data.value === true) {
        this.sfxGameClear();
      }
    });
  }
}

/**
 * OpeningVFX - 開場動畫視覺特效模組
 * 負責：大樓剪影、glitch 故障、粒子效果、角色滑入、場景淡入銜接
 * 由 opening engine 呼叫，不自行管理時間軸
 */
import { drawPlayer } from './pixel-art.js';

// ── 緩動函數 ──────────────────────────────────────────────

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutQuad(t) {
  return t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
}

function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

// ── 1. 大樓剪影（像素風，窗戶逐格亮起） ──────────────────

/**
 * 建立大樓剪影狀態
 * @param {number} canvasW
 * @param {number} canvasH
 */
export function createBuildingState(canvasW, canvasH) {
  // 產生 3 棟大樓
  const buildings = [];
  const configs = [
    { x: 120, w: 160, floors: 12, color: '#0a0a18' },
    { x: 340, w: 200, floors: 16, color: '#080816' },  // 主塔（最高）
    { x: 620, w: 140, floors: 10, color: '#0c0c1c' },
  ];

  for (const cfg of configs) {
    const floorH = 24;
    const buildingH = cfg.floors * floorH;
    const baseY = canvasH - 40; // 留底部空間
    const topY = baseY - buildingH;

    // 每層 2-3 個窗戶
    const windows = [];
    const windowsPerFloor = Math.floor(cfg.w / 50);
    const windowW = 16;
    const windowH = 14;
    const spacing = (cfg.w - windowsPerFloor * windowW) / (windowsPerFloor + 1);

    for (let f = 0; f < cfg.floors; f++) {
      for (let w = 0; w < windowsPerFloor; w++) {
        windows.push({
          x: cfg.x + spacing + w * (windowW + spacing),
          y: topY + f * floorH + (floorH - windowH) / 2,
          w: windowW,
          h: windowH,
          lit: false,
          litProgress: 0,
          // 隨機亮起時間（用於動畫）
          lightDelay: Math.random() * 3 + f * 0.08,
          // 窗戶顏色（暖黃/冷藍隨機）
          color: Math.random() > 0.3 ? '#ffd54f' : '#4fc3f7',
          brightness: 0.4 + Math.random() * 0.6,
        });
      }
    }

    buildings.push({
      x: cfg.x,
      w: cfg.w,
      topY,
      baseY,
      h: buildingH,
      color: cfg.color,
      windows,
    });
  }

  return { buildings, timer: 0 };
}

/**
 * 更新大樓狀態（窗戶逐格亮起）
 */
export function updateBuilding(state, dt) {
  state.timer += dt;
  for (const b of state.buildings) {
    for (const w of b.windows) {
      if (!w.lit && state.timer >= w.lightDelay) {
        w.lit = true;
      }
      if (w.lit && w.litProgress < 1) {
        w.litProgress = Math.min(w.litProgress + dt * 4, 1);
      }
    }
  }
}

/**
 * 繪製大樓剪影
 * @param {number} revealProgress - 0~1，大樓從下往上升起的進度
 */
export function renderBuilding(ctx, state, canvasW, canvasH, revealProgress) {
  const reveal = easeOutCubic(Math.min(revealProgress, 1));

  for (const b of state.buildings) {
    // 大樓從底部升起
    const visibleH = b.h * reveal;
    const drawY = b.baseY - visibleH;

    ctx.save();
    // 裁切：只顯示升起的部分
    ctx.beginPath();
    ctx.rect(b.x - 2, drawY, b.w + 4, visibleH + 2);
    ctx.clip();

    // 大樓本體
    ctx.fillStyle = b.color;
    ctx.fillRect(b.x, b.topY, b.w, b.h);

    // 樓頂裝飾（天線/小塔）
    ctx.fillRect(b.x + b.w / 2 - 3, b.topY - 15, 6, 15);
    ctx.fillRect(b.x + b.w / 2 - 1, b.topY - 25, 2, 10);

    // 窗戶
    for (const w of b.windows) {
      if (w.litProgress > 0) {
        // 亮窗（帶光暈）
        const alpha = w.litProgress * w.brightness;
        // 光暈
        ctx.fillStyle = w.color;
        ctx.globalAlpha = alpha * 0.15;
        ctx.fillRect(w.x - 3, w.y - 3, w.w + 6, w.h + 6);
        // 窗戶本體
        ctx.globalAlpha = alpha;
        ctx.fillRect(w.x, w.y, w.w, w.h);
        // 窗框
        ctx.globalAlpha = alpha * 0.5;
        ctx.fillStyle = '#000';
        ctx.fillRect(w.x + w.w / 2 - 0.5, w.y, 1, w.h); // 豎框
        ctx.fillRect(w.x, w.y + w.h / 2 - 0.5, w.w, 1); // 橫框
      } else {
        // 暗窗
        ctx.globalAlpha = 0.15;
        ctx.fillStyle = '#1a1a3e';
        ctx.fillRect(w.x, w.y, w.w, w.h);
      }
      ctx.globalAlpha = 1;
    }

    // 大樓邊緣高光
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(b.x, b.topY, 1, b.h);
    ctx.fillRect(b.x + b.w - 1, b.topY, 1, b.h);
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  // 地面
  if (reveal > 0.1) {
    ctx.fillStyle = '#0a0a14';
    ctx.fillRect(0, canvasH - 40, canvasW, 40);
    // 地面分隔線
    ctx.strokeStyle = '#1a1a3e';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, canvasH - 40.5);
    ctx.lineTo(canvasW, canvasH - 40.5);
    ctx.stroke();
  }
}

// ── 2. Glitch 故障效果 ──────────────────────────────────────

/**
 * 建立 glitch 狀態
 */
export function createGlitchState() {
  return {
    active: false,
    intensity: 0,     // 0~1
    timer: 0,
    slices: [],       // 隨機行偏移切片
    colorShift: 0,    // 色彩偏移量
    nextSliceTime: 0,
  };
}

/**
 * 啟動 glitch 效果
 * @param {number} intensity - 強度 0~1
 */
export function startGlitch(state, intensity) {
  state.active = true;
  state.intensity = intensity;
  state.timer = 0;
  state.nextSliceTime = 0;
  generateGlitchSlices(state);
}

/**
 * 停止 glitch
 */
export function stopGlitch(state) {
  state.active = false;
  state.intensity = 0;
  state.slices = [];
}

/**
 * 更新 glitch 狀態
 */
export function updateGlitch(state, dt) {
  if (!state.active) return;
  state.timer += dt;

  // 定期重新產生切片
  if (state.timer >= state.nextSliceTime) {
    generateGlitchSlices(state);
    state.nextSliceTime = state.timer + 0.05 + Math.random() * 0.1;
  }

  // 色彩偏移隨機跳動
  state.colorShift = (Math.random() - 0.5) * state.intensity * 8;
}

function generateGlitchSlices(state) {
  state.slices = [];
  const count = Math.floor(3 + state.intensity * 8);
  for (let i = 0; i < count; i++) {
    state.slices.push({
      y: Math.random(),          // 相對位置 0~1
      h: 0.005 + Math.random() * 0.03 * state.intensity,  // 相對高度
      offsetX: (Math.random() - 0.5) * state.intensity * 30,
    });
  }
}

/**
 * 繪製 glitch 效果（後處理：讀取 canvas 內容再偏移繪製）
 * 應在其他內容都繪製完後呼叫
 */
export function renderGlitch(ctx, state, canvasW, canvasH) {
  if (!state.active || state.intensity <= 0) return;

  // 色彩偏移（紅/青通道分離）
  if (Math.abs(state.colorShift) > 0.5) {
    const shift = Math.round(state.colorShift);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.08 * state.intensity;

    // 紅色通道偏移
    ctx.drawImage(ctx.canvas, shift, 0);
    // 青色通道偏移
    ctx.drawImage(ctx.canvas, -shift, 0);

    ctx.restore();
  }

  // 行偏移切片
  for (const slice of state.slices) {
    const sy = Math.floor(slice.y * canvasH);
    const sh = Math.max(2, Math.floor(slice.h * canvasH));
    const ox = Math.round(slice.offsetX);

    if (ox === 0) continue;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, sy, canvasW, sh);
    ctx.clip();
    ctx.drawImage(ctx.canvas, ox, 0);
    ctx.restore();
  }

  // 隨機閃爍白線
  if (Math.random() < state.intensity * 0.3) {
    const ly = Math.floor(Math.random() * canvasH);
    ctx.save();
    ctx.globalAlpha = 0.1 + Math.random() * 0.15;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, ly, canvasW, 1);
    ctx.restore();
  }
}

// ── 3. 粒子效果 ──────────────────────────────────────────

/**
 * 建立粒子系統
 * @param {string} type - 'float_down' | 'float_up' | 'burst'
 */
export function createParticleSystem(type, canvasW, canvasH) {
  const particles = [];
  const config = {
    float_down: { count: 40, color: '#4fc3f7', size: [1, 3], speed: [15, 40], alpha: [0.2, 0.6] },
    float_up: { count: 30, color: '#ffd54f', size: [1, 3], speed: [20, 50], alpha: [0.15, 0.5] },
    burst: { count: 60, color: '#ffffff', size: [1, 4], speed: [50, 150], alpha: [0.3, 0.8] },
  }[type] || { count: 30, color: '#ffffff', size: [1, 3], speed: [20, 40], alpha: [0.2, 0.5] };

  for (let i = 0; i < config.count; i++) {
    const size = config.size[0] + Math.random() * (config.size[1] - config.size[0]);
    const speed = config.speed[0] + Math.random() * (config.speed[1] - config.speed[0]);
    const alpha = config.alpha[0] + Math.random() * (config.alpha[1] - config.alpha[0]);

    const p = {
      x: Math.random() * canvasW,
      y: type === 'float_down' ? -Math.random() * canvasH
        : type === 'float_up' ? canvasH + Math.random() * canvasH
        : canvasH / 2,
      size,
      speed,
      alpha,
      baseAlpha: alpha,
      color: config.color,
      // 水平漂移
      drift: (Math.random() - 0.5) * 20,
      // burst 特有
      vx: type === 'burst' ? (Math.random() - 0.5) * speed * 2 : 0,
      vy: type === 'burst' ? (Math.random() - 0.5) * speed * 2 : 0,
      life: 1,
    };
    particles.push(p);
  }

  return { type, particles, config, timer: 0 };
}

/**
 * 更新粒子系統
 */
export function updateParticles(system, dt, canvasW, canvasH) {
  system.timer += dt;

  for (const p of system.particles) {
    if (system.type === 'float_down') {
      p.y += p.speed * dt;
      p.x += p.drift * dt;
      // 微幅閃爍
      p.alpha = p.baseAlpha * (0.6 + Math.sin(system.timer * 3 + p.x * 0.1) * 0.4);
      // 循環
      if (p.y > canvasH + 10) {
        p.y = -10;
        p.x = Math.random() * canvasW;
      }
    } else if (system.type === 'float_up') {
      p.y -= p.speed * dt;
      p.x += p.drift * dt;
      p.alpha = p.baseAlpha * (0.6 + Math.sin(system.timer * 2.5 + p.y * 0.05) * 0.4);
      if (p.y < -10) {
        p.y = canvasH + 10;
        p.x = Math.random() * canvasW;
      }
    } else if (system.type === 'burst') {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt * 0.8;
      p.alpha = p.baseAlpha * Math.max(0, p.life);
      p.vx *= 0.98;
      p.vy *= 0.98;
    }
  }
}

/**
 * 繪製粒子
 */
export function renderParticles(ctx, system) {
  for (const p of system.particles) {
    if (p.alpha <= 0) continue;
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;

    // 圓點粒子（小於 2px 畫方塊，否則畫圓）
    if (p.size < 2) {
      ctx.fillRect(p.x, p.y, p.size, p.size);
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size / 2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

// ── 4. 玩家角色滑入動畫 ──────────────────────────────────

/**
 * 建立角色滑入狀態
 * @param {string} direction - 'from_bottom' | 'from_left' | 'from_right'
 * @param {number} targetX - 目標 x
 * @param {number} targetY - 目標 y
 * @param {number} scale - 繪製倍率（預設 3）
 */
export function createPlayerEntrance(direction, targetX, targetY, scale) {
  const s = scale || 3;
  return {
    direction,
    targetX,
    targetY,
    scale: s,
    progress: 0,       // 0~1
    duration: 0.8,
    currentX: direction === 'from_left' ? -32 * s
      : direction === 'from_right' ? 960 + 32 * s
      : targetX,
    currentY: direction === 'from_bottom' ? 640 + 32 * s : targetY,
    done: false,
    // 到達後微微彈跳
    bounceTimer: 0,
  };
}

/**
 * 更新角色滑入
 */
export function updatePlayerEntrance(state, dt) {
  if (state.done && state.bounceTimer > 0.3) return;

  if (!state.done) {
    state.progress = Math.min(state.progress + dt / state.duration, 1);
    const t = easeOutBack(state.progress);

    if (state.direction === 'from_bottom') {
      state.currentX = state.targetX;
      state.currentY = (640 + 32 * state.scale) + (state.targetY - (640 + 32 * state.scale)) * t;
    } else if (state.direction === 'from_left') {
      state.currentX = (-32 * state.scale) + (state.targetX - (-32 * state.scale)) * t;
      state.currentY = state.targetY;
    } else if (state.direction === 'from_right') {
      state.currentX = (960 + 32 * state.scale) + (state.targetX - (960 + 32 * state.scale)) * t;
      state.currentY = state.targetY;
    }

    if (state.progress >= 1) {
      state.done = true;
      state.bounceTimer = 0;
    }
  } else {
    state.bounceTimer += dt;
  }
}

/**
 * 繪製角色（放大版）
 * @param {string} facing - 玩家朝向 'down' | 'right' | 'left' | 'up'
 */
export function renderPlayerEntrance(ctx, state, facing) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // 使用 offscreen canvas
  const offscreen = _getOffscreen();
  const offCtx = offscreen.getContext('2d');
  offCtx.clearRect(0, 0, 32, 32);
  drawPlayer(offCtx, 0, 0, facing || 'down');

  const size = 32 * state.scale;

  // 到達後微幅呼吸
  let drawY = state.currentY;
  if (state.done) {
    drawY += Math.sin(state.bounceTimer * 3) * 2;
  }

  ctx.drawImage(offscreen, 0, 0, 32, 32, state.currentX, drawY, size, size);
  ctx.restore();
}

let _playerOffscreen = null;
function _getOffscreen() {
  if (!_playerOffscreen) {
    _playerOffscreen = document.createElement('canvas');
    _playerOffscreen.width = 32;
    _playerOffscreen.height = 32;
  }
  return _playerOffscreen;
}

// ── 5. 場景淡入/淡出/閃白銜接 ────────────────────────────

/**
 * 建立轉場狀態
 * @param {string} type - 'fade_in' | 'fade_out' | 'flash_white' | 'flash_to_game'
 */
export function createTransition(type, duration) {
  return {
    type,
    duration: duration || 0.5,
    progress: 0,
    done: false,
  };
}

/**
 * 更新轉場
 */
export function updateTransition(state, dt) {
  if (state.done) return;
  state.progress = Math.min(state.progress + dt / state.duration, 1);
  if (state.progress >= 1) {
    state.done = true;
  }
}

/**
 * 繪製轉場效果（應在所有內容之後繪製）
 */
export function renderTransition(ctx, state, canvasW, canvasH) {
  if (state.done && state.type !== 'flash_white' && state.type !== 'flash_to_game') return;

  ctx.save();

  switch (state.type) {
    case 'fade_in': {
      // 從黑到透明
      ctx.globalAlpha = 1 - easeOutCubic(state.progress);
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, canvasW, canvasH);
      break;
    }
    case 'fade_out': {
      // 從透明到黑
      ctx.globalAlpha = easeInOutQuad(state.progress);
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, canvasW, canvasH);
      break;
    }
    case 'flash_white': {
      // 閃白然後消退
      if (state.progress < 0.3) {
        // 快速變白
        ctx.globalAlpha = easeOutCubic(state.progress / 0.3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvasW, canvasH);
      } else {
        // 白色消退
        ctx.globalAlpha = 1 - easeOutCubic((state.progress - 0.3) / 0.7);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvasW, canvasH);
      }
      break;
    }
    case 'flash_to_game': {
      // 閃白 → 淡入遊戲畫面
      if (state.progress < 0.2) {
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvasW, canvasH);
      } else {
        ctx.globalAlpha = 1 - easeOutCubic((state.progress - 0.2) / 0.8);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvasW, canvasH);
      }
      break;
    }
  }

  ctx.restore();
}

// ── 6. 打字機文字效果 ────────────────────────────────────

/**
 * 建立打字機狀態
 * @param {string} text - 要顯示的文字
 * @param {number} x - 文字 x 座標
 * @param {number} y - 文字 y 座標
 * @param {object} options - { font, color, align, charDelay, startDelay }
 */
export function createTypewriter(text, x, y, options) {
  const opts = options || {};
  return {
    text,
    x,
    y,
    font: opts.font || '18px monospace',
    color: opts.color || '#ffffff',
    align: opts.align || 'center',
    charDelay: opts.charDelay || 0.06,  // 每字元間隔
    startDelay: opts.startDelay || 0,
    timer: 0,
    visibleChars: 0,
    done: false,
    // 游標閃爍
    cursorBlink: 0,
  };
}

/**
 * 更新打字機
 */
export function updateTypewriter(state, dt) {
  state.timer += dt;
  state.cursorBlink += dt;

  if (state.timer < state.startDelay) return;

  const elapsed = state.timer - state.startDelay;
  state.visibleChars = Math.min(
    Math.floor(elapsed / state.charDelay),
    state.text.length
  );

  if (state.visibleChars >= state.text.length) {
    state.done = true;
  }
}

/**
 * 繪製打字機文字
 * @param {boolean} showCursor - 是否顯示游標
 */
export function renderTypewriter(ctx, state, showCursor) {
  if (state.visibleChars <= 0 && state.timer < state.startDelay) return;

  ctx.save();
  ctx.font = state.font;
  ctx.fillStyle = state.color;
  ctx.textAlign = state.align;
  ctx.textBaseline = 'middle';

  const visibleText = state.text.substring(0, state.visibleChars);
  ctx.fillText(visibleText, state.x, state.y);

  // 游標（打字中顯示，完成後閃爍幾秒再消失）
  if (showCursor !== false) {
    const showIt = !state.done || (state.done && Math.sin(state.cursorBlink * 4) > 0);
    if (showIt && state.visibleChars > 0) {
      const textWidth = ctx.measureText(visibleText).width;
      let cursorX;
      if (state.align === 'center') {
        cursorX = state.x + textWidth / 2 + 3;
      } else if (state.align === 'right') {
        cursorX = state.x + 3;
      } else {
        cursorX = state.x + textWidth + 3;
      }

      ctx.globalAlpha = state.done ? 0.5 : 0.9;
      ctx.fillRect(cursorX, state.y - 8, 2, 16);
    }
  }

  ctx.restore();
}

// ── 7. 便利工具 ──────────────────────────────────────────

/**
 * 繪製城市天際線漸層背景
 */
export function renderSkyGradient(ctx, canvasW, canvasH, time) {
  // 深色夜空漸層
  const grad = ctx.createLinearGradient(0, 0, 0, canvasH);
  grad.addColorStop(0, '#050510');
  grad.addColorStop(0.4, '#0a0a20');
  grad.addColorStop(0.8, '#12122e');
  grad.addColorStop(1, '#1a1a3e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvasW, canvasH);

  // 星星
  const starSeed = 42;
  const starCount = 30;
  for (let i = 0; i < starCount; i++) {
    // 偽隨機
    const sx = ((starSeed * (i + 1) * 7 + 13) % canvasW);
    const sy = ((starSeed * (i + 1) * 11 + 29) % (canvasH * 0.5));
    const twinkle = 0.3 + Math.sin(time * 2 + i * 1.7) * 0.3;
    ctx.save();
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx, sy, 1, 1);
    ctx.restore();
  }
}

/**
 * 繪製字幕風格文字（帶半透明底條）
 */
export function renderSubtitle(ctx, text, canvasW, canvasH, alpha) {
  if (!text || alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;

  // 底條
  const barH = 50;
  const barY = canvasH - 100;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(0, barY, canvasW, barH);

  // 文字
  ctx.font = '16px monospace';
  ctx.fillStyle = '#e0e0e0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvasW / 2, barY + barH / 2);

  ctx.restore();
}

/**
 * 繪製紅色警告文字（閃爍）
 */
export function renderWarningText(ctx, text, x, y, time, alpha) {
  ctx.save();
  const pulse = 0.5 + Math.sin(time * 5) * 0.5;
  ctx.globalAlpha = (alpha || 1) * pulse;
  ctx.font = 'bold 24px monospace';
  ctx.fillStyle = '#e94560';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  ctx.restore();
}

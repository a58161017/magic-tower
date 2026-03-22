/**
 * BattleUI - 戰鬥視窗 UI 渲染模組
 * 負責：戰鬥視窗繪製、回合制動畫、傷害浮出、HP條、Game Over 畫面
 */
import { drawPlayer, drawMonster } from './pixel-art.js';

// ── 緩動函數 ──────────────────────────────────────────────

/** easeOutBack: 衝出去 → 回彈 */
function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

/** easeOutCubic: 減速 */
function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

/** lerp */
function lerp(a, b, t) {
  return a + (b - a) * t;
}

// ── 常數 ──────────────────────────────────────────────────

const BATTLE_W = 480;
const BATTLE_H = 320;
const SPRITE_SCALE = 2;       // 32 → 64
const SPRITE_DRAW_SIZE = 32 * SPRITE_SCALE; // 64
const HP_BAR_W = 140;
const HP_BAR_H = 8;
const LUNGE_DIST = 15;        // 前衝距離 (px)
const LUNGE_DURATION = 0.25;  // 前衝時長
const HIT_FLASH_COUNT = 2;
const HIT_FLASH_DURATION = 0.16; // 每次閃爍
const DAMAGE_FLOAT_DIST = 25; // 傷害數字浮出距離
const DAMAGE_FLOAT_DURATION = 0.5;
const HP_LERP_SPEED = 0.12;   // HP 條 lerp 速度 (每幀)
const TURN_DURATION = 1.0;    // 每回合時長
const DISSOLVE_DURATION = 0.4; // 碎裂消散時長
const DEATH_GRAY_DURATION = 0.5; // 玩家變灰時長

// 回合內時間軸
const PLAYER_ATK_START = 0.0;
const PLAYER_ATK_END = 0.25;
const ENEMY_HIT_START = 0.15;
const ENEMY_HIT_END = 0.35;
const ENEMY_DMG_FLOAT_START = 0.15;
const PAUSE_TIME = 0.5;
const ENEMY_ATK_START = 0.55;
const ENEMY_ATK_END = 0.80;
const PLAYER_HIT_START = 0.70;
const PLAYER_HIT_END = 0.90;
const PLAYER_DMG_FLOAT_START = 0.70;

// ── 戰鬥狀態物件 ──────────────────────────────────────────

/**
 * 建立新的戰鬥狀態
 * @param {object} playerStats - { hp, atk, def }
 * @param {object} enemy - { name, hp, atk, def, gold, ... }
 * @param {number} tileId - 怪物 tile ID（用於繪製）
 * @param {object} combatResult - CombatEngine.calculate() 的結果
 * @param {object} context - { x, y, floor }
 */
export function createBattleState(playerStats, enemy, tileId, combatResult, context) {
  return {
    // 基本資料
    playerStats: { ...playerStats },
    enemy: { ...enemy },
    tileId,
    context,
    combatResult,

    // 回合追蹤
    currentTurn: 0,
    turnsNeeded: combatResult.turnsNeeded,
    playerHitPerTurn: combatResult.playerHitPerTurn,
    enemyHitPerTurn: combatResult.enemyHitPerTurn,

    // 當前顯示 HP（動畫用）
    playerHpDisplay: playerStats.hp,
    playerHpTarget: playerStats.hp,
    enemyHpDisplay: enemy.hp,
    enemyHpTarget: enemy.hp,
    playerHpMax: playerStats.hp,
    enemyHpMax: enemy.hp,

    // 動畫階段: 'intro' | 'turn' | 'dissolve' | 'victory' | 'death' | 'done'
    phase: 'intro',
    phaseTimer: 0,
    turnTimer: 0,

    // 前衝動畫偏移
    playerOffsetX: 0,
    enemyOffsetX: 0,

    // 閃爍效果
    playerFlashAlpha: 0,  // > 0 時閃紅
    enemyFlashAlpha: 0,   // > 0 時閃白

    // 搖晃效果
    playerShakeX: 0,
    enemyShakeX: 0,

    // 浮出傷害數字
    floatingDamages: [], // { x, y, value, timer, duration, color }

    // 碎裂消散粒子
    dissolveParticles: [],

    // 玩家死亡灰度
    playerGrayProgress: 0,

    // 加速模式（回合多時）
    speedMultiplier: 1,

    // 入場動畫
    introTimer: 0,
    introDuration: 0.4,
  };
}

// ── 戰鬥動畫更新 ──────────────────────────────────────────

/**
 * 更新戰鬥動畫狀態
 * @param {object} battle - battleState
 * @param {number} dt - delta time (秒)
 * @returns {string|null} 事件: 'victory' | 'death' | null
 */
export function updateBattle(battle, dt) {
  const effectiveDt = dt * battle.speedMultiplier;

  // HP 條 lerp
  battle.playerHpDisplay = lerpToward(battle.playerHpDisplay, battle.playerHpTarget, HP_LERP_SPEED);
  battle.enemyHpDisplay = lerpToward(battle.enemyHpDisplay, battle.enemyHpTarget, HP_LERP_SPEED);

  // 更新浮出傷害數字
  for (const fd of battle.floatingDamages) {
    fd.timer += dt; // 不受加速影響，保持可讀性
  }
  battle.floatingDamages = battle.floatingDamages.filter(fd => fd.timer < fd.duration);

  // 衰減閃爍
  battle.playerFlashAlpha = Math.max(0, battle.playerFlashAlpha - dt * 12);
  battle.enemyFlashAlpha = Math.max(0, battle.enemyFlashAlpha - dt * 12);
  battle.playerShakeX *= 0.85;
  battle.enemyShakeX *= 0.85;

  switch (battle.phase) {
    case 'intro':
      return updateIntro(battle, effectiveDt);
    case 'turn':
      return updateTurn(battle, effectiveDt);
    case 'dissolve':
      return updateDissolve(battle, dt);
    case 'death':
      return updateDeath(battle, dt);
    case 'victory':
    case 'done':
      return null;
  }
  return null;
}

function lerpToward(current, target, speed) {
  if (Math.abs(current - target) < 0.5) return target;
  return current + (target - current) * speed;
}

function updateIntro(battle, dt) {
  battle.introTimer += dt;
  if (battle.introTimer >= battle.introDuration) {
    battle.phase = 'turn';
    battle.turnTimer = 0;
    battle.currentTurn = 1;

    // 如果回合數 > 5，中間加速
    if (battle.turnsNeeded > 5) {
      battle.speedMultiplier = 1; // 前兩回合正常
    }
  }
  return null;
}

function updateTurn(battle, dt) {
  battle.turnTimer += dt;
  const t = battle.turnTimer;

  // 回合加速邏輯
  if (battle.turnsNeeded > 5) {
    if (battle.currentTurn > 2 && battle.currentTurn < battle.turnsNeeded) {
      battle.speedMultiplier = 2.5;
    } else {
      battle.speedMultiplier = 1;
    }
  }

  // ── 玩家攻擊動畫 ──
  if (t >= PLAYER_ATK_START && t < PLAYER_ATK_END) {
    const progress = (t - PLAYER_ATK_START) / LUNGE_DURATION;
    battle.playerOffsetX = easeOutBack(Math.min(progress, 1)) * LUNGE_DIST;
    if (progress > 0.7) {
      // 回彈
      battle.playerOffsetX = LUNGE_DIST * (1 - (progress - 0.7) / 0.3);
    }
  } else {
    battle.playerOffsetX *= 0.8;
  }

  // ── 怪物受擊 ──
  if (t >= ENEMY_HIT_START && t < ENEMY_HIT_END) {
    const hitProgress = (t - ENEMY_HIT_START) / (ENEMY_HIT_END - ENEMY_HIT_START);
    // 閃白
    const flashCycle = Math.floor(hitProgress * HIT_FLASH_COUNT * 2);
    battle.enemyFlashAlpha = (flashCycle % 2 === 0) ? 0.8 : 0;
    // 搖晃
    battle.enemyShakeX = Math.sin(hitProgress * Math.PI * 6) * 3;
  }

  // ── 怪物受傷數字 + HP 扣血 ──
  if (t >= ENEMY_DMG_FLOAT_START && !battle._enemyDmgThisTurn) {
    battle._enemyDmgThisTurn = true;
    const dmg = battle.playerHitPerTurn;
    battle.enemyHpTarget = Math.max(0, battle.enemyHpTarget - dmg);
    battle.floatingDamages.push({
      side: 'enemy',
      value: dmg,
      timer: 0,
      duration: DAMAGE_FLOAT_DURATION,
      color: '#e94560',
    });
  }

  // 最後一回合：怪物死亡，不用怪物攻擊
  const isLastTurn = (battle.currentTurn >= battle.turnsNeeded);

  if (!isLastTurn) {
    // ── 怪物攻擊動畫 ──
    if (t >= ENEMY_ATK_START && t < ENEMY_ATK_END) {
      const progress = (t - ENEMY_ATK_START) / LUNGE_DURATION;
      battle.enemyOffsetX = -(easeOutBack(Math.min(progress, 1)) * LUNGE_DIST);
      if (progress > 0.7) {
        battle.enemyOffsetX = -LUNGE_DIST * (1 - (progress - 0.7) / 0.3);
      }
    } else if (t > ENEMY_ATK_END) {
      battle.enemyOffsetX *= 0.8;
    }

    // ── 玩家受擊 ──
    if (t >= PLAYER_HIT_START && t < PLAYER_HIT_END) {
      const hitProgress = (t - PLAYER_HIT_START) / (PLAYER_HIT_END - PLAYER_HIT_START);
      const flashCycle = Math.floor(hitProgress * HIT_FLASH_COUNT * 2);
      battle.playerFlashAlpha = (flashCycle % 2 === 0) ? 0.8 : 0;
      battle.playerShakeX = Math.sin(hitProgress * Math.PI * 6) * 3;
    }

    // ── 玩家受傷數字 + HP 扣血 ──
    if (t >= PLAYER_DMG_FLOAT_START && !battle._playerDmgThisTurn) {
      battle._playerDmgThisTurn = true;
      const dmg = battle.enemyHitPerTurn;
      if (dmg > 0) {
        battle.playerHpTarget = Math.max(0, battle.playerHpTarget - dmg);
        battle.floatingDamages.push({
          side: 'player',
          value: dmg,
          timer: 0,
          duration: DAMAGE_FLOAT_DURATION,
          color: '#e94560',
        });
      } else {
        battle.floatingDamages.push({
          side: 'player',
          value: 0,
          timer: 0,
          duration: DAMAGE_FLOAT_DURATION,
          color: '#808080',
        });
      }
    }
  }

  // ── 回合結束 ──
  const turnEnd = isLastTurn ? PAUSE_TIME : TURN_DURATION;
  if (t >= turnEnd) {
    if (isLastTurn) {
      // 怪物死亡 → 碎裂消散
      battle.phase = 'dissolve';
      battle.phaseTimer = 0;
      initDissolveParticles(battle);
      return null;
    }

    // 下一回合
    battle.currentTurn++;
    battle.turnTimer = 0;
    battle._enemyDmgThisTurn = false;
    battle._playerDmgThisTurn = false;
    battle.playerOffsetX = 0;
    battle.enemyOffsetX = 0;
  }

  return null;
}

function updateDissolve(battle, dt) {
  battle.phaseTimer += dt;
  const progress = battle.phaseTimer / DISSOLVE_DURATION;

  // 更新粒子
  for (const p of battle.dissolveParticles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.alpha = Math.max(0, 1 - progress);
  }

  if (progress >= 1) {
    battle.phase = 'victory';
    battle.phaseTimer = 0;
    return 'victory';
  }
  return null;
}

function updateDeath(battle, dt) {
  battle.phaseTimer += dt;
  battle.playerGrayProgress = Math.min(battle.phaseTimer / DEATH_GRAY_DURATION, 1);

  if (battle.phaseTimer >= DEATH_GRAY_DURATION + 0.3) {
    battle.phase = 'done';
    return 'death';
  }
  return null;
}

/** 初始化碎裂消散粒子（4x4 = 16 塊） */
function initDissolveParticles(battle) {
  const gridSize = 4;
  const pieceSize = SPRITE_DRAW_SIZE / gridSize;
  battle.dissolveParticles = [];

  for (let row = 0; row < gridSize; row++) {
    for (let col = 0; col < gridSize; col++) {
      battle.dissolveParticles.push({
        // 相對於精靈左上角的位置
        srcX: col * pieceSize,
        srcY: row * pieceSize,
        size: pieceSize,
        // 當前偏移
        x: 0,
        y: 0,
        // 速度（向四周擴散）
        vx: (col - 1.5) * 60 + (Math.random() - 0.5) * 30,
        vy: (row - 1.5) * 60 + (Math.random() - 0.5) * 30 - 20,
        alpha: 1,
      });
    }
  }
}

// ── 戰鬥視窗渲染 ──────────────────────────────────────────

/**
 * 渲染戰鬥視窗
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} battle - battleState
 * @param {number} canvasW
 * @param {number} canvasH
 * @param {object} L - layout 常數
 */
export function renderBattle(ctx, battle, canvasW, canvasH, L) {
  // 半透明遮罩
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(0, 0, canvasW, canvasH);

  // 視窗位置
  const boxX = Math.floor((canvasW - BATTLE_W) / 2);
  const boxY = Math.floor((canvasH - BATTLE_H) / 2);

  // 入場動畫（從小變大）
  let scale = 1;
  if (battle.phase === 'intro') {
    scale = easeOutCubic(Math.min(battle.introTimer / battle.introDuration, 1));
  }

  ctx.save();
  if (scale < 1) {
    const cx = boxX + BATTLE_W / 2;
    const cy = boxY + BATTLE_H / 2;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.translate(-cx, -cy);
    ctx.globalAlpha = scale;
  }

  // 面板背景
  const borderColor = battle.phase === 'death' ? L.DANGER_BORDER : L.BORDER;
  ctx.fillStyle = L.PANEL_BG;
  ctx.fillRect(boxX, boxY, BATTLE_W, BATTLE_H);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 2;
  ctx.strokeRect(boxX, boxY, BATTLE_W, BATTLE_H);

  // ── 標題列 ──
  const titleH = 30;
  ctx.fillStyle = '#0d1a30';
  ctx.fillRect(boxX + 1, boxY + 1, BATTLE_W - 2, titleH);

  // 標題文字
  ctx.font = 'bold 14px monospace';
  ctx.fillStyle = L.TEXT_PRIMARY;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`VS ${battle.enemy.name}`, boxX + BATTLE_W / 2, boxY + titleH / 2);

  // 標題分隔線
  ctx.strokeStyle = L.BORDER;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(boxX, boxY + titleH + 0.5);
  ctx.lineTo(boxX + BATTLE_W, boxY + titleH + 0.5);
  ctx.stroke();

  // ── 角色展示區 ──
  const contentY = boxY + titleH + 10;
  const leftCenterX = boxX + 120;   // 左側區域中心
  const rightCenterX = boxX + 360;  // 右側區域中心

  // 中央 VS 文字
  ctx.font = 'bold 20px monospace';
  ctx.fillStyle = L.GOLD_COLOR;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const vsY = contentY + SPRITE_DRAW_SIZE / 2 + 5;
  ctx.globalAlpha = 0.6 + Math.sin(Date.now() / 300) * 0.3;
  ctx.fillText('VS', boxX + BATTLE_W / 2, vsY);
  ctx.globalAlpha = 1;

  // ── 繪製玩家 ──
  const playerSpriteX = leftCenterX - SPRITE_DRAW_SIZE / 2 + battle.playerOffsetX + battle.playerShakeX;
  const playerSpriteY = contentY;
  drawScaledSprite(ctx, 'player', null, playerSpriteX, playerSpriteY, battle.playerFlashAlpha, battle.playerGrayProgress);

  // ── 繪製怪物 ──
  const enemySpriteX = rightCenterX - SPRITE_DRAW_SIZE / 2 + battle.enemyOffsetX + battle.enemyShakeX;
  const enemySpriteY = contentY;

  if (battle.phase === 'dissolve') {
    // 碎裂消散效果
    renderDissolve(ctx, battle, enemySpriteX, enemySpriteY);
  } else if (battle.phase !== 'victory' && battle.phase !== 'done') {
    drawScaledSprite(ctx, 'monster', battle.tileId, enemySpriteX, enemySpriteY, battle.enemyFlashAlpha, 0);
  }

  // ── HP 條與屬性 ──
  const statY = contentY + SPRITE_DRAW_SIZE + 12;
  renderCharStats(ctx, L, leftCenterX, statY, '玩家', battle.playerStats, battle.playerHpDisplay, battle.playerHpMax);
  renderCharStats(ctx, L, rightCenterX, statY, battle.enemy.name, battle.enemy, battle.enemyHpDisplay, battle.enemyHpMax);

  // ── 浮出傷害數字 ──
  for (const fd of battle.floatingDamages) {
    const centerX = fd.side === 'player' ? leftCenterX : rightCenterX;
    const baseY = contentY - 5;
    const progress = fd.timer / fd.duration;
    const floatY = baseY - progress * DAMAGE_FLOAT_DIST;
    const alpha = Math.max(0, 1 - progress * 1.5);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = fd.color;

    if (fd.value === 0) {
      ctx.fillText('MISS', centerX, floatY);
    } else {
      ctx.fillText(`-${fd.value}`, centerX, floatY);
    }
    ctx.restore();
  }

  // ── 底部資訊 ──
  const bottomY = boxY + BATTLE_H - 20;
  ctx.font = '12px monospace';
  ctx.fillStyle = L.TEXT_MUTED;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (battle.phase === 'turn') {
    ctx.fillText(`回合 ${battle.currentTurn} / ${battle.turnsNeeded}`, boxX + BATTLE_W / 2, bottomY);
  } else if (battle.phase === 'victory') {
    ctx.fillStyle = L.TEXT_GAIN;
    ctx.font = 'bold 14px monospace';
    ctx.fillText('戰鬥勝利！', boxX + BATTLE_W / 2, bottomY);
  }

  ctx.restore(); // 對應入場動畫的 save
}

/** 繪製放大 2x 的像素圖（含閃白/閃紅/灰度效果） */
function drawScaledSprite(ctx, type, tileId, x, y, flashAlpha, grayProgress) {
  ctx.save();

  // 使用 offscreen canvas 繪製原始 32x32
  const offscreen = getOffscreenCanvas(0);
  const offCtx = offscreen.getContext('2d');
  offCtx.clearRect(0, 0, 32, 32);

  if (type === 'player') {
    drawPlayer(offCtx, 0, 0, 'right');
  } else {
    drawMonster(offCtx, tileId, 0, 0);
  }

  // 閃白/閃紅：在 offscreen 上用 source-atop 覆蓋顏色
  if (flashAlpha > 0) {
    offCtx.save();
    offCtx.globalAlpha = flashAlpha;
    offCtx.globalCompositeOperation = 'source-atop';
    offCtx.fillStyle = type === 'player' ? '#e94560' : '#ffffff';
    offCtx.fillRect(0, 0, 32, 32);
    offCtx.restore();
  }

  // 灰度處理
  if (grayProgress > 0) {
    const imgData = offCtx.getImageData(0, 0, 32, 32);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      const gray = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
      d[i] = lerp(d[i], gray, grayProgress);
      d[i + 1] = lerp(d[i + 1], gray, grayProgress);
      d[i + 2] = lerp(d[i + 2], gray, grayProgress);
    }
    offCtx.putImageData(imgData, 0, 0);
  }

  // 繪製到主 canvas（放大 2x，像素風格）
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(offscreen, 0, 0, 32, 32, x, y, SPRITE_DRAW_SIZE, SPRITE_DRAW_SIZE);

  ctx.restore();
}

/** 取得或建立 offscreen canvas (32x32)，支援多個 */
const _offscreenCanvases = [];
function getOffscreenCanvas(index) {
  if (!_offscreenCanvases[index]) {
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 32;
    _offscreenCanvases[index] = c;
  }
  return _offscreenCanvases[index];
}

/** 繪製碎裂消散效果 */
function renderDissolve(ctx, battle, baseSpriteX, baseSpriteY) {
  // 先繪製原始精靈到 offscreen
  const offscreen = getOffscreenCanvas(1);
  const offCtx = offscreen.getContext('2d');
  offCtx.clearRect(0, 0, 32, 32);
  drawMonster(offCtx, battle.tileId, 0, 0);

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  for (const p of battle.dissolveParticles) {
    if (p.alpha <= 0) continue;
    ctx.globalAlpha = p.alpha;

    // 從 offscreen 取出對應小塊，放大繪製
    const srcPieceSize = p.size / SPRITE_SCALE; // offscreen 上的尺寸
    const srcX = p.srcX / SPRITE_SCALE;
    const srcY = p.srcY / SPRITE_SCALE;

    const destX = baseSpriteX + p.srcX + p.x;
    const destY = baseSpriteY + p.srcY + p.y;

    ctx.drawImage(offscreen,
      srcX, srcY, srcPieceSize, srcPieceSize,
      destX, destY, p.size, p.size
    );
  }

  ctx.restore();
}

/** 繪製角色屬性欄（HP 條 + ATK/DEF） */
function renderCharStats(ctx, L, centerX, y, name, stats, hpDisplay, hpMax) {
  const barX = centerX - HP_BAR_W / 2;
  let cy = y;

  // HP 標籤
  ctx.font = 'bold 11px monospace';
  ctx.fillStyle = L.TEXT_LABEL;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('HP', barX, cy);

  // HP 數值
  ctx.textAlign = 'right';
  ctx.fillStyle = L.HP_COLOR;
  ctx.fillText(`${Math.ceil(hpDisplay)}/${hpMax}`, barX + HP_BAR_W, cy);
  cy += 14;

  // HP 條外框
  ctx.strokeStyle = L.BORDER;
  ctx.lineWidth = 1;
  ctx.strokeRect(barX, cy, HP_BAR_W, HP_BAR_H);

  // HP 條背景
  ctx.fillStyle = '#0a0a1a';
  ctx.fillRect(barX, cy, HP_BAR_W, HP_BAR_H);

  // HP 條填充
  const ratio = Math.max(0, hpDisplay / hpMax);
  if (ratio > 0) {
    const fillW = Math.max(1, HP_BAR_W * ratio);
    // 漸層
    const grad = ctx.createLinearGradient(barX, cy, barX + fillW, cy);
    grad.addColorStop(0, '#e94560');
    grad.addColorStop(1, '#ff6b6b');
    ctx.fillStyle = grad;
    ctx.fillRect(barX, cy, fillW, HP_BAR_H);
  }

  // HP 低於 30% 閃爍
  if (ratio > 0 && ratio < 0.3) {
    const blink = Math.sin(Date.now() / 150) > 0;
    if (blink) {
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(barX, cy, HP_BAR_W * ratio, HP_BAR_H);
      ctx.globalAlpha = 1;
    }
  }

  cy += HP_BAR_H + 6;

  // ATK / DEF
  ctx.font = '11px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  ctx.fillStyle = L.ATK_COLOR;
  ctx.fillText(`ATK ${stats.atk}`, barX, cy);

  ctx.fillStyle = L.DEF_COLOR;
  ctx.textAlign = 'right';
  ctx.fillText(`DEF ${stats.def}`, barX + HP_BAR_W, cy);
}

// ── Game Over 畫面 ────────────────────────────────────────

/**
 * 建立 Game Over 狀態
 */
export function createGameOverState(floor, enemyName) {
  return {
    timer: 0,
    fadeAlpha: 0,
    panelAlpha: 0,
    selectedIndex: 0,
    floor,
    enemyName,
    // 動畫階段: 'fade' | 'panel' | 'ready'
    phase: 'fade',
    pulseTimer: 0,
  };
}

/**
 * 更新 Game Over 動畫
 */
export function updateGameOver(gameOver, dt) {
  gameOver.timer += dt;
  gameOver.pulseTimer += dt;

  switch (gameOver.phase) {
    case 'fade':
      gameOver.fadeAlpha = Math.min(gameOver.timer / 0.8, 0.9);
      if (gameOver.timer >= 0.8) {
        gameOver.phase = 'panel';
        gameOver.timer = 0;
      }
      break;
    case 'panel':
      gameOver.panelAlpha = Math.min(gameOver.timer / 0.5, 1);
      if (gameOver.timer >= 0.5) {
        gameOver.phase = 'ready';
      }
      break;
    case 'ready':
      break;
  }
}

/**
 * 渲染 Game Over 畫面
 */
export function renderGameOver(ctx, gameOver, canvasW, canvasH, L) {
  // 黑色漸暗遮罩
  ctx.save();
  ctx.globalAlpha = gameOver.fadeAlpha;
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, canvasW, canvasH);
  ctx.restore();

  if (gameOver.phase === 'fade') return;

  // Game Over 面板
  const panelW = 360;
  const panelH = 260;
  const px = Math.floor((canvasW - panelW) / 2);
  const py = Math.floor((canvasH - panelH) / 2);

  ctx.save();
  ctx.globalAlpha = gameOver.panelAlpha;

  // 面板背景
  ctx.fillStyle = L.PANEL_BG;
  ctx.fillRect(px, py, panelW, panelH);
  ctx.strokeStyle = L.DANGER_BORDER;
  ctx.lineWidth = 2;
  ctx.strokeRect(px, py, panelW, panelH);

  let y = py + 35;

  // GAME OVER 大字 (pulse 動畫)
  const pulse = 0.7 + Math.sin(gameOver.pulseTimer * 2.5) * 0.3;
  ctx.globalAlpha = gameOver.panelAlpha * pulse;
  ctx.font = 'bold 28px monospace';
  ctx.fillStyle = L.DANGER_BORDER;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GAME OVER', px + panelW / 2, y);
  ctx.globalAlpha = gameOver.panelAlpha;

  y += 45;

  // 死因描述
  ctx.font = '14px monospace';
  ctx.fillStyle = L.TEXT_SECONDARY;
  ctx.fillText(`你在 ${gameOver.floor}F 被`, px + panelW / 2, y);
  y += 22;
  ctx.fillStyle = L.TEXT_PRIMARY;
  ctx.fillText(`「${gameOver.enemyName}」擊敗`, px + panelW / 2, y);

  y += 35;

  // 分隔線
  ctx.strokeStyle = L.BORDER;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(px + 30, y);
  ctx.lineTo(px + panelW - 30, y);
  ctx.stroke();

  y += 30;

  // 選項
  const options = ['讀取存檔', '回到標題'];
  ctx.font = '16px monospace';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < options.length; i++) {
    const selected = (i === gameOver.selectedIndex);
    ctx.fillStyle = selected ? L.TEXT_PRIMARY : L.TEXT_MUTED;
    ctx.textAlign = 'center';

    const label = selected ? `\u25B8 ${options[i]}` : `  ${options[i]}`;
    ctx.fillText(label, px + panelW / 2, y + i * 35);
  }

  ctx.restore();
}

/**
 * 處理 Game Over 畫面的輸入
 * @returns {string|null} 'load' | 'title' | null
 */
export function handleGameOverInput(gameOver, action) {
  if (gameOver.phase !== 'ready') return null;

  if (action === 'up' || action === 'down') {
    gameOver.selectedIndex = (gameOver.selectedIndex + 1) % 2;
    return null;
  }

  if (action === 'confirm' || action === 'space') {
    return gameOver.selectedIndex === 0 ? 'load' : 'title';
  }

  return null;
}

/**
 * 強制進入死亡階段（由外部呼叫，當玩家 HP <= 0 時）
 */
export function startBattleDeathPhase(battle) {
  battle.phase = 'death';
  battle.phaseTimer = 0;
}

// ── 匯出常數（供外部參考） ────────────────────────────────

export const BATTLE_CONSTANTS = {
  BATTLE_W,
  BATTLE_H,
  SPRITE_SCALE,
  SPRITE_DRAW_SIZE,
  TURN_DURATION,
};

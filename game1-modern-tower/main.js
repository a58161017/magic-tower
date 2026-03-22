/**
 * Game 1: 魔塔 - 都市傳說
 * 遊戲啟動入口
 */
import { createEngine, HUD } from '../engine/index.js';
import { registerCombatFormulas } from './rules/combat-formulas.js';
import { drawPlayer, drawMonster, drawNPC } from './pixel-art.js';
import { drawFloor, drawWall, drawDecoWall, drawFloorDeco, drawDoor, drawStairUp, drawStairDown, drawPotionRed, drawPotionBlue, drawGemRed, drawGemBlue, drawKey, drawIronPipe, drawHolySword, drawStabVest, drawHolyShield } from './scene-tiles.js';

// ── Tile ID 常數 ────────────────────────────────────────
export const TILE = {
  FLOOR: 0,
  WALL: 1,

  // 裝飾牆 2-9（不可通過，外觀因場景而異）
  DECO_SHELF: 2,     // 商品貨架
  DECO_ATM: 3,       // ATM / 冰櫃
  DECO_DESK: 4,      // 辦公桌+電腦
  DECO_COUNTER: 5,   // 銀行櫃台
  DECO_FISHTANK: 6,  // 水族箱
  DECO_CONSOLE: 7,   // 控制台
  DECO_POSTER: 8,    // 告示牌/海報牆
  DECO_BARS: 9,      // 鐵欄/柵欄

  // 門 10-19
  DOOR_YELLOW: 10,
  DOOR_BLUE: 11,
  DOOR_RED: 12,
  DOOR_IRON: 13,

  // 道具 20-29
  POTION_RED: 20,
  POTION_BLUE: 21,
  GEM_RED: 22,
  GEM_BLUE: 23,
  EQUIP_IRON_PIPE: 24,
  EQUIP_HOLY_SWORD: 25,
  EQUIP_STAB_VEST: 26,
  EQUIP_HOLY_SHIELD: 27,

  // 鑰匙 30-39
  KEY_YELLOW: 30,
  KEY_BLUE: 31,
  KEY_RED: 32,

  // 地板裝飾 40-49（可通行）
  FLOOR_LINE: 40,      // 地面標線
  FLOOR_CARPET: 41,    // 地毯
  FLOOR_DRAIN: 42,     // 排水溝蓋
  FLOOR_LED: 43,       // 地面燈條
  FLOOR_CRACKED: 44,   // 破損地板
  FLOOR_STAIN: 45,     // 血跡/汙漬

  // 樓梯 300-301
  STAIR_UP: 300,
  STAIR_DOWN: 301,
};

// ── 遊戲狀態 ────────────────────────────────────────────

let engine = null;
let player = null;
let hud = null;
let monstersData = {};
let shopData = null;
let themesData = {};
let currentTheme = null; // 當前樓層的主題配色
let playerDirection = 'down'; // 玩家朝向（down/up/left/right）
let gameState = 'title'; // 'title' | 'opening' | 'playing' | 'dialog' | 'shop' | 'save' | 'load' | 'pause' | 'encyclopedia' | 'ending' | 'battle' | 'gameover'
let gameStartTime = 0; // 遊戲開始時間（用於結局統計）
let enemiesDefeated = 0; // 擊敗敵人數

// 標題畫面狀態
let titleState = { selectedIndex: 0, hasSave: false, animTimer: 0 };

// 暫停選單狀態
let pauseState = { selectedIndex: 0 };

// 商店狀態
let shopState = null; // { selectedIndex: 0, purchaseCount: 0 }

// 存讀檔狀態
let saveLoadState = null; // { mode: 'save'|'load', selectedSlot: 0, slots: [...], confirmDelete: false }

// 怪物圖鑑狀態
let encyclopediaState = null; // { entries: [...], scrollIndex: 0 }

// 戰鬥視窗狀態
let battleState = null;
/*
  {
    enemy: { name, hp, maxHp, atk, def, color, tileId, gold, isBoss },
    playerHp: number,        // 戰鬥中即時 HP（會被扣減）
    playerMaxHp: number,     // 開戰時 HP
    context: { x, y, floor, tileId },
    phase: 'intro'|'player_attack'|'player_damage_show'|'enemy_attack'|'enemy_damage_show'|'check_hp'|'victory'|'defeat',
    phaseTimer: 0,
    playerHitPerTurn: number,
    enemyHitPerTurn: number,
    turnCount: 0,
    lastDamage: { value, target, floatY, alpha },
    shakeTimer: 0,
    shakeTarget: 'none'|'enemy'|'player',
    speedUp: false,
    hpBarLerp: { playerHp, enemyHp },  // 用於 HP 條平滑動畫
    battleLog: '',
  }
*/

// Game Over 狀態
let gameoverState = null; // { selectedIndex: 0, animTimer: 0 }

// 開場動畫狀態
let openingState = null;
/*
  {
    scenes: [...],           // opening.json 的場景陣列
    currentScene: 0,         // 當前場景索引
    sceneTimer: 0,           // 當前場景經過時間
    totalTimer: 0,           // 總經過時間
    typewriterIndex: 0,      // 打字機目前字元索引
    typewriterTimer: 0,      // 打字機計時器
    fadeAlpha: 0,            // 場景淡入淡出 alpha
    particles: [],           // 粒子陣列
    skipHeld: false,         // 是否正在按住跳過
    skipTimer: 0,            // 跳過計時器（長按跳過）
    finished: false,         // 是否已結束
  }
*/
let openingData = null; // 從 opening.json 載入的資料

// ── 動畫狀態 ────────────────────────────────────────────

/** 玩家平滑移動 */
let smoothMove = {
  active: false,
  fromX: 0, fromY: 0, // 起始格座標
  toX: 0, toY: 0,     // 目標格座標
  progress: 0,         // 0→1
  duration: 0.1,       // 秒
};

// (舊的瞬間戰鬥動畫已移至回合制戰鬥視窗)

/** 道具獲取閃光 */
let itemFlash = {
  active: false,
  timer: 0,
  x: 0, y: 0,
  duration: 0.3,
};

/** 樓層切換淡入淡出 */
let floorTransition = {
  active: false,
  timer: 0,
  phase: 'out',      // 'out' | 'in'
  duration: 0.25,     // 單向時間
  alpha: 0,
};

/** 全局動畫計時器（用於怪物呼吸等） */
let animTime = 0;

// ── 玩家物件 ────────────────────────────────────────────

function createPlayer(config) {
  const stats = config.player.startStats;
  return {
    floor: config.player.startFloor,
    x: config.player.startPos[0],
    y: config.player.startPos[1],
    hp: stats.hp,
    atk: stats.atk,
    def: stats.def,
    gold: stats.gold,
    keys: { ...stats.keys },
    items: [],
  };
}

// ── 自訂 Tile 繪製（色塊 + 形狀）───────────────────────

function drawTileCustom(ctx, tileId, x, y, ts) {
  const pad = 2;
  const inner = ts - pad * 2;

  // 先畫精緻地板底色（使用主題配色）
  drawFloor(ctx, x, y, ts, currentTheme);

  switch (tileId) {
    case TILE.FLOOR:
      // 已由 drawFloor 繪製
      return;

    case TILE.WALL:
      drawWall(ctx, x, y, ts, currentTheme);
      return;

    // ── 裝飾牆：場景特色障礙物 ──
    case TILE.DECO_SHELF:
      drawDecoWall(ctx, x, y, ts, 'shelf', currentTheme);
      return;
    case TILE.DECO_ATM:
      drawDecoWall(ctx, x, y, ts, 'atm', currentTheme);
      return;
    case TILE.DECO_DESK:
      drawDecoWall(ctx, x, y, ts, 'desk', currentTheme);
      return;
    case TILE.DECO_COUNTER:
      drawDecoWall(ctx, x, y, ts, 'counter', currentTheme);
      return;
    case TILE.DECO_FISHTANK:
      drawDecoWall(ctx, x, y, ts, 'fishtank', currentTheme);
      return;
    case TILE.DECO_CONSOLE:
      drawDecoWall(ctx, x, y, ts, 'console', currentTheme);
      return;
    case TILE.DECO_POSTER:
      drawDecoWall(ctx, x, y, ts, 'poster', currentTheme);
      return;
    case TILE.DECO_BARS:
      drawDecoWall(ctx, x, y, ts, 'bars', currentTheme);
      return;

    // ── 地板裝飾（可通行）──
    case TILE.FLOOR_LINE:
    case TILE.FLOOR_CARPET:
    case TILE.FLOOR_DRAIN:
    case TILE.FLOOR_LED:
    case TILE.FLOOR_CRACKED:
    case TILE.FLOOR_STAIN:
      drawFloorDeco(ctx, tileId, x, y, ts, currentTheme);
      return;

    // ── 門：立體門板 ──
    case TILE.DOOR_YELLOW:
      drawDoor(ctx, x, y, ts, 'yellow', currentTheme);
      return;
    case TILE.DOOR_BLUE:
      drawDoor(ctx, x, y, ts, 'blue', currentTheme);
      return;
    case TILE.DOOR_RED:
      drawDoor(ctx, x, y, ts, 'red', currentTheme);
      return;
    case TILE.DOOR_IRON:
      drawDoor(ctx, x, y, ts, 'iron', currentTheme);
      return;

    // ── 道具：精緻瓶子與寶石 ──
    case TILE.POTION_RED:
      drawPotionRed(ctx, x, y, ts);
      return;
    case TILE.POTION_BLUE:
      drawPotionBlue(ctx, x, y, ts);
      return;
    case TILE.GEM_RED:
      drawGemRed(ctx, x, y, ts);
      return;
    case TILE.GEM_BLUE:
      drawGemBlue(ctx, x, y, ts);
      return;

    // ── 裝備道具 ──
    case TILE.EQUIP_IRON_PIPE:
      drawIronPipe(ctx, x, y, ts);
      return;
    case TILE.EQUIP_HOLY_SWORD:
      drawHolySword(ctx, x, y, ts);
      return;
    case TILE.EQUIP_STAB_VEST:
      drawStabVest(ctx, x, y, ts);
      return;
    case TILE.EQUIP_HOLY_SHIELD:
      drawHolyShield(ctx, x, y, ts);
      return;

    // ── 鑰匙：門禁卡 ──
    case TILE.KEY_YELLOW:
      drawKey(ctx, x, y, ts, 'yellow');
      return;
    case TILE.KEY_BLUE:
      drawKey(ctx, x, y, ts, 'blue');
      return;
    case TILE.KEY_RED:
      drawKey(ctx, x, y, ts, 'red');
      return;

    // ── 樓梯：精緻階梯 / 傳送平台 ──
    case TILE.STAIR_UP:
      drawStairUp(ctx, x, y, ts, currentTheme);
      return;
    case TILE.STAIR_DOWN:
      drawStairDown(ctx, x, y, ts, currentTheme);
      return;

    default:
      break;
  }

  // ── 怪物 (100-199)：程式化像素圖 ──
  if (tileId >= 100 && tileId < 200) {
    if (!drawMonster(ctx, tileId, x, y)) {
      // 無專用繪製函數時的備用方塊
      const m = monstersData[String(tileId)];
      ctx.fillStyle = m?.color || '#cc2222';
      ctx.fillRect(x + pad, y + pad, inner, inner);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 8, y + 10, 4, 4);
      ctx.fillRect(x + 20, y + 10, 4, 4);
      ctx.fillStyle = '#000000';
      ctx.fillRect(x + 9, y + 11, 2, 2);
      ctx.fillRect(x + 21, y + 11, 2, 2);
    }
    return;
  }

  // ── NPC (200-299)：程式化像素圖（根據事件 id 決定外觀）──
  if (tileId >= 200 && tileId < 300) {
    let npcId = null;
    if (engine && engine.mapLoader) {
      const L = engine.config.ui.layout;
      const gx = Math.floor((x - L.MAP_X) / ts);
      const gy = Math.floor((y - L.MAP_Y) / ts);
      const floor = engine.mapLoader.currentFloor;
      const event = engine.mapLoader.getEvent(floor, gx, gy);
      if (event && event.id) npcId = event.id;
    }
    if (!drawNPC(ctx, tileId, x, y, npcId)) {
      // 備用紫色方塊
      ctx.fillStyle = '#aa44cc';
      ctx.fillRect(x + pad, y + pad, inner, inner);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 9, y + 10, 3, 3);
      ctx.fillRect(x + 20, y + 10, 3, 3);
      ctx.beginPath();
      ctx.arc(x + ts / 2, y + ts / 2 + 3, 6, 0, Math.PI);
      ctx.stroke();
    }
    return;
  }

  // 未知 tile → 洋紅色
  ctx.fillStyle = '#ff00ff';
  ctx.fillRect(x, y, ts, ts);
}

// ── 玩家移動邏輯 ────────────────────────────────────────

/** 啟動玩家平滑移動動畫 */
function startSmoothMove(fromX, fromY, toX, toY) {
  smoothMove.active = true;
  smoothMove.fromX = fromX;
  smoothMove.fromY = fromY;
  smoothMove.toX = toX;
  smoothMove.toY = toY;
  smoothMove.progress = 0;
}

// (startCombatAnim 已由 startBattle 取代)

/** 啟動道具獲取閃光動畫 */
function startItemFlash(gx, gy) {
  itemFlash.active = true;
  itemFlash.timer = 0;
  itemFlash.x = gx;
  itemFlash.y = gy;
}

/** 啟動樓層切換過場 */
function startFloorTransition() {
  floorTransition.active = true;
  floorTransition.timer = 0;
  floorTransition.phase = 'out';
  floorTransition.alpha = 0;
}

function handleMove(dx, dy) {
  if (gameState !== 'playing') return;
  if (smoothMove.active) return; // 移動動畫中禁止再移動

  // 更新玩家朝向
  if (dy < 0) playerDirection = 'up';
  else if (dy > 0) playerDirection = 'down';
  else if (dx < 0) playerDirection = 'left';
  else if (dx > 0) playerDirection = 'right';

  const nx = player.x + dx;
  const ny = player.y + dy;
  const floor = engine.mapLoader.currentFloor;

  // 邊界檢查
  const floorState = engine.mapLoader.getCurrentFloor();
  if (!floorState) return;
  if (nx < 0 || nx >= floorState.width || ny < 0 || ny >= floorState.height) return;

  const tileId = engine.mapLoader.getTile(floor, nx, ny);

  // 地板或地板裝飾（40-49）：直接移動
  if (tileId === TILE.FLOOR || (tileId >= 40 && tileId <= 49)) {
    startSmoothMove(player.x, player.y, nx, ny);
    player.x = nx;
    player.y = ny;
    engine.eventBus.emit('player_moved', { x: nx, y: ny, floor });
    checkStepTrigger(floor, nx, ny);
    updateMonsterInfo();
    return;
  }

  // 樓梯
  if (tileId === TILE.STAIR_UP || tileId === TILE.STAIR_DOWN) {
    player.x = nx;
    player.y = ny;
    const nextFloor = tileId === TILE.STAIR_UP ? floor + 1 : floor - 1;
    if (engine.mapLoader.hasFloor(nextFloor)) {
      startFloorTransition();
      const nextState = engine.mapLoader.goToFloor(nextFloor);
      // 使用預定義座標（upStair/downStair），退回到掃描 tile
      const targetCoord = tileId === TILE.STAIR_UP ? nextState.downStair : nextState.upStair;
      if (targetCoord) {
        player.x = targetCoord[0];
        player.y = targetCoord[1];
      } else {
        const targetStair = tileId === TILE.STAIR_UP ? TILE.STAIR_DOWN : TILE.STAIR_UP;
        for (let r = 0; r < nextState.height; r++) {
          for (let c = 0; c < nextState.width; c++) {
            if (nextState.tiles[r][c] === targetStair) {
              player.x = c;
              player.y = r;
              break;
            }
          }
        }
      }
      player.floor = nextFloor;
      engine.eventBus.emit('player_moved', { x: player.x, y: player.y, floor: nextFloor });
    }
    updateMonsterInfo();
    return;
  }

  // 鑰匙：撿起
  if (tileId >= 30 && tileId <= 39) {
    const keyType = tileId === TILE.KEY_YELLOW ? 'yellow'
      : tileId === TILE.KEY_BLUE ? 'blue'
      : tileId === TILE.KEY_RED ? 'red' : null;
    if (keyType) {
      player.keys[keyType] = (player.keys[keyType] || 0) + 1;
      engine.mapLoader.setTile(floor, nx, ny, TILE.FLOOR);
      startSmoothMove(player.x, player.y, nx, ny);
      startItemFlash(nx, ny);
      player.x = nx;
      player.y = ny;
      engine.eventBus.emit('item_picked', { type: 'key', key: keyType, x: nx, y: ny });
      engine.eventBus.emit('player_moved', { x: nx, y: ny, floor });
    }
    updateMonsterInfo();
    return;
  }

  // 道具（血瓶、寶石）
  if (tileId >= 20 && tileId <= 29) {
    let picked = false;
    switch (tileId) {
      case TILE.POTION_RED: player.hp += 200; picked = true; break;
      case TILE.POTION_BLUE: player.hp += 500; picked = true; break;
      case TILE.GEM_RED: player.atk += 3; picked = true; break;
      case TILE.GEM_BLUE: player.def += 3; picked = true; break;
      case TILE.EQUIP_IRON_PIPE: player.atk += 10; picked = true; break;
      case TILE.EQUIP_HOLY_SWORD: player.atk += 20; picked = true; break;
      case TILE.EQUIP_STAB_VEST: player.def += 10; picked = true; break;
      case TILE.EQUIP_HOLY_SHIELD: player.def += 20; picked = true; break;
    }
    if (picked) {
      engine.mapLoader.setTile(floor, nx, ny, TILE.FLOOR);
      startSmoothMove(player.x, player.y, nx, ny);
      startItemFlash(nx, ny);
      player.x = nx;
      player.y = ny;
      engine.eventBus.emit('item_picked', { tileId, x: nx, y: ny });
      engine.eventBus.emit('player_moved', { x: nx, y: ny, floor });
    }
    updateMonsterInfo();
    return;
  }

  // 門：消耗鑰匙
  if (tileId >= 10 && tileId <= 19) {
    const keyType = tileId === TILE.DOOR_YELLOW ? 'yellow'
      : tileId === TILE.DOOR_BLUE ? 'blue'
      : tileId === TILE.DOOR_RED ? 'red' : null;

    if (tileId === TILE.DOOR_IRON) return;

    if (keyType && player.keys[keyType] > 0) {
      player.keys[keyType]--;
      engine.mapLoader.setTile(floor, nx, ny, TILE.FLOOR);
      engine.eventBus.emit('door_opened', { doorType: keyType, x: nx, y: ny });
    } else if (keyType) {
      const keyNames = { yellow: '黃色', blue: '藍色', red: '紅色' };
      hud.addMessage(`需要${keyNames[keyType]}門禁卡！`, 'danger');
    }
    updateMonsterInfo();
    return;
  }

  // 怪物 (100-199)：開啟回合制戰鬥視窗
  if (tileId >= 100 && tileId < 200) {
    const enemyData = monstersData[String(tileId)];
    if (!enemyData) return;

    startBattle(enemyData, { x: nx, y: ny, floor, tileId });
    return;
  }

  // NPC (200-299)：觸發互動
  if (tileId >= 200 && tileId < 300) {
    handleNPCInteract(nx, ny, tileId);
    updateMonsterInfo();
    return;
  }

  updateMonsterInfo();
}

// ── NPC 互動 ────────────────────────────────────────────

function handleNPCInteract(nx, ny, tileId) {
  const floor = engine.mapLoader.currentFloor;
  const event = engine.mapLoader.getEvent(floor, nx, ny);

  if (event) {
    // 條件檢查（如需要擊敗 Boss 等）
    if (event.condition && !engine.flags.check(typeof event.condition === 'string' ? { flag: event.condition } : event.condition)) {
      return;
    }

    if (event.type === 'npc') {
      // 優先使用 dialogId（節點式對話）
      if (event.dialogId && engine.dialog.getDialog(event.dialogId)) {
        engine.dialog.start(event.dialogId, () => {
          if (event.once) {
            engine.flags.set(`npc_${event.id}_talked`, true);
            engine.mapLoader.removeEvent(floor, nx, ny);
            engine.mapLoader.setTile(floor, nx, ny, TILE.FLOOR);
          }
          engine.eventBus.emit('npc_dialog_complete', {
            npcId: event.id, floor, x: nx, y: ny,
          });
        });
        return;
      }
      // 退回到 string[] 模式
      if (event.dialog && event.dialog.length > 0) {
        engine.dialog.start(event.dialog, () => {
          if (event.once) {
            engine.flags.set(`npc_${event.id}_talked`, true);
            engine.mapLoader.removeEvent(floor, nx, ny);
            engine.mapLoader.setTile(floor, nx, ny, TILE.FLOOR);
          }
          engine.eventBus.emit('npc_dialog_complete', {
            npcId: event.id, floor, x: nx, y: ny,
          });
        });
        return;
      }
    }

    if (event.type === 'trigger') {
      // 觸發式事件（如 5F 加密文件、10F 傳送門）
      if (event.condition && !engine.flags.check(typeof event.condition === 'string' ? { flag: event.condition } : event.condition)) {
        return;
      }
      if (event.dialogId && engine.dialog.getDialog(event.dialogId)) {
        engine.dialog.start(event.dialogId, () => {
          if (event.once) {
            engine.flags.set(`trigger_${event.id}`, true);
            engine.mapLoader.removeEvent(floor, nx, ny);
          }
        });
        return;
      }
    }

    if (event.type === 'shop') {
      // 商店事件：先播放對話再開商店
      if (event.dialogId && engine.dialog.getDialog(event.dialogId)) {
        engine.dialog.start(event.dialogId, () => {
          // shop_menu node 在 dialog engine 內處理
        });
      } else {
        openShop();
      }
      return;
    }
  }

  // 預設：NPC tile 200 = 商店 NPC（無事件定義時）
  if (tileId === 200 && shopData) {
    openShop();
  }
}

// ── 踩地觸發事件 ────────────────────────────────────────

function checkStepTrigger(floor, x, y) {
  const event = engine.mapLoader.getEvent(floor, x, y);
  if (!event) return;
  if (event.type !== 'trigger') return;

  // 條件檢查
  if (event.condition) {
    const cond = typeof event.condition === 'string' ? { flag: event.condition } : event.condition;
    if (!engine.flags.check(cond)) return;
  }

  if (event.dialogId && engine.dialog.getDialog(event.dialogId)) {
    const dialog = engine.dialog.getDialog(event.dialogId);
    // 對話自身條件
    if (dialog.condition && !engine.flags.check(dialog.condition)) return;
    // triggerOnce 檢查
    if ((event.once || dialog.triggerOnce) && engine.flags.get(`trigger_${event.id}`)) return;

    engine.dialog.start(event.dialogId, () => {
      if (event.once || dialog.triggerOnce) {
        engine.flags.set(`trigger_${event.id}`, true);
        engine.mapLoader.removeEvent(floor, x, y);
      }
    });
  }
}

// ── 擊敗事件檢查 ────────────────────────────────────────

function checkDefeatEvents(tileId) {
  const floorState = engine.mapLoader.getCurrentFloor();
  if (!floorState || !floorState.events) return;

  // 檢查 Boss 擊敗（設定旗標 + 開啟鐵門通往傳送門）
  const monster = monstersData[String(tileId)];
  if (monster && monster.isBoss) {
    engine.flags.set('boss_defeated', true);
    hud.addMessage(`擊敗了 ${monster.name}！`, 'system');
    // 開啟 10F 鐵門（通往結局傳送門）
    const floor10 = engine.mapLoader.currentFloor;
    engine.mapLoader.setTile(floor10, 6, 7, TILE.FLOOR);
    hud.addMessage('某處傳來了門鎖解除的聲音...', 'system');
  }

  for (const [key, event] of Object.entries(floorState.events)) {
    if (event.type === 'dialog' && event.trigger === 'defeat' && event.targetTile === tileId) {
      let remaining = 0;
      for (let r = 0; r < floorState.height; r++) {
        for (let c = 0; c < floorState.width; c++) {
          if (floorState.tiles[r][c] === tileId) remaining++;
        }
      }
      if (remaining === 0) {
        if (event.dialogId && engine.dialog.getDialog(event.dialogId)) {
          engine.dialog.start(event.dialogId);
        } else if (event.dialog) {
          engine.dialog.start(event.dialog);
        }
        delete floorState.events[key];
      }
    }
  }
}

// ── 回合制戰鬥系統 ────────────────────────────────────────

/** 戰鬥 phase 持續時間（秒） */
const BATTLE_TIMING = {
  intro: 0.5,
  player_attack: 0.3,
  player_damage_show: 0.4,
  enemy_attack: 0.3,
  enemy_damage_show: 0.4,
  check_hp: 0.1,
  victory: 0.8,
  defeat: 0.8,
};

function startBattle(enemyData, context) {
  const playerHitPerTurn = player.atk - enemyData.def;
  const enemyHitPerTurn = Math.max(0, enemyData.atk - player.def);
  const turnsNeeded = playerHitPerTurn > 0 ? Math.ceil(enemyData.hp / playerHitPerTurn) : Infinity;

  battleState = {
    enemy: {
      name: enemyData.name,
      hp: enemyData.hp,
      maxHp: enemyData.hp,
      atk: enemyData.atk,
      def: enemyData.def,
      color: enemyData.color || '#cc2222',
      tileId: context.tileId,
      gold: enemyData.gold || 0,
      isBoss: enemyData.isBoss || false,
    },
    playerHp: player.hp,
    playerMaxHp: player.hp,
    context,
    phase: 'intro',
    phaseTimer: 0,
    playerHitPerTurn,
    enemyHitPerTurn,
    turnCount: 0,
    lastDamage: { value: 0, target: 'none', floatY: 0, alpha: 0 },
    shakeTimer: 0,
    shakeTarget: 'none',
    speedUp: false,
    autoSpeed: false,
    turnsNeeded,
    hpBarLerp: { playerHp: player.hp, enemyHp: enemyData.hp },
    battleLog: '戰鬥開始！',
  };
  gameState = 'battle';
}

function updateBattle(dt) {
  if (!battleState) return;

  const bs = battleState;

  // 自動加速：回合數 > 5 時，從第 3 回合起 2.5x，最後一回合恢復
  if (bs.turnsNeeded > 5 && bs.turnCount >= 3) {
    const isLastTurn = bs.enemy.hp > 0 && bs.enemy.hp <= bs.playerHitPerTurn;
    bs.autoSpeed = !isLastTurn;
  }

  const speed = bs.speedUp ? 3.0 : bs.autoSpeed ? 2.5 : 1.0;
  const adt = dt * speed;

  bs.phaseTimer += adt;

  // HP bar lerp
  const lerpSpeed = 8 * speed;
  bs.hpBarLerp.playerHp += (bs.playerHp - bs.hpBarLerp.playerHp) * Math.min(lerpSpeed * dt, 1);
  bs.hpBarLerp.enemyHp += (bs.enemy.hp - bs.hpBarLerp.enemyHp) * Math.min(lerpSpeed * dt, 1);

  // Shake decay
  if (bs.shakeTimer > 0) {
    bs.shakeTimer -= adt;
    if (bs.shakeTimer <= 0) {
      bs.shakeTimer = 0;
      bs.shakeTarget = 'none';
    }
  }

  // Damage number float
  if (bs.lastDamage.alpha > 0) {
    bs.lastDamage.floatY += adt * 40;
    bs.lastDamage.alpha -= adt * 2.5;
    if (bs.lastDamage.alpha < 0) bs.lastDamage.alpha = 0;
  }

  const phaseDuration = BATTLE_TIMING[bs.phase] || 0.3;

  if (bs.phaseTimer >= phaseDuration) {
    bs.phaseTimer = 0;
    advanceBattlePhase();
  }
}

function advanceBattlePhase() {
  const bs = battleState;
  if (!bs) return;

  switch (bs.phase) {
    case 'intro':
      bs.phase = 'player_attack';
      bs.turnCount++;
      bs.battleLog = `第 ${bs.turnCount} 回合：玩家攻擊！`;
      break;

    case 'player_attack': {
      // 造成傷害
      const dmg = Math.max(bs.playerHitPerTurn, 0);
      bs.enemy.hp = Math.max(0, bs.enemy.hp - dmg);
      bs.lastDamage = { value: dmg, target: 'enemy', floatY: 0, alpha: 1 };
      bs.shakeTimer = 0.2;
      bs.shakeTarget = 'enemy';
      if (dmg > 0) {
        bs.battleLog = `玩家造成 ${dmg} 點傷害！`;
      } else {
        bs.battleLog = '攻擊無效！';
      }
      bs.phase = 'player_damage_show';
      break;
    }

    case 'player_damage_show':
      // 敵方 HP 歸零？
      if (bs.enemy.hp <= 0) {
        bs.phase = 'victory';
        bs.battleLog = `擊敗了「${bs.enemy.name}」！`;
        break;
      }
      bs.phase = 'enemy_attack';
      bs.battleLog = `「${bs.enemy.name}」反擊！`;
      break;

    case 'enemy_attack': {
      const dmg = bs.enemyHitPerTurn;
      bs.playerHp = Math.max(0, bs.playerHp - dmg);
      bs.lastDamage = { value: dmg, target: 'player', floatY: 0, alpha: 1 };
      bs.shakeTimer = 0.2;
      bs.shakeTarget = 'player';
      if (dmg > 0) {
        bs.battleLog = `受到 ${dmg} 點傷害！`;
      } else {
        bs.battleLog = '完全防住了攻擊！';
      }
      bs.phase = 'enemy_damage_show';
      break;
    }

    case 'enemy_damage_show':
      bs.phase = 'check_hp';
      break;

    case 'check_hp':
      if (bs.playerHp <= 0) {
        bs.phase = 'defeat';
        bs.battleLog = '你倒下了...';
      } else {
        // 下一回合
        bs.phase = 'player_attack';
        bs.turnCount++;
        bs.battleLog = `第 ${bs.turnCount} 回合：玩家攻擊！`;
      }
      break;

    case 'victory':
      endBattle('victory');
      break;

    case 'defeat':
      endBattle('defeat');
      break;
  }
}

function endBattle(result) {
  const bs = battleState;
  if (!bs) return;

  if (result === 'victory') {
    // 扣玩家 HP（用戰鬥中的即時 HP）
    const totalDamage = bs.playerMaxHp - bs.playerHp;
    player.hp -= totalDamage;
    player.gold += bs.enemy.gold;

    // 清除地圖 tile
    const { x, y, floor, tileId } = bs.context;
    engine.mapLoader.setTile(floor, x, y, TILE.FLOOR);

    // 移動玩家
    startSmoothMove(player.x, player.y, x, y);
    player.x = x;
    player.y = y;

    // 發射事件
    engine.eventBus.emit('combat_resolved', {
      enemy: bs.enemy,
      result: { canFight: true, playerDamage: totalDamage },
      context: bs.context,
      playerHpAfter: player.hp,
      goldGained: bs.enemy.gold,
    });
    engine.eventBus.emit('enemy_defeated', {
      enemy: bs.enemy, tileId, x, y, floor,
    });
    engine.eventBus.emit('player_moved', { x, y, floor });

    battleState = null;
    gameState = 'playing';

    // 擊敗事件（對話觸發等）
    checkDefeatEvents(tileId);
  } else {
    // 敗北 → Game Over
    player.hp = 0;
    battleState = null;
    gameState = 'gameover';
    gameoverState = { selectedIndex: 0, animTimer: 0 };
  }
}

function renderBattle(ctx, canvasW, canvasH) {
  if (!battleState) return;
  const bs = battleState;
  const L = engine.config.ui.layout;

  // 半透明遮罩
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(0, 0, canvasW, canvasH);

  // 視窗尺寸
  const boxW = 480;
  const boxH = 340;
  const boxX = Math.floor((canvasW - boxW) / 2);
  const boxY = Math.floor((canvasH - boxH) / 2);

  // intro 展開動畫
  let openScale = 1;
  if (bs.phase === 'intro') {
    openScale = Math.min(bs.phaseTimer / 0.3, 1);
    openScale = 1 - (1 - openScale) * (1 - openScale); // ease out
  }

  ctx.save();
  if (openScale < 1) {
    const cx = boxX + boxW / 2;
    const cy = boxY + boxH / 2;
    ctx.translate(cx, cy);
    ctx.scale(openScale, openScale);
    ctx.translate(-cx, -cy);
    ctx.globalAlpha = openScale;
  }

  // 背景面板
  ctx.fillStyle = 'rgba(22, 33, 62, 0.97)';
  ctx.fillRect(boxX, boxY, boxW, boxH);
  ctx.strokeStyle = bs.enemy.isBoss ? '#ff6600' : (L.ACCENT_BORDER || '#533483');
  ctx.lineWidth = 2;
  ctx.strokeRect(boxX, boxY, boxW, boxH);

  const pad = 16;
  const halfW = (boxW - pad * 3) / 2;
  const leftX = boxX + pad;
  const rightX = boxX + pad * 2 + halfW;
  let ty = boxY + pad;

  // ── 標題
  ctx.font = 'bold 16px monospace';
  ctx.fillStyle = L.TEXT_PRIMARY || '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('-- 戰鬥 --', boxX + boxW / 2, ty);
  ty += 24;

  // 分隔線
  ctx.strokeStyle = L.BORDER || '#0f3460';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(boxX + pad, ty);
  ctx.lineTo(boxX + boxW - pad, ty);
  ctx.stroke();
  ty += 8;

  // ── 左側：玩家 / 右側：怪物（pixel-art 放大 2x）──
  const playerShakeX = (bs.shakeTarget === 'player' && bs.shakeTimer > 0)
    ? Math.sin(bs.shakeTimer * 60) * 3 : 0;
  const enemyShakeX = (bs.shakeTarget === 'enemy' && bs.shakeTimer > 0)
    ? Math.sin(bs.shakeTimer * 60) * 3 : 0;

  const spriteSize = 64; // 32x32 放大 2x
  const spriteCenterY = ty + 8;

  // 用 offscreen canvas 繪製 32x32 再放大到 64x64（保持像素銳利）
  if (!renderBattle._offscreen) {
    renderBattle._offscreen = document.createElement('canvas');
    renderBattle._offscreen.width = 32;
    renderBattle._offscreen.height = 32;
  }
  const offCanvas = renderBattle._offscreen;
  const offCtx = offCanvas.getContext('2d');

  // 玩家 sprite（2x）
  const playerSpriteX = leftX + (halfW - spriteSize) / 2;
  let playerOffsetX = 0;
  if (bs.phase === 'player_attack') {
    const t = bs.phaseTimer / BATTLE_TIMING.player_attack;
    playerOffsetX = Math.sin(t * Math.PI) * 20;
  }
  ctx.save();
  ctx.translate(playerShakeX + playerOffsetX, 0);
  offCtx.clearRect(0, 0, 32, 32);
  drawPlayer(offCtx, 0, 0, 'right');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(offCanvas, playerSpriteX, spriteCenterY, spriteSize, spriteSize);
  ctx.restore();

  // 怪物 sprite（2x）
  const enemySpriteX = rightX + (halfW - spriteSize) / 2;
  let enemyOffsetX = 0;
  if (bs.phase === 'enemy_attack') {
    const t = bs.phaseTimer / BATTLE_TIMING.enemy_attack;
    enemyOffsetX = -Math.sin(t * Math.PI) * 20;
  }
  ctx.save();
  ctx.translate(enemyShakeX + enemyOffsetX, 0);
  // 勝利消散效果
  if (bs.phase === 'victory') {
    const fade = Math.min(bs.phaseTimer / BATTLE_TIMING.victory, 1);
    ctx.globalAlpha = 1 - fade;
  }
  offCtx.clearRect(0, 0, 32, 32);
  if (!drawMonster(offCtx, bs.enemy.tileId, 0, 0)) {
    // fallback：簡易色塊
    offCtx.fillStyle = bs.enemy.color;
    offCtx.fillRect(4, 4, 24, 24);
    offCtx.fillStyle = '#ffffff';
    offCtx.fillRect(8, 11, 4, 4);
    offCtx.fillRect(20, 11, 4, 4);
    offCtx.fillStyle = '#000000';
    offCtx.fillRect(9, 12, 2, 2);
    offCtx.fillRect(21, 12, 2, 2);
  }
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(offCanvas, enemySpriteX, spriteCenterY, spriteSize, spriteSize);
  ctx.restore();

  ty += spriteSize + 16;

  // ── 名稱
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#00e5ff';
  ctx.fillText('主角', leftX + halfW / 2, ty);
  ctx.fillStyle = bs.enemy.isBoss ? '#ff6600' : (L.TEXT_PRIMARY || '#ffffff');
  ctx.fillText(bs.enemy.name, rightX + halfW / 2, ty);
  ty += 20;

  // ── 屬性
  const statsY = ty;
  const renderStats = (x, w, stats, isPlayer) => {
    let sy = statsY;
    ctx.font = '12px monospace';
    ctx.textAlign = 'left';
    for (const s of stats) {
      ctx.fillStyle = L.TEXT_LABEL || '#a0a0a0';
      ctx.fillText(s.label, x + 4, sy);
      ctx.fillStyle = s.color;
      ctx.textAlign = 'right';
      ctx.fillText(String(Math.ceil(s.value)), x + w - 4, sy);
      ctx.textAlign = 'left';
      sy += 18;
    }
    return sy;
  };

  const playerStats = [
    { label: 'HP', value: bs.hpBarLerp.playerHp, color: L.HP_COLOR },
    { label: 'ATK', value: player.atk, color: L.ATK_COLOR },
    { label: 'DEF', value: player.def, color: L.DEF_COLOR },
  ];
  const enemyStats = [
    { label: 'HP', value: bs.hpBarLerp.enemyHp, color: L.HP_COLOR },
    { label: 'ATK', value: bs.enemy.atk, color: L.ATK_COLOR },
    { label: 'DEF', value: bs.enemy.def, color: L.DEF_COLOR },
  ];

  renderStats(leftX, halfW, playerStats, true);
  const afterStatsY = renderStats(rightX, halfW, enemyStats, false);
  ty = afterStatsY + 4;

  // ── HP 條
  const barW = halfW - 8;
  const barH = 10;

  // 玩家 HP 條
  const pHpRatio = Math.max(bs.hpBarLerp.playerHp / bs.playerMaxHp, 0);
  ctx.fillStyle = '#0a0a1a';
  ctx.fillRect(leftX + 4, ty, barW, barH);
  if (pHpRatio > 0) {
    const hpColor = pHpRatio > 0.5 ? '#53d769' : pHpRatio > 0.25 ? '#ffcc00' : '#e94560';
    ctx.fillStyle = hpColor;
    ctx.fillRect(leftX + 4, ty, Math.max(barW * pHpRatio, 2), barH);
  }

  // 敵方 HP 條
  const eHpRatio = Math.max(bs.hpBarLerp.enemyHp / bs.enemy.maxHp, 0);
  ctx.fillStyle = '#0a0a1a';
  ctx.fillRect(rightX + 4, ty, barW, barH);
  if (eHpRatio > 0) {
    ctx.fillStyle = L.HP_COLOR || '#e94560';
    ctx.fillRect(rightX + 4, ty, Math.max(barW * eHpRatio, 2), barH);
  }
  ty += barH + 12;

  // ── 浮出傷害數字
  if (bs.lastDamage.alpha > 0 && bs.lastDamage.value > 0) {
    const dmgTarget = bs.lastDamage.target;
    const dmgCenterX = dmgTarget === 'enemy'
      ? rightX + halfW / 2
      : leftX + halfW / 2;
    const dmgBaseY = spriteCenterY - 4;
    ctx.save();
    ctx.globalAlpha = Math.max(bs.lastDamage.alpha, 0);
    ctx.font = 'bold 18px monospace';
    ctx.fillStyle = '#ff4444';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`-${bs.lastDamage.value}`, dmgCenterX, dmgBaseY - bs.lastDamage.floatY);
    ctx.restore();
  }

  // 零傷害提示
  if (bs.lastDamage.alpha > 0 && bs.lastDamage.value === 0) {
    const dmgTarget = bs.lastDamage.target;
    const dmgCenterX = dmgTarget === 'enemy'
      ? rightX + halfW / 2
      : leftX + halfW / 2;
    const dmgBaseY = spriteCenterY - 4;
    ctx.save();
    ctx.globalAlpha = Math.max(bs.lastDamage.alpha, 0);
    ctx.font = 'bold 14px monospace';
    ctx.fillStyle = '#888888';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('MISS', dmgCenterX, dmgBaseY - bs.lastDamage.floatY);
    ctx.restore();
  }

  // ── 分隔線
  ctx.strokeStyle = L.BORDER || '#0f3460';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(boxX + pad, ty);
  ctx.lineTo(boxX + boxW - pad, ty);
  ctx.stroke();
  ty += 8;

  // ── 戰鬥訊息
  ctx.font = '13px monospace';
  ctx.fillStyle = L.TEXT_SECONDARY || '#e0e0e0';
  ctx.textAlign = 'left';
  ctx.fillText(`>> ${bs.battleLog}`, boxX + pad + 4, ty);
  ty += 20;

  // 回合數
  ctx.font = '11px monospace';
  ctx.fillStyle = L.TEXT_MUTED || '#808080';
  ctx.fillText(`回合: ${bs.turnCount}`, boxX + pad + 4, ty);

  // 加速提示
  ctx.textAlign = 'right';
  if (bs.speedUp) {
    ctx.fillStyle = '#ffcc00';
    ctx.fillText('[空白鍵] 加速中 >>>',  boxX + boxW - pad - 4, ty);
  } else if (bs.autoSpeed) {
    ctx.fillStyle = '#88aacc';
    ctx.fillText('自動加速 >>',  boxX + boxW - pad - 4, ty);
  } else {
    ctx.fillStyle = L.TEXT_MUTED || '#808080';
    ctx.fillText('[空白鍵] 加速', boxX + boxW - pad - 4, ty);
  }

  ctx.restore(); // restore intro scale
}

function handleBattleInput(action) {
  if (!battleState) return;

  if (action === 'confirm') {
    battleState.speedUp = true;
  }
}

// ── Game Over 系統 ──────────────────────────────────────

function renderGameOver(ctx, canvasW, canvasH) {
  if (!gameoverState) return;
  const L = engine.config.ui.layout;

  gameoverState.animTimer += 1 / 60; // 近似每幀累加

  // 黑色背景
  ctx.fillStyle = '#0a0a0a';
  ctx.fillRect(0, 0, canvasW, canvasH);

  // GAME OVER 文字（呼吸閃爍）
  const blink = 0.7 + Math.sin(gameoverState.animTimer * 3) * 0.3;
  ctx.save();
  ctx.globalAlpha = blink;
  ctx.font = 'bold 48px monospace';
  ctx.fillStyle = '#e94560';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GAME OVER', canvasW / 2, canvasH / 2 - 80);
  ctx.restore();

  // 選項
  const options = ['讀取存檔', '重新開始', '返回標題'];
  const optY = canvasH / 2 + 10;
  const optH = 36;

  for (let i = 0; i < options.length; i++) {
    const selected = i === gameoverState.selectedIndex;
    const y = optY + i * optH;

    if (selected) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(canvasW / 2 - 120, y - 4, 240, optH - 4);
    }

    const prefix = selected ? '> ' : '  ';
    ctx.font = selected ? 'bold 16px monospace' : '16px monospace';
    ctx.fillStyle = selected ? (L.TEXT_PRIMARY || '#ffffff') : (L.TEXT_MUTED || '#808080');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(`${prefix}${options[i]}`, canvasW / 2, y);
  }
}

function handleGameOverInput(action) {
  if (!gameoverState) return;

  if (action === 'move_up') {
    gameoverState.selectedIndex = Math.max(0, gameoverState.selectedIndex - 1);
  }
  if (action === 'move_down') {
    gameoverState.selectedIndex = Math.min(2, gameoverState.selectedIndex + 1);
  }
  if (action === 'confirm') {
    switch (gameoverState.selectedIndex) {
      case 0: // 讀取存檔
        openLoadMenu();
        break;
      case 1: // 重新開始
        restartGame();
        break;
      case 2: // 返回標題
        gameoverState = null;
        gameState = 'title';
        titleState.hasSave = engine.saveSystem.listSlots().some(s => s !== null);
        titleState.selectedIndex = 0;
        break;
    }
  }
}

function restartGame() {
  gameoverState = null;
  startNewGame();
}

// ── 開場動畫系統 ──────────────────────────────────────────

function startOpening() {
  gameState = 'opening';
  const scenes = openingData.scenes;

  // 為每幕文字建立打字機狀態
  const textStates = scenes.map(scene => {
    if (!scene.texts) return [];
    return scene.texts.map(t => ({
      charIndex: 0,
      timer: 0,
      started: false,
    }));
  });

  openingState = {
    scenes,
    currentScene: 0,
    sceneTimer: 0,
    totalTimer: 0,
    textStates,      // 每幕每段文字的打字機狀態
    fadeAlpha: 1,
    particles: [],
    skipHeld: false,
    skipTimer: 0,
    finished: false,
    sfxPlayed: {},    // 追蹤已播放的音效 { "sceneIdx_sfxIdx": true }
  };

  // 播放開場 BGM（如有指定）
  if (openingData.bgm) {
    engine.synth.playBGM(openingData.bgm);
  }

  _initOpeningParticles();
}

function _initOpeningParticles() {
  if (!openingState) return;
  const scene = openingState.scenes[openingState.currentScene];
  if (!scene || !scene.effects) { openingState.particles = []; return; }

  openingState.particles = [];
  for (const eff of scene.effects) {
    if (eff.type === 'particles') {
      const count = eff.count || 20;
      for (let i = 0; i < count; i++) {
        openingState.particles.push(_createOpeningParticle(eff));
      }
    }
  }
}

function _createOpeningParticle(eff) {
  const pType = eff.particleType || 'falling_light';
  const isFalling = pType === 'falling_light';
  return {
    x: Math.random() * 960,
    y: isFalling ? -20 - Math.random() * 100 : 640 + Math.random() * 50,
    vx: (Math.random() - 0.5) * 15,
    vy: isFalling ? 20 + Math.random() * 30 : -(15 + Math.random() * 20),
    size: 1.5 + Math.random() * 2,
    alpha: (eff.opacity || 0.3) * (0.5 + Math.random() * 0.5),
    maxAlpha: eff.opacity || 0.3,
    color: eff.color || '#ffffff',
    life: Math.random() * 3, // 錯開初始生命
    maxLife: 3 + Math.random() * 4,
    isFalling,
  };
}

function updateOpening(dt) {
  if (!openingState || openingState.finished) return;

  const os = openingState;
  os.totalTimer += dt;
  os.sceneTimer += dt;

  const scene = os.scenes[os.currentScene];
  if (!scene) { _finishOpening(); return; }

  const baseDuration = (scene.duration || 3000) / 1000; // ms → s

  // 計算文字全部打完的時間，加上停頓時間（holdTime）
  const HOLD_TIME = 1.8; // 文字打完後停頓秒數
  let textEndTime = 0;
  for (const t of (scene.texts || [])) {
    const tDelay = (t.typewriter?.delay || 0) / 1000;
    const tSpeed = (t.typewriter?.speed || 50) / 1000;
    const tLen = (t.content || '').length;
    textEndTime = Math.max(textEndTime, tDelay + tSpeed * tLen);
  }
  // 有效持續時間 = max(原始 duration, 文字結束 + 停頓 + 淡出)
  const duration = Math.max(baseDuration, textEndTime + HOLD_TIME + 0.5);

  // 計算淡入淡出 alpha
  const fadeInDur = _getEffectDuration(scene, 'fade_in') / 1000 || 0.5;
  const fadeOutDur = _getEffectDuration(scene, 'fade_out') / 1000;
  const fadeInDelay = _getEffectDelay(scene, 'fade_in') / 1000;
  // 淡出起始時間：若有指定用指定值，否則在 duration - 0.5 處自動淡出
  const fadeOutDelay = fadeOutDur > 0
    ? Math.max(_getEffectDelay(scene, 'fade_out') / 1000, duration - fadeOutDur)
    : 0;

  // 預設淡入
  if (os.sceneTimer < fadeInDelay + fadeInDur) {
    const t = Math.max(0, os.sceneTimer - fadeInDelay);
    os.fadeAlpha = Math.min(1, t / fadeInDur);
  } else {
    os.fadeAlpha = 1;
  }
  // 淡出（如果有 fade_out 效果）
  if (fadeOutDur > 0 && os.sceneTimer >= fadeOutDelay) {
    const t = os.sceneTimer - fadeOutDelay;
    os.fadeAlpha = Math.min(os.fadeAlpha, Math.max(0, 1 - t / fadeOutDur));
  }
  // 自動結尾淡出（最後 0.5 秒）
  if (os.sceneTimer > duration - 0.5 && fadeOutDur === 0) {
    os.fadeAlpha = Math.min(os.fadeAlpha, Math.max(0, (duration - os.sceneTimer) / 0.5));
  }

  // 更新打字機文字
  const texts = scene.texts || [];
  const tStates = os.textStates[os.currentScene] || [];
  for (let i = 0; i < texts.length; i++) {
    const t = texts[i];
    const ts = tStates[i];
    if (!ts) continue;

    const delay = (t.typewriter?.delay || 0) / 1000;
    const speed = (t.typewriter?.speed || 50) / 1000; // ms per char → s per char

    if (os.sceneTimer >= delay) {
      ts.started = true;
      ts.timer += dt;
      const content = t.content || '';
      while (ts.timer >= speed && ts.charIndex < content.length) {
        ts.timer -= speed;
        ts.charIndex++;
        // 打字音效
        if (ts.charIndex % 3 === 0) {
          engine.synth._playTone(1200 + Math.random() * 200, 0.015, 'square', 0.04);
        }
      }
    }
  }

  // 觸發音效
  if (scene.sfx) {
    for (let i = 0; i < scene.sfx.length; i++) {
      const sfx = scene.sfx[i];
      const key = `${os.currentScene}_${i}`;
      const sfxDelay = (sfx.delay || 0) / 1000;
      if (!os.sfxPlayed[key] && os.sceneTimer >= sfxDelay) {
        os.sfxPlayed[key] = true;
        _playOpeningSFX(sfx.type);
      }
    }
  }

  // 更新粒子
  for (let i = os.particles.length - 1; i >= 0; i--) {
    const p = os.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life += dt;
    p.alpha = p.maxAlpha * Math.max(0, 1 - p.life / p.maxLife);

    if (p.life >= p.maxLife || p.y < -30 || p.y > 670) {
      // 找到對應的粒子效果配置並重生
      const pEff = (scene.effects || []).find(e => e.type === 'particles');
      if (pEff) {
        os.particles[i] = _createOpeningParticle(pEff);
      } else {
        os.particles.splice(i, 1);
      }
    }
  }

  // 跳過計時（長按）
  if (os.skipHeld) {
    os.skipTimer += dt;
    if (os.skipTimer >= 0.5) {
      _finishOpening();
      return;
    }
  }

  // 場景結束 → 下一幕
  if (os.sceneTimer >= duration) {
    os.currentScene++;
    if (os.currentScene >= os.scenes.length) {
      _finishOpening();
      return;
    }
    os.sceneTimer = 0;
    _initOpeningParticles();
  }
}

function _getEffectDuration(scene, type) {
  if (!scene.effects) return 0;
  const eff = scene.effects.find(e => e.type === type);
  return eff ? (eff.duration || 0) : 0;
}

function _getEffectDelay(scene, type) {
  if (!scene.effects) return 0;
  const eff = scene.effects.find(e => e.type === type);
  return eff ? (eff.delay || 0) : 0;
}

function _playOpeningSFX(type) {
  switch (type) {
    case 'glitch_buzz':
      engine.synth._playTone(80, 0.12, 'sawtooth', 0.15);
      engine.synth._playNoise(0.1, 0.12);
      break;
    case 'door_chime':
      engine.synth._playTone(1047, 0.15, 'triangle', 0.12);
      engine.synth._playTone(1319, 0.15, 'triangle', 0.12, 0.12);
      engine.synth._playTone(1568, 0.2, 'triangle', 0.10, 0.24);
      break;
    case 'title_reveal':
      engine.synth._playTone(440, 0.1, 'square', 0.12);
      engine.synth._playTone(660, 0.1, 'square', 0.12, 0.08);
      engine.synth._playTone(880, 0.2, 'triangle', 0.10, 0.16);
      break;
  }
}

function renderOpening(ctx, canvasW, canvasH) {
  if (!openingState) return;

  const os = openingState;
  const scene = os.scenes[os.currentScene];
  if (!scene) return;

  // 背景
  ctx.fillStyle = scene.background || '#000000';
  ctx.fillRect(0, 0, canvasW, canvasH);

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, os.fadeAlpha));

  // ── 鏡頭平移效果 ──
  const panEff = (scene.effects || []).find(e => e.type === 'pan');
  if (panEff) {
    const panDur = (panEff.duration || 3000) / 1000;
    const panProgress = Math.min(1, os.sceneTimer / panDur);
    const dist = panEff.distance || 0;
    if (panEff.direction === 'up') {
      ctx.translate(0, -dist * panProgress);
    } else if (panEff.direction === 'down') {
      ctx.translate(0, dist * panProgress);
    }
  }

  // ── 大樓剪影 ──
  const buildEff = (scene.effects || []).find(e => e.type === 'building_silhouette');
  if (buildEff) {
    _renderBuildingSilhouette(ctx, canvasW, canvasH, os, buildEff);
  }

  // ── Glitch 效果 ──
  const glitchEffects = (scene.effects || []).filter(e => e.type === 'glitch');
  for (const ge of glitchEffects) {
    const gDelay = (ge.delay || 0) / 1000;
    const gDur = (ge.duration || 300) / 1000;
    if (os.sceneTimer >= gDelay && os.sceneTimer <= gDelay + gDur) {
      _renderGlitch(ctx, canvasW, canvasH, ge.intensity || 0.5);
    }
  }

  // ── 角色滑入 ──
  const charEff = (scene.effects || []).find(e => e.type === 'character_slide');
  if (charEff) {
    _renderCharacterSlide(ctx, canvasW, canvasH, os, charEff);
  }

  // ── 粒子 ──
  for (const p of os.particles) {
    ctx.save();
    ctx.globalAlpha = p.alpha * os.fadeAlpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ── 文字繪製（逐段打字機）──
  const texts = scene.texts || [];
  const tStates = os.textStates[os.currentScene] || [];
  for (let i = 0; i < texts.length; i++) {
    const t = texts[i];
    const ts = tStates[i];
    if (!ts || ts.charIndex === 0) continue;

    const content = t.content || '';
    const visibleText = content.substring(0, ts.charIndex);
    const fontSize = t.fontSize || 16;
    const px = t.position?.x || canvasW / 2;
    const py = t.position?.y || 300;

    ctx.save();
    ctx.globalAlpha = os.fadeAlpha;

    // 發光效果
    if (t.glow) {
      ctx.shadowColor = t.glow.color || '#533483';
      ctx.shadowBlur = t.glow.blur || 20;
    }

    // 閃爍效果（glitch_text）
    if (t.flash) {
      const fDelay = (t.flash.delay || 0) / 1000;
      const fOn = (t.flash.on || 150) / 1000;
      const fOff = (t.flash.off || 100) / 1000;
      const fCycles = t.flash.cycles || 3;
      const flashTime = os.sceneTimer - fDelay;
      if (flashTime >= 0) {
        const period = fOn + fOff;
        const cyclePos = flashTime % period;
        const currentCycle = Math.floor(flashTime / period);
        if (currentCycle >= fCycles || cyclePos < fOn) {
          // 顯示
        } else {
          ctx.restore();
          continue; // 隱藏
        }
      } else {
        ctx.restore();
        continue; // 還沒開始
      }
    }

    const fontWeight = t.style === 'game_title' ? 'bold' : 'normal';
    ctx.font = `${fontWeight} ${fontSize}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = t.color || '#ffffff';
    ctx.fillText(visibleText, px, py);

    // 打字機游標
    if (ts.charIndex < content.length && ts.started) {
      const cursorBlink = Math.sin(os.totalTimer * 6) > 0;
      if (cursorBlink) {
        const metrics = ctx.measureText(visibleText);
        ctx.fillRect(px + metrics.width / 2 + 3, py, 2, fontSize);
      }
    }

    ctx.restore();
  }

  ctx.restore();

  // ── 跳過提示 ──
  ctx.save();
  ctx.globalAlpha = 0.35 + Math.sin(os.totalTimer * 3) * 0.15;
  ctx.font = '12px monospace';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#606060';
  ctx.fillText('按住 [空白鍵] 跳過', canvasW - 20, canvasH - 20);
  ctx.restore();

  // 跳過進度條
  if (os.skipHeld && os.skipTimer > 0) {
    const barW = 120;
    const barH = 4;
    const barX = canvasW - 20 - barW;
    const barY = canvasH - 12;
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(barX, barY, barW * Math.min(os.skipTimer / 0.5, 1), barH);
  }
}

// ── 開場特效：大樓剪影 ──

function _renderBuildingSilhouette(ctx, canvasW, canvasH, os, eff) {
  const t = os.sceneTimer;

  // 天空漸層
  const skyGrad = ctx.createLinearGradient(0, 0, 0, canvasH);
  skyGrad.addColorStop(0, '#0a0015');
  skyGrad.addColorStop(0.6, '#1a0030');
  skyGrad.addColorStop(1, '#0a0a2e');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, canvasW, canvasH);

  // 遠處小建築
  ctx.fillStyle = '#0f0f1f';
  const bgBuildings = [
    { x: 50, w: 60, h: 180 }, { x: 140, w: 45, h: 140 },
    { x: 600, w: 70, h: 160 }, { x: 720, w: 50, h: 200 }, { x: 830, w: 55, h: 150 },
  ];
  for (const b of bgBuildings) {
    ctx.fillRect(b.x, canvasH - b.h, b.w, b.h);
  }

  // 主建築
  const bx = (eff.x || 380) - (eff.width || 200) / 2;
  const bw = eff.width || 200;
  const bh = eff.height || 450;
  const by = canvasH - bh;
  const bColor = eff.color || '#1a1a2e';

  ctx.fillStyle = bColor;
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = '#2a2a4a';
  ctx.lineWidth = 2;
  ctx.strokeRect(bx, by, bw, bh);

  // 窗戶逐格亮起
  const totalWindows = eff.totalWindows || 30;
  const windowCols = 4;
  const windowRows = Math.ceil(totalWindows / windowCols);
  const winW = Math.floor(bw * 0.12);
  const winH = Math.floor(winW * 0.7);
  const winGapX = (bw - winW * windowCols) / (windowCols + 1);
  const winGapY = (bh - 30 - winH * windowRows) / (windowRows + 1);
  const litInterval = (eff.litInterval || 300) / 1000;
  const isBottomUp = eff.windowLitSequence === 'bottom_to_top';
  const wColor = eff.windowColor || '#ffcc44';

  for (let row = 0; row < windowRows; row++) {
    for (let col = 0; col < windowCols; col++) {
      const wx = bx + winGapX + col * (winW + winGapX);
      const displayRow = isBottomUp ? (windowRows - 1 - row) : row;
      const wy = by + 20 + winGapY + displayRow * (winH + winGapY);
      const idx = row * windowCols + col;
      const lightDelay = idx * (litInterval / windowCols);
      const lightProgress = Math.max(0, Math.min(1, (t - lightDelay) / 0.3));

      if (lightProgress > 0) {
        const flicker = 0.6 + 0.4 * Math.sin(os.totalTimer * 2 + idx * 0.7);
        ctx.globalAlpha = lightProgress * flicker * os.fadeAlpha;
        ctx.fillStyle = wColor;
      } else {
        ctx.globalAlpha = os.fadeAlpha;
        ctx.fillStyle = 'rgba(30,30,50,0.4)';
      }
      ctx.fillRect(wx, wy, winW, winH);
    }
  }
  ctx.globalAlpha = os.fadeAlpha;

  // 大樓入口
  const doorW = 40;
  const doorH = 40;
  ctx.fillStyle = '#1a1a35';
  ctx.fillRect(bx + bw / 2 - doorW / 2, canvasH - doorH, doorW, doorH);
  const doorGlow = 0.3 + 0.2 * Math.sin(os.totalTimer * 4);
  ctx.fillStyle = `rgba(0,229,255,${doorGlow})`;
  ctx.fillRect(bx + bw / 2 - doorW / 2 + 2, canvasH - doorH + 2, doorW - 4, doorH - 4);
}

// ── 開場特效：Glitch 故障 ──

function _renderGlitch(ctx, canvasW, canvasH, intensity) {
  // 隨機行偏移
  const sliceCount = 5 + Math.floor(intensity * 10);
  for (let i = 0; i < sliceCount; i++) {
    const y = Math.random() * canvasH;
    const h = 2 + Math.random() * 8;
    if (Math.random() < intensity * 0.4) {
      ctx.fillStyle = `rgba(255,0,${Math.floor(Math.random() * 100)},${0.1 + Math.random() * 0.2})`;
      ctx.fillRect((Math.random() - 0.5) * 40 * intensity, y, canvasW, h);
    }
  }

  // 色彩偏移
  if (Math.random() < intensity * 0.6) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.07 * intensity;
    ctx.fillStyle = '#ff0000';
    ctx.fillRect(-4 * intensity, 0, canvasW, canvasH);
    ctx.fillStyle = '#00ffff';
    ctx.fillRect(4 * intensity, 0, canvasW, canvasH);
    ctx.restore();
  }

  // 白閃
  if (Math.random() < 0.08 * intensity) {
    ctx.fillStyle = `rgba(255,255,255,${0.04 + Math.random() * 0.08})`;
    ctx.fillRect(0, 0, canvasW, canvasH);
  }

  // 掃描線
  ctx.fillStyle = 'rgba(0,0,0,0.04)';
  for (let y = 0; y < canvasH; y += 3) {
    ctx.fillRect(0, y, canvasW, 1);
  }
}

// ── 開場特效：角色滑入 ──

function _renderCharacterSlide(ctx, canvasW, canvasH, os, eff) {
  const delay = (eff.delay || 0) / 1000;
  const dur = (eff.duration || 1000) / 1000;
  const elapsed = os.sceneTimer - delay;
  if (elapsed < 0) return;

  const progress = Math.min(1, elapsed / dur);
  const eased = 1 - Math.pow(1 - progress, 3); // ease-out

  const toX = eff.to?.x || canvasW / 2;
  const toY = eff.to?.y || canvasH / 2;

  let startX, startY;
  switch (eff.from) {
    case 'left':   startX = -80; startY = toY; break;
    case 'right':  startX = canvasW + 80; startY = toY; break;
    case 'top':    startX = toX; startY = -80; break;
    case 'bottom': startX = toX; startY = canvasH + 80; break;
    default:       startX = -80; startY = toY; break;
  }

  const px = startX + (toX - 32 - startX) * eased;
  const py = startY + (toY - 32 - startY) * eased;

  // Offscreen 2x pixel art
  if (!_renderCharacterSlide._off) {
    _renderCharacterSlide._off = document.createElement('canvas');
    _renderCharacterSlide._off.width = 32;
    _renderCharacterSlide._off.height = 32;
  }
  const off = _renderCharacterSlide._off;
  const oc = off.getContext('2d');
  oc.clearRect(0, 0, 32, 32);
  const dir = eff.from === 'right' ? 'left' : 'right';
  drawPlayer(oc, 0, 0, dir);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(off, px, py, 64, 64);
  ctx.restore();
}

function _finishOpening() {
  if (openingState) {
    openingState.finished = true;
  }
  enterGameFromOpening();
}

function handleOpeningInput(action) {
  if (!openingState || openingState.finished) return;
  if (action === 'confirm') {
    openingState.skipHeld = true;
  }
}

function handleOpeningKeyUp(action) {
  if (!openingState) return;
  if (action === 'confirm') {
    if (openingState.skipTimer < 0.25) {
      // 短按：快進到下一幕
      _advanceOpeningScene();
    }
    openingState.skipHeld = false;
    openingState.skipTimer = 0;
  }
}

function _advanceOpeningScene() {
  if (!openingState) return;
  const os = openingState;
  os.currentScene++;
  if (os.currentScene >= os.scenes.length) {
    _finishOpening();
    return;
  }
  os.sceneTimer = 0;
  _initOpeningParticles();
}

// ── 商店系統 ────────────────────────────────────────────

function openShop() {
  if (!shopData) return;
  gameState = 'shop';
  shopState = { selectedIndex: 0, purchaseCount: 0 };
}

function closeShop() {
  shopState = null;
  gameState = 'playing';
}

function getShopPrice() {
  if (!shopData) return Infinity;
  return shopData.basePrice + shopState.purchaseCount * shopData.priceIncrement;
}

function shopBuy() {
  if (!shopState || !shopData) return;
  const price = getShopPrice();
  if (player.gold < price) {
    hud.addMessage('金幣不足！', 'danger');
    return;
  }
  const option = shopData.options[shopState.selectedIndex];
  player.gold -= price;
  shopState.purchaseCount++;

  if (option.effect.hp) player.hp += option.effect.hp;
  if (option.effect.atk) player.atk += option.effect.atk;
  if (option.effect.def) player.def += option.effect.def;

  hud.addMessage(`購買 ${option.name}（${price}G）`, 'gain');
  engine.eventBus.emit('shop_purchase', { option, price });
}

function renderShop(ctx, canvasW, canvasH) {
  if (!shopState || !shopData) return;

  const L = engine.config.ui.layout;
  const boxW = 360;
  const boxH = 300;
  const boxX = Math.floor((canvasW - boxW) / 2);
  const boxY = Math.floor((canvasH - boxH) / 2);
  const pad = 20;

  // 半透明遮罩
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fillRect(0, 0, canvasW, canvasH);

  // 商店面板背景
  ctx.fillStyle = L.PANEL_BG;
  ctx.fillRect(boxX, boxY, boxW, boxH);
  ctx.strokeStyle = L.GOLD_COLOR;
  ctx.lineWidth = 2;
  ctx.strokeRect(boxX, boxY, boxW, boxH);

  let y = boxY + pad;
  const x = boxX + pad;
  const rightX = boxX + boxW - pad;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  // 標題
  ctx.font = 'bold 16px monospace';
  ctx.fillStyle = L.GOLD_COLOR;
  ctx.fillText(shopData.name, x, y);
  y += 28;

  // 價格與持有金幣
  const price = getShopPrice();
  const canAfford = player.gold >= price;

  ctx.font = '13px monospace';
  ctx.fillStyle = L.TEXT_LABEL;
  ctx.fillText('價格:', x, y);
  ctx.fillStyle = canAfford ? L.GOLD_COLOR : L.TEXT_DAMAGE;
  ctx.fillText(`${price} G`, x + 48, y);

  ctx.fillStyle = L.TEXT_LABEL;
  ctx.textAlign = 'right';
  ctx.fillText(`持有 ${player.gold} G`, rightX, y);
  ctx.textAlign = 'left';
  y += 24;

  // 分隔線
  ctx.strokeStyle = L.BORDER;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, y + 0.5);
  ctx.lineTo(rightX, y + 0.5);
  ctx.stroke();
  y += 12;

  // 商品選項
  const effectColors = {
    hp: L.HP_COLOR,
    atk: L.ATK_COLOR,
    def: L.DEF_COLOR,
  };

  for (let i = 0; i < shopData.options.length; i++) {
    const opt = shopData.options[i];
    const selected = i === shopState.selectedIndex;

    // 選中項背景高亮
    if (selected) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.fillRect(x - 4, y - 2, boxW - pad * 2 + 8, 40);
    }

    // 選擇指示
    const prefix = selected ? '> ' : '  ';
    ctx.font = selected ? 'bold 14px monospace' : '14px monospace';
    ctx.fillStyle = selected ? L.TEXT_PRIMARY : L.TEXT_MUTED;
    ctx.fillText(`${prefix}${opt.name}`, x, y);

    // 效果值（右對齊，用對應屬性色）
    const effectKey = Object.keys(opt.effect)[0];
    const effectVal = opt.effect[effectKey];
    const effectColor = effectColors[effectKey] || L.TEXT_SECONDARY;
    ctx.font = selected ? 'bold 13px monospace' : '13px monospace';
    ctx.fillStyle = selected ? effectColor : L.TEXT_MUTED;
    ctx.textAlign = 'right';
    ctx.fillText(`+${effectVal} ${effectKey.toUpperCase()}`, rightX, y);
    ctx.textAlign = 'left';

    // 描述
    ctx.font = '11px monospace';
    ctx.fillStyle = selected ? L.TEXT_LABEL : '#555555';
    ctx.fillText(`  ${opt.description}`, x + 16, y + 18);

    y += 44;
  }

  // 金幣不足提示
  if (!canAfford) {
    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = L.TEXT_DAMAGE;
    ctx.textAlign = 'center';
    ctx.fillText('金幣不足！', boxX + boxW / 2, y + 4);
    ctx.textAlign = 'left';
  }

  // 底部操作提示
  y = boxY + boxH - 28;
  ctx.font = '11px monospace';
  ctx.fillStyle = L.TEXT_MUTED;
  ctx.fillText('[上下] 選擇  [空白] 購買  [ESC] 離開', x, y);
}

// ── 存讀檔系統 ────────────────────────────────────────────

function openSaveMenu(returnState) {
  if (gameState !== 'playing' && gameState !== 'pause') return;
  const from = returnState || gameState;
  gameState = 'save';
  saveLoadState = {
    mode: 'save',
    selectedSlot: 0,
    slots: engine.saveSystem.listSlots(),
    confirmDelete: false,
    returnState: from,
  };
}

function openLoadMenu(returnState) {
  if (gameState !== 'playing' && gameState !== 'pause' && gameState !== 'title' && gameState !== 'gameover') return;
  const from = returnState || gameState;
  gameState = 'load';
  saveLoadState = {
    mode: 'load',
    selectedSlot: 0,
    slots: engine.saveSystem.listSlots(),
    confirmDelete: false,
    returnState: from,
  };
}

function closeSaveLoad() {
  const returnTo = saveLoadState?.returnState || 'playing';
  saveLoadState = null;
  gameState = returnTo;
  // 如果回到 gameover，確保 gameoverState 存在
  if (returnTo === 'gameover' && !gameoverState) {
    gameoverState = { selectedIndex: 0, animTimer: 0 };
  }
}

function refreshSlots() {
  if (saveLoadState) {
    saveLoadState.slots = engine.saveSystem.listSlots();
  }
}

function getGameSaveData() {
  return {
    player: {
      floor: player.floor,
      x: player.x,
      y: player.y,
      hp: player.hp,
      atk: player.atk,
      def: player.def,
      gold: player.gold,
      keys: { ...player.keys },
      items: [...player.items],
    },
    map: engine.mapLoader.serialize(),
    flags: engine.flags.serialize(),
  };
}

function loadGameData(data) {
  if (!data || !data.player || !data.map) {
    hud.addMessage('存檔資料損壞，無法讀取', 'danger');
    return false;
  }

  player.floor = data.player.floor;
  player.x = data.player.x;
  player.y = data.player.y;
  player.hp = data.player.hp;
  player.atk = data.player.atk;
  player.def = data.player.def;
  player.gold = data.player.gold;
  player.keys = { ...data.player.keys };
  player.items = data.player.items ? [...data.player.items] : [];

  // 必須先恢復旗標，再切換樓層（否則樓層進入事件會因旗標未恢復而重複觸發）
  if (data.flags) engine.flags.deserialize(data.flags);

  engine.mapLoader.deserialize(data.map);
  engine.mapLoader.goToFloor(player.floor);

  return true;
}

function executeSave(slot) {
  const data = getGameSaveData();
  engine.saveSystem.save(slot + 1, data);
  refreshSlots();
  hud.addMessage(`存檔至第 ${slot + 1} 槽`, 'system');
}

function executeLoad(slot) {
  const data = engine.saveSystem.load(slot + 1);
  if (!data) return;
  if (!loadGameData(data)) return;
  saveLoadState = null;
  gameState = 'playing'; // 讀檔後永遠進入遊戲（不管從哪裡開啟的）
  gameStartTime = Date.now();
  hud.addMessage(`讀取第 ${slot + 1} 槽存檔`, 'system');
  playSceneBGM();
}

function executeDelete(slot) {
  engine.saveSystem.delete(slot + 1);
  refreshSlots();
  saveLoadState.confirmDelete = false;
  hud.addMessage(`已刪除第 ${slot + 1} 槽存檔`, 'danger');
}

function handleSaveLoadInput(action) {
  if (!saveLoadState) return;

  // 確認覆蓋或刪除
  if (saveLoadState.confirmOverwrite || saveLoadState.confirmDelete) {
    if (action === 'confirm') {
      if (saveLoadState.confirmOverwrite) {
        saveLoadState.confirmOverwrite = false;
        executeSave(saveLoadState.selectedSlot);
      } else {
        executeDelete(saveLoadState.selectedSlot);
      }
    } else {
      saveLoadState.confirmOverwrite = false;
      saveLoadState.confirmDelete = false;
    }
    return;
  }

  switch (action) {
    case 'move_up':
      saveLoadState.selectedSlot = Math.max(0, saveLoadState.selectedSlot - 1);
      break;
    case 'move_down':
      saveLoadState.selectedSlot = Math.min(2, saveLoadState.selectedSlot + 1);
      break;
    case 'confirm':
      if (saveLoadState.mode === 'save') {
        if (saveLoadState.slots[saveLoadState.selectedSlot]) {
          saveLoadState.confirmOverwrite = true;
        } else {
          executeSave(saveLoadState.selectedSlot);
        }
      } else {
        if (saveLoadState.slots[saveLoadState.selectedSlot]) {
          executeLoad(saveLoadState.selectedSlot);
        }
      }
      break;
    case 'cancel':
      closeSaveLoad();
      break;
    case 'delete':
      if (saveLoadState.slots[saveLoadState.selectedSlot]) {
        saveLoadState.confirmDelete = true;
      }
      break;
  }
}

function renderSaveLoad(ctx, canvasW, canvasH) {
  if (!saveLoadState) return;

  const L = engine.config.ui.layout;
  const boxW = 420;
  const boxH = 320;
  const boxX = Math.floor((canvasW - boxW) / 2);
  const boxY = Math.floor((canvasH - boxH) / 2);
  const pad = 24;

  // 半透明遮罩
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(0, 0, canvasW, canvasH);

  // 面板背景
  ctx.fillStyle = L.PANEL_BG;
  ctx.fillRect(boxX, boxY, boxW, boxH);
  const borderColor = saveLoadState.mode === 'save' ? L.TEXT_GAIN : L.ACCENT_BORDER;
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 2;
  ctx.strokeRect(boxX, boxY, boxW, boxH);

  let y = boxY + pad;
  const x = boxX + pad;
  const rightX = boxX + boxW - pad;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  // 標題
  ctx.font = 'bold 18px monospace';
  ctx.fillStyle = borderColor;
  const title = saveLoadState.mode === 'save' ? '存檔' : '讀檔';
  ctx.fillText(title, x, y);
  y += 36;

  // 3 個存檔槽
  for (let i = 0; i < 3; i++) {
    const slotData = saveLoadState.slots[i];
    const selected = i === saveLoadState.selectedSlot;
    const slotH = 60;

    // 選中高亮
    if (selected) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.fillRect(x - 8, y - 4, boxW - pad * 2 + 16, slotH);
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 1;
      ctx.strokeRect(x - 8, y - 4, boxW - pad * 2 + 16, slotH);
    }

    // 槽位編號
    const prefix = selected ? '> ' : '  ';
    ctx.font = selected ? 'bold 14px monospace' : '14px monospace';
    ctx.fillStyle = selected ? L.TEXT_PRIMARY : L.TEXT_MUTED;
    ctx.fillText(`${prefix}槽位 ${i + 1}`, x, y);

    if (slotData) {
      ctx.font = '12px monospace';

      // 樓層
      ctx.fillStyle = selected ? L.TEXT_SECONDARY : L.TEXT_MUTED;
      ctx.fillText(`${slotData.floor}F`, x + 20, y + 22);

      // HP / ATK / DEF
      ctx.fillStyle = selected ? L.HP_COLOR : L.TEXT_MUTED;
      ctx.fillText(`HP ${slotData.hp}`, x + 60, y + 22);
      ctx.fillStyle = selected ? L.ATK_COLOR : L.TEXT_MUTED;
      ctx.fillText(`ATK ${slotData.atk || '?'}`, x + 150, y + 22);
      ctx.fillStyle = selected ? L.DEF_COLOR : L.TEXT_MUTED;
      ctx.fillText(`DEF ${slotData.def || '?'}`, x + 230, y + 22);

      // 時間戳
      ctx.textAlign = 'right';
      ctx.fillStyle = selected ? L.TEXT_LABEL : '#555555';
      const ts = new Date(slotData.timestamp);
      const dateStr = `${ts.getMonth() + 1}/${ts.getDate()} ${String(ts.getHours()).padStart(2, '0')}:${String(ts.getMinutes()).padStart(2, '0')}`;
      ctx.fillText(dateStr, rightX, y + 22);
      ctx.textAlign = 'left';
    } else {
      ctx.font = '12px monospace';
      const dimmed = saveLoadState.mode === 'load';
      ctx.fillStyle = dimmed ? '#333333' : '#444444';
      ctx.fillText('  --- 空白 ---', x + 20, y + 22);
    }

    y += slotH + 4;
  }

  // 覆蓋確認 / 刪除確認
  if (saveLoadState.confirmOverwrite) {
    ctx.font = 'bold 13px monospace';
    ctx.fillStyle = L.TEXT_SYSTEM;
    ctx.textAlign = 'center';
    ctx.fillText('覆蓋存檔？[空白] 確認  [其他] 取消', boxX + boxW / 2, y + 8);
    ctx.textAlign = 'left';
  } else if (saveLoadState.confirmDelete) {
    ctx.font = 'bold 13px monospace';
    ctx.fillStyle = L.TEXT_DAMAGE;
    ctx.textAlign = 'center';
    ctx.fillText('確定刪除？[空白] 確認  [其他] 取消', boxX + boxW / 2, y + 8);
    ctx.textAlign = 'left';
  } else {
    y = boxY + boxH - 28;
    ctx.font = '11px monospace';
    ctx.fillStyle = L.TEXT_MUTED;
    const hint = saveLoadState.mode === 'save'
      ? '[上下] 選擇  [空白] 存檔  [D] 刪除  [ESC] 取消'
      : '[上下] 選擇  [空白] 讀取  [D] 刪除  [ESC] 取消';
    ctx.fillText(hint, x, y);
  }
}

// ── 傷害預覽更新 ────────────────────────────────────────

// ── 相鄰怪物資訊 ──────────────────────────────────────────

function updateMonsterInfo() {
  if (!hud) return;

  const floorState = engine.mapLoader.getCurrentFloor();
  if (!floorState) { hud.setMonsterInfo(null); return; }

  const dirs = [[0, -1], [0, 1], [-1, 0], [1, 0]];

  for (const [dx, dy] of dirs) {
    const nx = player.x + dx;
    const ny = player.y + dy;
    if (nx < 0 || nx >= floorState.width || ny < 0 || ny >= floorState.height) continue;
    const tileId = floorState.tiles[ny][nx];

    if (tileId >= 100 && tileId < 200) {
      const enemy = monstersData[String(tileId)];
      if (enemy) {
        hud.setMonsterInfo({
          name: enemy.name,
          hp: enemy.hp,
          atk: enemy.atk,
          def: enemy.def,
          color: enemy.color || '#cc2222',
          isBoss: enemy.isBoss || false,
        });
        return;
      }
    }
  }

  hud.setMonsterInfo(null);
}

// ── 通關畫面 ──────────────────────────────────────────────

// ── 標題畫面 ──────────────────────────────────────────────

// 標題畫面星空粒子
const titleStars = [];
for (let i = 0; i < 60; i++) {
  titleStars.push({
    x: Math.random(),
    y: Math.random(),
    size: Math.random() * 1.5 + 0.5,
    speed: Math.random() * 0.0003 + 0.0001,
    alpha: Math.random() * 0.6 + 0.2,
  });
}

function renderTitle(ctx, canvasW, canvasH) {
  const L = engine.config.ui.layout;

  // 深色漸層背景
  const grad = ctx.createLinearGradient(0, 0, 0, canvasH);
  grad.addColorStop(0, '#050510');
  grad.addColorStop(0.5, '#0a0a1e');
  grad.addColorStop(1, '#0f0f28');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvasW, canvasH);

  // 星空粒子
  titleState.animTimer = (titleState.animTimer || 0) + 1;
  for (const star of titleStars) {
    star.y -= star.speed * 16;
    if (star.y < 0) { star.y = 1; star.x = Math.random(); }
    const flicker = 0.7 + 0.3 * Math.sin(titleState.animTimer * 0.05 + star.x * 20);
    ctx.fillStyle = `rgba(200, 220, 255, ${star.alpha * flicker})`;
    ctx.fillRect(star.x * canvasW, star.y * canvasH, star.size, star.size);
  }

  const cx = canvasW / 2;
  let y = 110;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // 遊戲標題
  ctx.font = 'bold 36px monospace';
  ctx.fillStyle = '#00e5ff';
  ctx.fillText('魔 塔', cx, y);
  y += 44;

  // 中文副標題
  ctx.font = 'bold 20px monospace';
  ctx.fillStyle = L.GOLD_COLOR;
  ctx.fillText('都 市 傳 說', cx, y);
  y += 30;

  // 英文副標題
  ctx.font = '12px monospace';
  ctx.fillStyle = L.TEXT_MUTED;
  ctx.fillText('TOWER OF URBAN LEGEND', cx, y);
  y += 32;

  // 裝飾線
  ctx.strokeStyle = L.BORDER;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - 120, y);
  ctx.lineTo(cx + 120, y);
  ctx.stroke();
  y += 50;

  // 選單選項
  const options = [
    { label: '新遊戲', enabled: true },
    { label: '繼續遊戲', enabled: titleState.hasSave },
  ];

  for (let i = 0; i < options.length; i++) {
    const opt = options[i];
    const selected = i === titleState.selectedIndex;
    const prefix = selected ? '> ' : '  ';

    ctx.font = selected ? 'bold 18px monospace' : '18px monospace';
    if (!opt.enabled) {
      ctx.fillStyle = '#333333';
    } else {
      ctx.fillStyle = selected ? L.TEXT_PRIMARY : L.TEXT_MUTED;
    }
    ctx.fillText(`${prefix}${opt.label}`, cx, y);
    y += 36;
  }

  // 底部版本資訊
  y = canvasH - 40;
  ctx.font = '11px monospace';
  ctx.fillStyle = '#444444';
  ctx.fillText('Phase 3 | 2026', cx, y);

  // 閃爍提示
  if (titleState.animTimer % 60 < 40) {
    y = canvasH - 70;
    ctx.font = '12px monospace';
    ctx.fillStyle = L.TEXT_MUTED;
    ctx.fillText('[方向鍵選擇] [空白鍵確認]', cx, y);
  }
}

function handleTitleInput(action) {
  switch (action) {
    case 'move_up':
      titleState.selectedIndex = Math.max(0, titleState.selectedIndex - 1);
      break;
    case 'move_down':
      titleState.selectedIndex = Math.min(1, titleState.selectedIndex + 1);
      break;
    case 'confirm':
      if (titleState.selectedIndex === 0) {
        // 開始遊戲
        startNewGame();
      } else if (titleState.selectedIndex === 1 && titleState.hasSave) {
        // 繼續遊戲：開啟讀檔
        openLoadMenu('title');
      }
      break;
  }
}

function startNewGame() {
  const config = engine.config;
  player = createPlayer(config);
  engine.mapLoader.reset();
  engine.flags.clear();
  engine.mapLoader.loadFloors(engine._floorsDataCache);
  engine.mapLoader.goToFloor(player.floor);
  gameStartTime = Date.now();
  enemiesDefeated = 0;

  // 如果有開場動畫資料，播放動畫；否則直接進入遊戲
  if (openingData && openingData.scenes && openingData.scenes.length > 0) {
    startOpening();
  } else {
    enterGameFromOpening();
  }
}

function enterGameFromOpening() {
  gameState = 'playing';
  openingState = null;
  hud.addMessage('歡迎來到「魔塔：都市傳說」', 'system');
  hud.addMessage('使用方向鍵移動，探索這棟神秘的大樓...', 'normal');
  playSceneBGM();
}

// ── 場景 BGM 對應 ─────────────────────────────────────────

/** 根據樓層主題名稱取得對應 BGM 名稱 */
function getThemeBGM(theme) {
  const map = {
    convenience_store: 'convenience',
    internet_cafe: 'cybercafe',
    night_market: 'nightmarket',
    office_lobby: 'lobby',
    office_floor: 'office',
    bank_court: 'institution',
    police_hospital: 'tension',
    aquarium: 'aquarium',
    rooftop_spaceship: 'spaceship',
    alien_bridge: 'alien',
  };
  return map[theme] || 'explore';
}

/** 根據當前樓層狀態播放對應 BGM（僅在 BGM 名稱改變時切換） */
function playSceneBGM() {
  const floorState = engine.mapLoader.getCurrentFloor();
  const bgmName = floorState ? getThemeBGM(floorState.theme) : 'explore';
  if (engine.synth._bgmName !== bgmName) {
    engine.synth.playBGM(bgmName);
  }
}

// ── 怪物圖鑑 ──────────────────────────────────────────────

function openEncyclopedia() {
  if (gameState !== 'playing') return;

  const floorState = engine.mapLoader.getCurrentFloor();
  if (!floorState) return;

  // 掃描當前樓層所有怪物 tile ID（去重）
  const monsterIds = new Set();
  for (let r = 0; r < floorState.height; r++) {
    for (let c = 0; c < floorState.width; c++) {
      const t = floorState.tiles[r][c];
      if (t >= 100 && t < 200) monsterIds.add(t);
    }
  }

  // 建立圖鑑條目（只顯示怪物屬性，不計算傷害預覽）
  const entries = [];
  for (const tileId of monsterIds) {
    const m = monstersData[String(tileId)];
    if (!m) continue;

    entries.push({
      tileId,
      name: m.name,
      hp: m.hp,
      atk: m.atk,
      def: m.def,
      gold: m.gold || 0,
      color: m.color || '#cc2222',
      isBoss: m.isBoss || false,
    });
  }

  // 按 HP 排序（弱到強）
  entries.sort((a, b) => a.hp - b.hp);

  encyclopediaState = { entries, scrollIndex: 0 };
  gameState = 'encyclopedia';
}

function closeEncyclopedia() {
  encyclopediaState = null;
  gameState = 'playing';
}

function handleEncyclopediaInput(action) {
  if (!encyclopediaState) return;

  if (action === 'cancel' || action === 'confirm' || action === 'open_encyclopedia') {
    closeEncyclopedia();
    return;
  }

  const maxVisible = 8;
  const maxScroll = Math.max(0, encyclopediaState.entries.length - maxVisible);

  if (action === 'move_up') {
    encyclopediaState.scrollIndex = Math.max(0, encyclopediaState.scrollIndex - 1);
  }
  if (action === 'move_down') {
    encyclopediaState.scrollIndex = Math.min(maxScroll, encyclopediaState.scrollIndex + 1);
  }
}

function renderEncyclopedia(ctx, canvasW, canvasH) {
  if (!encyclopediaState) return;

  const L = engine.config.ui.layout;
  const entries = encyclopediaState.entries;

  // 半透明遮罩
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fillRect(0, 0, canvasW, canvasH);

  // 面板
  const panelW = 500;
  const panelH = 420;
  const panelX = Math.floor((canvasW - panelW) / 2);
  const panelY = Math.floor((canvasH - panelH) / 2);

  ctx.fillStyle = 'rgba(22, 33, 62, 0.95)';
  ctx.fillRect(panelX, panelY, panelW, panelH);
  ctx.strokeStyle = L.ACCENT_BORDER || '#0f3460';
  ctx.lineWidth = 2;
  ctx.strokeRect(panelX, panelY, panelW, panelH);

  const pad = 15;
  let y = panelY + pad;

  // 標題
  ctx.font = 'bold 16px monospace';
  ctx.fillStyle = L.TEXT_PRIMARY || '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(`怪物圖鑑 — ${player.floor}F`, panelX + panelW / 2, y);
  y += 24;

  // 玩家當前屬性提示
  ctx.font = '11px monospace';
  ctx.fillStyle = L.TEXT_MUTED || '#808080';
  ctx.fillText(`ATK:${player.atk}  DEF:${player.def}  HP:${player.hp}`, panelX + panelW / 2, y);
  y += 20;

  // 分隔線
  ctx.strokeStyle = L.BORDER || '#0f3460';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(panelX + pad, y);
  ctx.lineTo(panelX + panelW - pad, y);
  ctx.stroke();
  y += 8;

  // 表頭
  ctx.font = 'bold 11px monospace';
  ctx.fillStyle = L.TEXT_MUTED || '#808080';
  ctx.textAlign = 'left';
  const colX = panelX + pad;
  ctx.fillText('怪物', colX, y);
  ctx.fillText('HP', colX + 160, y);
  ctx.fillText('ATK', colX + 240, y);
  ctx.fillText('DEF', colX + 320, y);
  ctx.fillText('GOLD', colX + 400, y);
  y += 18;

  // 分隔線
  ctx.beginPath();
  ctx.moveTo(panelX + pad, y);
  ctx.lineTo(panelX + panelW - pad, y);
  ctx.stroke();
  y += 6;

  if (entries.length === 0) {
    ctx.font = '13px monospace';
    ctx.fillStyle = L.TEXT_MUTED || '#808080';
    ctx.textAlign = 'center';
    ctx.fillText('本層沒有怪物', panelX + panelW / 2, y + 20);
  } else {
    // 怪物列表（可滾動）
    const maxVisible = 8;
    const rowH = 30;
    const startIdx = encyclopediaState.scrollIndex;
    const visibleEntries = entries.slice(startIdx, startIdx + maxVisible);

    for (let i = 0; i < visibleEntries.length; i++) {
      const e = visibleEntries[i];
      const rowY = y + i * rowH;

      // 怪物色塊
      ctx.fillStyle = e.color;
      ctx.fillRect(colX + 4, rowY + 2, 18, 18);
      // 眼睛
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(colX + 8, rowY + 7, 3, 3);
      ctx.fillRect(colX + 15, rowY + 7, 3, 3);

      // 名稱
      ctx.font = e.isBoss ? 'bold 12px monospace' : '12px monospace';
      ctx.fillStyle = e.isBoss ? '#ff6600' : (L.TEXT_PRIMARY || '#ffffff');
      ctx.textAlign = 'left';
      const displayName = e.isBoss ? `★${e.name}` : e.name;
      ctx.fillText(displayName, colX + 28, rowY + 4);

      // 屬性數值
      ctx.font = '12px monospace';
      ctx.fillStyle = L.TEXT_SECONDARY || '#e0e0e0';
      ctx.fillText(String(e.hp), colX + 160, rowY + 4);
      ctx.fillText(String(e.atk), colX + 240, rowY + 4);
      ctx.fillText(String(e.def), colX + 320, rowY + 4);
      ctx.fillText(String(e.gold), colX + 400, rowY + 4);
    }

    // 滾動指示
    if (entries.length > maxVisible) {
      ctx.font = '11px monospace';
      ctx.fillStyle = L.TEXT_MUTED || '#808080';
      ctx.textAlign = 'center';
      if (startIdx > 0) {
        ctx.fillText('▲', panelX + panelW - 20, y - 2);
      }
      if (startIdx + maxVisible < entries.length) {
        ctx.fillText('▼', panelX + panelW - 20, y + maxVisible * rowH - 10);
      }
      ctx.fillText(
        `${startIdx + 1}-${Math.min(startIdx + maxVisible, entries.length)} / ${entries.length}`,
        panelX + panelW / 2,
        panelY + panelH - 35
      );
    }
  }

  // 底部提示
  ctx.font = '11px monospace';
  ctx.fillStyle = L.TEXT_MUTED || '#808080';
  ctx.textAlign = 'center';
  ctx.fillText('[上下] 滾動  [M/ESC/空白鍵] 關閉', panelX + panelW / 2, panelY + panelH - 18);

  ctx.textAlign = 'left';
}

// ── 暫停選單 ──────────────────────────────────────────────

const PAUSE_OPTIONS = ['繼續遊戲', '存檔', '讀檔', '重新開始', '返回標題'];

function openPauseMenu() {
  if (gameState !== 'playing') return;
  gameState = 'pause';
  pauseState = { selectedIndex: 0, confirmRestart: false, confirmTitle: false };
}

function closePauseMenu() {
  pauseState = { selectedIndex: 0 };
  gameState = 'playing';
}

function handlePauseInput(action) {
  if (!pauseState) return;

  // 確認重新開始或返回標題
  if (pauseState.confirmRestart || pauseState.confirmTitle) {
    if (action === 'confirm') {
      if (pauseState.confirmRestart) {
        startNewGame();
      } else {
        gameState = 'title';
        engine.synth.playBGM('title');
        titleState.hasSave = engine.saveSystem.listSlots().some(s => s !== null);
        titleState.selectedIndex = 0;
      }
    } else {
      pauseState.confirmRestart = false;
      pauseState.confirmTitle = false;
    }
    return;
  }

  switch (action) {
    case 'move_up':
      pauseState.selectedIndex = Math.max(0, pauseState.selectedIndex - 1);
      break;
    case 'move_down':
      pauseState.selectedIndex = Math.min(PAUSE_OPTIONS.length - 1, pauseState.selectedIndex + 1);
      break;
    case 'confirm':
      switch (pauseState.selectedIndex) {
        case 0: closePauseMenu(); break;
        case 1: openSaveMenu('pause'); break;
        case 2: openLoadMenu('pause'); break;
        case 3: pauseState.confirmRestart = true; break;
        case 4: pauseState.confirmTitle = true; break;
      }
      break;
    case 'cancel':
      closePauseMenu();
      break;
  }
}

function renderPause(ctx, canvasW, canvasH) {
  const L = engine.config.ui.layout;

  // 半透明遮罩
  ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.fillRect(0, 0, canvasW, canvasH);

  const boxW = 320;
  const boxH = 280;
  const boxX = Math.floor((canvasW - boxW) / 2);
  const boxY = Math.floor((canvasH - boxH) / 2);
  const pad = 24;

  // 面板
  ctx.fillStyle = L.PANEL_BG;
  ctx.fillRect(boxX, boxY, boxW, boxH);
  ctx.strokeStyle = L.BORDER;
  ctx.lineWidth = 2;
  ctx.strokeRect(boxX, boxY, boxW, boxH);

  let y = boxY + pad;
  const cx = boxX + boxW / 2;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  // 標題
  ctx.font = 'bold 16px monospace';
  ctx.fillStyle = L.TEXT_PRIMARY;
  ctx.fillText('暫停', cx, y);
  y += 36;

  // 選項
  for (let i = 0; i < PAUSE_OPTIONS.length; i++) {
    const selected = i === pauseState.selectedIndex;
    const prefix = selected ? '> ' : '  ';

    ctx.font = selected ? 'bold 14px monospace' : '14px monospace';

    // 危險操作紅色
    if (i >= 3 && selected) {
      ctx.fillStyle = L.TEXT_DAMAGE;
    } else {
      ctx.fillStyle = selected ? L.TEXT_PRIMARY : L.TEXT_MUTED;
    }

    ctx.fillText(`${prefix}${PAUSE_OPTIONS[i]}`, cx, y);
    y += 30;
  }

  // 確認提示
  if (pauseState.confirmRestart) {
    y += 8;
    ctx.font = 'bold 13px monospace';
    ctx.fillStyle = L.TEXT_DAMAGE;
    ctx.fillText('重新開始？進度將遺失！', cx, y);
    y += 20;
    ctx.font = '11px monospace';
    ctx.fillStyle = L.TEXT_MUTED;
    ctx.fillText('[空白] 確認  [其他] 取消', cx, y);
  } else if (pauseState.confirmTitle) {
    y += 8;
    ctx.font = 'bold 13px monospace';
    ctx.fillStyle = L.TEXT_DAMAGE;
    ctx.fillText('返回標題？未存檔進度將遺失！', cx, y);
    y += 20;
    ctx.font = '11px monospace';
    ctx.fillStyle = L.TEXT_MUTED;
    ctx.fillText('[空白] 確認  [其他] 取消', cx, y);
  } else {
    y = boxY + boxH - 24;
    ctx.font = '11px monospace';
    ctx.fillStyle = L.TEXT_MUTED;
    ctx.fillText('[上下] 選擇  [空白] 確認  [ESC] 繼續', cx, y);
  }

  ctx.textAlign = 'left';
}

// ── 結局畫面 ──────────────────────────────────────────────

function renderEnding(ctx, canvasW, canvasH) {
  const L = engine.config.ui.layout;

  // 全黑遮罩
  ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
  ctx.fillRect(0, 0, canvasW, canvasH);

  const cx = canvasW / 2;
  let y = 80;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // 標題
  ctx.font = 'bold 32px monospace';
  ctx.fillStyle = L.GOLD_COLOR;
  ctx.fillText('-- 通 關 --', cx, y);
  y += 56;

  // 劇情文字
  ctx.font = '16px monospace';
  ctx.fillStyle = '#e0e0e0';
  ctx.fillText('你揭開了都市傳說的真相。', cx, y);
  y += 28;
  ctx.fillText('但故事……還沒有結束。', cx, y);
  y += 48;

  // 統計區塊
  ctx.strokeStyle = L.BORDER;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - 140, y);
  ctx.lineTo(cx + 140, y);
  ctx.stroke();
  y += 24;

  ctx.font = 'bold 14px monospace';
  ctx.fillStyle = L.TEXT_LABEL;
  ctx.fillText('冒險統計', cx, y);
  y += 30;

  ctx.font = '13px monospace';
  if (player) {
    // HP
    ctx.fillStyle = L.HP_COLOR;
    ctx.fillText(`HP: ${player.hp}`, cx - 100, y);
    // ATK
    ctx.fillStyle = L.ATK_COLOR;
    ctx.fillText(`ATK: ${player.atk}`, cx, y);
    // DEF
    ctx.fillStyle = L.DEF_COLOR;
    ctx.fillText(`DEF: ${player.def}`, cx + 100, y);
    y += 28;

    // 金幣和擊敗數
    ctx.fillStyle = L.GOLD_COLOR;
    ctx.fillText(`持有金幣: ${player.gold}`, cx - 70, y);
    ctx.fillStyle = L.TEXT_SECONDARY;
    ctx.fillText(`擊敗敵人: ${enemiesDefeated}`, cx + 70, y);
    y += 28;

    // 遊戲時間
    const elapsed = Date.now() - (gameStartTime || Date.now());
    const mins = Math.floor(elapsed / 60000);
    const secs = Math.floor((elapsed % 60000) / 1000);
    ctx.fillStyle = L.TEXT_MUTED;
    ctx.fillText(`遊戲時間: ${mins}分${secs}秒`, cx, y);
  }
  y += 40;

  // 分隔線
  ctx.strokeStyle = L.BORDER;
  ctx.beginPath();
  ctx.moveTo(cx - 140, y);
  ctx.lineTo(cx + 140, y);
  ctx.stroke();
  y += 32;

  // To be continued
  ctx.font = 'bold 18px monospace';
  ctx.fillStyle = '#00e5ff';
  ctx.fillText('To be continued...', cx, y);
  y += 28;
  ctx.font = '14px monospace';
  ctx.fillStyle = L.GOLD_COLOR;
  ctx.fillText('異世界篇', cx, y);
  y += 40;

  // 感謝
  ctx.font = '12px monospace';
  ctx.fillStyle = '#555555';
  ctx.fillText('感謝遊玩「魔塔：都市傳說」', cx, y);
  y += 24;
  ctx.fillStyle = L.TEXT_MUTED;
  ctx.fillText('[空白鍵/ESC] 返回標題', cx, y);

  ctx.textAlign = 'left';
}

// ── 動畫更新 ──────────────────────────────────────────────

function updateAnimations(dt) {
  animTime += dt;

  // 開場動畫更新
  if (gameState === 'opening') {
    updateOpening(dt);
    return; // 開場動畫期間不更新其他動畫
  }

  // 玩家平滑移動
  if (smoothMove.active) {
    smoothMove.progress += dt / smoothMove.duration;
    if (smoothMove.progress >= 1) {
      smoothMove.active = false;
      smoothMove.progress = 1;
    }
  }

  // 回合制戰鬥更新
  updateBattle(dt);

  // 道具閃光
  if (itemFlash.active) {
    itemFlash.timer += dt;
    if (itemFlash.timer >= itemFlash.duration) {
      itemFlash.active = false;
    }
  }

  // 樓層切換淡入淡出
  if (floorTransition.active) {
    floorTransition.timer += dt;
    if (floorTransition.phase === 'out') {
      floorTransition.alpha = Math.min(floorTransition.timer / floorTransition.duration, 1);
      if (floorTransition.alpha >= 1) {
        floorTransition.phase = 'in';
        floorTransition.timer = 0;
      }
    } else {
      floorTransition.alpha = 1 - Math.min(floorTransition.timer / floorTransition.duration, 1);
      if (floorTransition.alpha <= 0) {
        floorTransition.active = false;
      }
    }
  }
}

// ── 渲染 ────────────────────────────────────────────────

function render() {
  const { renderer, mapLoader } = engine;
  const ctx = renderer.ctx;
  const L = engine.config.ui.layout;

  // 標題畫面（不需要地圖資料）
  if (gameState === 'title') {
    renderer.clear('#0a0a1a');
    renderTitle(ctx, renderer.canvas.width, renderer.canvas.height);
    return;
  }

  // 開場動畫
  if (gameState === 'opening') {
    renderOpening(ctx, renderer.canvas.width, renderer.canvas.height);
    return;
  }

  // Game Over 畫面（全屏覆蓋，不需要地圖）
  if (gameState === 'gameover') {
    renderGameOver(ctx, renderer.canvas.width, renderer.canvas.height);
    return;
  }

  const floorState = mapLoader.getCurrentFloor();
  if (!floorState) return;

  const ts = renderer.tileSize;

  // 清除畫布
  renderer.clear(L.BG_COLOR);

  // 繪製地圖邊框
  renderer.drawPanel(L.MAP_X - 2, L.MAP_Y - 2, L.MAP_W + 4, L.MAP_H + 4, {
    fillColor: '#0a0a1a',
    borderColor: L.BORDER,
    borderWidth: 2,
  });

  // 繪製每個 tile（spritesheet 優先，fallback 色塊）+ 怪物呼吸動畫
  const breathScale = 1 + Math.sin(animTime * 3) * 0.04; // 微幅呼吸
  const breathAlpha = 0.85 + Math.sin(animTime * 2.5) * 0.15; // 微幅明暗

  for (let row = 0; row < floorState.height; row++) {
    for (let col = 0; col < floorState.width; col++) {
      const tileId = floorState.tiles[row][col];
      const tileX = L.MAP_X + col * ts;
      const tileY = L.MAP_Y + row * ts;

      // 怪物 tile：呼吸動畫（縮放+明暗）
      if (tileId >= 100 && tileId < 200) {
        ctx.save();
        ctx.globalAlpha = breathAlpha;
        const cx = tileX + ts / 2;
        const cy = tileY + ts / 2;
        ctx.translate(cx, cy);
        ctx.scale(breathScale, breathScale);
        ctx.translate(-cx, -cy);
        engine.sprites.drawTile(ctx, tileId, tileX, tileY);
        ctx.restore();
      } else {
        engine.sprites.drawTile(ctx, tileId, tileX, tileY);
      }
    }
  }

  // 道具獲取閃光效果
  if (itemFlash.active) {
    const fx = L.MAP_X + itemFlash.x * ts;
    const fy = L.MAP_Y + itemFlash.y * ts;
    const progress = itemFlash.timer / itemFlash.duration;
    ctx.save();
    ctx.globalAlpha = (1 - progress) * 0.6;
    ctx.fillStyle = '#ffffff';
    // 擴散閃光
    const expand = progress * 6;
    ctx.fillRect(fx - expand, fy - expand, ts + expand * 2, ts + expand * 2);
    ctx.restore();
  }

  // 繪製玩家（含平滑移動插值）
  let px, py;
  if (smoothMove.active) {
    const t = smoothMove.progress;
    const ease = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t); // ease in-out
    px = L.MAP_X + (smoothMove.fromX + (smoothMove.toX - smoothMove.fromX) * ease) * ts;
    py = L.MAP_Y + (smoothMove.fromY + (smoothMove.toY - smoothMove.fromY) * ease) * ts;
  } else {
    px = L.MAP_X + player.x * ts;
    py = L.MAP_Y + player.y * ts;
  }

  if (!engine.sprites.drawAnimation(ctx, `player_${playerDirection}`, px, py)) {
    // 程式化像素圖
    drawPlayer(ctx, px, py, playerDirection);
  }

  // 繪製 HUD（左側面板 + 訊息列）
  const floorInfo = {
    floor: player.floor,
    theme: floorState.theme || 'convenience_store',
    name: floorState.name || null,
  };
  hud.render(player, floorInfo);

  // 繪製 UI 層（模態對話等）
  engine.ui.render();

  // 對話框
  if (engine.dialog.isActive) {
    engine.dialog.render(ctx, L, renderer.canvas.width, renderer.canvas.height);
  }

  // 商店介面
  if (gameState === 'shop') {
    renderShop(ctx, renderer.canvas.width, renderer.canvas.height);
  }

  // 存讀檔介面
  if (gameState === 'save' || gameState === 'load') {
    renderSaveLoad(ctx, renderer.canvas.width, renderer.canvas.height);
  }

  // 怪物圖鑑
  if (gameState === 'encyclopedia') {
    renderEncyclopedia(ctx, renderer.canvas.width, renderer.canvas.height);
  }

  // 暫停選單
  if (gameState === 'pause') {
    renderPause(ctx, renderer.canvas.width, renderer.canvas.height);
  }

  // 通關畫面
  if (gameState === 'ending') {
    renderEnding(ctx, renderer.canvas.width, renderer.canvas.height);
  }

  // 戰鬥視窗
  if (gameState === 'battle') {
    renderBattle(ctx, renderer.canvas.width, renderer.canvas.height);
  }

  // 樓層切換淡入淡出遮罩（最上層）
  if (floorTransition.active) {
    ctx.save();
    ctx.globalAlpha = floorTransition.alpha;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, renderer.canvas.width, renderer.canvas.height);
    ctx.restore();
  }
}

// ── 初始化 ──────────────────────────────────────────────

async function init() {
  // 載入配置（支援從根目錄或子目錄啟動）
  let basePath = './';
  let configResp = await fetch('./config.json').catch(() => null);

  if (!configResp || !configResp.ok) {
    basePath = './game1-modern-tower/';
    configResp = await fetch(basePath + 'config.json');
  }

  const config = await configResp.json();

  // 取得 canvas
  const canvas = document.getElementById('game-canvas');
  if (!canvas) {
    throw new Error('Cannot find #game-canvas element');
  }

  // 建立引擎
  engine = createEngine({ canvas, config });

  // 註冊戰鬥公式
  registerCombatFormulas(engine.combat);

  // 建立玩家
  player = createPlayer(config);

  // 建立 HUD（使用 ui-spec 佈局常數）
  hud = new HUD(engine.renderer, engine.eventBus, config.ui.layout);

  // 載入遊戲資料
  const [floorsResp, monstersResp, shopResp, dialogsResp, themesResp, openingResp] = await Promise.all([
    fetch(basePath + 'data/floors/all-floors.json'),
    fetch(basePath + 'data/monsters.json'),
    fetch(basePath + 'data/shop.json').catch(() => null),
    fetch(basePath + 'data/dialogs.json').catch(() => null),
    fetch(basePath + 'data/themes.json').catch(() => null),
    fetch(basePath + 'data/opening.json').catch(() => null),
  ]);

  const floorsData = await floorsResp.json();
  engine._floorsDataCache = floorsData; // 快取給 startNewGame 重置用
  engine.mapLoader.loadFloors(floorsData);

  monstersData = await monstersResp.json();

  if (shopResp && shopResp.ok) {
    shopData = await shopResp.json();
  }

  if (dialogsResp && dialogsResp.ok) {
    engine.dialog.loadDialogs(await dialogsResp.json());
  }

  if (themesResp && themesResp.ok) {
    themesData = await themesResp.json();
  }

  if (openingResp && openingResp.ok) {
    openingData = await openingResp.json();
  }

  // ── Spritesheet 設定 ────────────────────────────────────
  engine.sprites.setFallback(drawTileCustom);

  // SpriteManager 載入映射表（sprite-map.json 定義圖片位置）
  engine.spriteManager.setFallback(drawTileCustom);
  engine.spriteManager.loadSpriteMap(basePath + 'assets/sprite-map.json', basePath + 'assets/').then((ok) => {
    if (ok) console.log('SpriteManager: sprite-map loaded');
  });

  // 預設 tileset 載入（fallback，sprite-map 中也可定義）
  engine.sprites.loadTileset('common', basePath + 'assets/tileset.png').then((img) => {
    if (img) console.log('Tileset loaded: common');
  });
  const themeMap = {};
  for (const key of Object.keys(themesData)) {
    themeMap[key] = `theme_${key}`;
  }
  engine.sprites.setThemeMap(themeMap);
  ['down', 'up', 'left', 'right'].forEach((dir, i) => {
    engine.sprites.defineAnimation(`player_${dir}`, {
      tileset: 'common',
      frames: [
        { col: i * 3, row: 0 },
        { col: i * 3 + 1, row: 0 },
        { col: i * 3 + 2, row: 0 },
        { col: i * 3 + 1, row: 0 },
      ],
      frameDuration: 200,
    });
  });

  // ── 音效系統設定 ────────────────────────────────────────
  engine.audio.loadSoundMap(basePath + 'assets/sound-map.json', basePath + 'assets/').then((ok) => {
    if (ok) console.log('AudioEngine: sound-map loaded');
  });

  // 第一次使用者互動時恢復 AudioContext + 啟動標題 BGM
  const resumeAudio = () => {
    engine.audio.resume();
    // 啟動程式化 chiptune BGM（標題畫面）
    if (gameState === 'title') {
      engine.synth.playBGM('title');
    }
  };
  document.addEventListener('keydown', resumeAudio, { once: true });
  document.addEventListener('click', resumeAudio, { once: true });

  // 樓層切換事件：自動觸發事件 + 訊息
  engine.eventBus.on('floor_changed', (data) => {
    const state = data.state;
    if (!state) return;

    // 更新場景主題配色
    if (state.theme && themesData[state.theme]) {
      currentTheme = themesData[state.theme];
      engine.sprites.setTheme(state.theme);
    } else {
      currentTheme = null;
      engine.sprites.setTheme(null);
    }

    // 切換場景 BGM（僅在主題改變時才切歌）
    const bgmName = getThemeBGM(state.theme);
    if (engine.synth._bgmName !== bgmName) {
      engine.synth.playBGM(bgmName);
    }

    // 顯示樓層名稱
    const floorName = state.name || `${data.to}F`;
    hud.addMessage(`── ${floorName} ──`, 'system');

    // 檢查樓層進入對話（floor_N_enter 格式）
    const enterDialogId = `floor_${data.to}_enter`;
    if (engine.dialog.getDialog(enterDialogId)) {
      const enterDialog = engine.dialog.getDialog(enterDialogId);
      if (enterDialog.triggerOnce && engine.flags.get(`trigger_${enterDialogId}`)) {
        // 已觸發過，跳過
      } else if (!enterDialog.condition || engine.flags.check(enterDialog.condition)) {
        engine.dialog.start(enterDialogId, () => {
          if (enterDialog.triggerOnce) {
            engine.flags.set(`trigger_${enterDialogId}`, true);
          }
          // 移除同一對話的 autoTrigger 事件，避免踩到同位置重複觸發
          if (state.events) {
            for (const [evKey, ev] of Object.entries(state.events)) {
              if (ev.autoTrigger && ev.dialogId === enterDialogId) {
                engine.flags.set(`trigger_${ev.id}`, true);
                delete state.events[evKey];
              }
            }
          }
        });
        return; // 進入對話，不再檢查其他自動事件
      }
    }

    // 檢查自動觸發事件（如 9F 的 rooftop_ufo）
    if (state.events) {
      for (const [key, event] of Object.entries(state.events)) {
        if (event.autoTrigger && event.dialogId && engine.dialog.getDialog(event.dialogId)) {
          if (event.condition && !engine.flags.check(event.condition)) continue;
          if (event.once && engine.flags.get(`trigger_${event.id}`)) continue;
          engine.dialog.start(event.dialogId, () => {
            if (event.once) {
              engine.flags.set(`trigger_${event.id}`, true);
              delete state.events[key];
            }
          });
          break;
        }
      }
    }
  });

  // 切換到起始樓層
  engine.mapLoader.goToFloor(player.floor);

  // ── 對話引擎事件監聽 ────────────────────────────────────
  engine.eventBus.on('dialog_started', () => {
    gameState = 'dialog';
  });

  engine.eventBus.on('dialog_ended', () => {
    if (gameState === 'dialog') gameState = 'playing';
  });

  engine.eventBus.on('dialog_effect', (effect) => {
    if (effect.giveItem) {
      player.items = player.items || [];
      player.items.push(effect.giveItem);
      hud.addMessage(`獲得道具：${effect.giveItem}`, 'gain');
    }
    if (effect.heal) {
      player.hp += effect.heal;
      hud.addMessage(`恢復 ${effect.heal} HP`, 'gain');
    }
    if (effect.removeNpc && effect.removeNpc.x != null) {
      const pos = effect.removeNpc;
      engine.mapLoader.setTile(player.floor, pos.x, pos.y, 0);
    }
    if (effect.modifyMap) {
      const m = effect.modifyMap;
      if (m.x != null && m.y != null && m.tile != null) {
        const targetFloor = m.floor != null ? m.floor : player.floor;
        engine.mapLoader.setTile(targetFloor, m.x, m.y, m.tile);
      }
    }
  });

  engine.eventBus.on('dialog_open_shop', () => {
    openShop();
  });

  // 通關旗標監聽
  engine.eventBus.on('flag_changed', (data) => {
    if (data.key === 'game_clear' && data.value === true) {
      gameState = 'ending';
      engine.synth.stopBGM();
      hud.addMessage('通關！感謝遊玩「魔塔：都市傳說」！', 'system');
    }
  });

  // 綁定輸入（擴充按鍵映射：Shift+S 存檔、Shift+L 讀檔、D 刪除）
  engine.input.bind(window);
  engine.input.setKeyMap({
    ArrowUp: 'move_up',
    ArrowDown: 'move_down',
    ArrowLeft: 'move_left',
    ArrowRight: 'move_right',
    w: 'move_up',
    s: 'move_down',
    a: 'move_left',
    d: 'move_right',
    ' ': 'confirm',
    Enter: 'confirm',
    Escape: 'cancel',
    z: 'undo',
    S: 'open_save',
    L: 'open_load',
    D: 'delete',
    m: 'open_encyclopedia',
    M: 'open_encyclopedia',
  });

  // 開場動畫：監聽 keyup 以支援長按跳過
  window.addEventListener('keyup', (e) => {
    if (gameState === 'opening' && (e.key === ' ' || e.key === 'Enter')) {
      handleOpeningKeyUp('confirm');
    }
  });

  // 監聯輸入事件
  engine.eventBus.on('input_action', (data) => {
    if (engine.ui.handleInput(data.action)) return;

    // 標題畫面
    if (gameState === 'title') {
      handleTitleInput(data.action);
      return;
    }

    // 開場動畫
    if (gameState === 'opening') {
      handleOpeningInput(data.action);
      return;
    }

    // 結局畫面：ESC 或空白鍵返回標題
    if (gameState === 'ending') {
      if (data.action === 'cancel' || data.action === 'confirm') {
        gameState = 'title';
        engine.synth.playBGM('title');
        titleState.hasSave = engine.saveSystem.listSlots().some(s => s !== null);
        titleState.selectedIndex = 0;
      }
      return;
    }

    // 戰鬥中
    if (gameState === 'battle') {
      handleBattleInput(data.action);
      return;
    }

    // Game Over
    if (gameState === 'gameover') {
      handleGameOverInput(data.action);
      return;
    }

    // 暫停選單
    if (gameState === 'pause') {
      handlePauseInput(data.action);
      return;
    }

    // 對話狀態
    if (gameState === 'dialog') {
      engine.dialog.handleInput(data.action);
      return;
    }

    // 商店狀態
    if (gameState === 'shop') {
      switch (data.action) {
        case 'move_up':
          shopState.selectedIndex = Math.max(0, shopState.selectedIndex - 1);
          break;
        case 'move_down':
          shopState.selectedIndex = Math.min(shopData.options.length - 1, shopState.selectedIndex + 1);
          break;
        case 'confirm': shopBuy(); break;
        case 'cancel': closeShop(); break;
      }
      return;
    }

    // 存讀檔狀態
    if (gameState === 'save' || gameState === 'load') {
      handleSaveLoadInput(data.action);
      return;
    }

    // 怪物圖鑑
    if (gameState === 'encyclopedia') {
      handleEncyclopediaInput(data.action);
      return;
    }

    // 正常移動
    switch (data.action) {
      case 'move_up':    handleMove(0, -1); break;
      case 'move_down':  handleMove(0, 1); break;
      case 'move_left':  handleMove(-1, 0); break;
      case 'move_right': handleMove(1, 0); break;
      case 'open_save':  openSaveMenu(); break;
      case 'open_load':  openLoadMenu(); break;
      case 'open_encyclopedia': openEncyclopedia(); break;
      case 'cancel':     openPauseMenu(); break;
    }
  });

  // 偵測是否有存檔，設定標題畫面
  titleState.hasSave = engine.saveSystem.listSlots().some(s => s !== null);
  gameState = 'title';

  // 追蹤擊敗敵人數
  engine.eventBus.on('enemy_defeated', () => { enemiesDefeated++; });

  // 設定遊戲迴圈
  engine.gameLoop.setup(
    (dt) => {
      engine.input.update(dt);
      if (hud) hud.update(dt);
      engine.ui.update(dt);
      engine.dialog.update(dt);
      engine.sprites.update(dt);
      updateAnimations(dt);
    },
    render
  );

  // 啟動
  engine.gameLoop.start();
  console.log('魔塔：都市傳說 - 遊戲啟動！');
}

window.addEventListener('DOMContentLoaded', () => {
  init().catch((err) => {
    console.error('遊戲初始化失敗:', err);
    document.body.innerHTML = `<div style="color:#ff4444;font-family:monospace;padding:40px;">
      <h2>遊戲載入失敗</h2>
      <p>${err.message}</p>
      <button onclick="localStorage.clear();location.reload();" style="margin-top:20px;padding:8px 16px;cursor:pointer;">
        清除存檔並重新載入
      </button>
    </div>`;
  });
});

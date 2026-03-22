/**
 * scene-tiles.js - 精緻化場景 Tile 程式化繪製
 *
 * 依據樓層主題（atmosphere）繪製不同風格的牆壁、地板、門、樓梯、道具
 * 所有繪製基於 32x32 Canvas API，無外部圖片依賴
 */

// ── 輔助函數 ──────────────────────────────────────────

/** 繪製單像素 */
function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w || 1, h || 1);
}

/** 將 hex 色彩調亮/調暗 */
function shadeColor(hex, percent) {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 0xff) + Math.round(255 * percent / 100)));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + Math.round(255 * percent / 100)));
  const b = Math.min(255, Math.max(0, (num & 0xff) + Math.round(255 * percent / 100)));
  return `rgb(${r},${g},${b})`;
}

/** 基於座標的偽隨機（讓同位置 tile 紋理穩定） */
function tileHash(x, y, seed) {
  const n = ((x * 374761393 + y * 668265263 + (seed || 0)) & 0x7fffffff);
  return (n % 1000) / 1000;
}

// ── 地板繪製 ──────────────────────────────────────────

/**
 * 繪製精緻地板
 */
export function drawFloor(ctx, x, y, ts, theme) {
  const atm = theme ? theme.atmosphere : 'default';
  const fc = theme ? theme.floorColor : '#3a3a4a';
  const h = tileHash(x, y, 1);

  // 底色
  ctx.fillStyle = fc;
  ctx.fillRect(x, y, ts, ts);

  switch (atm) {
    case 'warm': {
      // 便利商店：磁磚格紋
      ctx.fillStyle = shadeColor(fc, -5);
      // 十字溝縫
      ctx.fillRect(x + ts / 2, y, 1, ts);
      ctx.fillRect(x, y + ts / 2, ts, 1);
      // 微弱反光
      if (h > 0.7) {
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(x + 3, y + 3, 6, 6);
      }
      break;
    }
    case 'warm_dim': {
      // 網咖：深色地毯紋理
      ctx.fillStyle = shadeColor(fc, -4);
      for (let i = 0; i < ts; i += 4) {
        ctx.fillRect(x + i, y + ((i + Math.floor(h * 3)) % 4), 2, 1);
      }
      // 偶爾有污漬
      if (h > 0.85) {
        ctx.fillStyle = shadeColor(fc, -10);
        ctx.beginPath();
        ctx.arc(x + 10 + h * 12, y + 10 + h * 10, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'warm_neon': {
      // 夜市：粗糙水泥地
      ctx.fillStyle = shadeColor(fc, -3);
      // 不規則裂紋
      if (h > 0.5) {
        ctx.strokeStyle = shadeColor(fc, -8);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + h * 20, y);
        ctx.lineTo(x + h * 15 + 5, y + ts);
        ctx.stroke();
      }
      // 積水反光
      if (h > 0.8) {
        ctx.fillStyle = 'rgba(100,100,200,0.06)';
        ctx.fillRect(x + 2, y + 20, 12, 8);
      }
      break;
    }
    case 'cold_formal': {
      // 辦公大樓大廳：大理石磁磚
      ctx.fillStyle = shadeColor(fc, -3);
      ctx.fillRect(x, y, ts, 1);
      ctx.fillRect(x, y, 1, ts);
      // 大理石紋理
      ctx.fillStyle = shadeColor(fc, -6);
      const sx = Math.floor(h * 20);
      ctx.beginPath();
      ctx.moveTo(x + sx, y);
      ctx.bezierCurveTo(x + sx + 5, y + 10, x + sx - 3, y + 20, x + sx + 8, y + 32);
      ctx.lineWidth = 1;
      ctx.strokeStyle = shadeColor(fc, -6);
      ctx.stroke();
      break;
    }
    case 'cold_oppressive': {
      // 辦公室：灰色工業地毯
      ctx.fillStyle = shadeColor(fc, -3);
      for (let fy = 0; fy < ts; fy += 2) {
        for (let fx = 0; fx < ts; fx += 2) {
          if ((fx + fy) % 4 === 0) {
            ctx.fillRect(x + fx, y + fy, 1, 1);
          }
        }
      }
      break;
    }
    case 'cold_institutional': {
      // 銀行/法院：磨光石地
      ctx.fillStyle = shadeColor(fc, -2);
      ctx.fillRect(x, y + ts - 1, ts, 1);
      ctx.fillRect(x + ts - 1, y, 1, ts);
      // 淡反光
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      ctx.fillRect(x + 2, y + 2, ts / 2 - 2, ts / 2 - 2);
      break;
    }
    case 'tense': {
      // 警局/醫院：灰綠色磁磚
      ctx.fillStyle = shadeColor(fc, -5);
      ctx.fillRect(x + ts / 2, y, 1, ts);
      ctx.fillRect(x, y + ts / 2, ts, 1);
      // 有些磁磚微裂
      if (h > 0.9) {
        ctx.strokeStyle = shadeColor(fc, -15);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + 5, y + 5);
        ctx.lineTo(x + 15, y + 18);
        ctx.stroke();
      }
      break;
    }
    case 'eerie_beautiful': {
      // 水族館：深藍反光地板
      ctx.fillStyle = shadeColor(fc, -4);
      ctx.fillRect(x, y, ts, 1);
      ctx.fillRect(x, y, 1, ts);
      // 水波反光
      const wave = Math.sin((x + y) * 0.15) * 0.5 + 0.5;
      if (wave > 0.6) {
        ctx.fillStyle = 'rgba(80,160,255,0.08)';
        ctx.fillRect(x + 4, y + 4, ts - 8, ts - 8);
      }
      break;
    }
    case 'scifi_shock': {
      // 飛船內部：金屬板地板
      ctx.fillStyle = shadeColor(fc, 5);
      ctx.fillRect(x, y, ts, 1);
      ctx.fillRect(x, y + ts - 1, ts, 1);
      ctx.fillRect(x, y, 1, ts);
      ctx.fillRect(x + ts - 1, y, 1, ts);
      // 鉚釘
      ctx.fillStyle = shadeColor(fc, 15);
      ctx.fillRect(x + 3, y + 3, 2, 2);
      ctx.fillRect(x + ts - 5, y + 3, 2, 2);
      ctx.fillRect(x + 3, y + ts - 5, 2, 2);
      ctx.fillRect(x + ts - 5, y + ts - 5, 2, 2);
      break;
    }
    case 'scifi_alien': {
      // 外星艦橋：發光面板地板
      ctx.fillStyle = shadeColor(fc, 3);
      ctx.fillRect(x + 1, y + 1, ts - 2, ts - 2);
      // 霓虹邊線
      const glow = Math.sin((x + y) * 0.2) * 0.5 + 0.5;
      const alpha = 0.05 + glow * 0.1;
      ctx.fillStyle = `rgba(180,80,255,${alpha})`;
      ctx.fillRect(x, y, ts, 1);
      ctx.fillRect(x, y + ts - 1, ts, 1);
      ctx.fillRect(x, y, 1, ts);
      ctx.fillRect(x + ts - 1, y, 1, ts);
      break;
    }
    default: {
      // 預設：簡單格紋
      ctx.fillStyle = shadeColor(fc, -4);
      ctx.fillRect(x + ts - 1, y, 1, ts);
      ctx.fillRect(x, y + ts - 1, ts, 1);
      break;
    }
  }
}

// ── 牆壁繪製 ──────────────────────────────────────────

/**
 * 繪製精緻牆壁
 */
export function drawWall(ctx, x, y, ts, theme) {
  const atm = theme ? theme.atmosphere : 'default';
  const wc = theme ? theme.wallColor : '#5a5a6a';
  const bg = theme ? theme.bgColor : '#4a4a5a';
  const h = tileHash(x, y, 2);

  // 底色
  ctx.fillStyle = wc;
  ctx.fillRect(x, y, ts, ts);

  switch (atm) {
    case 'warm': {
      // 便利商店：淺色磚牆 + 貨架感
      const brickH = 8;
      const brickW = 16;
      for (let row = 0; row < ts / brickH; row++) {
        const offset = (row % 2) * (brickW / 2);
        for (let col = -1; col < ts / brickW + 1; col++) {
          const bx = x + col * brickW + offset;
          const by = y + row * brickH;
          // 磚塊間隙
          ctx.fillStyle = shadeColor(wc, -10);
          ctx.fillRect(bx, by, brickW, 1);
          ctx.fillRect(bx, by, 1, brickH);
        }
      }
      // 頂部邊條
      ctx.fillStyle = shadeColor(wc, 10);
      ctx.fillRect(x, y, ts, 2);
      break;
    }
    case 'warm_dim': {
      // 網咖：深色隔板 + 螢幕光暈
      ctx.fillStyle = shadeColor(wc, -5);
      ctx.fillRect(x, y, ts, ts);
      // 木紋效果
      for (let i = 0; i < ts; i += 3) {
        const offset = Math.floor(tileHash(x, y + i, 3) * 3) - 1;
        ctx.fillStyle = shadeColor(wc, offset * 2);
        ctx.fillRect(x, y + i, ts, 2);
      }
      // 偶爾有螢幕反光
      if (h > 0.6) {
        ctx.fillStyle = 'rgba(100,180,255,0.06)';
        ctx.fillRect(x + 6, y + 4, 20, 14);
      }
      // 邊框
      ctx.fillStyle = shadeColor(wc, -15);
      ctx.fillRect(x, y, 1, ts);
      ctx.fillRect(x + ts - 1, y, 1, ts);
      break;
    }
    case 'warm_neon': {
      // 夜市：攤位鐵皮 + 霓虹
      ctx.fillStyle = shadeColor(wc, -3);
      // 波浪鐵皮紋
      for (let i = 0; i < ts; i += 4) {
        ctx.fillRect(x, y + i, ts, 1);
        ctx.fillStyle = shadeColor(wc, ((i / 4) % 2 === 0) ? 5 : -5);
      }
      // 霓虹色邊
      const neonColors = ['rgba(255,50,100,0.15)', 'rgba(50,200,255,0.15)', 'rgba(255,200,50,0.15)'];
      const nIdx = Math.floor(h * 3);
      ctx.fillStyle = neonColors[nIdx];
      ctx.fillRect(x, y, ts, 2);
      break;
    }
    case 'cold_formal': {
      // 辦公大樓大廳：大理石牆面
      // 大塊石板
      ctx.fillStyle = shadeColor(wc, 5);
      ctx.fillRect(x + 1, y + 1, ts - 2, ts - 2);
      // 溝縫
      ctx.fillStyle = shadeColor(wc, -8);
      ctx.fillRect(x, y, ts, 1);
      ctx.fillRect(x, y, 1, ts);
      ctx.fillRect(x, y + ts - 1, ts, 1);
      ctx.fillRect(x + ts - 1, y, 1, ts);
      // 大理石紋
      ctx.strokeStyle = shadeColor(wc, -4);
      ctx.lineWidth = 1;
      ctx.beginPath();
      const mx = h * 20;
      ctx.moveTo(x + mx, y);
      ctx.quadraticCurveTo(x + mx + 8, y + 16, x + mx - 4, y + 32);
      ctx.stroke();
      break;
    }
    case 'cold_oppressive': {
      // 辦公室：灰色隔間板
      ctx.fillStyle = shadeColor(wc, 3);
      ctx.fillRect(x + 1, y + 1, ts - 2, ts - 2);
      // 隔間接縫
      ctx.fillStyle = shadeColor(wc, -12);
      ctx.fillRect(x, y, 1, ts);
      ctx.fillRect(x + ts - 1, y, 1, ts);
      // 水平條紋
      ctx.fillStyle = shadeColor(wc, -4);
      ctx.fillRect(x + 2, y + 10, ts - 4, 1);
      ctx.fillRect(x + 2, y + 20, ts - 4, 1);
      break;
    }
    case 'cold_institutional': {
      // 銀行/法院：石砌牆面
      const blockH = 16;
      for (let row = 0; row < 2; row++) {
        const offset = row * 10;
        const by = y + row * blockH;
        ctx.fillStyle = shadeColor(wc, row * 3);
        ctx.fillRect(x, by, ts, blockH);
        // 砌縫
        ctx.fillStyle = shadeColor(wc, -10);
        ctx.fillRect(x, by, ts, 1);
        ctx.fillRect(x + offset + 14, by, 1, blockH);
      }
      break;
    }
    case 'tense': {
      // 警局/醫院：磁磚牆 + 裂縫
      const tileH = 8;
      for (let row = 0; row < ts / tileH; row++) {
        ctx.fillStyle = shadeColor(wc, (row % 2) * 3);
        ctx.fillRect(x, y + row * tileH, ts, tileH);
        ctx.fillStyle = shadeColor(wc, -8);
        ctx.fillRect(x, y + row * tileH, ts, 1);
      }
      // 偶爾有血跡/裂紋
      if (h > 0.85) {
        ctx.fillStyle = 'rgba(120,40,40,0.15)';
        ctx.fillRect(x + 8, y + 12, 4, 12);
      }
      break;
    }
    case 'eerie_beautiful': {
      // 水族館：玻璃牆 + 水族箱效果
      ctx.fillStyle = shadeColor(wc, 5);
      ctx.fillRect(x + 1, y + 1, ts - 2, ts - 2);
      // 水面波光
      ctx.fillStyle = 'rgba(60,140,220,0.12)';
      ctx.fillRect(x + 2, y + 2, ts - 4, ts - 4);
      // 氣泡
      if (h > 0.4) {
        ctx.fillStyle = 'rgba(120,200,255,0.2)';
        ctx.beginPath();
        ctx.arc(x + 10 + h * 12, y + 8 + h * 8, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      if (h > 0.6) {
        ctx.fillStyle = 'rgba(120,200,255,0.15)';
        ctx.beginPath();
        ctx.arc(x + 20 - h * 8, y + 18 + h * 6, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // 金屬邊框
      ctx.fillStyle = shadeColor(wc, -15);
      ctx.fillRect(x, y, ts, 1);
      ctx.fillRect(x, y + ts - 1, ts, 1);
      ctx.fillRect(x, y, 1, ts);
      ctx.fillRect(x + ts - 1, y, 1, ts);
      break;
    }
    case 'scifi_shock': {
      // 飛船：金屬艙壁
      ctx.fillStyle = shadeColor(wc, 5);
      ctx.fillRect(x + 1, y + 1, ts - 2, ts - 2);
      // 金屬板接縫
      ctx.fillStyle = shadeColor(wc, -12);
      ctx.fillRect(x, y, ts, 1);
      ctx.fillRect(x, y + ts - 1, ts, 1);
      ctx.fillRect(x, y, 1, ts);
      ctx.fillRect(x + ts - 1, y, 1, ts);
      ctx.fillRect(x + ts / 2, y, 1, ts);
      // 鉚釘
      ctx.fillStyle = shadeColor(wc, 15);
      ctx.fillRect(x + 4, y + 4, 2, 2);
      ctx.fillRect(x + ts - 6, y + 4, 2, 2);
      ctx.fillRect(x + 4, y + ts - 6, 2, 2);
      ctx.fillRect(x + ts - 6, y + ts - 6, 2, 2);
      // 管線
      if (h > 0.5) {
        ctx.fillStyle = shadeColor(wc, 8);
        ctx.fillRect(x + 2, y + 14, ts - 4, 3);
      }
      break;
    }
    case 'scifi_alien': {
      // 外星艦橋：有機質牆壁 + 發光紋路
      ctx.fillStyle = shadeColor(wc, 3);
      ctx.fillRect(x, y, ts, ts);
      // 發光脈絡
      ctx.strokeStyle = 'rgba(180,80,255,0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y + 16);
      ctx.bezierCurveTo(x + 8, y + 10, x + 24, y + 22, x + 32, y + 16);
      ctx.stroke();
      // 發光節點
      ctx.fillStyle = 'rgba(200,100,255,0.2)';
      ctx.beginPath();
      ctx.arc(x + 16, y + 16, 3, 0, Math.PI * 2);
      ctx.fill();
      // 暗色邊
      ctx.fillStyle = shadeColor(wc, -10);
      ctx.fillRect(x, y, 1, ts);
      ctx.fillRect(x + ts - 1, y, 1, ts);
      break;
    }
    default: {
      // 預設：簡單磚紋
      const shade = shadeColor(wc, -8);
      ctx.fillStyle = shade;
      ctx.fillRect(x, y, ts, 1);
      ctx.fillRect(x, y + ts - 1, ts, 1);
      ctx.fillRect(x, y, 1, ts);
      ctx.fillRect(x + ts - 1, y, 1, ts);
      ctx.fillRect(x + ts / 2, y, 1, ts / 2);
      ctx.fillRect(x, y + ts / 2, ts, 1);
      ctx.fillRect(x + ts / 4, y + ts / 2, 1, ts / 2);
      ctx.fillRect(x + ts * 3 / 4, y + ts / 2, 1, ts / 2);
      break;
    }
  }
}

// ── 門繪製 ──────────────────────────────────────────

/**
 * 繪製精緻門
 * @param {'yellow'|'blue'|'red'|'iron'} doorType
 */
export function drawDoor(ctx, x, y, ts, doorType, theme) {
  const colors = {
    yellow: { main: '#ffd700', light: '#ffe44d', dark: '#c8a800', frame: '#b89800' },
    blue:   { main: '#4488ff', light: '#66aaff', dark: '#2266cc', frame: '#1a55aa' },
    red:    { main: '#ff4444', light: '#ff6666', dark: '#cc2222', frame: '#aa1a1a' },
    iron:   { main: '#888888', light: '#aaaaaa', dark: '#666666', frame: '#555555' },
  };
  const c = colors[doorType] || colors.iron;

  // 門框
  ctx.fillStyle = c.frame;
  ctx.fillRect(x + 2, y + 1, ts - 4, ts - 1);

  // 門板（立體感）
  ctx.fillStyle = c.main;
  ctx.fillRect(x + 4, y + 3, ts - 8, ts - 4);

  // 左側亮邊
  ctx.fillStyle = c.light;
  ctx.fillRect(x + 4, y + 3, 2, ts - 4);
  ctx.fillRect(x + 4, y + 3, ts - 8, 2);

  // 右側暗邊
  ctx.fillStyle = c.dark;
  ctx.fillRect(x + ts - 6, y + 3, 2, ts - 4);
  ctx.fillRect(x + 4, y + ts - 3, ts - 8, 2);

  // 門板裝飾（中央面板）
  ctx.fillStyle = c.dark;
  ctx.fillRect(x + 8, y + 6, ts - 16, ts - 13);
  ctx.fillStyle = c.main;
  ctx.fillRect(x + 9, y + 7, ts - 18, ts - 15);

  // 門把
  ctx.fillStyle = doorType === 'iron' ? '#cccccc' : '#ffffff';
  ctx.fillRect(x + ts - 10, y + 15, 3, 4);
  // 門把高光
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.fillRect(x + ts - 10, y + 15, 2, 2);

  // 鎖頭（門把上方）
  if (doorType !== 'iron') {
    ctx.fillStyle = c.dark;
    ctx.fillRect(x + ts - 11, y + 12, 5, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + ts - 10, y + 13, 1, 1);
  }
}

// ── 樓梯繪製 ──────────────────────────────────────────

/**
 * 繪製精緻上樓梯
 */
export function drawStairUp(ctx, x, y, ts, theme) {
  const atm = theme ? theme.atmosphere : 'default';
  const isScifi = atm === 'scifi_shock' || atm === 'scifi_alien';

  if (isScifi) {
    // 科幻風：傳送平台
    // 平台底座
    ctx.fillStyle = '#2a2a4a';
    ctx.fillRect(x + 4, y + 20, 24, 10);
    ctx.fillStyle = '#3a3a5a';
    ctx.fillRect(x + 6, y + 22, 20, 6);
    // 上方光柱
    ctx.fillStyle = 'rgba(100,200,255,0.15)';
    ctx.fillRect(x + 10, y + 2, 12, 20);
    ctx.fillStyle = 'rgba(100,200,255,0.25)';
    ctx.fillRect(x + 12, y + 4, 8, 16);
    // 上箭頭
    ctx.fillStyle = '#66ddff';
    ctx.beginPath();
    ctx.moveTo(x + 16, y + 4);
    ctx.lineTo(x + 22, y + 12);
    ctx.lineTo(x + 18, y + 12);
    ctx.lineTo(x + 18, y + 18);
    ctx.lineTo(x + 14, y + 18);
    ctx.lineTo(x + 14, y + 12);
    ctx.lineTo(x + 10, y + 12);
    ctx.closePath();
    ctx.fill();
  } else {
    // 一般風：階梯
    const stepCount = 5;
    const stepH = Math.floor((ts - 4) / stepCount);
    const startW = 12;
    const endW = ts - 4;

    for (let i = 0; i < stepCount; i++) {
      const sy = y + ts - 2 - (i + 1) * stepH;
      const sw = startW + (endW - startW) * (i / (stepCount - 1));
      const sx = x + (ts - sw) / 2;

      // 階梯面
      ctx.fillStyle = i === stepCount - 1 ? '#ffffff' : shadeColor('#cccccc', i * 5);
      ctx.fillRect(sx, sy, sw, stepH - 1);
      // 階梯高光
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.fillRect(sx, sy, sw, 1);
      // 階梯暗邊
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.fillRect(sx, sy + stepH - 2, sw, 1);
    }

    // 上箭頭
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x + 16, y + 3);
    ctx.lineTo(x + 21, y + 8);
    ctx.lineTo(x + 11, y + 8);
    ctx.closePath();
    ctx.fill();
  }
}

/**
 * 繪製精緻下樓梯
 */
export function drawStairDown(ctx, x, y, ts, theme) {
  const atm = theme ? theme.atmosphere : 'default';
  const isScifi = atm === 'scifi_shock' || atm === 'scifi_alien';

  if (isScifi) {
    // 科幻風：傳送平台（向下）
    ctx.fillStyle = '#2a2a4a';
    ctx.fillRect(x + 4, y + 2, 24, 10);
    ctx.fillStyle = '#3a3a5a';
    ctx.fillRect(x + 6, y + 4, 20, 6);
    // 下方光柱
    ctx.fillStyle = 'rgba(255,150,50,0.15)';
    ctx.fillRect(x + 10, y + 12, 12, 18);
    ctx.fillStyle = 'rgba(255,150,50,0.25)';
    ctx.fillRect(x + 12, y + 14, 8, 14);
    // 下箭頭
    ctx.fillStyle = '#ffaa44';
    ctx.beginPath();
    ctx.moveTo(x + 16, y + 28);
    ctx.lineTo(x + 22, y + 20);
    ctx.lineTo(x + 18, y + 20);
    ctx.lineTo(x + 18, y + 14);
    ctx.lineTo(x + 14, y + 14);
    ctx.lineTo(x + 14, y + 20);
    ctx.lineTo(x + 10, y + 20);
    ctx.closePath();
    ctx.fill();
  } else {
    // 一般風：向下階梯
    const stepCount = 5;
    const stepH = Math.floor((ts - 4) / stepCount);
    const startW = ts - 4;
    const endW = 12;

    for (let i = 0; i < stepCount; i++) {
      const sy = y + 2 + i * stepH;
      const sw = startW + (endW - startW) * (i / (stepCount - 1));
      const sx = x + (ts - sw) / 2;

      // 階梯面（越深越暗）
      ctx.fillStyle = shadeColor('#999999', -i * 8);
      ctx.fillRect(sx, sy, sw, stepH - 1);
      // 高光
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.fillRect(sx, sy, sw, 1);
      // 暗邊
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(sx, sy + stepH - 2, sw, 1);
    }

    // 下箭頭
    ctx.fillStyle = '#888888';
    ctx.beginPath();
    ctx.moveTo(x + 16, y + ts - 3);
    ctx.lineTo(x + 21, y + ts - 8);
    ctx.lineTo(x + 11, y + ts - 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#aaaaaa';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

// ── 道具繪製 ──────────────────────────────────────────

/**
 * 繪製血瓶（小）- 紅色能量飲料
 */
export function drawPotionRed(ctx, x, y, ts) {
  // 瓶身
  ctx.fillStyle = '#228833';
  ctx.fillRect(x + 10, y + 10, 12, 16);
  // 瓶身高光
  ctx.fillStyle = '#33aa44';
  ctx.fillRect(x + 11, y + 11, 4, 14);
  // 液體（紅色）
  ctx.fillStyle = '#ff3333';
  ctx.fillRect(x + 11, y + 16, 10, 9);
  ctx.fillStyle = '#ff6655';
  ctx.fillRect(x + 12, y + 17, 3, 7);
  // 瓶蓋
  ctx.fillStyle = '#cccccc';
  ctx.fillRect(x + 12, y + 8, 8, 3);
  // 瓶口
  ctx.fillStyle = '#aaaaaa';
  ctx.fillRect(x + 13, y + 6, 6, 3);
  // 紅十字標籤
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + 14, y + 17, 4, 6);
  ctx.fillRect(x + 13, y + 19, 6, 2);
}

/**
 * 繪製血瓶（大）- 藍色能量飲料
 */
export function drawPotionBlue(ctx, x, y, ts) {
  // 瓶身（較大）
  ctx.fillStyle = '#225588';
  ctx.fillRect(x + 9, y + 9, 14, 17);
  // 瓶身高光
  ctx.fillStyle = '#336699';
  ctx.fillRect(x + 10, y + 10, 5, 15);
  // 液體（藍色）
  ctx.fillStyle = '#4488ff';
  ctx.fillRect(x + 10, y + 15, 12, 10);
  ctx.fillStyle = '#66aaff';
  ctx.fillRect(x + 11, y + 16, 4, 8);
  // 瓶蓋
  ctx.fillStyle = '#dddddd';
  ctx.fillRect(x + 11, y + 7, 10, 3);
  // 瓶口
  ctx.fillStyle = '#bbbbbb';
  ctx.fillRect(x + 12, y + 5, 8, 3);
  // 星號標籤
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + 15, y + 17, 2, 6);
  ctx.fillRect(x + 13, y + 19, 6, 2);
  // 加號角
  ctx.fillRect(x + 14, y + 18, 1, 1);
  ctx.fillRect(x + 17, y + 18, 1, 1);
  ctx.fillRect(x + 14, y + 22, 1, 1);
  ctx.fillRect(x + 17, y + 22, 1, 1);
}

/**
 * 繪製攻擊寶石（紅）
 */
export function drawGemRed(ctx, x, y, ts) {
  const cx = x + 16;
  const cy = y + 16;

  // 底座光暈
  ctx.fillStyle = 'rgba(255,50,50,0.15)';
  ctx.beginPath();
  ctx.arc(cx, cy, 12, 0, Math.PI * 2);
  ctx.fill();

  // 寶石外形（八角形）
  ctx.fillStyle = '#cc1111';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 10);
  ctx.lineTo(cx + 7, cy - 7);
  ctx.lineTo(cx + 10, cy);
  ctx.lineTo(cx + 7, cy + 7);
  ctx.lineTo(cx, cy + 10);
  ctx.lineTo(cx - 7, cy + 7);
  ctx.lineTo(cx - 10, cy);
  ctx.lineTo(cx - 7, cy - 7);
  ctx.closePath();
  ctx.fill();

  // 寶石亮面
  ctx.fillStyle = '#ff3333';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 8);
  ctx.lineTo(cx + 5, cy - 5);
  ctx.lineTo(cx + 3, cy);
  ctx.lineTo(cx - 3, cy);
  ctx.lineTo(cx - 5, cy - 5);
  ctx.closePath();
  ctx.fill();

  // 高光
  ctx.fillStyle = '#ff8888';
  ctx.fillRect(cx - 3, cy - 6, 3, 3);

  // ATK 標記
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('A', cx, cy + 3);
}

/**
 * 繪製防禦寶石（藍）
 */
export function drawGemBlue(ctx, x, y, ts) {
  const cx = x + 16;
  const cy = y + 16;

  // 底座光暈
  ctx.fillStyle = 'rgba(50,100,255,0.15)';
  ctx.beginPath();
  ctx.arc(cx, cy, 12, 0, Math.PI * 2);
  ctx.fill();

  // 寶石外形（八角形）
  ctx.fillStyle = '#1144cc';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 10);
  ctx.lineTo(cx + 7, cy - 7);
  ctx.lineTo(cx + 10, cy);
  ctx.lineTo(cx + 7, cy + 7);
  ctx.lineTo(cx, cy + 10);
  ctx.lineTo(cx - 7, cy + 7);
  ctx.lineTo(cx - 10, cy);
  ctx.lineTo(cx - 7, cy - 7);
  ctx.closePath();
  ctx.fill();

  // 寶石亮面
  ctx.fillStyle = '#3366ff';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 8);
  ctx.lineTo(cx + 5, cy - 5);
  ctx.lineTo(cx + 3, cy);
  ctx.lineTo(cx - 3, cy);
  ctx.lineTo(cx - 5, cy - 5);
  ctx.closePath();
  ctx.fill();

  // 高光
  ctx.fillStyle = '#88aaff';
  ctx.fillRect(cx - 3, cy - 6, 3, 3);

  // DEF 標記
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('D', cx, cy + 3);
}

/**
 * 繪製鐵管（ATK+10）
 */
export function drawIronPipe(ctx, x, y, ts) {
  const cx = x + 16;

  // 底座光暈
  ctx.fillStyle = 'rgba(180,180,180,0.15)';
  ctx.beginPath();
  ctx.arc(cx, y + 16, 12, 0, Math.PI * 2);
  ctx.fill();

  // 管身（斜放）
  ctx.save();
  ctx.translate(cx, y + 16);
  ctx.rotate(-Math.PI / 6);
  // 管本體
  ctx.fillStyle = '#888888';
  ctx.fillRect(-2, -13, 5, 26);
  // 金屬高光
  ctx.fillStyle = '#bbbbbb';
  ctx.fillRect(-1, -13, 2, 26);
  // 握把纏繞
  ctx.fillStyle = '#555555';
  ctx.fillRect(-2, 4, 5, 3);
  ctx.fillRect(-2, 9, 5, 3);
  ctx.restore();
}

/**
 * 繪製聖劍（ATK+20）
 */
export function drawHolySword(ctx, x, y, ts) {
  const cx = x + 16;
  const cy = y + 16;

  // 底座光暈（金色）
  ctx.fillStyle = 'rgba(255,215,0,0.2)';
  ctx.beginPath();
  ctx.arc(cx, cy, 13, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-Math.PI / 4);

  // 劍刃
  ctx.fillStyle = '#e0e8ff';
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(3, -4);
  ctx.lineTo(3, 2);
  ctx.lineTo(-3, 2);
  ctx.lineTo(-3, -4);
  ctx.closePath();
  ctx.fill();

  // 劍刃高光
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-1, -12, 2, 10);

  // 護手（金色）
  ctx.fillStyle = '#ffd700';
  ctx.fillRect(-6, 2, 12, 3);

  // 握柄
  ctx.fillStyle = '#8b4513';
  ctx.fillRect(-2, 5, 4, 7);

  // 柄底寶石
  ctx.fillStyle = '#ff4444';
  ctx.beginPath();
  ctx.arc(0, 13, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * 繪製防刺背心（DEF+10）
 */
export function drawStabVest(ctx, x, y, ts) {
  const cx = x + 16;
  const cy = y + 16;

  // 底座光暈
  ctx.fillStyle = 'rgba(100,150,200,0.15)';
  ctx.beginPath();
  ctx.arc(cx, cy, 12, 0, Math.PI * 2);
  ctx.fill();

  // 背心本體
  ctx.fillStyle = '#2a3a5a';
  ctx.beginPath();
  ctx.moveTo(cx - 8, cy - 8);
  ctx.lineTo(cx + 8, cy - 8);
  ctx.lineTo(cx + 10, cy - 4);
  ctx.lineTo(cx + 7, cy + 10);
  ctx.lineTo(cx, cy + 12);
  ctx.lineTo(cx - 7, cy + 10);
  ctx.lineTo(cx - 10, cy - 4);
  ctx.closePath();
  ctx.fill();

  // 內層
  ctx.fillStyle = '#3a4a6a';
  ctx.beginPath();
  ctx.moveTo(cx - 5, cy - 6);
  ctx.lineTo(cx + 5, cy - 6);
  ctx.lineTo(cx + 4, cy + 6);
  ctx.lineTo(cx - 4, cy + 6);
  ctx.closePath();
  ctx.fill();

  // 肩帶
  ctx.fillStyle = '#1a2a4a';
  ctx.fillRect(cx - 8, cy - 9, 4, 3);
  ctx.fillRect(cx + 4, cy - 9, 4, 3);

  // DEF 標記
  ctx.fillStyle = '#88bbff';
  ctx.font = 'bold 7px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DEF', cx, cy + 1);
}

/**
 * 繪製聖盾（DEF+20）
 */
export function drawHolyShield(ctx, x, y, ts) {
  const cx = x + 16;
  const cy = y + 16;

  // 底座光暈（金色）
  ctx.fillStyle = 'rgba(255,215,0,0.2)';
  ctx.beginPath();
  ctx.arc(cx, cy, 13, 0, Math.PI * 2);
  ctx.fill();

  // 盾牌外框
  ctx.fillStyle = '#ffd700';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 12);
  ctx.lineTo(cx + 10, cy - 6);
  ctx.lineTo(cx + 10, cy + 2);
  ctx.lineTo(cx, cy + 12);
  ctx.lineTo(cx - 10, cy + 2);
  ctx.lineTo(cx - 10, cy - 6);
  ctx.closePath();
  ctx.fill();

  // 盾牌內面
  ctx.fillStyle = '#2244aa';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 9);
  ctx.lineTo(cx + 7, cy - 4);
  ctx.lineTo(cx + 7, cy + 1);
  ctx.lineTo(cx, cy + 9);
  ctx.lineTo(cx - 7, cy + 1);
  ctx.lineTo(cx - 7, cy - 4);
  ctx.closePath();
  ctx.fill();

  // 十字紋章
  ctx.fillStyle = '#ffd700';
  ctx.fillRect(cx - 1, cy - 6, 3, 12);
  ctx.fillRect(cx - 4, cy - 2, 9, 3);

  // 高光
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.beginPath();
  ctx.moveTo(cx - 5, cy - 7);
  ctx.lineTo(cx, cy - 9);
  ctx.lineTo(cx, cy + 2);
  ctx.lineTo(cx - 7, cy + 1);
  ctx.closePath();
  ctx.fill();
}

/**
 * 繪製鑰匙（門禁卡）
 */
export function drawKey(ctx, x, y, ts, keyType) {
  const colors = {
    yellow: { main: '#ffd700', dark: '#c8a800', light: '#ffee66', chip: '#ff8800' },
    blue:   { main: '#4488ff', dark: '#2266cc', light: '#88bbff', chip: '#2244aa' },
    red:    { main: '#ff4466', dark: '#cc2244', light: '#ff88aa', chip: '#cc0022' },
  };
  const c = colors[keyType] || colors.yellow;

  // 卡片本體
  ctx.fillStyle = c.main;
  // 橫向卡片（像門禁卡）
  ctx.fillRect(x + 5, y + 8, 22, 16);

  // 亮邊
  ctx.fillStyle = c.light;
  ctx.fillRect(x + 5, y + 8, 22, 2);
  ctx.fillRect(x + 5, y + 8, 2, 16);

  // 暗邊
  ctx.fillStyle = c.dark;
  ctx.fillRect(x + 5, y + 22, 22, 2);
  ctx.fillRect(x + 25, y + 8, 2, 16);

  // 晶片
  ctx.fillStyle = c.chip;
  ctx.fillRect(x + 8, y + 12, 6, 5);
  ctx.fillStyle = c.light;
  ctx.fillRect(x + 9, y + 13, 2, 1);
  ctx.fillRect(x + 9, y + 15, 4, 1);

  // 磁條
  ctx.fillStyle = c.dark;
  ctx.fillRect(x + 8, y + 19, 16, 3);

  // 小 ID 區
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.fillRect(x + 17, y + 11, 8, 6);
}

// ── 裝飾牆繪製 ──────────────────────────────────────────

/**
 * 繪製裝飾牆（不可通過的場景障礙物）
 * @param {'shelf'|'atm'|'desk'|'counter'|'fishtank'|'console'} decoType
 */
export function drawDecoWall(ctx, x, y, ts, decoType, theme) {
  switch (decoType) {
    case 'shelf':
      _drawShelf(ctx, x, y, ts);
      break;
    case 'atm':
      _drawATM(ctx, x, y, ts);
      break;
    case 'desk':
      _drawDesk(ctx, x, y, ts);
      break;
    case 'counter':
      _drawCounter(ctx, x, y, ts);
      break;
    case 'fishtank':
      _drawFishtank(ctx, x, y, ts);
      break;
    case 'console':
      _drawConsole(ctx, x, y, ts);
      break;
    case 'poster':
      _drawPoster(ctx, x, y, ts, theme);
      break;
    case 'bars':
      _drawBars(ctx, x, y, ts, theme);
      break;
    default:
      // 備用：普通牆壁
      drawWall(ctx, x, y, ts, theme);
      break;
  }
}

/** 商品貨架 */
function _drawShelf(ctx, x, y, ts) {
  // 貨架本體（木色）
  ctx.fillStyle = '#8d6e63';
  ctx.fillRect(x + 2, y + 1, 28, 30);
  ctx.fillStyle = '#6d4c41';
  ctx.fillRect(x + 3, y + 2, 26, 28);

  // 層板（4層）
  const shelfColor = '#a1887f';
  for (let i = 0; i < 4; i++) {
    const sy = y + 3 + i * 7;
    ctx.fillStyle = shelfColor;
    ctx.fillRect(x + 3, sy + 6, 26, 1);

    // 商品（彩色小方塊）
    const colors = [
      ['#f44336', '#4caf50', '#2196f3', '#ff9800'],
      ['#9c27b0', '#00bcd4', '#ff5722', '#8bc34a'],
      ['#ffc107', '#e91e63', '#3f51b5', '#009688'],
      ['#ff5722', '#2196f3', '#4caf50', '#f44336'],
    ];
    for (let c = 0; c < 4; c++) {
      ctx.fillStyle = colors[i][c];
      ctx.fillRect(x + 5 + c * 6, sy + 1, 4, 5);
    }
  }

  // 頂部邊條
  ctx.fillStyle = '#5d4037';
  ctx.fillRect(x + 2, y + 1, 28, 2);
}

/** ATM / 冰櫃 */
function _drawATM(ctx, x, y, ts) {
  // 機身
  ctx.fillStyle = '#78909c';
  ctx.fillRect(x + 4, y + 2, 24, 28);
  ctx.fillStyle = '#607d8b';
  ctx.fillRect(x + 5, y + 3, 22, 26);

  // 螢幕
  ctx.fillStyle = '#0d47a1';
  ctx.fillRect(x + 7, y + 4, 18, 10);
  ctx.fillStyle = '#1565c0';
  ctx.fillRect(x + 8, y + 5, 16, 8);

  // 螢幕文字（橫線模擬）
  ctx.fillStyle = '#42a5f5';
  ctx.fillRect(x + 10, y + 7, 12, 1);
  ctx.fillRect(x + 10, y + 9, 8, 1);
  ctx.fillRect(x + 10, y + 11, 10, 1);

  // 數字鍵盤
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      ctx.fillStyle = '#b0bec5';
      ctx.fillRect(x + 9 + c * 5, y + 16 + r * 3, 3, 2);
    }
  }

  // 出鈔口
  ctx.fillStyle = '#37474f';
  ctx.fillRect(x + 8, y + 26, 16, 3);
  ctx.fillStyle = '#263238';
  ctx.fillRect(x + 9, y + 27, 14, 1);

  // 頂部品牌燈
  ctx.fillStyle = '#4caf50';
  ctx.fillRect(x + 12, y + 2, 8, 1);
}

/** 辦公桌+電腦 */
function _drawDesk(ctx, x, y, ts) {
  // 桌面
  ctx.fillStyle = '#8d6e63';
  ctx.fillRect(x + 2, y + 14, 28, 3);
  // 桌腿
  ctx.fillStyle = '#6d4c41';
  ctx.fillRect(x + 4, y + 17, 3, 13);
  ctx.fillRect(x + 25, y + 17, 3, 13);
  // 桌面板
  ctx.fillStyle = '#a1887f';
  ctx.fillRect(x + 3, y + 14, 26, 2);

  // 螢幕（桌上）
  ctx.fillStyle = '#37474f';
  ctx.fillRect(x + 10, y + 3, 14, 11);
  ctx.fillStyle = '#263238';
  ctx.fillRect(x + 11, y + 4, 12, 9);
  // 螢幕內容
  ctx.fillStyle = '#1a237e';
  ctx.fillRect(x + 12, y + 5, 10, 7);
  // 程式碼行
  ctx.fillStyle = '#4caf50';
  ctx.fillRect(x + 13, y + 6, 6, 1);
  ctx.fillStyle = '#64b5f6';
  ctx.fillRect(x + 13, y + 8, 8, 1);
  ctx.fillStyle = '#ff9800';
  ctx.fillRect(x + 13, y + 10, 5, 1);
  // 螢幕底座
  ctx.fillStyle = '#546e7a';
  ctx.fillRect(x + 14, y + 14, 6, 1);
  ctx.fillRect(x + 15, y + 12, 4, 2);

  // 鍵盤
  ctx.fillStyle = '#455a64';
  ctx.fillRect(x + 4, y + 15, 10, 2);
  // 滑鼠
  ctx.fillStyle = '#90a4ae';
  ctx.fillRect(x + 22, y + 15, 3, 2);
}

/** 銀行櫃台 */
function _drawCounter(ctx, x, y, ts) {
  // 櫃台主體
  ctx.fillStyle = '#5d4037';
  ctx.fillRect(x + 1, y + 10, 30, 20);
  ctx.fillStyle = '#795548';
  ctx.fillRect(x + 2, y + 11, 28, 18);
  // 大理石台面
  ctx.fillStyle = '#e0e0e0';
  ctx.fillRect(x + 1, y + 9, 30, 3);
  ctx.fillStyle = '#bdbdbd';
  ctx.fillRect(x + 1, y + 11, 30, 1);

  // 防彈玻璃
  ctx.fillStyle = 'rgba(200,220,255,0.3)';
  ctx.fillRect(x + 3, y + 1, 26, 9);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(x + 4, y + 2, 2, 7);

  // 玻璃邊框
  ctx.fillStyle = '#9e9e9e';
  ctx.fillRect(x + 3, y + 1, 26, 1);
  ctx.fillRect(x + 3, y + 9, 26, 1);
  ctx.fillRect(x + 3, y + 1, 1, 9);
  ctx.fillRect(x + 28, y + 1, 1, 9);

  // 說話口
  ctx.fillStyle = '#616161';
  ctx.beginPath();
  ctx.arc(x + 16, y + 5, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#424242';
  ctx.beginPath();
  ctx.arc(x + 16, y + 5, 2, 0, Math.PI * 2);
  ctx.fill();

  // 櫃台下方抽屜
  ctx.fillStyle = '#4e342e';
  ctx.fillRect(x + 5, y + 18, 10, 6);
  ctx.fillRect(x + 17, y + 18, 10, 6);
  // 抽屜把手
  ctx.fillStyle = '#ffd700';
  ctx.fillRect(x + 8, y + 20, 4, 1);
  ctx.fillRect(x + 20, y + 20, 4, 1);
}

/** 水族箱 */
function _drawFishtank(ctx, x, y, ts) {
  // 外框（金屬）
  ctx.fillStyle = '#455a64';
  ctx.fillRect(x + 1, y + 1, 30, 28);

  // 水（深藍漸層）
  ctx.fillStyle = '#0d47a1';
  ctx.fillRect(x + 2, y + 2, 28, 26);
  ctx.fillStyle = '#1565c0';
  ctx.fillRect(x + 2, y + 2, 28, 10);

  // 水草
  ctx.fillStyle = '#1b5e20';
  ctx.fillRect(x + 5, y + 18, 2, 10);
  ctx.fillRect(x + 4, y + 16, 4, 3);
  ctx.fillStyle = '#2e7d32';
  ctx.fillRect(x + 22, y + 20, 2, 8);
  ctx.fillRect(x + 21, y + 18, 4, 3);

  // 魚（剪影）
  // 魚1（橘色）
  ctx.fillStyle = '#ff9800';
  ctx.fillRect(x + 10, y + 8, 5, 3);
  ctx.fillRect(x + 8, y + 9, 2, 1);  // 尾巴
  ctx.fillRect(x + 15, y + 9, 1, 1);  // 頭
  // 魚2（紅色）
  ctx.fillStyle = '#f44336';
  ctx.fillRect(x + 18, y + 14, 4, 2);
  ctx.fillRect(x + 17, y + 15, 1, 1);
  ctx.fillRect(x + 22, y + 14, 1, 1);
  // 魚3（黃色小魚）
  ctx.fillStyle = '#ffeb3b';
  ctx.fillRect(x + 12, y + 18, 3, 2);

  // 氣泡
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.beginPath();
  ctx.arc(x + 15, y + 5, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 14, y + 10, 1, 0, Math.PI * 2);
  ctx.fill();

  // 砂石
  ctx.fillStyle = '#d4a574';
  ctx.fillRect(x + 2, y + 26, 28, 2);

  // 底座
  ctx.fillStyle = '#37474f';
  ctx.fillRect(x + 1, y + 28, 30, 2);
}

/** 外星控制台 */
function _drawConsole(ctx, x, y, ts) {
  // 金屬面板底色
  ctx.fillStyle = '#1a1a3a';
  ctx.fillRect(x + 1, y + 8, 30, 22);
  ctx.fillStyle = '#2a2a4a';
  ctx.fillRect(x + 2, y + 9, 28, 20);

  // 頂部顯示面板
  ctx.fillStyle = '#0a0a2a';
  ctx.fillRect(x + 3, y + 1, 26, 8);
  ctx.fillStyle = '#0d0d30';
  ctx.fillRect(x + 4, y + 2, 24, 6);

  // 全息顯示（紫色光線）
  ctx.fillStyle = 'rgba(180,80,255,0.3)';
  ctx.fillRect(x + 6, y + 3, 20, 4);
  // 波形
  ctx.strokeStyle = '#e040fb';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 7, y + 5);
  ctx.lineTo(x + 10, y + 3);
  ctx.lineTo(x + 13, y + 6);
  ctx.lineTo(x + 16, y + 4);
  ctx.lineTo(x + 19, y + 6);
  ctx.lineTo(x + 22, y + 3);
  ctx.lineTo(x + 25, y + 5);
  ctx.stroke();

  // 按鈕區（發光按鈕）
  const btnColors = ['#f44336', '#4caf50', '#2196f3', '#ff9800', '#e040fb', '#00e5ff'];
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      const bx = x + 5 + c * 8;
      const by = y + 12 + r * 7;
      ctx.fillStyle = btnColors[r * 3 + c];
      ctx.beginPath();
      ctx.arc(bx + 3, by + 3, 2, 0, Math.PI * 2);
      ctx.fill();
      // 發光
      ctx.fillStyle = btnColors[r * 3 + c].replace(')', ',0.2)').replace('rgb', 'rgba').replace('#', '');
      // 簡化發光
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = btnColors[r * 3 + c];
      ctx.beginPath();
      ctx.arc(bx + 3, by + 3, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  // 滑桿
  ctx.fillStyle = '#546e7a';
  ctx.fillRect(x + 5, y + 26, 22, 2);
  ctx.fillStyle = '#e040fb';
  ctx.fillRect(x + 12, y + 25, 4, 4);

  // 邊框霓虹
  ctx.fillStyle = 'rgba(180,80,255,0.15)';
  ctx.fillRect(x + 1, y + 8, 30, 1);
  ctx.fillRect(x + 1, y + 29, 30, 1);
  ctx.fillRect(x + 1, y + 8, 1, 22);
  ctx.fillRect(x + 30, y + 8, 1, 22);
}

/** 告示牌/海報牆 */
function _drawPoster(ctx, x, y, ts, theme) {
  // 牆面底色
  const wc = theme ? theme.wallColor : '#5a5a6a';
  ctx.fillStyle = wc;
  ctx.fillRect(x, y, ts, ts);
  ctx.fillStyle = shadeColor(wc, 3);
  ctx.fillRect(x + 1, y + 1, ts - 2, ts - 2);

  // 海報框
  ctx.fillStyle = '#8d6e63';
  ctx.fillRect(x + 4, y + 3, 24, 18);
  ctx.fillStyle = '#efebe9';
  ctx.fillRect(x + 5, y + 4, 22, 16);

  // 海報內容（文字行模擬）
  ctx.fillStyle = '#d32f2f';
  ctx.fillRect(x + 7, y + 6, 14, 3); // 標題（紅色）
  ctx.fillStyle = '#424242';
  ctx.fillRect(x + 7, y + 10, 18, 1);
  ctx.fillRect(x + 7, y + 12, 16, 1);
  ctx.fillRect(x + 7, y + 14, 12, 1);
  ctx.fillRect(x + 7, y + 16, 17, 1);

  // 圖釘
  ctx.fillStyle = '#f44336';
  ctx.beginPath();
  ctx.arc(x + 16, y + 3, 2, 0, Math.PI * 2);
  ctx.fill();

  // 牆面下方裝飾線
  ctx.fillStyle = shadeColor(wc, -8);
  ctx.fillRect(x, y + 24, ts, 1);
  // 踢腳板
  ctx.fillStyle = shadeColor(wc, -12);
  ctx.fillRect(x, y + 28, ts, 4);
}

/** 鐵欄/柵欄（可看穿） */
function _drawBars(ctx, x, y, ts, theme) {
  const fc = theme ? theme.floorColor : '#3a3a4a';

  // 透過柵欄看到的地板底色
  ctx.fillStyle = fc;
  ctx.fillRect(x, y, ts, ts);

  // 上下橫桿
  ctx.fillStyle = '#78909c';
  ctx.fillRect(x, y + 1, ts, 3);
  ctx.fillRect(x, y + ts - 4, ts, 3);
  // 橫桿高光
  ctx.fillStyle = '#b0bec5';
  ctx.fillRect(x, y + 1, ts, 1);
  ctx.fillRect(x, y + ts - 4, ts, 1);

  // 垂直鐵欄（5根）
  for (let i = 0; i < 5; i++) {
    const bx = x + 3 + i * 6;
    // 鐵欄本體
    ctx.fillStyle = '#607d8b';
    ctx.fillRect(bx, y + 1, 3, ts - 2);
    // 高光
    ctx.fillStyle = '#90a4ae';
    ctx.fillRect(bx, y + 1, 1, ts - 2);
    // 暗邊
    ctx.fillStyle = '#455a64';
    ctx.fillRect(bx + 2, y + 1, 1, ts - 2);
  }

  // 中間橫桿
  ctx.fillStyle = '#78909c';
  ctx.fillRect(x, y + ts / 2 - 1, ts, 2);
  ctx.fillStyle = '#b0bec5';
  ctx.fillRect(x, y + ts / 2 - 1, ts, 1);
}

// ── 地板裝飾繪製 ──────────────────────────────────────────

/**
 * 繪製地板裝飾（可通行 tile）
 * 先畫主題地板底色，再疊加裝飾
 */
export function drawFloorDeco(ctx, tileId, x, y, ts, theme) {
  const atm = theme ? theme.atmosphere : 'default';
  const fc = theme ? theme.floorColor : '#3a3a4a';

  // 底色先畫
  drawFloor(ctx, x, y, ts, theme);

  switch (tileId) {
    case 40: _drawFloorLine(ctx, x, y, ts, fc); break;
    case 41: _drawFloorCarpet(ctx, x, y, ts, atm); break;
    case 42: _drawFloorDrain(ctx, x, y, ts); break;
    case 43: _drawFloorLED(ctx, x, y, ts, atm); break;
    case 44: _drawFloorCracked(ctx, x, y, ts, fc); break;
    case 45: _drawFloorStain(ctx, x, y, ts); break;
  }
}

/** 40: 地面標線（黃色虛線） */
function _drawFloorLine(ctx, x, y, ts, fc) {
  ctx.fillStyle = '#ffd600';
  // 水平虛線
  for (let i = 0; i < ts; i += 6) {
    ctx.fillRect(x + i, y + ts / 2, 4, 2);
  }
  // 邊緣白線
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(x, y + 2, ts, 1);
  ctx.fillRect(x, y + ts - 3, ts, 1);
}

/** 41: 地毯（深色方形紋理） */
function _drawFloorCarpet(ctx, x, y, ts, atm) {
  const carpetColor = atm === 'cold_oppressive' ? '#6a6a78' :
                      atm === 'cold_formal' ? '#8a7a6a' :
                      '#5a4a3a';
  const borderColor = shadeColor(carpetColor, -10);

  // 地毯底色
  ctx.fillStyle = carpetColor;
  ctx.fillRect(x + 1, y + 1, ts - 2, ts - 2);
  // 地毯邊
  ctx.fillStyle = borderColor;
  ctx.fillRect(x + 1, y + 1, ts - 2, 1);
  ctx.fillRect(x + 1, y + ts - 2, ts - 2, 1);
  ctx.fillRect(x + 1, y + 1, 1, ts - 2);
  ctx.fillRect(x + ts - 2, y + 1, 1, ts - 2);
  // 編織紋理
  ctx.fillStyle = shadeColor(carpetColor, 5);
  for (let fy = 0; fy < ts - 4; fy += 3) {
    for (let fx = 0; fx < ts - 4; fx += 3) {
      if ((fx + fy) % 6 === 0) {
        ctx.fillRect(x + 2 + fx, y + 2 + fy, 2, 1);
      }
    }
  }
}

/** 42: 排水溝蓋（金屬格柵） */
function _drawFloorDrain(ctx, x, y, ts) {
  // 外框
  ctx.fillStyle = '#616161';
  ctx.fillRect(x + 3, y + 3, ts - 6, ts - 6);
  // 內部暗色
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(x + 4, y + 4, ts - 8, ts - 8);
  // 格柵橫條
  ctx.fillStyle = '#757575';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(x + 5, y + 5 + i * 5, ts - 10, 2);
  }
  // 格柵高光
  ctx.fillStyle = '#9e9e9e';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(x + 5, y + 5 + i * 5, ts - 10, 1);
  }
  // 水漬反光
  ctx.fillStyle = 'rgba(100,150,200,0.1)';
  ctx.fillRect(x + 6, y + 8, 8, 4);
}

/** 43: 地面燈條（發光LED導引線） */
function _drawFloorLED(ctx, x, y, ts, atm) {
  const ledColor = atm === 'eerie_beautiful' ? 'rgba(60,180,255,' :
                   atm === 'scifi_alien' ? 'rgba(180,80,255,' :
                   atm === 'scifi_shock' ? 'rgba(0,230,255,' :
                   'rgba(100,200,100,';

  // 中央燈條
  ctx.fillStyle = ledColor + '0.4)';
  ctx.fillRect(x + 14, y, 4, ts);
  // 發光核心
  ctx.fillStyle = ledColor + '0.7)';
  ctx.fillRect(x + 15, y, 2, ts);
  // 外側光暈
  ctx.fillStyle = ledColor + '0.1)';
  ctx.fillRect(x + 10, y, 12, ts);
  // 間隔暗點（讓燈條不是純色）
  const fc = 'rgba(0,0,0,0.3)';
  ctx.fillStyle = fc;
  ctx.fillRect(x + 14, y + 7, 4, 1);
  ctx.fillRect(x + 14, y + 15, 4, 1);
  ctx.fillRect(x + 14, y + 23, 4, 1);
}

/** 44: 破損地板（裂痕+碎片） */
function _drawFloorCracked(ctx, x, y, ts, fc) {
  const h = tileHash(x, y, 44);

  // 主裂縫
  ctx.strokeStyle = shadeColor(fc, -20);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 6 + h * 8, y + 2);
  ctx.lineTo(x + 14 + h * 4, y + 12);
  ctx.lineTo(x + 10 + h * 6, y + 22);
  ctx.lineTo(x + 18 + h * 4, y + 30);
  ctx.stroke();

  // 支裂縫
  ctx.beginPath();
  ctx.moveTo(x + 14 + h * 4, y + 12);
  ctx.lineTo(x + 22 + h * 3, y + 16);
  ctx.stroke();

  // 碎片/缺角
  ctx.fillStyle = shadeColor(fc, -15);
  ctx.fillRect(x + 8 + Math.floor(h * 10), y + 18, 3, 2);
  ctx.fillRect(x + 20 - Math.floor(h * 6), y + 8, 2, 3);

  // 灰塵
  ctx.fillStyle = shadeColor(fc, -8);
  ctx.fillRect(x + 4, y + 24, 5, 1);
  ctx.fillRect(x + 18, y + 6, 4, 1);
}

/** 45: 血跡/汙漬 */
function _drawFloorStain(ctx, x, y, ts) {
  const h = tileHash(x, y, 45);

  // 主要血漬（不規則形狀）
  ctx.fillStyle = 'rgba(100,20,20,0.35)';
  ctx.beginPath();
  const cx = x + 14 + h * 6;
  const cy = y + 14 + h * 4;
  ctx.arc(cx, cy, 6 + h * 3, 0, Math.PI * 2);
  ctx.fill();

  // 內部深色
  ctx.fillStyle = 'rgba(80,10,10,0.3)';
  ctx.beginPath();
  ctx.arc(cx - 1, cy + 1, 3 + h * 2, 0, Math.PI * 2);
  ctx.fill();

  // 飛濺小點
  ctx.fillStyle = 'rgba(100,20,20,0.25)';
  ctx.beginPath();
  ctx.arc(cx + 8, cy - 4, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx - 6, cy + 5, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // 拖曳痕跡
  if (h > 0.5) {
    ctx.fillStyle = 'rgba(90,15,15,0.2)';
    ctx.fillRect(cx - 2, cy + 5, 4, 8);
  }
}

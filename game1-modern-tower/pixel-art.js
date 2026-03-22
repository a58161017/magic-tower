/**
 * 程式化像素圖生成模組
 * 用 Canvas API 繪製 32x32 的角色/怪物像素圖
 * 每個角色都有獨特的外觀特徵（制服/帽子/工具等）
 */

// ── 工具函數 ──────────────────────────────────────────────

/** 畫一個像素方塊（座標相對於 tile 左上角） */
function px(ctx, x0, y0, rx, ry, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x0 + rx, y0 + ry, w || 1, h || 1);
}

/** 畫矩形 */
function rect(ctx, x0, y0, rx, ry, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x0 + rx, y0 + ry, w, h);
}

/** 畫像素臉（通用基底：膚色頭 + 眼睛） */
function drawFace(ctx, x, y, skinColor, eyeColor) {
  // 頭（6x6，置中偏上）
  rect(ctx, x, y, 13, 4, 6, 6, skinColor);
  // 眼睛
  px(ctx, x, y, 14, 7, 1, 1, eyeColor || '#000');
  px(ctx, x, y, 17, 7, 1, 1, eyeColor || '#000');
}

/** 畫身體（通用基底） */
function drawBody(ctx, x, y, color, w, h) {
  rect(ctx, x, y, 11, 11, w || 10, h || 10, color);
}

/** 畫腿（通用） */
function drawLegs(ctx, x, y, color) {
  rect(ctx, x, y, 12, 21, 3, 7, color);
  rect(ctx, x, y, 17, 21, 3, 7, color);
}

/** 畫鞋子 */
function drawShoes(ctx, x, y, color) {
  rect(ctx, x, y, 11, 27, 4, 3, color);
  rect(ctx, x, y, 17, 27, 4, 3, color);
}

// ── 主角：宅男（4方向） ──────────────────────────────────

export function drawPlayer(ctx, x, y, direction) {
  const skin = '#ffe0b2';
  const hair = '#333333';
  const hoodie = '#00bcd4';
  const pants = '#37474f';
  const shoe = '#212121';

  // 頭髮（蓬鬆宅男頭）
  rect(ctx, x, y, 11, 2, 10, 4, hair);
  rect(ctx, x, y, 10, 4, 12, 2, hair);

  // 臉
  rect(ctx, x, y, 12, 5, 8, 7, skin);

  // 眼睛（根據方向）
  if (direction === 'left') {
    px(ctx, x, y, 13, 8, 2, 2, '#ffffff');
    px(ctx, x, y, 16, 8, 2, 2, '#ffffff');
    px(ctx, x, y, 13, 9, 1, 1, '#000');
    px(ctx, x, y, 16, 9, 1, 1, '#000');
  } else if (direction === 'right') {
    px(ctx, x, y, 14, 8, 2, 2, '#ffffff');
    px(ctx, x, y, 17, 8, 2, 2, '#ffffff');
    px(ctx, x, y, 15, 9, 1, 1, '#000');
    px(ctx, x, y, 18, 9, 1, 1, '#000');
  } else {
    // 正面 / 背面
    px(ctx, x, y, 14, 8, 2, 2, '#ffffff');
    px(ctx, x, y, 17, 8, 2, 2, '#ffffff');
    if (direction !== 'up') {
      px(ctx, x, y, 14, 9, 1, 1, '#000');
      px(ctx, x, y, 17, 9, 1, 1, '#000');
    }
  }

  // 嘴（正面才畫）
  if (direction !== 'up') {
    px(ctx, x, y, 15, 10, 2, 1, '#c68e6e');
  }

  // 帽T外套
  rect(ctx, x, y, 10, 12, 12, 10, hoodie);
  // 口袋
  rect(ctx, x, y, 13, 17, 6, 3, '#00a0b0');
  // 帽T 帽子輪廓（在頭上方）
  rect(ctx, x, y, 10, 3, 2, 3, hoodie);
  rect(ctx, x, y, 20, 3, 2, 3, hoodie);

  // 手臂
  rect(ctx, x, y, 8, 13, 2, 8, hoodie);
  rect(ctx, x, y, 22, 13, 2, 8, hoodie);
  // 手
  rect(ctx, x, y, 8, 20, 2, 2, skin);
  rect(ctx, x, y, 22, 20, 2, 2, skin);

  // 褲子
  rect(ctx, x, y, 11, 22, 5, 5, pants);
  rect(ctx, x, y, 16, 22, 5, 5, pants);

  // 鞋
  rect(ctx, x, y, 10, 27, 5, 3, shoe);
  rect(ctx, x, y, 17, 27, 5, 3, shoe);
}

// ── 怪物繪製函數 ──────────────────────────────────────────

// Tier 1: 低層區（便利商店/街道）─ 綠色系

/** 100: 翹課屁孩 - 短髮+制服+書包 */
function draw100(ctx, x, y) {
  const skin = '#ffe0b2';
  // 頭髮（短刺）
  rect(ctx, x, y, 12, 3, 8, 3, '#555');
  px(ctx, x, y, 14, 2, 1, 1, '#555');
  px(ctx, x, y, 17, 2, 1, 1, '#555');
  // 臉
  rect(ctx, x, y, 13, 5, 6, 6, skin);
  // 眼（挑釁）
  px(ctx, x, y, 14, 7, 2, 1, '#000');
  px(ctx, x, y, 17, 7, 2, 1, '#000');
  // 嘴（壞笑）
  px(ctx, x, y, 15, 9, 3, 1, '#c62828');
  // 制服上衣（白色學生服）
  rect(ctx, x, y, 11, 11, 10, 8, '#e8e8e8');
  rect(ctx, x, y, 15, 11, 2, 8, '#bbb'); // 領帶區
  // 手臂
  rect(ctx, x, y, 9, 12, 2, 7, '#e8e8e8');
  rect(ctx, x, y, 21, 12, 2, 7, '#e8e8e8');
  rect(ctx, x, y, 9, 18, 2, 2, skin);
  rect(ctx, x, y, 21, 18, 2, 2, skin);
  // 褲子
  rect(ctx, x, y, 11, 19, 10, 5, '#37474f');
  // 書包（紅色斜背）
  rect(ctx, x, y, 7, 12, 3, 6, '#d32f2f');
  // 鞋
  drawShoes(ctx, x, y, '#333');
}

/** 101: 超商店員（第87天）- 超商圍裙+名牌 */
function draw101(ctx, x, y) {
  const skin = '#ffe0b2';
  // 頭髮（疲憊亂髮）
  rect(ctx, x, y, 12, 3, 8, 3, '#5d4037');
  rect(ctx, x, y, 11, 4, 1, 2, '#5d4037');
  // 臉
  rect(ctx, x, y, 13, 5, 6, 6, skin);
  // 眼（死魚眼）
  px(ctx, x, y, 14, 7, 2, 2, '#000');
  px(ctx, x, y, 17, 7, 2, 2, '#000');
  px(ctx, x, y, 14, 7, 1, 1, '#fff');
  px(ctx, x, y, 17, 7, 1, 1, '#fff');
  // 嘴（無表情）
  px(ctx, x, y, 15, 10, 2, 1, '#a1887f');
  // 超商制服（綠色）
  rect(ctx, x, y, 11, 11, 10, 10, '#43a047');
  // 圍裙
  rect(ctx, x, y, 12, 14, 8, 7, '#81c784');
  // 名牌
  rect(ctx, x, y, 18, 12, 3, 2, '#fff');
  px(ctx, x, y, 19, 12, 1, 1, '#e53935');
  // 手臂
  rect(ctx, x, y, 9, 12, 2, 7, '#43a047');
  rect(ctx, x, y, 21, 12, 2, 7, '#43a047');
  rect(ctx, x, y, 9, 18, 2, 2, skin);
  rect(ctx, x, y, 21, 18, 2, 2, skin);
  // 褲子
  rect(ctx, x, y, 11, 21, 10, 4, '#263238');
  // 鞋
  drawShoes(ctx, x, y, '#222');
}

/** 102: 趕時間的外送員 - 安全帽+外送箱 */
function draw102(ctx, x, y) {
  const skin = '#ffe0b2';
  // 安全帽（黃色）
  rect(ctx, x, y, 11, 1, 10, 4, '#ffd600');
  rect(ctx, x, y, 10, 3, 12, 2, '#ffd600');
  // 臉
  rect(ctx, x, y, 13, 5, 6, 6, skin);
  // 眼（急躁）
  px(ctx, x, y, 14, 7, 1, 2, '#000');
  px(ctx, x, y, 18, 7, 1, 2, '#000');
  // 嘴（緊繃）
  px(ctx, x, y, 15, 10, 2, 1, '#795548');
  // 外套（綠色外送服）
  rect(ctx, x, y, 11, 11, 10, 10, '#2e7d32');
  // 手臂
  rect(ctx, x, y, 9, 12, 2, 7, '#2e7d32');
  rect(ctx, x, y, 21, 12, 2, 7, '#2e7d32');
  rect(ctx, x, y, 9, 18, 2, 2, skin);
  rect(ctx, x, y, 21, 18, 2, 2, skin);
  // 外送箱（背後橘色方塊）
  rect(ctx, x, y, 22, 10, 7, 8, '#ff6d00');
  rect(ctx, x, y, 23, 11, 5, 6, '#ff8f00');
  // 褲子
  rect(ctx, x, y, 11, 21, 10, 4, '#333');
  // 鞋（運動鞋）
  drawShoes(ctx, x, y, '#f5f5f5');
}

/** 103: 網咖老闆 - 胖+背心+菸 */
function draw103(ctx, x, y) {
  const skin = '#ffcc80';
  // 頭髮（禿頂+兩側）
  rect(ctx, x, y, 11, 4, 3, 3, '#4e342e');
  rect(ctx, x, y, 18, 4, 3, 3, '#4e342e');
  // 臉（較大，胖）
  rect(ctx, x, y, 12, 4, 8, 7, skin);
  // 眼（瞇眼）
  px(ctx, x, y, 14, 7, 2, 1, '#000');
  px(ctx, x, y, 17, 7, 2, 1, '#000');
  // 嘴（叼菸）
  px(ctx, x, y, 14, 9, 3, 1, '#a1887f');
  rect(ctx, x, y, 19, 9, 4, 1, '#e0e0e0'); // 菸
  px(ctx, x, y, 22, 8, 1, 1, '#ff5722'); // 火
  // 背心
  rect(ctx, x, y, 10, 11, 12, 10, '#455a64');
  rect(ctx, x, y, 12, 12, 8, 8, '#37474f');
  // 手臂（粗）
  rect(ctx, x, y, 8, 12, 2, 7, skin);
  rect(ctx, x, y, 22, 12, 2, 7, skin);
  // 褲子
  rect(ctx, x, y, 10, 21, 12, 5, '#263238');
  // 拖鞋
  rect(ctx, x, y, 10, 27, 5, 2, '#795548');
  rect(ctx, x, y, 17, 27, 5, 2, '#795548');
}

/** 104: 便當店戰鬥阿姨 - 圍裙+菜刀+頭巾 */
function draw104(ctx, x, y) {
  const skin = '#ffe0b2';
  // 頭巾（紅色三角巾）
  rect(ctx, x, y, 11, 1, 10, 4, '#e53935');
  px(ctx, x, y, 15, 0, 2, 1, '#e53935');
  // 臉
  rect(ctx, x, y, 12, 4, 8, 7, skin);
  // 眼（銳利）
  px(ctx, x, y, 14, 6, 2, 1, '#000');
  px(ctx, x, y, 17, 6, 2, 1, '#000');
  px(ctx, x, y, 14, 7, 1, 1, '#fff');
  px(ctx, x, y, 18, 7, 1, 1, '#fff');
  // 嘴（笑）
  px(ctx, x, y, 15, 9, 3, 1, '#c62828');
  // 上衣
  rect(ctx, x, y, 11, 11, 10, 9, '#fff9c4');
  // 圍裙
  rect(ctx, x, y, 12, 13, 8, 9, '#ffffff');
  rect(ctx, x, y, 14, 13, 4, 2, '#e8eaf6'); // 口袋
  // 手臂
  rect(ctx, x, y, 9, 12, 2, 7, '#fff9c4');
  rect(ctx, x, y, 21, 12, 2, 7, '#fff9c4');
  // 菜刀（右手持）
  rect(ctx, x, y, 23, 11, 2, 6, '#b0bec5'); // 刀身
  rect(ctx, x, y, 23, 17, 2, 3, '#5d4037'); // 刀柄
  // 褲子
  rect(ctx, x, y, 11, 22, 10, 4, '#37474f');
  drawShoes(ctx, x, y, '#333');
}

// Tier 2: 辦公樓層 ─ 紅色系

/** 110: 眼神死社畜 - 西裝+公事包 */
function draw110(ctx, x, y) {
  const skin = '#ffe0b2';
  // 頭髮（整齊側分）
  rect(ctx, x, y, 12, 2, 8, 4, '#3e2723');
  // 臉
  rect(ctx, x, y, 13, 5, 6, 6, skin);
  // 眼（空洞）
  px(ctx, x, y, 14, 7, 2, 2, '#000');
  px(ctx, x, y, 17, 7, 2, 2, '#000');
  // 眼袋
  px(ctx, x, y, 14, 9, 2, 1, '#d7ccc8');
  px(ctx, x, y, 17, 9, 2, 1, '#d7ccc8');
  // 西裝
  rect(ctx, x, y, 11, 11, 10, 10, '#37474f');
  // 領帶
  rect(ctx, x, y, 15, 11, 2, 7, '#c62828');
  // 白襯衫露出
  rect(ctx, x, y, 14, 11, 1, 4, '#fff');
  rect(ctx, x, y, 17, 11, 1, 4, '#fff');
  // 手臂
  rect(ctx, x, y, 9, 12, 2, 8, '#37474f');
  rect(ctx, x, y, 21, 12, 2, 8, '#37474f');
  // 公事包（左手）
  rect(ctx, x, y, 6, 17, 3, 4, '#5d4037');
  rect(ctx, x, y, 7, 16, 1, 1, '#8d6e63'); // 把手
  // 褲子
  rect(ctx, x, y, 11, 21, 10, 5, '#263238');
  drawShoes(ctx, x, y, '#111');
}

/** 111: 蛋白質狂人 - 背心+大肌肉 */
function draw111(ctx, x, y) {
  const skin = '#ffcc80';
  // 頭髮（短平頭）
  rect(ctx, x, y, 12, 2, 8, 3, '#4e342e');
  // 臉（方形）
  rect(ctx, x, y, 12, 4, 8, 7, skin);
  // 眼（兇）
  px(ctx, x, y, 14, 6, 2, 1, '#000');
  px(ctx, x, y, 17, 6, 2, 1, '#000');
  px(ctx, x, y, 13, 6, 1, 1, '#000'); // 粗眉
  px(ctx, x, y, 19, 6, 1, 1, '#000');
  // 嘴（咬牙）
  px(ctx, x, y, 14, 9, 4, 1, '#fff');
  // 背心
  rect(ctx, x, y, 10, 11, 12, 10, '#e53935');
  rect(ctx, x, y, 12, 11, 8, 3, '#e53935');
  // 大肌肉手臂
  rect(ctx, x, y, 7, 11, 3, 9, skin);
  rect(ctx, x, y, 22, 11, 3, 9, skin);
  rect(ctx, x, y, 7, 19, 3, 2, skin);
  rect(ctx, x, y, 22, 19, 3, 2, skin);
  // 短褲
  rect(ctx, x, y, 10, 21, 12, 4, '#263238');
  // 運動鞋
  drawShoes(ctx, x, y, '#f44336');
}

/** 112: 不會放過你的業務員 - 西裝+名片+笑容 */
function draw112(ctx, x, y) {
  const skin = '#ffe0b2';
  // 頭髮（油頭）
  rect(ctx, x, y, 12, 2, 8, 4, '#1b1b1b');
  px(ctx, x, y, 11, 3, 1, 3, '#1b1b1b'); // 側面
  // 臉
  rect(ctx, x, y, 13, 5, 6, 6, skin);
  // 眼（精明）
  px(ctx, x, y, 14, 7, 1, 1, '#000');
  px(ctx, x, y, 18, 7, 1, 1, '#000');
  // 嘴（微笑）
  px(ctx, x, y, 15, 9, 1, 1, '#c62828');
  px(ctx, x, y, 16, 10, 1, 1, '#c62828');
  px(ctx, x, y, 17, 9, 1, 1, '#c62828');
  // 西裝（深藍）
  rect(ctx, x, y, 11, 11, 10, 10, '#1a237e');
  // 領帶（金色）
  rect(ctx, x, y, 15, 11, 2, 6, '#ffd600');
  // 手臂
  rect(ctx, x, y, 9, 12, 2, 7, '#1a237e');
  rect(ctx, x, y, 21, 12, 2, 7, '#1a237e');
  // 名片（右手舉）
  rect(ctx, x, y, 23, 12, 5, 3, '#fff');
  px(ctx, x, y, 24, 13, 3, 1, '#bbb');
  // 褲子
  rect(ctx, x, y, 11, 21, 10, 5, '#0d1b3e');
  drawShoes(ctx, x, y, '#111');
}

/** 113: 「我要叫你主管」經理 - 西裝+怒臉+手指 */
function draw113(ctx, x, y) {
  const skin = '#ffe0b2';
  // 頭髮（稀疏）
  rect(ctx, x, y, 12, 2, 8, 3, '#5d4037');
  px(ctx, x, y, 14, 2, 1, 1, skin); // 禿
  px(ctx, x, y, 17, 2, 1, 1, skin);
  // 臉
  rect(ctx, x, y, 12, 4, 8, 7, skin);
  // 眼（怒瞪）
  px(ctx, x, y, 14, 6, 2, 2, '#000');
  px(ctx, x, y, 17, 6, 2, 2, '#000');
  px(ctx, x, y, 14, 5, 3, 1, '#000'); // 怒眉
  px(ctx, x, y, 17, 5, 3, 1, '#000');
  // 嘴（大叫）
  rect(ctx, x, y, 15, 9, 3, 2, '#c62828');
  // 西裝（暗紅）
  rect(ctx, x, y, 11, 11, 10, 10, '#4e342e');
  rect(ctx, x, y, 15, 11, 2, 5, '#c62828'); // 領帶
  // 手臂 + 指著你
  rect(ctx, x, y, 9, 12, 2, 5, '#4e342e');
  rect(ctx, x, y, 21, 12, 2, 5, '#4e342e');
  rect(ctx, x, y, 23, 12, 5, 2, skin); // 伸出的手指
  px(ctx, x, y, 27, 12, 2, 1, '#c62828'); // 怒氣
  // 褲子
  rect(ctx, x, y, 11, 21, 10, 5, '#3e2723');
  drawShoes(ctx, x, y, '#222');
}

/** 114: 八點檔反派 - 花襯衫+墨鏡+金鏈 */
function draw114(ctx, x, y) {
  const skin = '#ffcc80';
  // 頭髮（飛機頭）
  rect(ctx, x, y, 12, 1, 8, 4, '#1b1b1b');
  rect(ctx, x, y, 14, 0, 4, 1, '#1b1b1b');
  // 臉
  rect(ctx, x, y, 13, 4, 6, 7, skin);
  // 墨鏡
  rect(ctx, x, y, 13, 6, 3, 2, '#1b1b1b');
  rect(ctx, x, y, 17, 6, 3, 2, '#1b1b1b');
  px(ctx, x, y, 16, 7, 1, 1, '#1b1b1b'); // 鏡架
  // 嘴（冷笑）
  px(ctx, x, y, 15, 9, 3, 1, '#8d6e63');
  // 花襯衫
  rect(ctx, x, y, 11, 11, 10, 10, '#e65100');
  px(ctx, x, y, 13, 13, 2, 2, '#ffd600');
  px(ctx, x, y, 17, 15, 2, 2, '#ffd600');
  px(ctx, x, y, 13, 17, 2, 2, '#ffd600');
  // 金鏈
  rect(ctx, x, y, 14, 11, 4, 1, '#ffd600');
  px(ctx, x, y, 15, 12, 2, 1, '#ffd600');
  // 手臂
  rect(ctx, x, y, 9, 12, 2, 7, '#e65100');
  rect(ctx, x, y, 21, 12, 2, 7, '#e65100');
  // 褲子
  rect(ctx, x, y, 11, 21, 10, 5, '#212121');
  drawShoes(ctx, x, y, '#fff'); // 白鞋
}

// Tier 3: 專業樓層 ─ 紫色系

/** 120: 微笑說不的銀行員 - 襯衫+圍巾+笑容 */
function draw120(ctx, x, y) {
  const skin = '#ffe0b2';
  // 頭髮（盤起）
  rect(ctx, x, y, 12, 1, 8, 5, '#4e342e');
  rect(ctx, x, y, 14, 0, 4, 1, '#4e342e');
  // 臉
  rect(ctx, x, y, 13, 5, 6, 6, skin);
  // 眼（微笑瞇眼）
  px(ctx, x, y, 14, 7, 2, 1, '#000');
  px(ctx, x, y, 17, 7, 2, 1, '#000');
  // 嘴（假笑）
  px(ctx, x, y, 14, 9, 1, 1, '#c62828');
  px(ctx, x, y, 15, 10, 2, 1, '#c62828');
  px(ctx, x, y, 18, 9, 1, 1, '#c62828');
  // 襯衫（白+紫圍巾）
  rect(ctx, x, y, 11, 11, 10, 10, '#ffffff');
  rect(ctx, x, y, 13, 11, 6, 2, '#ab47bc'); // 絲巾
  px(ctx, x, y, 15, 13, 2, 2, '#ab47bc');
  // 手臂
  rect(ctx, x, y, 9, 12, 2, 7, '#ffffff');
  rect(ctx, x, y, 21, 12, 2, 7, '#ffffff');
  // 裙子
  rect(ctx, x, y, 10, 21, 12, 5, '#7b1fa2');
  // 鞋（高跟）
  rect(ctx, x, y, 11, 27, 4, 3, '#4a148c');
  rect(ctx, x, y, 17, 27, 4, 3, '#4a148c');
}

/** 121: 已讀不回的工程師 - 格子衫+眼鏡+筆電 */
function draw121(ctx, x, y) {
  const skin = '#ffe0b2';
  // 頭髮（亂）
  rect(ctx, x, y, 12, 2, 8, 4, '#333');
  px(ctx, x, y, 11, 3, 1, 2, '#333');
  px(ctx, x, y, 20, 3, 1, 2, '#333');
  // 臉
  rect(ctx, x, y, 13, 5, 6, 6, skin);
  // 眼鏡
  rect(ctx, x, y, 13, 6, 3, 3, '#1b1b1b');
  rect(ctx, x, y, 17, 6, 3, 3, '#1b1b1b');
  rect(ctx, x, y, 14, 7, 1, 1, '#fff');
  rect(ctx, x, y, 18, 7, 1, 1, '#fff');
  px(ctx, x, y, 16, 7, 1, 1, '#1b1b1b');
  // 嘴
  px(ctx, x, y, 15, 10, 2, 1, '#a1887f');
  // 格子衫
  rect(ctx, x, y, 11, 11, 10, 10, '#4a148c');
  // 格子紋
  for (let i = 0; i < 4; i++) {
    px(ctx, x, y, 12 + i * 3, 11, 1, 10, '#6a1b9a');
  }
  for (let i = 0; i < 4; i++) {
    px(ctx, x, y, 11, 12 + i * 3, 10, 1, '#6a1b9a');
  }
  // 手臂
  rect(ctx, x, y, 9, 12, 2, 7, '#4a148c');
  rect(ctx, x, y, 21, 12, 2, 7, '#4a148c');
  // 筆電（雙手持）
  rect(ctx, x, y, 9, 18, 14, 2, '#616161');
  rect(ctx, x, y, 10, 16, 12, 2, '#90caf9'); // 螢幕
  // 褲子
  rect(ctx, x, y, 11, 21, 10, 5, '#212121');
  drawShoes(ctx, x, y, '#333');
}

/** 122: 每小時收費的律師 - 正裝+法律書 */
function draw122(ctx, x, y) {
  const skin = '#ffe0b2';
  // 頭髮（整齊後梳）
  rect(ctx, x, y, 12, 2, 8, 4, '#212121');
  // 臉
  rect(ctx, x, y, 13, 5, 6, 6, skin);
  // 眼（冷靜銳利）
  px(ctx, x, y, 14, 7, 1, 1, '#000');
  px(ctx, x, y, 18, 7, 1, 1, '#000');
  // 嘴（嚴肅）
  px(ctx, x, y, 15, 10, 2, 1, '#795548');
  // 正裝（黑色三件式）
  rect(ctx, x, y, 11, 11, 10, 10, '#1a1a2e');
  rect(ctx, x, y, 12, 12, 8, 6, '#263238'); // 馬甲
  rect(ctx, x, y, 15, 11, 2, 6, '#9e9e9e'); // 銀領帶
  // 手臂
  rect(ctx, x, y, 9, 12, 2, 7, '#1a1a2e');
  rect(ctx, x, y, 21, 12, 2, 7, '#1a1a2e');
  // 法律書（左手）
  rect(ctx, x, y, 6, 15, 3, 5, '#4a148c');
  px(ctx, x, y, 7, 16, 1, 3, '#ce93d8'); // 書脊
  // 褲子
  rect(ctx, x, y, 11, 21, 10, 5, '#0d0d1a');
  drawShoes(ctx, x, y, '#111');
}

/** 123: 請配合調查的刑警 - 風衣+警徽 */
function draw123(ctx, x, y) {
  const skin = '#ffe0b2';
  // 頭髮（短髮俐落）
  rect(ctx, x, y, 12, 2, 8, 4, '#1b1b1b');
  // 臉
  rect(ctx, x, y, 13, 5, 6, 6, skin);
  // 眼（銳利）
  px(ctx, x, y, 14, 7, 2, 1, '#000');
  px(ctx, x, y, 17, 7, 2, 1, '#000');
  // 嘴
  px(ctx, x, y, 15, 10, 2, 1, '#8d6e63');
  // 風衣
  rect(ctx, x, y, 10, 11, 12, 14, '#5d4037');
  // 風衣翻領
  rect(ctx, x, y, 11, 11, 3, 3, '#795548');
  rect(ctx, x, y, 18, 11, 3, 3, '#795548');
  // 警徽
  rect(ctx, x, y, 12, 14, 2, 2, '#ffd600');
  px(ctx, x, y, 13, 14, 1, 1, '#ff8f00');
  // 手臂
  rect(ctx, x, y, 8, 12, 2, 9, '#5d4037');
  rect(ctx, x, y, 22, 12, 2, 9, '#5d4037');
  // 褲子
  rect(ctx, x, y, 11, 24, 10, 2, '#3e2723');
  drawShoes(ctx, x, y, '#222');
}

/** 124: 下一位的醫生 - 白袍+聽診器 */
function draw124(ctx, x, y) {
  const skin = '#ffe0b2';
  // 頭髮
  rect(ctx, x, y, 12, 2, 8, 4, '#333');
  // 臉
  rect(ctx, x, y, 13, 5, 6, 6, skin);
  // 眼（專業冷靜）
  px(ctx, x, y, 14, 7, 1, 1, '#000');
  px(ctx, x, y, 18, 7, 1, 1, '#000');
  // 嘴
  px(ctx, x, y, 15, 10, 2, 1, '#a1887f');
  // 白袍
  rect(ctx, x, y, 10, 11, 12, 14, '#ffffff');
  // 口袋+筆
  rect(ctx, x, y, 18, 12, 3, 3, '#e8e8e8');
  px(ctx, x, y, 19, 11, 1, 2, '#1565c0'); // 藍筆
  // 聽診器
  rect(ctx, x, y, 14, 11, 4, 1, '#333');
  px(ctx, x, y, 13, 12, 1, 2, '#333');
  px(ctx, x, y, 18, 12, 1, 2, '#333');
  px(ctx, x, y, 13, 14, 2, 1, '#616161'); // 聽頭
  // 手臂
  rect(ctx, x, y, 8, 12, 2, 8, '#ffffff');
  rect(ctx, x, y, 22, 12, 2, 8, '#ffffff');
  // 裡面（藍色）
  rect(ctx, x, y, 12, 15, 8, 6, '#e3f2fd');
  // 褲子
  rect(ctx, x, y, 11, 24, 10, 2, '#1565c0');
  drawShoes(ctx, x, y, '#fff');
}

// Tier 4: 外星區 ─ 青色系

/** 130: 灰色觀光客 - 灰色外星人+大眼 */
function draw130(ctx, x, y) {
  const body = '#9e9e9e';
  // 大頭
  rect(ctx, x, y, 10, 2, 12, 10, body);
  rect(ctx, x, y, 9, 4, 14, 6, body);
  // 大黑眼
  rect(ctx, x, y, 11, 5, 4, 4, '#000');
  rect(ctx, x, y, 18, 5, 4, 4, '#000');
  // 眼光
  px(ctx, x, y, 12, 6, 1, 1, '#4fc3f7');
  px(ctx, x, y, 19, 6, 1, 1, '#4fc3f7');
  // 小嘴
  px(ctx, x, y, 15, 10, 2, 1, '#757575');
  // 瘦身體
  rect(ctx, x, y, 13, 12, 6, 8, body);
  // 手臂（細長）
  rect(ctx, x, y, 10, 13, 3, 1, body);
  rect(ctx, x, y, 8, 14, 2, 6, body);
  rect(ctx, x, y, 19, 13, 3, 1, body);
  rect(ctx, x, y, 22, 14, 2, 6, body);
  // 三指手
  px(ctx, x, y, 7, 19, 1, 2, body);
  px(ctx, x, y, 9, 19, 1, 2, body);
  px(ctx, x, y, 22, 19, 1, 2, body);
  px(ctx, x, y, 24, 19, 1, 2, body);
  // 腿（細）
  rect(ctx, x, y, 13, 20, 2, 8, body);
  rect(ctx, x, y, 17, 20, 2, 8, body);
  // 觀光相機
  rect(ctx, x, y, 14, 14, 4, 3, '#333');
  px(ctx, x, y, 15, 15, 2, 1, '#4fc3f7');
}

/** 131: 加班的蟲族 - 蟲殼+觸角 */
function draw131(ctx, x, y) {
  const shell = '#00796b';
  const inner = '#4db6ac';
  // 觸角
  px(ctx, x, y, 12, 1, 1, 3, '#26a69a');
  px(ctx, x, y, 11, 1, 1, 1, '#26a69a');
  px(ctx, x, y, 19, 1, 1, 3, '#26a69a');
  px(ctx, x, y, 20, 1, 1, 1, '#26a69a');
  // 頭殼
  rect(ctx, x, y, 11, 3, 10, 6, shell);
  // 複眼
  rect(ctx, x, y, 12, 4, 3, 3, '#ff6f00');
  rect(ctx, x, y, 17, 4, 3, 3, '#ff6f00');
  px(ctx, x, y, 13, 5, 1, 1, '#000');
  px(ctx, x, y, 18, 5, 1, 1, '#000');
  // 顎
  px(ctx, x, y, 14, 8, 4, 1, '#004d40');
  // 胸甲
  rect(ctx, x, y, 10, 9, 12, 8, shell);
  rect(ctx, x, y, 12, 10, 8, 6, inner);
  // 多足（3對）
  rect(ctx, x, y, 7, 10, 3, 2, shell);
  rect(ctx, x, y, 7, 13, 3, 2, shell);
  rect(ctx, x, y, 22, 10, 3, 2, shell);
  rect(ctx, x, y, 22, 13, 3, 2, shell);
  // 腹部
  rect(ctx, x, y, 11, 17, 10, 6, shell);
  rect(ctx, x, y, 13, 18, 6, 4, inner);
  // 腿
  rect(ctx, x, y, 11, 23, 3, 5, shell);
  rect(ctx, x, y, 18, 23, 3, 5, shell);
  // 工具帽（加班概念）
  rect(ctx, x, y, 11, 2, 10, 2, '#ffd600');
}

/** 132: 充電中的射手 - 能量炮+發光 */
function draw132(ctx, x, y) {
  const body = '#0097a7';
  const glow = '#4dd0e1';
  // 頭（方形機械頭）
  rect(ctx, x, y, 12, 2, 8, 7, body);
  // 面罩
  rect(ctx, x, y, 13, 3, 6, 4, '#004d40');
  // 眼（發光）
  rect(ctx, x, y, 14, 4, 2, 2, '#ff1744');
  rect(ctx, x, y, 17, 4, 2, 2, '#ff1744');
  // 身體（裝甲）
  rect(ctx, x, y, 10, 9, 12, 10, body);
  // 胸部發光核心
  rect(ctx, x, y, 14, 11, 4, 3, glow);
  px(ctx, x, y, 15, 12, 2, 1, '#fff');
  // 手臂（右手是炮）
  rect(ctx, x, y, 8, 10, 2, 8, body);
  rect(ctx, x, y, 22, 10, 4, 3, body); // 炮管
  rect(ctx, x, y, 25, 10, 3, 3, glow); // 炮口
  rect(ctx, x, y, 22, 13, 2, 5, body);
  // 腿（裝甲腿）
  rect(ctx, x, y, 11, 19, 4, 8, body);
  rect(ctx, x, y, 17, 19, 4, 8, body);
  // 腳
  rect(ctx, x, y, 10, 26, 5, 2, '#004d40');
  rect(ctx, x, y, 17, 26, 5, 2, '#004d40');
}

/** 133: 已讀你腦袋的控制者 - 浮空+腦波光環 */
function draw133(ctx, x, y) {
  const body = '#00695c';
  const psychic = '#b388ff';
  // 腦波光環
  ctx.strokeStyle = psychic;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x + 16, y + 8, 10, 0, Math.PI * 2);
  ctx.stroke();
  // 大頭（蛋形）
  rect(ctx, x, y, 10, 3, 12, 10, body);
  rect(ctx, x, y, 11, 2, 10, 2, body);
  // 大眼（全紫）
  rect(ctx, x, y, 11, 5, 4, 4, psychic);
  rect(ctx, x, y, 17, 5, 4, 4, psychic);
  px(ctx, x, y, 12, 6, 2, 2, '#fff');
  px(ctx, x, y, 18, 6, 2, 2, '#fff');
  // 身體（袍子）
  rect(ctx, x, y, 11, 13, 10, 10, '#004d40');
  rect(ctx, x, y, 13, 14, 6, 4, '#00695c');
  // 浮空效果（腳不著地，陰影）
  rect(ctx, x, y, 12, 26, 8, 1, '#1a1a1a');
  // 手臂（展開）
  rect(ctx, x, y, 7, 14, 4, 2, body);
  rect(ctx, x, y, 21, 14, 4, 2, body);
  // 手上能量球
  px(ctx, x, y, 6, 14, 2, 2, psychic);
  px(ctx, x, y, 24, 14, 2, 2, psychic);
}

/** 134: 出差到地球的指揮官 (Boss) - 大型+紅色披風+王冠 */
function draw134(ctx, x, y) {
  const body = '#b71c1c';
  const armor = '#d32f2f';
  const gold = '#ffd600';
  // 王冠
  rect(ctx, x, y, 11, 0, 10, 3, gold);
  px(ctx, x, y, 12, 0, 1, 1, '#ff1744');
  px(ctx, x, y, 15, 0, 2, 1, '#ff1744');
  px(ctx, x, y, 19, 0, 1, 1, '#ff1744');
  // 頭
  rect(ctx, x, y, 11, 3, 10, 7, '#616161');
  // 面罩（V形紅眼）
  rect(ctx, x, y, 12, 4, 8, 4, '#212121');
  rect(ctx, x, y, 13, 5, 2, 2, '#ff1744');
  rect(ctx, x, y, 17, 5, 2, 2, '#ff1744');
  // 身體（大型裝甲）
  rect(ctx, x, y, 8, 10, 16, 12, armor);
  rect(ctx, x, y, 10, 11, 12, 10, body);
  // 胸部標記
  rect(ctx, x, y, 14, 12, 4, 4, gold);
  px(ctx, x, y, 15, 13, 2, 2, '#ff1744');
  // 披風
  rect(ctx, x, y, 6, 10, 3, 14, '#b71c1c');
  rect(ctx, x, y, 23, 10, 3, 14, '#b71c1c');
  // 手臂（重裝）
  rect(ctx, x, y, 5, 11, 3, 8, armor);
  rect(ctx, x, y, 24, 11, 3, 8, armor);
  // 爪
  px(ctx, x, y, 4, 18, 2, 2, '#ff1744');
  px(ctx, x, y, 26, 18, 2, 2, '#ff1744');
  // 腿
  rect(ctx, x, y, 10, 22, 5, 6, body);
  rect(ctx, x, y, 17, 22, 5, 6, body);
  // 靴
  rect(ctx, x, y, 9, 27, 6, 3, '#212121');
  rect(ctx, x, y, 17, 27, 6, 3, '#212121');
}

// ── NPC 繪製 ──────────────────────────────────────────────

/** 200: 商店 NPC - 販賣機造型 */
export function drawNPC200(ctx, x, y) {
  // 販賣機外殼
  rect(ctx, x, y, 6, 2, 20, 26, '#5c6bc0');
  rect(ctx, x, y, 7, 3, 18, 24, '#3f51b5');
  // 顯示面板
  rect(ctx, x, y, 9, 4, 14, 8, '#e8eaf6');
  // 飲料格（3行3列）
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const colors = ['#f44336', '#4caf50', '#2196f3', '#ff9800', '#9c27b0', '#00bcd4', '#ff5722', '#8bc34a', '#ffc107'];
      rect(ctx, x, y, 10 + c * 4, 5 + r * 2, 3, 1, colors[r * 3 + c]);
    }
  }
  // 投幣口
  rect(ctx, x, y, 22, 14, 2, 3, '#ffd600');
  // 取物口
  rect(ctx, x, y, 9, 20, 14, 5, '#1a237e');
  rect(ctx, x, y, 10, 21, 12, 3, '#000');
  // 腳
  rect(ctx, x, y, 8, 28, 4, 2, '#455a64');
  rect(ctx, x, y, 20, 28, 4, 2, '#455a64');
}

/** 201: 對話 NPC - 神秘老人/守衛 */
export function drawNPC201(ctx, x, y) {
  const skin = '#ffe0b2';
  const robe = '#7e57c2';
  // 兜帽
  rect(ctx, x, y, 10, 1, 12, 8, robe);
  rect(ctx, x, y, 9, 4, 14, 3, robe);
  // 臉（陰影中）
  rect(ctx, x, y, 12, 4, 8, 6, '#1a1a2e');
  // 眼（發光）
  px(ctx, x, y, 14, 6, 2, 1, '#ffd600');
  px(ctx, x, y, 17, 6, 2, 1, '#ffd600');
  // 長袍
  rect(ctx, x, y, 9, 10, 14, 16, robe);
  rect(ctx, x, y, 11, 11, 10, 14, '#673ab7');
  // 腰帶
  rect(ctx, x, y, 10, 16, 12, 1, '#ffd600');
  // 手臂
  rect(ctx, x, y, 7, 12, 3, 6, robe);
  rect(ctx, x, y, 22, 12, 3, 6, robe);
  // 拐杖
  rect(ctx, x, y, 24, 8, 2, 20, '#8d6e63');
  rect(ctx, x, y, 23, 7, 4, 2, '#ffd600');
}

/** shop_owner: 神秘店長 - 暗色長袍 + 帽子 */
function drawNPC_shop_owner(ctx, x, y) {
  const robe = '#2c2c54';
  const hat = '#1a1a3e';
  // 高帽
  rect(ctx, x, y, 12, 0, 8, 4, hat);
  rect(ctx, x, y, 10, 4, 12, 3, hat);
  // 臉（蒼白）
  rect(ctx, x, y, 12, 7, 8, 5, '#d5c4a1');
  // 深邃的眼
  px(ctx, x, y, 14, 9, 1, 1, '#ff4444');
  px(ctx, x, y, 17, 9, 1, 1, '#ff4444');
  // 微笑
  px(ctx, x, y, 14, 11, 4, 1, '#333');
  // 長袍
  rect(ctx, x, y, 9, 12, 14, 14, robe);
  rect(ctx, x, y, 11, 13, 10, 12, '#3d3d6b');
  // 胸前寶石扣
  px(ctx, x, y, 15, 14, 2, 2, '#ffd700');
  // 腰帶
  rect(ctx, x, y, 10, 19, 12, 1, '#8b7355');
  // 手臂
  rect(ctx, x, y, 7, 14, 3, 8, robe);
  rect(ctx, x, y, 22, 14, 3, 8, robe);
  // 鞋
  rect(ctx, x, y, 10, 26, 5, 3, '#1a1a1a');
  rect(ctx, x, y, 17, 26, 5, 3, '#1a1a1a');
}

/** fortune_teller: 算命師 - 頭巾 + 水晶球 */
function drawNPC_fortune_teller(ctx, x, y) {
  const wrap = '#9c27b0';
  // 頭巾
  rect(ctx, x, y, 10, 2, 12, 4, wrap);
  rect(ctx, x, y, 9, 4, 14, 3, '#7b1fa2');
  // 頭巾垂飾
  px(ctx, x, y, 9, 7, 2, 3, wrap);
  px(ctx, x, y, 21, 7, 2, 3, wrap);
  // 臉
  rect(ctx, x, y, 12, 5, 8, 6, '#ffe0b2');
  // 神秘眼（紫色）
  px(ctx, x, y, 14, 7, 1, 1, '#7c4dff');
  px(ctx, x, y, 17, 7, 1, 1, '#7c4dff');
  // 身體（暗紫色衣服）
  rect(ctx, x, y, 10, 11, 12, 10, '#4a148c');
  rect(ctx, x, y, 11, 12, 10, 8, '#6a1b9a');
  // 手臂
  rect(ctx, x, y, 7, 13, 4, 6, '#4a148c');
  rect(ctx, x, y, 21, 13, 4, 6, '#4a148c');
  // 水晶球（手中）
  ctx.fillStyle = 'rgba(100,180,255,0.4)';
  ctx.beginPath();
  ctx.arc(x + 8, y + 21, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(200,220,255,0.6)';
  ctx.beginPath();
  ctx.arc(x + 7, y + 20, 2, 0, Math.PI * 2);
  ctx.fill();
  // 裙擺
  rect(ctx, x, y, 9, 21, 14, 5, '#4a148c');
  // 鞋
  rect(ctx, x, y, 10, 26, 5, 3, '#311b92');
  rect(ctx, x, y, 17, 26, 5, 3, '#311b92');
}

/** aquarium_keeper: 水族館飼育員 - 藍色工作服 + 水桶 */
function drawNPC_aquarium_keeper(ctx, x, y) {
  // 頭髮（短髮）
  rect(ctx, x, y, 12, 3, 8, 3, '#5d4037');
  // 臉
  rect(ctx, x, y, 12, 5, 8, 6, '#ffe0b2');
  px(ctx, x, y, 14, 7, 1, 1, '#000');
  px(ctx, x, y, 17, 7, 1, 1, '#000');
  // 微笑
  px(ctx, x, y, 15, 9, 2, 1, '#c68c53');
  // 藍色工作服
  rect(ctx, x, y, 10, 11, 12, 12, '#0277bd');
  rect(ctx, x, y, 11, 12, 10, 10, '#0288d1');
  // 口袋
  rect(ctx, x, y, 12, 15, 4, 3, '#01579b');
  // 名牌
  rect(ctx, x, y, 17, 13, 4, 2, '#ffffff');
  // 手臂
  rect(ctx, x, y, 7, 13, 4, 7, '#0277bd');
  rect(ctx, x, y, 21, 13, 4, 7, '#0277bd');
  // 水桶（右手持）
  rect(ctx, x, y, 23, 18, 6, 7, '#78909c');
  rect(ctx, x, y, 24, 19, 4, 5, '#4fc3f7');
  // 手把
  rect(ctx, x, y, 24, 17, 4, 1, '#546e7a');
  // 腿
  rect(ctx, x, y, 11, 23, 4, 4, '#01579b');
  rect(ctx, x, y, 17, 23, 4, 4, '#01579b');
  // 雨靴
  rect(ctx, x, y, 10, 27, 6, 3, '#ffeb3b');
  rect(ctx, x, y, 16, 27, 6, 3, '#ffeb3b');
}

/** mutant_fish_monitor: 監控螢幕（非人形） */
function drawNPC_monitor(ctx, x, y) {
  // 底座
  rect(ctx, x, y, 12, 25, 8, 3, '#37474f');
  rect(ctx, x, y, 10, 28, 12, 2, '#455a64');
  // 支架
  rect(ctx, x, y, 15, 22, 2, 4, '#546e7a');
  // 螢幕外框
  rect(ctx, x, y, 5, 3, 22, 19, '#263238');
  rect(ctx, x, y, 6, 4, 20, 17, '#37474f');
  // 螢幕
  rect(ctx, x, y, 7, 5, 18, 15, '#0a1929');
  // 螢幕內容：波形圖
  ctx.strokeStyle = '#4caf50';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 8, y + 12);
  ctx.lineTo(x + 11, y + 8);
  ctx.lineTo(x + 14, y + 14);
  ctx.lineTo(x + 17, y + 9);
  ctx.lineTo(x + 20, y + 13);
  ctx.lineTo(x + 23, y + 10);
  ctx.stroke();
  // 警告文字（紅點）
  px(ctx, x, y, 8, 17, 2, 2, '#f44336');
  // 狀態燈
  px(ctx, x, y, 24, 6, 2, 2, '#4caf50');
}

/** detective_npc: 友方刑警 - 藍色調長風衣 */
function drawNPC_detective(ctx, x, y) {
  // 頭髮
  rect(ctx, x, y, 12, 3, 8, 4, '#1a1a2e');
  // 臉
  rect(ctx, x, y, 12, 5, 8, 6, '#ffe0b2');
  // 墨鏡
  rect(ctx, x, y, 13, 7, 3, 2, '#000');
  rect(ctx, x, y, 17, 7, 3, 2, '#000');
  // 墨鏡反光
  px(ctx, x, y, 13, 7, 1, 1, '#4488ff');
  // 嚴肅嘴巴
  px(ctx, x, y, 15, 10, 2, 1, '#c68c53');
  // 藍色長風衣
  rect(ctx, x, y, 8, 11, 16, 15, '#1565c0');
  rect(ctx, x, y, 10, 12, 12, 13, '#1976d2');
  // 翻領
  rect(ctx, x, y, 12, 11, 3, 3, '#0d47a1');
  rect(ctx, x, y, 17, 11, 3, 3, '#0d47a1');
  // 手臂
  rect(ctx, x, y, 6, 13, 3, 8, '#1565c0');
  rect(ctx, x, y, 23, 13, 3, 8, '#1565c0');
  // 手（膚色）
  rect(ctx, x, y, 6, 21, 3, 2, '#ffe0b2');
  rect(ctx, x, y, 23, 21, 3, 2, '#ffe0b2');
  // 警徽（金色）
  px(ctx, x, y, 19, 14, 2, 2, '#ffd700');
  // 腿
  rect(ctx, x, y, 11, 26, 4, 3, '#0d47a1');
  rect(ctx, x, y, 17, 26, 4, 3, '#0d47a1');
  // 鞋
  rect(ctx, x, y, 10, 29, 5, 2, '#111');
  rect(ctx, x, y, 17, 29, 5, 2, '#111');
}

/** strange_patient: 詭異病患 - 病服 + 詭異眼神 */
function drawNPC_patient(ctx, x, y) {
  // 蓬亂頭髮
  rect(ctx, x, y, 11, 2, 10, 5, '#4e342e');
  px(ctx, x, y, 10, 3, 1, 3, '#4e342e');
  px(ctx, x, y, 21, 4, 1, 2, '#4e342e');
  // 臉（蒼白）
  rect(ctx, x, y, 12, 5, 8, 6, '#e0d8c8');
  // 詭異眼（一大一小，不對稱）
  px(ctx, x, y, 13, 7, 2, 2, '#000');
  px(ctx, x, y, 18, 7, 1, 1, '#000');
  // 紅色瞳孔
  px(ctx, x, y, 14, 8, 1, 1, '#ff0000');
  // 嘴（歪斜）
  px(ctx, x, y, 14, 10, 3, 1, '#666');
  // 病服（淺藍條紋）
  rect(ctx, x, y, 10, 11, 12, 14, '#b3e5fc');
  for (let i = 0; i < 7; i++) {
    rect(ctx, x, y, 10, 12 + i * 2, 12, 1, '#81d4fa');
  }
  // 手臂（病服）
  rect(ctx, x, y, 7, 13, 4, 6, '#b3e5fc');
  rect(ctx, x, y, 21, 13, 4, 6, '#b3e5fc');
  // 吊點滴架（右側）
  rect(ctx, x, y, 26, 2, 1, 22, '#bdbdbd');
  rect(ctx, x, y, 24, 1, 5, 1, '#bdbdbd');
  // 點滴袋
  rect(ctx, x, y, 25, 3, 3, 4, '#e8f5e9');
  // 腿
  rect(ctx, x, y, 11, 25, 4, 3, '#b3e5fc');
  rect(ctx, x, y, 17, 25, 4, 3, '#b3e5fc');
  // 拖鞋
  rect(ctx, x, y, 10, 28, 6, 2, '#ffffff');
  rect(ctx, x, y, 16, 28, 6, 2, '#ffffff');
}

/** alien_commander: 外星指揮官（Boss 縮小版） */
function drawNPC_alien_commander(ctx, x, y) {
  // 頭（灰色外星人）
  rect(ctx, x, y, 11, 2, 10, 8, '#9e9e9e');
  rect(ctx, x, y, 10, 4, 12, 4, '#bdbdbd');
  // 大眼
  rect(ctx, x, y, 12, 5, 3, 3, '#000');
  rect(ctx, x, y, 17, 5, 3, 3, '#000');
  px(ctx, x, y, 13, 6, 2, 1, '#76ff03');
  px(ctx, x, y, 18, 6, 2, 1, '#76ff03');
  // 小皇冠
  rect(ctx, x, y, 12, 0, 8, 3, '#ffd700');
  px(ctx, x, y, 13, 0, 1, 1, '#ff6f00');
  px(ctx, x, y, 16, 0, 1, 1, '#ff6f00');
  px(ctx, x, y, 19, 0, 1, 1, '#ff6f00');
  // 盔甲（紫色系）
  rect(ctx, x, y, 9, 10, 14, 12, '#4a148c');
  rect(ctx, x, y, 10, 11, 12, 10, '#6a1b9a');
  // 肩甲
  rect(ctx, x, y, 6, 10, 4, 4, '#7b1fa2');
  rect(ctx, x, y, 22, 10, 4, 4, '#7b1fa2');
  // 胸前發光寶石
  px(ctx, x, y, 15, 14, 2, 2, '#e040fb');
  ctx.fillStyle = 'rgba(224,64,251,0.3)';
  ctx.beginPath();
  ctx.arc(x + 16, y + 15, 3, 0, Math.PI * 2);
  ctx.fill();
  // 手臂
  rect(ctx, x, y, 5, 14, 3, 6, '#4a148c');
  rect(ctx, x, y, 24, 14, 3, 6, '#4a148c');
  // 腿
  rect(ctx, x, y, 11, 22, 4, 5, '#311b92');
  rect(ctx, x, y, 17, 22, 4, 5, '#311b92');
  // 靴子
  rect(ctx, x, y, 10, 27, 5, 3, '#1a0033');
  rect(ctx, x, y, 17, 27, 5, 3, '#1a0033');
}

// ── NPC 名稱對照表 ──────────────────────────────────────────

const npcIdDrawMap = {
  'shop_owner': drawNPC_shop_owner,
  'fortune_teller': drawNPC_fortune_teller,
  'vending_machine': drawNPC200,
  'vending_machine_4f': drawNPC200,
  'aquarium_keeper': drawNPC_aquarium_keeper,
  'mutant_fish_monitor': drawNPC_monitor,
  'detective_npc': drawNPC_detective,
  'strange_patient': drawNPC_patient,
  'alien_commander': drawNPC_alien_commander,
  'alien_commander_dialog': drawNPC_alien_commander,
};

// ── 繪製分發 ──────────────────────────────────────────────

const monsterDrawMap = {
  100: draw100,
  101: draw101,
  102: draw102,
  103: draw103,
  104: draw104,
  110: draw110,
  111: draw111,
  112: draw112,
  113: draw113,
  114: draw114,
  120: draw120,
  121: draw121,
  122: draw122,
  123: draw123,
  124: draw124,
  130: draw130,
  131: draw131,
  132: draw132,
  133: draw133,
  134: draw134,
};

const npcDrawMap = {
  200: drawNPC200,
  201: drawNPC201,
};

/**
 * 繪製怪物像素圖
 * @returns {boolean} 是否成功繪製（false = 無此 ID 的繪製函數）
 */
export function drawMonster(ctx, tileId, x, y) {
  const fn = monsterDrawMap[tileId];
  if (fn) {
    fn(ctx, x, y);
    return true;
  }
  return false;
}

/**
 * 繪製 NPC 像素圖
 * @param {string} [npcId] - NPC 事件 ID（優先使用）
 * @param {number} tileId - tile ID（備用）
 * @returns {boolean} 是否成功繪製
 */
export function drawNPC(ctx, tileId, x, y, npcId) {
  // 優先使用 npcId 查找
  if (npcId) {
    const fn = npcIdDrawMap[npcId];
    if (fn) {
      fn(ctx, x, y);
      return true;
    }
  }
  // 備用：按 tileId 查找
  const fn = npcDrawMap[tileId];
  if (fn) {
    fn(ctx, x, y);
    return true;
  }
  return false;
}

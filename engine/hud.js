/**
 * HUD - 左側屬性面板、訊息列、怪物資訊
 * 依據 docs/ui-spec.md 規格實作
 */
export class HUD {
  /**
   * @param {import('./renderer.js').Renderer} renderer
   * @param {import('./event-bus.js').EventBus} eventBus
   * @param {object} layout - UI 佈局常數
   */
  constructor(renderer, eventBus, layout) {
    this.renderer = renderer;
    this.ctx = renderer.ctx;
    this.eventBus = eventBus;
    this.L = layout;

    // 訊息記錄
    this._messages = [];
    this._maxMessages = 50;
    this._visibleMessages = 5;

    // 相鄰怪物資訊
    this._monsterInfo = null; // { name, hp, atk, def, color, isBoss }

    // 動畫用時間
    this._blinkTimer = 0;

    // 綁定事件
    this._bindEvents();
  }

  _bindEvents() {
    this.eventBus.on('combat_resolved', (data) => {
      this.addMessage(`擊敗「${data.enemy.name}」，損失 ${data.result.playerDamage} HP`, 'damage');
      if (data.goldGained > 0) {
        this.addMessage(`獲得 ${data.goldGained} 金幣`, 'gain');
      }
    });

    this.eventBus.on('item_picked', (data) => {
      if (data.type === 'key') {
        const keyNames = { yellow: '黃色', blue: '藍色', red: '紅色' };
        this.addMessage(`撿到${keyNames[data.key] || ''}門禁卡`, 'gain');
      } else {
        const itemNames = {
          20: '能量飲料（小）HP+200',
          21: '能量飲料（大）HP+500',
          22: '攻擊寶石 ATK+3',
          23: '防禦寶石 DEF+3',
          24: '鐵管 ATK+10',
          25: '聖劍 ATK+20',
          26: '防刺背心 DEF+10',
          27: '聖盾 DEF+20',
        };
        const name = itemNames[data.tileId] || '道具';
        this.addMessage(`獲得 ${name}`, 'gain');
      }
    });

    this.eventBus.on('door_opened', (data) => {
      const keyNames = { yellow: '黃色', blue: '藍色', red: '紅色' };
      this.addMessage(`使用${keyNames[data.doorType]}門禁卡開門`, 'system');
    });

    this.eventBus.on('floor_changed', (data) => {
      if (data.from != null) {
        const dir = data.to > data.from ? '上' : '下';
        this.addMessage(`移動到第 ${data.to} 層（${dir}樓）`, 'system');
      }
    });
  }

  // ── 訊息系統 ──────────────────────────────────────────

  /**
   * 新增訊息
   * @param {string} text
   * @param {'normal'|'damage'|'gain'|'system'|'danger'} type
   */
  addMessage(text, type = 'normal') {
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    this._messages.push({ text, type, time });
    if (this._messages.length > this._maxMessages) {
      this._messages.shift();
    }
  }

  // ── 怪物資訊 ──────────────────────────────────────────

  /**
   * 設定相鄰怪物資訊（只顯示基本屬性，不顯示戰鬥預測）
   * @param {object|null} data - { name, hp, atk, def, color, isBoss } 或 null 清除
   */
  setMonsterInfo(data) {
    this._monsterInfo = data;
  }

  // ── 更新（動畫計時器）───────────────────────────────

  update(dt) {
    this._blinkTimer += dt;
    if (this._blinkTimer > 1) this._blinkTimer -= 1;
  }

  // ── 渲染 ──────────────────────────────────────────────

  /**
   * 渲染所有 UI 元素
   * @param {object} player - 玩家物件
   * @param {object} floorInfo - { floor, theme }
   */
  render(player, floorInfo) {
    this._renderHUDPanel(player, floorInfo);
    this._renderMessageBar();
    this._renderMonsterInfo();
  }

  // ── HUD 左側面板 ──────────────────────────────────────

  _renderHUDPanel(player, floorInfo) {
    const { renderer, L } = this;
    const ctx = this.ctx;

    // 面板背景
    renderer.drawPanel(L.HUD_X, L.HUD_Y, L.HUD_W, L.HUD_H, {
      fillColor: L.PANEL_BG,
      borderColor: L.BORDER,
      borderWidth: 2,
    });

    const pad = 12;
    const x = L.HUD_X + pad;
    const innerW = L.HUD_W - pad * 2;
    let y = L.HUD_Y + pad;

    // ── 樓層標題
    const floorLabel = floorInfo.name || this._getFloorLabel(floorInfo.floor, floorInfo.theme);
    renderer.drawText(floorLabel, L.HUD_X + L.HUD_W / 2, y, {
      font: 'bold 14px monospace',
      color: L.TEXT_SECONDARY,
      align: 'center',
    });
    y += 24;

    // 分隔線
    this._drawSeparator(x, y, innerW);
    y += 8;

    // ── 角色圖示 (色塊)
    const iconSize = 56;
    const iconX = L.HUD_X + (L.HUD_W - iconSize) / 2;
    renderer.drawRect(iconX, y, iconSize, iconSize, '#00e5ff');
    renderer.drawRect(iconX + 2, y + 2, iconSize - 4, iconSize - 4, '#0097a7');
    renderer.drawRect(iconX + 6, y + 6, iconSize - 12, iconSize - 12, '#00e5ff');
    y += iconSize + 8;

    // 分隔線
    this._drawSeparator(x, y, innerW);
    y += 12;

    // ── 屬性列
    const stats = [
      { label: 'HP',   value: player.hp,   color: L.HP_COLOR,   maxGuess: Math.max(player.hp, 1000) },
      { label: 'ATK',  value: player.atk,  color: L.ATK_COLOR,  maxGuess: Math.max(player.atk, 100) },
      { label: 'DEF',  value: player.def,  color: L.DEF_COLOR,  maxGuess: Math.max(player.def, 100) },
      { label: 'GOLD', value: player.gold, color: L.GOLD_COLOR, maxGuess: Math.max(player.gold, 100) },
    ];

    for (const stat of stats) {
      this._renderStatRow(x, y, innerW, stat);
      y += 24;
    }

    y += 4;

    // 分隔線
    this._drawSeparator(x, y, innerW);
    y += 12;

    // ── 鑰匙區
    renderer.drawText('門禁卡', x, y, {
      font: '12px monospace',
      color: L.TEXT_MUTED,
    });
    y += 20;

    const keyItems = [
      { label: '黃卡', count: player.keys.yellow || 0, color: '#ffd700' },
      { label: '藍卡', count: player.keys.blue || 0,   color: '#4ea8de' },
      { label: '紅卡', count: player.keys.red || 0,    color: '#e94560' },
    ];

    for (const key of keyItems) {
      // 色塊
      renderer.drawRect(x, y + 1, 12, 12, key.color);
      // 標籤
      renderer.drawText(key.label, x + 18, y, {
        font: '12px monospace',
        color: L.TEXT_LABEL,
      });
      // 數量
      renderer.drawText(`x ${key.count}`, x + 60, y, {
        font: '12px monospace',
        color: key.count > 0 ? L.TEXT_PRIMARY : L.TEXT_MUTED,
      });
      y += 20;
    }

    y += 4;

    // 分隔線
    this._drawSeparator(x, y, innerW);
    y += 12;

    // ── 操作提示
    const hints = [
      '[方向鍵] 移動',
      '[空白鍵] 確認',
      '[Shift+S] 存檔',
      '[Shift+L] 讀檔',
      '[M] 怪物圖鑑',
    ];
    for (const hint of hints) {
      renderer.drawText(hint, x, y, {
        font: '10px monospace',
        color: L.TEXT_MUTED,
      });
      y += 16;
    }
  }

  _renderStatRow(x, y, innerW, stat) {
    const { renderer, L } = this;
    const labelW = 40;
    const barX = x + labelW + 4;
    const barW = innerW - labelW - 50;
    const barH = 10;
    const barY = y + 4;

    // 標籤
    renderer.drawText(stat.label, x, y, {
      font: 'bold 12px monospace',
      color: L.TEXT_LABEL,
    });

    // 條背景
    renderer.drawRect(barX, barY, barW, barH, '#0a0a1a');

    // 條填充
    const ratio = Math.min(stat.value / stat.maxGuess, 1);
    if (ratio > 0) {
      renderer.drawRect(barX, barY, Math.max(barW * ratio, 2), barH, stat.color);
    }

    // 數值
    renderer.drawText(`${stat.value}`, x + innerW, y, {
      font: '12px monospace',
      color: stat.color,
      align: 'right',
    });
  }

  // ── 訊息列 ────────────────────────────────────────────

  _renderMessageBar() {
    const { renderer, L } = this;

    // 背景
    renderer.drawPanel(L.MSG_X, L.MSG_Y, L.MSG_W, L.MSG_H, {
      fillColor: L.PANEL_BG,
      borderColor: L.BORDER,
      borderWidth: 2,
    });

    const pad = 8;
    const x = L.MSG_X + pad;
    let y = L.MSG_Y + pad;
    const lineH = 18;

    // 標題
    renderer.drawText('-- 訊息紀錄 --', x, y, {
      font: '10px monospace',
      color: L.TEXT_MUTED,
    });
    y += lineH;

    // 顯示最近的訊息
    const visible = this._messages.slice(-this._visibleMessages);
    const totalVisible = visible.length;

    for (let i = 0; i < visible.length; i++) {
      const msg = visible[i];
      const age = totalVisible - 1 - i; // 0 = newest
      const color = this._getMessageColor(msg.type, age);

      renderer.drawText(`[${msg.time}] ${msg.text}`, x, y, {
        font: '12px monospace',
        color,
      });
      y += lineH;
    }

    // 如果沒有訊息，顯示提示
    if (this._messages.length === 0) {
      renderer.drawText('移動角色來開始冒險...', x, y, {
        font: '12px monospace',
        color: L.TEXT_MUTED,
      });
    }
  }

  _getMessageColor(type, age) {
    const L = this.L;
    // 根據類型選底色
    let baseColor;
    switch (type) {
      case 'damage': baseColor = L.TEXT_DAMAGE; break;
      case 'gain':   baseColor = L.TEXT_GAIN; break;
      case 'system': baseColor = L.TEXT_SYSTEM; break;
      case 'danger': baseColor = L.DANGER_BORDER; break;
      default:       baseColor = L.TEXT_SECONDARY; break;
    }

    // 舊訊息漸淡（簡單處理：超過 2 條前的用 muted 色）
    if (age >= 3) return L.TEXT_MUTED;
    return baseColor;
  }

  // ── 怪物資訊面板（右側）──────────────────────────────

  _renderMonsterInfo() {
    if (!this._monsterInfo) return;

    const { renderer, L } = this;
    const m = this._monsterInfo;
    const x = L.MAP_X + L.MAP_W + 12;
    const y = L.MAP_Y;
    const w = renderer.canvas.width - x - 12;
    const pad = 10;
    const lineH = 22;

    // 面板高度：名稱 + 分隔 + 3 屬性 = 5 行
    const h = pad * 2 + 5 * lineH;

    // 背景
    renderer.drawPanel(x, y, w, h, {
      fillColor: L.PANEL_BG,
      borderColor: L.BORDER,
      borderWidth: 2,
    });

    let ty = y + pad;
    const tx = x + pad;
    const valX = x + w - pad;

    // 怪物名稱
    const nameColor = m.isBoss ? '#ff6600' : (L.TEXT_PRIMARY || '#ffffff');
    const nameText = m.isBoss ? `★${m.name}` : m.name;
    renderer.drawText(nameText, tx, ty, {
      font: 'bold 14px monospace',
      color: nameColor,
    });
    ty += lineH;

    // 分隔線
    this._drawSeparator(tx, ty - 4, w - pad * 2);
    ty += 4;

    // 怪物屬性
    const stats = [
      { label: 'HP',  value: m.hp,  color: L.HP_COLOR },
      { label: 'ATK', value: m.atk, color: L.ATK_COLOR },
      { label: 'DEF', value: m.def, color: L.DEF_COLOR },
    ];

    for (const s of stats) {
      renderer.drawText(s.label, tx, ty, {
        font: '12px monospace', color: L.TEXT_LABEL,
      });
      renderer.drawText(`${s.value}`, valX, ty, {
        font: '12px monospace', color: s.color, align: 'right',
      });
      ty += lineH;
    }
  }

  // ── 工具 ──────────────────────────────────────────────

  _drawSeparator(x, y, w) {
    this.ctx.strokeStyle = this.L.BORDER;
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();
    this.ctx.moveTo(x, y + 0.5);
    this.ctx.lineTo(x + w, y + 0.5);
    this.ctx.stroke();
  }

  _getFloorLabel(floor, theme) {
    const themeNames = {
      convenience_store: '便利商店',
      internet_cafe: '網咖',
      night_market: '夜市小吃街',
      office_lobby: '辦公大樓大廳',
      office_floor: '辦公室樓層',
      bank_court: '銀行 / 法院',
      police_hospital: '警局 / 醫院',
      aquarium: '水族館',
      rooftop_spaceship: '頂樓天台',
      alien_bridge: '外星指揮艦橋',
    };
    const themeName = themeNames[theme] || '';
    return `${floor}F${themeName ? '：' + themeName : ''}`;
  }
}

/**
 * DialogEngine - 節點式對話引擎
 *
 * 功能：
 *  - 節點圖遍歷（線性、分支選擇、條件跳轉）
 *  - 打字機效果（可跳過）
 *  - 效果觸發（setFlag、giveItem、heal、removeNpc、modifyMap）
 *  - 說話者顯示、分支選項渲染
 *
 * 依賴：EventBus、FlagSystem（透過建構子注入）
 * 渲染：透過 render(ctx, layout, canvasW, canvasH) 方法
 */
export class DialogEngine {
  /**
   * @param {EventBus} eventBus
   * @param {FlagSystem} flags
   */
  constructor(eventBus, flags) {
    this._eventBus = eventBus;
    this._flags = flags;

    /** @type {Object<string, object>} dialogId -> dialog data */
    this._dialogs = {};

    /** 打字機速度 (ms/字元) */
    this.typewriterSpeed = 30;

    /** 內部對話狀態 */
    this._state = null;
  }

  // ── 公開 API ──────────────────────────────────────────

  /** 對話是否進行中 */
  get isActive() {
    return this._state !== null;
  }

  /** 當前對話狀態（唯讀快照，供外部判斷用） */
  get state() {
    return this._state;
  }

  /**
   * 載入對話資料
   * @param {object} dialogsData - { dialogId: { id, speaker, nodes, ... }, ... }
   */
  loadDialogs(dialogsData) {
    for (const [id, data] of Object.entries(dialogsData)) {
      if (id.startsWith('_')) continue; // skip _schema etc.
      this._dialogs[id] = data;
    }
  }

  /**
   * 取得對話資料
   */
  getDialog(dialogId) {
    return this._dialogs[dialogId] || null;
  }

  /**
   * 啟動對話
   * @param {string|string[]} source - dialogId 或簡易 string[]
   * @param {Function} [onComplete] - 對話結束後回呼
   * @returns {boolean} 是否成功啟動
   */
  start(source, onComplete) {
    if (!source) return false;

    // 簡易模式：string[] → 轉為假節點
    if (Array.isArray(source)) {
      const nodes = source.map((text, i) => ({
        id: `line_${i}`,
        text,
        next: i < source.length - 1 ? `line_${i + 1}` : 'end',
      }));
      return this._startFromData({ id: '_simple', speaker: '', nodes }, onComplete);
    }

    // dialogId 模式
    if (typeof source === 'string') {
      const dialog = this._dialogs[source];
      if (!dialog || !dialog.nodes) return false;

      // 檢查對話前提條件
      if (dialog.condition && !this._flags.check(dialog.condition)) return false;

      return this._startFromData(dialog, onComplete);
    }

    return false;
  }

  /**
   * 更新（每幀呼叫，驅動打字機效果）
   * @param {number} dt - 秒
   */
  update(dt) {
    if (!this._state || this._state.typewriterDone) return;

    this._state.typewriterTimer += dt * 1000;
    while (
      this._state.typewriterTimer >= this.typewriterSpeed &&
      this._state.typewriterPos < this._state.fullText.length
    ) {
      this._state.typewriterTimer -= this.typewriterSpeed;
      this._state.typewriterPos++;
      this._state.displayText = this._state.fullText.slice(0, this._state.typewriterPos);
    }
    if (this._state.typewriterPos >= this._state.fullText.length) {
      this._state.typewriterDone = true;
      this._state.displayText = this._state.fullText;
    }
  }

  /**
   * 處理輸入
   * @param {string} action - 'confirm' | 'move_up' | 'move_down' | 'cancel'
   * @returns {boolean} 是否消耗了輸入
   */
  handleInput(action) {
    if (!this._state) return false;

    // ESC 強制關閉對話
    if (action === 'cancel') {
      this._endDialog();
      return true;
    }

    if (action === 'confirm') {
      if (!this._state.typewriterDone) {
        // 跳過打字機
        this._state.typewriterDone = true;
        this._state.typewriterPos = this._state.fullText.length;
        this._state.displayText = this._state.fullText;
        return true;
      }

      if (this._state.choices && this._state.choices.length > 0) {
        // 選擇分支
        const chosen = this._state.choices[this._state.selectedChoice];
        if (chosen.setFlag) {
          this._applySetFlag(chosen.setFlag);
        }
        this._goToNode(chosen.next);
      } else if (this._state.currentNode) {
        this._goToNode(this._state.currentNode.next);
      } else {
        // 安全保護：無節點可推進時強制結束
        this._endDialog();
      }
      return true;
    }

    // 選項上下移動
    if (this._state.choices && this._state.choices.length > 0 && this._state.typewriterDone) {
      if (action === 'move_up') {
        this._state.selectedChoice = Math.max(0, this._state.selectedChoice - 1);
        return true;
      }
      if (action === 'move_down') {
        this._state.selectedChoice = Math.min(
          this._state.choices.length - 1,
          this._state.selectedChoice + 1
        );
        return true;
      }
    }

    return false;
  }

  /**
   * 強制結束對話
   */
  close() {
    if (this._state) {
      this._endDialog();
    }
  }

  /**
   * 渲染對話框
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} layout - UI 佈局常數（來自 config.ui.layout）
   * @param {number} canvasW
   * @param {number} canvasH
   */
  render(ctx, layout, canvasW, canvasH) {
    if (!this._state) return;

    const L = layout;
    const s = this._state;
    const hasChoices = s.choices && s.choices.length > 0 && s.typewriterDone;
    const boxH = hasChoices ? 160 + s.choices.length * 24 : 140;
    const boxW = 540;
    const boxX = Math.floor((canvasW - boxW) / 2);
    const boxY = canvasH - boxH - 16;

    // 半透明遮罩
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(0, 0, canvasW, canvasH);

    // 對話框背景
    ctx.fillStyle = 'rgba(22, 33, 62, 0.95)';
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeStyle = L.ACCENT_BORDER;
    ctx.lineWidth = 2;
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    let dy = boxY + 12;

    // 說話者名稱
    if (s.speaker) {
      const speakerColor =
        s.speaker === '主角' ? '#00e5ff'
        : s.speaker === '系統' ? (L.TEXT_SYSTEM || '#ffd700')
        : s.speaker.startsWith('?') ? '#888888'
        : (L.GOLD_COLOR || '#ffd700');
      ctx.font = 'bold 13px monospace';
      ctx.fillStyle = speakerColor;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(s.speaker, boxX + 15, dy);
      dy += 20;
    }

    // 打字機文字
    const text = s.displayText;
    ctx.font = '14px monospace';
    ctx.fillStyle = L.TEXT_SECONDARY || '#e0e0e0';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    const maxWidth = boxW - 30;
    const lineH = 20;
    let line = '';
    for (const char of text) {
      const test = line + char;
      if (ctx.measureText(test).width > maxWidth) {
        ctx.fillText(line, boxX + 15, dy);
        line = char;
        dy += lineH;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, boxX + 15, dy);
    dy += lineH + 4;

    // 打字機游標閃爍
    if (!s.typewriterDone) {
      const cursorVisible = Math.floor(Date.now() / 400) % 2 === 0;
      if (cursorVisible && line) {
        const cursorX = boxX + 15 + ctx.measureText(line).width + 2;
        ctx.fillStyle = L.TEXT_SECONDARY || '#e0e0e0';
        ctx.fillRect(cursorX, dy - lineH, 8, 14);
      }
    }

    // 分支選項
    if (hasChoices) {
      dy += 4;
      ctx.strokeStyle = L.BORDER || '#0f3460';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(boxX + 15, dy);
      ctx.lineTo(boxX + boxW - 15, dy);
      ctx.stroke();
      dy += 8;

      for (let i = 0; i < s.choices.length; i++) {
        const choice = s.choices[i];
        const selected = i === s.selectedChoice;

        if (selected) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
          ctx.fillRect(boxX + 10, dy - 2, boxW - 20, 22);
        }

        const prefix = selected ? '> ' : '  ';
        ctx.font = selected ? 'bold 13px monospace' : '13px monospace';
        ctx.fillStyle = selected
          ? (L.TEXT_PRIMARY || '#ffffff')
          : (L.TEXT_MUTED || '#808080');
        ctx.textAlign = 'left';
        ctx.fillText(`${prefix}${choice.text}`, boxX + 20, dy);
        dy += 24;
      }
    }

    // 底部提示
    ctx.font = '11px monospace';
    ctx.fillStyle = L.TEXT_MUTED || '#808080';
    ctx.textAlign = 'right';
    if (!s.typewriterDone) {
      ctx.fillText('[空白鍵] 跳過', boxX + boxW - 15, boxY + boxH - 18);
    } else if (hasChoices) {
      ctx.fillText('[上下] 選擇  [空白鍵] 確認', boxX + boxW - 15, boxY + boxH - 18);
    } else {
      ctx.fillText('[空白鍵] 繼續', boxX + boxW - 15, boxY + boxH - 18);
    }
  }

  // ── 內部方法 ──────────────────────────────────────────

  _startFromData(dialog, onComplete) {
    const nodeMap = new Map();
    for (const node of dialog.nodes) {
      nodeMap.set(node.id, node);
    }

    this._state = {
      dialogId: dialog.id,
      dialog,
      nodeMap,
      currentNode: null,
      displayText: '',
      fullText: '',
      speaker: '',
      typewriterPos: 0,
      typewriterTimer: 0,
      typewriterDone: false,
      choices: null,
      selectedChoice: 0,
      onComplete: onComplete || null,
    };

    this._eventBus.emit('dialog_started', { dialogId: dialog.id });
    this._goToNode('start');
    return true;
  }

  _goToNode(nodeId) {
    if (!this._state) return;

    // 結束
    if (nodeId === 'end' || !nodeId) {
      this._endDialog();
      return;
    }

    const node = this._state.nodeMap.get(nodeId);
    if (!node) {
      this._endDialog();
      return;
    }

    // 節點 setFlag
    if (node.setFlag) {
      this._applySetFlag(node.setFlag);
    }

    // 節點 effect
    if (node.effect) {
      this._emitEffect(node.effect);
    }

    // 節點 effects 陣列（team-lead 規格中的格式）
    if (node.effects) {
      for (const eff of node.effects) {
        this._emitLegacyEffect(eff);
      }
    }

    // check_flag：靜默跳轉
    if (node.type === 'check_flag') {
      const result = this._flags.check(node.condition);
      this._goToNode(result ? node.ifTrue : node.ifFalse);
      return;
    }

    // shop_menu：通知遊戲層開商店
    if (node.type === 'shop_menu') {
      const cb = this._state.onComplete;
      this._state = null;
      this._eventBus.emit('dialog_ended', { reason: 'shop_menu' });
      this._eventBus.emit('dialog_open_shop', {});
      if (cb) cb();
      return;
    }

    // 無文字過渡節點
    if (!node.text && node.next) {
      this._goToNode(node.next);
      return;
    }
    if (!node.text && !node.choices) {
      this._endDialog();
      return;
    }

    // 設定當前節點
    this._state.currentNode = node;
    this._state.speaker = node.speaker || this._state.dialog.speaker || '';
    this._state.fullText = node.text || '';
    this._state.displayText = '';
    this._state.typewriterPos = 0;
    this._state.typewriterTimer = 0;
    this._state.typewriterDone = false;

    // 分支選擇
    if (node.type === 'choice' && node.choices) {
      this._state.choices = node.choices.filter(
        (c) => !c.condition || this._flags.check(c.condition)
      );
      this._state.selectedChoice = 0;
    } else {
      this._state.choices = null;
      this._state.selectedChoice = 0;
    }

    this._eventBus.emit('dialog_node', {
      dialogId: this._state.dialogId,
      nodeId: node.id,
      speaker: this._state.speaker,
    });
  }

  _endDialog() {
    if (!this._state) return;

    const dialog = this._state.dialog;
    const cb = this._state.onComplete;
    const dialogId = this._state.dialogId;

    // onComplete 效果
    if (dialog && dialog.onComplete) {
      if (dialog.onComplete.setFlag) {
        this._applySetFlag(dialog.onComplete.setFlag);
      }
    }

    this._state = null;
    this._eventBus.emit('dialog_ended', { dialogId, reason: 'complete' });
    if (cb) cb();
  }

  _applySetFlag(flagMap) {
    for (const [key, value] of Object.entries(flagMap)) {
      this._flags.set(key, value);
    }
  }

  /**
   * 發送效果事件（dialog.json 中的 effect 物件格式）
   * 遊戲層監聽 dialog_effect 來處理
   */
  _emitEffect(effect) {
    this._eventBus.emit('dialog_effect', effect);
  }

  /**
   * 處理 team-lead 規格中的 effects 陣列格式
   * { type: "set_flag", flag: "key", value: true }
   */
  _emitLegacyEffect(eff) {
    switch (eff.type) {
      case 'set_flag':
        this._flags.set(eff.flag, eff.value);
        break;
      case 'give_item':
        this._eventBus.emit('dialog_effect', { giveItem: eff.item });
        break;
      case 'heal':
        this._eventBus.emit('dialog_effect', { heal: eff.amount });
        break;
      case 'modify_map':
        this._eventBus.emit('dialog_effect', { modifyMap: eff });
        break;
      case 'remove_npc':
        this._eventBus.emit('dialog_effect', { removeNpc: eff.position });
        break;
    }
  }
}

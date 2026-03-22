/**
 * InputHandler - 輸入系統
 * 處理鍵盤輸入，映射為遊戲動作
 * 支援按住方向鍵連續移動（repeat interval）
 */
export class InputHandler {
  constructor(eventBus) {
    this._eventBus = eventBus;
    this._keysDown = new Set();
    this._enabled = true;

    // 預設按鍵映射
    this._keyMap = {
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
    };

    // 按住重複觸發（僅移動類 action）
    this._repeatActions = new Set(['move_up', 'move_down', 'move_left', 'move_right']);
    this._repeatDelay = 0.18;    // 首次按下後的延遲（秒）
    this._repeatInterval = 0.12; // 重複間隔（秒）
    this._heldKeys = new Map();  // key -> { action, timer, fired }

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
  }

  /**
   * 綁定到 DOM 元素（通常是 window）
   */
  bind(target) {
    target.addEventListener('keydown', this._onKeyDown);
    target.addEventListener('keyup', this._onKeyUp);
    this._target = target;
  }

  /**
   * 解除綁定
   */
  unbind() {
    if (this._target) {
      this._target.removeEventListener('keydown', this._onKeyDown);
      this._target.removeEventListener('keyup', this._onKeyUp);
      this._target = null;
    }
  }

  enable() {
    this._enabled = true;
  }

  disable() {
    this._enabled = false;
    this._keysDown.clear();
    this._heldKeys.clear();
  }

  isKeyDown(key) {
    return this._keysDown.has(key);
  }

  /**
   * 自訂按鍵映射
   */
  setKeyMap(keyMap) {
    this._keyMap = { ...keyMap };
  }

  /**
   * 每幀呼叫，驅動按住重複觸發
   * @param {number} dt - 秒
   */
  update(dt) {
    if (!this._enabled) return;

    for (const [key, state] of this._heldKeys) {
      state.timer += dt;
      const threshold = state.fired ? this._repeatInterval : this._repeatDelay;
      if (state.timer >= threshold) {
        state.timer -= threshold;
        state.fired = true;
        this._eventBus.emit('input_action', { action: state.action, key, repeat: true });
      }
    }
  }

  _onKeyDown(e) {
    if (!this._enabled) return;

    // 避免重複觸發（按住不放時瀏覽器 keydown repeat）
    if (this._keysDown.has(e.key)) return;
    this._keysDown.add(e.key);

    const action = this._keyMap[e.key];
    if (action) {
      e.preventDefault();
      // 立即觸發第一次
      this._eventBus.emit('input_action', { action, key: e.key });

      // 如果是可重複的 action，開始追蹤按住狀態
      if (this._repeatActions.has(action)) {
        this._heldKeys.set(e.key, { action, timer: 0, fired: false });
      }
    }
  }

  _onKeyUp(e) {
    this._keysDown.delete(e.key);
    this._heldKeys.delete(e.key);
  }
}

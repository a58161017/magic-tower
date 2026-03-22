/**
 * EventBus - 事件匯流排
 * 模組間解耦通訊的核心機制
 */
export class EventBus {
  constructor() {
    this._listeners = new Map();
  }

  /**
   * 註冊事件監聽器
   * @param {string} event - 事件名稱
   * @param {Function} callback - 回調函數
   * @param {object} [context] - 回調的 this 綁定
   * @returns {Function} 取消訂閱的函數
   */
  on(event, callback, context) {
    if (!this._listeners.has(event)) {
      this._listeners.set(event, []);
    }
    const entry = { callback, context };
    this._listeners.get(event).push(entry);

    // 返回取消訂閱函數
    return () => this.off(event, callback, context);
  }

  /**
   * 註冊一次性事件監聽器
   */
  once(event, callback, context) {
    const unsub = this.on(event, (...args) => {
      unsub();
      callback.apply(context, args);
    });
    return unsub;
  }

  /**
   * 移除事件監聽器
   */
  off(event, callback, context) {
    const listeners = this._listeners.get(event);
    if (!listeners) return;

    const idx = listeners.findIndex(
      (e) => e.callback === callback && e.context === context
    );
    if (idx !== -1) {
      listeners.splice(idx, 1);
    }
  }

  /**
   * 發送事件
   * @param {string} event - 事件名稱
   * @param {*} data - 事件資料
   */
  emit(event, data) {
    const listeners = this._listeners.get(event);
    if (!listeners) return;

    // 複製一份，避免在回調中修改 listeners 導致問題
    const snapshot = [...listeners];
    for (const entry of snapshot) {
      entry.callback.call(entry.context, data);
    }
  }

  /**
   * 移除某事件的所有監聽器，或移除全部
   */
  removeAll(event) {
    if (event) {
      this._listeners.delete(event);
    } else {
      this._listeners.clear();
    }
  }
}

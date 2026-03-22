/**
 * FlagSystem - 旗標管理系統
 * 追蹤所有遊戲狀態旗標，支援複合條件檢查
 */
export class FlagSystem {
  constructor(eventBus) {
    this._flags = {};
    this._eventBus = eventBus;
  }

  /**
   * 設定旗標值
   */
  set(key, value) {
    const oldValue = this._flags[key];
    this._flags[key] = value;
    this._eventBus.emit('flag_changed', { key, value, oldValue });
  }

  /**
   * 取得旗標值
   */
  get(key) {
    return this._flags[key];
  }

  /**
   * 檢查條件是否滿足
   *
   * 支援格式：
   *   { "flag": "key" }                          → flags[key] 為 truthy
   *   { "flag": "key", "equals": value }         → flags[key] === value
   *   { "flag": "key", "op": ">=", "value": 3 }  → 數值比較
   *   { "all": [cond1, cond2, ...] }              → AND
   *   { "any": [cond1, cond2, ...] }              → OR
   *   { "not": cond }                             → NOT
   *   null / undefined                            → true（無條件）
   */
  check(condition) {
    if (condition == null) return true;

    // AND
    if (condition.all) {
      return condition.all.every((c) => this.check(c));
    }
    // OR
    if (condition.any) {
      return condition.any.some((c) => this.check(c));
    }
    // NOT
    if (condition.not) {
      return !this.check(condition.not);
    }
    // 單一旗標檢查
    if (condition.flag) {
      const val = this._flags[condition.flag];

      if ('equals' in condition) {
        return val === condition.equals;
      }
      if ('op' in condition && 'value' in condition) {
        return this._compare(val, condition.op, condition.value);
      }
      // 預設：truthy 檢查
      return !!val;
    }

    return false;
  }

  _compare(a, op, b) {
    switch (op) {
      case '==':  return a == b;
      case '===': return a === b;
      case '!=':  return a != b;
      case '!==': return a !== b;
      case '>':   return a > b;
      case '>=':  return a >= b;
      case '<':   return a < b;
      case '<=':  return a <= b;
      default:    return false;
    }
  }

  /**
   * 匯出所有旗標（用於存檔）
   */
  serialize() {
    return { ...this._flags };
  }

  /**
   * 載入旗標（用於讀檔）
   */
  deserialize(data) {
    this._flags = { ...data };
  }

  /**
   * 清除所有旗標
   */
  clear() {
    this._flags = {};
  }
}

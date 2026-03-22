/**
 * SaveSystem - 存檔系統
 * 支援多槽位存讀檔、匯出匯入、跨代讀取
 */
export class SaveSystem {
  /**
   * @param {string} gameId - 遊戲標識（如 'game1-modern-tower'）
   * @param {number} [slotCount=3] - 存檔槽數量
   */
  constructor(gameId, slotCount = 3) {
    this._gameId = gameId;
    this._slotCount = slotCount;
    this._prefix = `magic-tower:${gameId}`;
  }

  _slotKey(slot) {
    return `${this._prefix}:save-slot-${slot}`;
  }

  _clearDataKey() {
    return `${this._prefix}:clear-data`;
  }

  /**
   * 儲存到指定槽位
   * @param {number} slot - 槽位編號（1-based）
   * @param {object} data - 完整遊戲狀態
   */
  save(slot, data) {
    if (slot < 1 || slot > this._slotCount) {
      throw new Error(`Invalid slot: ${slot}`);
    }
    const saveData = {
      version: '1.0',
      gameId: this._gameId,
      timestamp: new Date().toISOString(),
      ...data,
    };
    localStorage.setItem(this._slotKey(slot), JSON.stringify(saveData));
  }

  /**
   * 從指定槽位讀取
   * @returns {object|null}
   */
  load(slot) {
    const raw = localStorage.getItem(this._slotKey(slot));
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch (e) {
      console.warn(`Save slot ${slot} corrupted, removing:`, e);
      localStorage.removeItem(this._slotKey(slot));
      return null;
    }
  }

  /**
   * 刪除指定槽位
   */
  delete(slot) {
    localStorage.removeItem(this._slotKey(slot));
  }

  /**
   * 列出所有槽位摘要
   * @returns {Array<{slot, timestamp, summary}|null>}
   */
  listSlots() {
    const result = [];
    for (let i = 1; i <= this._slotCount; i++) {
      const data = this.load(i);
      if (data) {
        result.push({
          slot: i,
          timestamp: data.timestamp,
          floor: data.player?.floor,
          hp: data.player?.hp,
          atk: data.player?.atk,
          def: data.player?.def,
        });
      } else {
        result.push(null);
      }
    }
    return result;
  }

  /**
   * 寫入通關資料（用於跨代繼承）
   */
  saveClearData(data) {
    const clearData = {
      version: '1.0',
      gameId: this._gameId,
      timestamp: new Date().toISOString(),
      ...data,
    };
    localStorage.setItem(this._clearDataKey(), JSON.stringify(clearData));
  }

  /**
   * 讀取其他遊戲的通關資料（跨代繼承）
   * @param {string} otherGameId
   * @returns {object|null}
   */
  loadCrossSave(otherGameId) {
    const key = `magic-tower:${otherGameId}:clear-data`;
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw);
  }

  /**
   * 匯出為 JSON 字串（下載備份）
   */
  exportSave(slot) {
    const data = this.load(slot);
    if (!data) return null;
    return JSON.stringify(data, null, 2);
  }

  /**
   * 從 JSON 字串匯入到指定槽位
   */
  importSave(slot, jsonString) {
    const data = JSON.parse(jsonString);
    if (data.gameId !== this._gameId) {
      throw new Error(`Save file is for "${data.gameId}", not "${this._gameId}"`);
    }
    localStorage.setItem(this._slotKey(slot), JSON.stringify(data));
    return data;
  }
}

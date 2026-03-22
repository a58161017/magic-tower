/**
 * MapLoader - 地圖載入與管理器
 * 負責載入樓層資料、管理地圖運行時狀態
 */
export class MapLoader {
  constructor(eventBus) {
    this._eventBus = eventBus;

    // 原始樓層模板（唯讀）
    this._templates = new Map();

    // 運行時地圖狀態（可修改）
    this._states = new Map();

    // 當前樓層
    this.currentFloor = null;
  }

  /**
   * 載入所有樓層資料
   * @param {object} floorsData - { "1": { width, height, tiles, events, ... }, "2": ... }
   */
  loadFloors(floorsData) {
    for (const [floorNum, data] of Object.entries(floorsData)) {
      this._templates.set(Number(floorNum), data);
    }
  }

  /**
   * 取得樓層的運行時狀態（如果還沒有則從模板建立）
   */
  getFloorState(floorNum) {
    if (!this._states.has(floorNum)) {
      const template = this._templates.get(floorNum);
      if (!template) return null;

      // 深拷貝 tiles 作為運行時狀態
      this._states.set(floorNum, {
        width: template.width,
        height: template.height,
        tiles: template.tiles.map((row) => [...row]),
        events: template.events ? JSON.parse(JSON.stringify(template.events)) : {},
        upStair: template.upStair,
        downStair: template.downStair,
        theme: template.theme || null,
        name: template.name || null,
      });
    }
    return this._states.get(floorNum);
  }

  /**
   * 切換到指定樓層
   * @returns {object|null} 樓層狀態
   */
  goToFloor(floorNum) {
    const state = this.getFloorState(floorNum);
    if (!state) return null;

    const prevFloor = this.currentFloor;
    this.currentFloor = floorNum;

    this._eventBus.emit('floor_changed', {
      from: prevFloor,
      to: floorNum,
      state,
    });

    return state;
  }

  /**
   * 取得當前樓層狀態
   */
  getCurrentFloor() {
    if (this.currentFloor == null) return null;
    return this.getFloorState(this.currentFloor);
  }

  /**
   * 取得指定位置的 tile ID
   */
  getTile(floorNum, x, y) {
    const state = this.getFloorState(floorNum);
    if (!state) return -1;
    if (y < 0 || y >= state.height || x < 0 || x >= state.width) return -1;
    return state.tiles[y][x];
  }

  /**
   * 設定指定位置的 tile ID（打怪後清除、開門等）
   */
  setTile(floorNum, x, y, tileId) {
    const state = this.getFloorState(floorNum);
    if (!state) return;
    if (y < 0 || y >= state.height || x < 0 || x >= state.width) return;

    const oldTile = state.tiles[y][x];
    state.tiles[y][x] = tileId;

    this._eventBus.emit('tile_changed', {
      floor: floorNum,
      x, y,
      oldTile,
      newTile: tileId,
    });
  }

  /**
   * 取得指定位置的事件
   */
  getEvent(floorNum, x, y) {
    const state = this.getFloorState(floorNum);
    if (!state) return null;
    return state.events[`${x},${y}`] || null;
  }

  /**
   * 移除指定位置的事件
   */
  removeEvent(floorNum, x, y) {
    const state = this.getFloorState(floorNum);
    if (!state) return;
    delete state.events[`${x},${y}`];
  }

  /**
   * 取得總樓層數
   */
  getFloorCount() {
    return this._templates.size;
  }

  /**
   * 檢查樓層是否存在
   */
  hasFloor(floorNum) {
    return this._templates.has(floorNum);
  }

  /**
   * 匯出所有地圖狀態（用於存檔）
   */
  serialize() {
    const data = {};
    for (const [floor, state] of this._states) {
      data[floor] = {
        tiles: state.tiles.map((row) => [...row]),
        events: JSON.parse(JSON.stringify(state.events)),
      };
    }
    return { currentFloor: this.currentFloor, states: data };
  }

  /**
   * 載入地圖狀態（用於讀檔）
   */
  deserialize(data) {
    this._states.clear();
    for (const [floor, saved] of Object.entries(data.states)) {
      const floorNum = Number(floor);
      const template = this._templates.get(floorNum);
      if (!template) continue;

      this._states.set(floorNum, {
        width: template.width,
        height: template.height,
        tiles: saved.tiles.map((row) => [...row]),
        events: JSON.parse(JSON.stringify(saved.events)),
        upStair: template.upStair,
        downStair: template.downStair,
        theme: template.theme || null,
        name: template.name || null,
      });
    }
    this.currentFloor = data.currentFloor;
  }

  /**
   * 重置所有運行時狀態（重新開始）
   */
  reset() {
    this._states.clear();
    this.currentFloor = null;
  }
}

/**
 * SpriteManager - 高階精靈圖管理器
 *
 * 功能：
 *  - 載入 sprite-map.json 映射表（tile ID → spritesheet 座標）
 *  - 管理多個 spritesheet（不同場景主題用不同 tileset）
 *  - 支援動畫幀定義（一個 tile ID 對應多幀 + 幀率）
 *  - 統一的 drawSprite() 介面：有圖用圖，沒圖 fallback 色塊
 *  - 場景主題切換自動載入對應 tileset
 *
 * 依賴：SpriteSheet（底層繪製）、EventBus（監聽主題切換）
 */
export class SpriteManager {
  /**
   * @param {import('./spritesheet.js').SpriteSheet} spriteSheet
   * @param {import('./event-bus.js').EventBus} eventBus
   */
  constructor(spriteSheet, eventBus) {
    this._sprites = spriteSheet;
    this._eventBus = eventBus;

    /** @type {object|null} 完整的 sprite-map 資料 */
    this._spriteMap = null;

    /** @type {Set<string>} 已載入的 tileset 名稱 */
    this._loadedTilesets = new Set();

    /** @type {string} 素材基底路徑 */
    this._basePath = './';

    /** @type {Function|null} 色塊 fallback */
    this._fallbackDraw = null;

    // 監聽樓層切換自動換主題 tileset
    this._eventBus.on('floor_changed', (data) => {
      if (data.theme) {
        this._sprites.setTheme(data.theme);
      }
    });
  }

  // ── 初始化 ──────────────────────────────────────────────

  /**
   * 載入 sprite-map.json 並設定所有映射
   * @param {string} url - sprite-map.json 的路徑
   * @param {string} [basePath] - 素材基底路徑（相對於 HTML）
   * @returns {Promise<boolean>} 是否成功載入
   */
  async loadSpriteMap(url, basePath) {
    if (basePath) this._basePath = basePath;

    try {
      const resp = await fetch(url);
      if (!resp.ok) {
        console.warn(`SpriteManager: sprite-map not found at ${url}, using fallback mode`);
        return false;
      }
      this._spriteMap = await resp.json();
    } catch (e) {
      console.warn('SpriteManager: failed to load sprite-map, using fallback mode', e);
      return false;
    }

    // 設定 tile 映射
    if (this._spriteMap.tiles) {
      this._sprites.setTileMapping(this._spriteMap.tiles);
    }

    // 設定主題映射
    if (this._spriteMap.themes) {
      this._sprites.setThemeMap(this._spriteMap.themes);
    }

    // 設定動畫
    if (this._spriteMap.animations) {
      for (const [name, def] of Object.entries(this._spriteMap.animations)) {
        this._sprites.defineAnimation(name, def);
      }
    }

    // 載入 tileset 圖片
    if (this._spriteMap.tilesets) {
      await this._loadTilesets(this._spriteMap.tilesets);
    }

    return true;
  }

  /**
   * 批量載入 tileset 圖片
   * @param {Object<string, string>} tilesets - { name: relativePath, ... }
   */
  async _loadTilesets(tilesets) {
    const promises = [];
    for (const [name, path] of Object.entries(tilesets)) {
      if (this._loadedTilesets.has(name)) continue;
      const fullPath = this._basePath + path;
      promises.push(
        this._sprites.loadTileset(name, fullPath).then((img) => {
          if (img) {
            this._loadedTilesets.add(name);
            console.log(`SpriteManager: loaded tileset "${name}"`);
          }
        })
      );
    }
    await Promise.all(promises);
  }

  // ── Fallback ────────────────────────────────────────────

  /**
   * 設定色塊 fallback 繪製函式
   * @param {Function} fn - (ctx, tileId, x, y, ts) => void
   */
  setFallback(fn) {
    this._fallbackDraw = fn;
    this._sprites.setFallback(fn);
  }

  // ── 繪製 API ────────────────────────────────────────────

  /**
   * 繪製精靈（統一入口）
   * 有 spritesheet → 用圖片繪製
   * 沒有 → fallback 色塊
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} tileId
   * @param {number} x - 畫布像素 x
   * @param {number} y - 畫布像素 y
   */
  drawSprite(ctx, tileId, x, y) {
    this._sprites.drawTile(ctx, tileId, x, y);
  }

  /**
   * 繪製動畫精靈（如玩家角色）
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} animName
   * @param {number} x
   * @param {number} y
   * @returns {boolean} 是否成功繪製
   */
  drawAnimation(ctx, animName, x, y) {
    return this._sprites.drawAnimation(ctx, animName, x, y);
  }

  /**
   * 切換主題
   * @param {string|null} theme
   */
  setTheme(theme) {
    this._sprites.setTheme(theme);
  }

  /**
   * 更新動畫計時器（每幀呼叫）
   * @param {number} dt - 秒
   */
  update(dt) {
    this._sprites.update(dt);
  }

  /**
   * 直接存取底層 SpriteSheet（進階用途）
   */
  get spriteSheet() {
    return this._sprites;
  }
}

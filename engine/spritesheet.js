/**
 * SpriteSheet - Spritesheet 渲染系統
 *
 * 功能：
 *  - 載入 tileset 圖片並按 tileSize 切割
 *  - 支援多個 tileset（每個主題一組、共用 tileset）
 *  - Tile ID → spritesheet 座標映射
 *  - 角色動畫幀播放（walkDown/walkUp/walkLeft/walkRight）
 *  - 色塊 fallback（圖片未載入時使用回呼函數繪製）
 *
 * 使用方式：
 *  1. const ss = new SpriteSheet(tileSize)
 *  2. await ss.loadTileset('common', 'assets/common.png', mappingObj)
 *  3. ss.drawTile(ctx, tileId, x, y)  // 自動查找對應 sprite 或 fallback
 */
export class SpriteSheet {
  /**
   * @param {number} tileSize - 單個 tile 的像素尺寸（寬=高）
   */
  constructor(tileSize) {
    this.tileSize = tileSize;

    /** @type {Map<string, HTMLImageElement>} tileset 名稱 → 圖片 */
    this._images = new Map();

    /**
     * Tile ID → sprite 座標映射
     * @type {Map<number, { tileset: string, col: number, row: number }>}
     */
    this._tileMap = new Map();

    /**
     * 動畫定義
     * @type {Map<string, AnimationDef>}
     * AnimationDef = { tileset, frames: [{col, row}], frameDuration: ms }
     */
    this._animations = new Map();

    /**
     * 主題 tileset 對應
     * @type {Map<string, string>} theme → tileset 名稱
     */
    this._themeTilesets = new Map();

    /** 當前使用的主題 tileset（疊加在 common 之上） */
    this._currentThemeTileset = null;

    /** 色塊 fallback 回呼：(ctx, tileId, x, y, ts) => void */
    this._fallbackDraw = null;

    /** 動畫計時器 */
    this._animTimer = 0;
  }

  // ── 載入 ──────────────────────────────────────────────

  /**
   * 載入一個 tileset 圖片
   * @param {string} name - tileset 名稱（如 'common', 'aquarium'）
   * @param {string} src - 圖片路徑
   * @returns {Promise<HTMLImageElement>}
   */
  loadTileset(name, src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        this._images.set(name, img);
        resolve(img);
      };
      img.onerror = () => {
        console.warn(`SpriteSheet: failed to load tileset "${name}" from ${src}`);
        resolve(null); // 不 reject，允許 fallback
      };
      img.src = src;
    });
  }

  /**
   * 檢查 tileset 是否已載入
   */
  hasTileset(name) {
    return this._images.has(name);
  }

  /**
   * 批量載入多個 tileset
   * @param {Array<{name: string, src: string}>} tilesets
   * @returns {Promise<void>}
   */
  async loadAll(tilesets) {
    await Promise.all(tilesets.map((t) => this.loadTileset(t.name, t.src)));
  }

  // ── 映射設定 ──────────────────────────────────────────

  /**
   * 設定 tile ID → sprite 座標映射
   * @param {object} mapping - { tileId: { tileset, col, row }, ... }
   *   或 { tileId: [col, row] }（使用 'common' tileset）
   */
  setTileMapping(mapping) {
    for (const [id, info] of Object.entries(mapping)) {
      const tileId = Number(id);
      if (Array.isArray(info)) {
        this._tileMap.set(tileId, { tileset: 'common', col: info[0], row: info[1] });
      } else {
        this._tileMap.set(tileId, info);
      }
    }
  }

  /**
   * 設定主題 → tileset 對應
   * @param {object} themeMap - { 'aquarium': 'theme_aquarium', ... }
   */
  setThemeMap(themeMap) {
    for (const [theme, tilesetName] of Object.entries(themeMap)) {
      this._themeTilesets.set(theme, tilesetName);
    }
  }

  /**
   * 切換當前主題 tileset
   * @param {string|null} theme - 主題名稱，null 表示無主題覆蓋
   */
  setTheme(theme) {
    this._currentThemeTileset = theme ? (this._themeTilesets.get(theme) || null) : null;
  }

  /**
   * 設定色塊 fallback 回呼
   * @param {Function} fn - (ctx, tileId, x, y, ts) => void
   */
  setFallback(fn) {
    this._fallbackDraw = fn;
  }

  // ── 動畫 ──────────────────────────────────────────────

  /**
   * 定義一個動畫
   * @param {string} name - 動畫名稱（如 'player_walk_down'）
   * @param {object} def - { tileset, frames: [{col, row}], frameDuration }
   */
  defineAnimation(name, def) {
    this._animations.set(name, {
      tileset: def.tileset || 'common',
      frames: def.frames,
      frameDuration: def.frameDuration || 200,
    });
  }

  /**
   * 更新動畫計時器（每幀呼叫）
   * @param {number} dt - 秒
   */
  update(dt) {
    this._animTimer += dt * 1000;
  }

  /**
   * 取得動畫目前幀的 sprite 座標
   * @param {string} animName - 動畫名稱
   * @returns {{ tileset: string, col: number, row: number }|null}
   */
  getAnimationFrame(animName) {
    const anim = this._animations.get(animName);
    if (!anim || anim.frames.length === 0) return null;

    const frameIndex = Math.floor(this._animTimer / anim.frameDuration) % anim.frames.length;
    const frame = anim.frames[frameIndex];
    return { tileset: anim.tileset, col: frame.col, row: frame.row };
  }

  // ── 繪製 ──────────────────────────────────────────────

  /**
   * 繪製單個 tile
   * 查找順序：主題 tileset 覆蓋 → common 映射 → fallback 色塊
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} tileId
   * @param {number} x - 畫布像素 x
   * @param {number} y - 畫布像素 y
   */
  drawTile(ctx, tileId, x, y) {
    const ts = this.tileSize;

    // 1. 嘗試從映射表取得 sprite 座標
    const mapping = this._tileMap.get(tileId);
    if (mapping) {
      // 如果有主題 tileset 且該 tileset 已載入，優先使用
      const themeTileset = this._currentThemeTileset;
      if (themeTileset && this._images.has(themeTileset)) {
        const themeImg = this._images.get(themeTileset);
        ctx.drawImage(
          themeImg,
          mapping.col * ts, mapping.row * ts, ts, ts,
          x, y, ts, ts
        );
        return;
      }

      // 使用映射指定的 tileset
      const img = this._images.get(mapping.tileset);
      if (img) {
        ctx.drawImage(
          img,
          mapping.col * ts, mapping.row * ts, ts, ts,
          x, y, ts, ts
        );
        return;
      }
    }

    // 2. Fallback 色塊渲染
    if (this._fallbackDraw) {
      this._fallbackDraw(ctx, tileId, x, y, ts);
      return;
    }

    // 3. 最終 fallback：洋紅色
    ctx.fillStyle = '#ff00ff';
    ctx.fillRect(x, y, ts, ts);
  }

  /**
   * 繪製動畫精靈（如玩家角色）
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} animName - 動畫名稱
   * @param {number} x - 畫布像素 x
   * @param {number} y - 畫布像素 y
   * @returns {boolean} 是否成功繪製（false = 需要 fallback）
   */
  drawAnimation(ctx, animName, x, y) {
    const frame = this.getAnimationFrame(animName);
    if (!frame) return false;

    const img = this._images.get(frame.tileset);
    if (!img) return false;

    const ts = this.tileSize;
    ctx.drawImage(
      img,
      frame.col * ts, frame.row * ts, ts, ts,
      x, y, ts, ts
    );
    return true;
  }

  /**
   * 繪製指定 tileset 的指定座標
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} tilesetName
   * @param {number} col
   * @param {number} row
   * @param {number} x
   * @param {number} y
   * @returns {boolean}
   */
  drawFromTileset(ctx, tilesetName, col, row, x, y) {
    const img = this._images.get(tilesetName);
    if (!img) return false;

    const ts = this.tileSize;
    ctx.drawImage(
      img,
      col * ts, row * ts, ts, ts,
      x, y, ts, ts
    );
    return true;
  }
}

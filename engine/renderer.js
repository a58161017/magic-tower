/**
 * Renderer - Canvas 渲染器
 * 負責 tile-based 地圖渲染、玩家繪製、圖層管理
 */
export class Renderer {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {object} config - { tileSize, mapCols, mapRows }
   */
  constructor(canvas, config) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.tileSize = config.tileSize || 32;

    // 畫布尺寸由 config 決定
    this.canvas.width = config.canvasWidth || 800;
    this.canvas.height = config.canvasHeight || 600;

    // 鏡頭偏移（預留給未來大地圖）
    this.cameraX = 0;
    this.cameraY = 0;

    // 已載入的圖片快取
    this._images = new Map();

    // 渲染圖層（由下到上）
    this._layers = [];
  }

  /**
   * 載入圖片
   * @param {string} key - 圖片標識
   * @param {string} src - 圖片路徑
   * @returns {Promise<HTMLImageElement>}
   */
  loadImage(key, src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        this._images.set(key, img);
        resolve(img);
      };
      img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
      img.src = src;
    });
  }

  /**
   * 取得已載入的圖片
   */
  getImage(key) {
    return this._images.get(key);
  }

  /**
   * 清除整個畫布
   */
  clear(color) {
    if (color) {
      this.ctx.fillStyle = color;
      this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    } else {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  /**
   * 計算地圖在畫布上的起始偏移（置中顯示）
   */
  getMapOffset(mapCols, mapRows) {
    const mapW = mapCols * this.tileSize;
    const mapH = mapRows * this.tileSize;
    return {
      x: Math.floor((this.canvas.width - mapW) / 2) - this.cameraX,
      y: Math.floor((this.canvas.height - mapH) / 2) - this.cameraY,
    };
  }

  /**
   * 從 spritesheet 繪製一個 tile
   * @param {string} sheetKey - spritesheet 的圖片 key
   * @param {number} srcCol - spritesheet 上的列
   * @param {number} srcRow - spritesheet 上的行
   * @param {number} destX - 畫布目標 x（像素）
   * @param {number} destY - 畫布目標 y（像素）
   */
  drawTile(sheetKey, srcCol, srcRow, destX, destY) {
    const img = this._images.get(sheetKey);
    if (!img) return;

    const ts = this.tileSize;
    this.ctx.drawImage(
      img,
      srcCol * ts, srcRow * ts, ts, ts,
      destX, destY, ts, ts
    );
  }

  /**
   * 繪製精靈（由 SpriteManager 委派呼叫）
   * 如果有對應 spritesheet → 用圖片繪製
   * 如果沒有 → 回傳 false（呼叫者自行 fallback）
   *
   * @param {string} sheetKey - spritesheet 的圖片 key
   * @param {number} srcCol - spritesheet 上的列
   * @param {number} srcRow - spritesheet 上的行
   * @param {number} destX - 畫布目標 x
   * @param {number} destY - 畫布目標 y
   * @param {number} [ts] - tile 尺寸（預設 this.tileSize）
   * @returns {boolean} 是否成功繪製
   */
  drawSprite(sheetKey, srcCol, srcRow, destX, destY, ts) {
    const img = this._images.get(sheetKey);
    if (!img) return false;

    const size = ts || this.tileSize;
    this.ctx.drawImage(
      img,
      srcCol * size, srcRow * size, size, size,
      destX, destY, size, size
    );
    return true;
  }

  /**
   * 繪製純色方塊（用於占位或調試）
   */
  drawRect(x, y, w, h, color) {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(x, y, w, h);
  }

  /**
   * 繪製文字
   */
  drawText(text, x, y, options = {}) {
    const {
      font = '14px monospace',
      color = '#ffffff',
      align = 'left',
      baseline = 'top',
    } = options;

    this.ctx.font = font;
    this.ctx.fillStyle = color;
    this.ctx.textAlign = align;
    this.ctx.textBaseline = baseline;
    this.ctx.fillText(text, x, y);
  }

  /**
   * 繪製帶邊框的矩形（用於 UI 面板）
   */
  drawPanel(x, y, w, h, options = {}) {
    const {
      fillColor = '#000000cc',
      borderColor = '#ffffff',
      borderWidth = 2,
    } = options;

    this.ctx.fillStyle = fillColor;
    this.ctx.fillRect(x, y, w, h);

    if (borderWidth > 0) {
      this.ctx.strokeStyle = borderColor;
      this.ctx.lineWidth = borderWidth;
      this.ctx.strokeRect(x, y, w, h);
    }
  }

  /**
   * 渲染整個 tile 地圖
   * @param {number[][]} tiles - 二維 tile ID 陣列
   * @param {Function} tileMapper - (tileId) => { sheetKey, col, row } 或 { color }
   */
  renderMap(tiles, tileMapper, offsetX, offsetY) {
    const ts = this.tileSize;
    for (let row = 0; row < tiles.length; row++) {
      for (let col = 0; col < tiles[row].length; col++) {
        const tileId = tiles[row][col];
        const dx = offsetX + col * ts;
        const dy = offsetY + row * ts;

        const info = tileMapper(tileId);
        if (!info) continue;

        if (info.color) {
          this.drawRect(dx, dy, ts, ts, info.color);
        } else if (info.sheetKey) {
          this.drawTile(info.sheetKey, info.col, info.row, dx, dy);
        }
      }
    }
  }
}

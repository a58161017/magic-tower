/**
 * GameLoop - 遊戲主迴圈
 * 管理更新與渲染的節奏，使用 requestAnimationFrame
 */
export class GameLoop {
  constructor() {
    this._updateFn = null;
    this._renderFn = null;
    this._running = false;
    this._rafId = null;
    this._lastTime = 0;

    // 固定邏輯更新頻率（毫秒/次）
    this._tickRate = 1000 / 60; // 60 fps 邏輯更新
    this._accumulator = 0;

    this._tick = this._tick.bind(this);
  }

  /**
   * 設定更新與渲染回調
   * @param {Function} updateFn - (dt: number) => void，dt 為固定時間步（秒）
   * @param {Function} renderFn - () => void
   */
  setup(updateFn, renderFn) {
    this._updateFn = updateFn;
    this._renderFn = renderFn;
  }

  /**
   * 啟動遊戲迴圈
   */
  start() {
    if (this._running) return;
    this._running = true;
    this._lastTime = performance.now();
    this._accumulator = 0;
    this._rafId = requestAnimationFrame(this._tick);
  }

  /**
   * 停止遊戲迴圈
   */
  stop() {
    this._running = false;
    if (this._rafId != null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  get running() {
    return this._running;
  }

  _tick(now) {
    if (!this._running) return;

    const elapsed = now - this._lastTime;
    this._lastTime = now;

    // 防止大幅度跳躍（例如切換分頁回來）
    this._accumulator += Math.min(elapsed, 200);

    // 固定時間步更新
    const dt = this._tickRate / 1000;
    while (this._accumulator >= this._tickRate) {
      if (this._updateFn) {
        this._updateFn(dt);
      }
      this._accumulator -= this._tickRate;
    }

    // 渲染
    if (this._renderFn) {
      this._renderFn();
    }

    this._rafId = requestAnimationFrame(this._tick);
  }
}

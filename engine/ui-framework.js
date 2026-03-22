/**
 * UIFramework - UI 基礎框架
 * 管理 UI 面板的顯示層級、對話框、選單等
 */
export class UIFramework {
  constructor(renderer, eventBus) {
    this._renderer = renderer;
    this._eventBus = eventBus;

    // UI 層堆疊（越後面的越上層）
    this._layers = [];

    // 當前活躍的彈出層（對話框、選單等）
    this._modal = null;
  }

  /**
   * 註冊一個 UI 層
   * @param {string} name - 層名稱
   * @param {object} layer - { render(renderer), update(dt) }
   * @param {number} [zIndex=0] - 層級順序
   */
  addLayer(name, layer, zIndex = 0) {
    this._layers.push({ name, layer, zIndex });
    this._layers.sort((a, b) => a.zIndex - b.zIndex);
  }

  /**
   * 移除 UI 層
   */
  removeLayer(name) {
    this._layers = this._layers.filter((l) => l.name !== name);
  }

  /**
   * 取得 UI 層
   */
  getLayer(name) {
    const entry = this._layers.find((l) => l.name === name);
    return entry ? entry.layer : null;
  }

  /**
   * 顯示模態彈出層（對話框、商店等）
   * @param {object} modal - { render(renderer), handleInput(action), close() }
   */
  showModal(modal) {
    this._modal = modal;
    this._eventBus.emit('modal_opened', { modal });
  }

  /**
   * 關閉當前模態層
   */
  closeModal() {
    const modal = this._modal;
    this._modal = null;
    if (modal && modal.close) modal.close();
    this._eventBus.emit('modal_closed', {});
  }

  /**
   * 是否有模態層正在顯示
   */
  hasModal() {
    return this._modal !== null;
  }

  /**
   * 渲染所有 UI 層
   */
  render() {
    const renderer = this._renderer;

    // 渲染固定 UI 層（如 HUD）
    for (const { layer } of this._layers) {
      if (layer.render) layer.render(renderer);
    }

    // 渲染模態層（最上層）
    if (this._modal && this._modal.render) {
      this._modal.render(renderer);
    }
  }

  /**
   * 將輸入事件分發到 UI
   * @returns {boolean} 是否被 UI 消費了（true = 不要傳給遊戲邏輯）
   */
  handleInput(action) {
    // 模態層優先消費輸入
    if (this._modal && this._modal.handleInput) {
      return this._modal.handleInput(action);
    }
    return false;
  }

  /**
   * 更新所有 UI 層
   */
  update(dt) {
    for (const { layer } of this._layers) {
      if (layer.update) layer.update(dt);
    }
    if (this._modal && this._modal.update) {
      this._modal.update(dt);
    }
  }
}

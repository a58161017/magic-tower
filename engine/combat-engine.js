/**
 * CombatEngine - 戰鬥引擎（註冊制）
 * 戰鬥公式由遊戲規則層註冊，引擎只提供框架
 */
export class CombatEngine {
  constructor(eventBus) {
    this._eventBus = eventBus;
    this._formulas = new Map();
    this._activeFormula = null;
  }

  /**
   * 註冊戰鬥公式
   * @param {string} name - 公式名稱（如 'standard', 'magic'）
   * @param {Function} fn - (playerStats, enemyStats) => { canFight, damage, result }
   */
  registerFormula(name, fn) {
    this._formulas.set(name, fn);
    // 如果還沒設定預設公式，自動設為預設
    if (!this._activeFormula) {
      this._activeFormula = name;
    }
  }

  /**
   * 切換當前使用的戰鬥公式
   */
  setActiveFormula(name) {
    if (!this._formulas.has(name)) {
      throw new Error(`Combat formula "${name}" not registered`);
    }
    this._activeFormula = name;
  }

  /**
   * 計算戰鬥結果（純函數，不改變任何狀態）
   * @param {object} playerStats - { hp, atk, def, ... }
   * @param {object} enemyStats - { hp, atk, def, ... }
   * @param {string} [formulaName] - 指定公式，不填則用當前公式
   * @returns {object} { canFight, playerDamage, turnsNeeded, ... }
   */
  calculate(playerStats, enemyStats, formulaName) {
    const name = formulaName || this._activeFormula;
    const fn = this._formulas.get(name);
    if (!fn) {
      throw new Error(`No combat formula available (active: ${name})`);
    }
    return fn(playerStats, enemyStats);
  }

  /**
   * 執行戰鬥（計算結果 + 發送事件）
   * @param {object} player - 玩家物件（會被修改 hp, gold）
   * @param {object} enemy - 怪物資料 { id, name, hp, atk, def, gold }
   * @param {object} context - { x, y, floor, tileId }
   * @returns {object} 戰鬥結果
   */
  execute(player, enemy, context) {
    const result = this.calculate(
      { hp: player.hp, atk: player.atk, def: player.def },
      { hp: enemy.hp, atk: enemy.atk, def: enemy.def }
    );

    if (!result.canFight) {
      this._eventBus.emit('combat_failed', {
        enemy,
        result,
        context,
      });
      return result;
    }

    // 扣血、加金幣
    player.hp -= result.playerDamage;
    player.gold += (enemy.gold || 0);

    this._eventBus.emit('combat_resolved', {
      enemy,
      result,
      context,
      playerHpAfter: player.hp,
      goldGained: enemy.gold || 0,
    });

    return result;
  }

  /**
   * 取得已註冊的公式名稱列表
   */
  getFormulaNames() {
    return [...this._formulas.keys()];
  }
}

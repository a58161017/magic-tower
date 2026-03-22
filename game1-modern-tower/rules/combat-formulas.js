/**
 * 第一代魔塔戰鬥公式
 * 經典確定性傷害計算
 */

/**
 * 註冊所有戰鬥公式到引擎
 * @param {CombatEngine} combat
 */
export function registerCombatFormulas(combat) {
  combat.registerFormula('standard', standardFormula);
}

/**
 * 標準戰鬥公式（經典魔塔）
 *
 * 規則：
 * - 玩家攻擊 <= 怪物防禦 → 無法戰鬥
 * - 怪物攻擊 <= 玩家防禦 → 零傷害通過
 * - 否則：回合制互砍，玩家先手
 *
 * @param {object} player - { hp, atk, def }
 * @param {object} enemy - { hp, atk, def }
 * @returns {object} { canFight, playerDamage, turnsNeeded }
 */
function standardFormula(player, enemy) {
  // 玩家每回合對怪物的傷害
  const playerHit = player.atk - enemy.def;

  // 打不動
  if (playerHit <= 0) {
    return {
      canFight: false,
      playerDamage: Infinity,
      turnsNeeded: Infinity,
    };
  }

  // 怪物每回合對玩家的傷害
  const enemyHit = Math.max(0, enemy.atk - player.def);

  // 需要幾回合打死怪物（玩家先手）
  const turnsNeeded = Math.ceil(enemy.hp / playerHit);

  // 玩家總共受到的傷害（最後一回合打死怪物後不再受擊）
  const playerDamage = enemyHit * (turnsNeeded - 1);

  return {
    canFight: playerDamage < player.hp,
    playerDamage,
    turnsNeeded,
    playerHitPerTurn: playerHit,
    enemyHitPerTurn: enemyHit,
  };
}

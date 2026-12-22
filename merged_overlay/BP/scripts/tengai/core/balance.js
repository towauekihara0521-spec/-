// 装備の強さ（段）と難易度スケーリング（統合版・八界風記の難易度モード連動）。
// 純粋なモジュールに保つため、@minecraft/server への直接依存は持たず、
// tengai/main.js から setDifficultyReader() で現在の難易度を注入する。
import { GEAR } from './gear_table.js';
import { ARMS } from './arms.js';

export const VANILLA_GEAR = Object.freeze({
  'minecraft:wooden_sword': [4, 0], 'minecraft:stone_sword': [5, 0], 'minecraft:golden_sword': [4, 0], 'minecraft:copper_sword': [5, 0],
  'minecraft:iron_sword': [6, 0], 'minecraft:diamond_sword': [7, 0], 'minecraft:netherite_sword': [8, 0],
  'minecraft:wooden_axe': [3, 0], 'minecraft:stone_axe': [4, 0], 'minecraft:iron_axe': [5, 0], 'minecraft:diamond_axe': [6, 0],
  'minecraft:netherite_axe': [7, 0], 'minecraft:mace': [7, 0], 'minecraft:trident': [9, 0], 'minecraft:bow': [6, 0], 'minecraft:crossbow': [7, 0],
  'minecraft:leather_helmet': [0, 1], 'minecraft:leather_chestplate': [0, 3], 'minecraft:leather_leggings': [0, 2], 'minecraft:leather_boots': [0, 1],
  'minecraft:chainmail_helmet': [0, 2], 'minecraft:chainmail_chestplate': [0, 5], 'minecraft:chainmail_leggings': [0, 4], 'minecraft:chainmail_boots': [0, 1],
  'minecraft:golden_helmet': [0, 2], 'minecraft:golden_chestplate': [0, 5], 'minecraft:golden_leggings': [0, 3], 'minecraft:golden_boots': [0, 1],
  'minecraft:iron_helmet': [0, 2], 'minecraft:iron_chestplate': [0, 6], 'minecraft:iron_leggings': [0, 5], 'minecraft:iron_boots': [0, 2],
  'minecraft:diamond_helmet': [0, 3], 'minecraft:diamond_chestplate': [0, 8], 'minecraft:diamond_leggings': [0, 6], 'minecraft:diamond_boots': [0, 3],
  'minecraft:netherite_helmet': [0, 4], 'minecraft:netherite_chestplate': [0, 9], 'minecraft:netherite_leggings': [0, 7], 'minecraft:netherite_boots': [0, 4],
  'minecraft:turtle_helmet': [0, 2], 'minecraft:shield': [0, 2],
});

export const TIER_POINTS = Object.freeze([0, 18, 30, 45, 62, 80]);
export const TIER_NAMES = Object.freeze(['素', '鉄', '金剛', '風記', '八界', '極']);

export const ARM_GEAR = Object.freeze(Object.fromEntries(Object.entries(ARMS).map(([k, a]) => [`tengai:${k}`, [Math.max(a.dmg, a.skill), 0]])));

export function gearOf(typeId) {
  return GEAR[typeId] ?? ARM_GEAR[typeId] ?? VANILLA_GEAR[typeId] ?? [0, 0];
}

export function gearPoints(items = {}, enchant = 0) {
  const weapon = Math.max(gearOf(items.mainhand)[0], gearOf(items.offhand)[0] * 0.5);
  let armor = 0;
  for (const k of ['head', 'chest', 'legs', 'feet', 'offhand']) armor += gearOf(items[k])[1];
  return Math.round((weapon + armor + Math.min(30, enchant) * 0.6) * 10) / 10;
}

export function tierFromPoints(points) {
  let t = 0;
  for (let i = 0; i < TIER_POINTS.length; i++) if (points >= TIER_POINTS[i]) t = i;
  return t;
}

export function spawnTier(playerTiers = [], chapter = 0) {
  const best = playerTiers.length ? Math.max(...playerTiers) : 0;
  return Math.min(5, Math.max(best, chapter >= 3 ? 1 : 0));
}

export const PIERCE_CAP = Object.freeze({ z: 3, e: 6, c: 10, d: 14 });

// 統合版の敵火力ベース係数（旧 0.1 から再調整）
export const ENEMY_DAMAGE_SCALE = 0.45;
export const MODE_DAMAGE_MUL = Object.freeze({ journey: 0.85, adept: 1.15, finale: 1.5 });
export const MODE_REWARD_MUL = Object.freeze({ journey: 1.0, adept: 1.5, finale: 2.0 });

let modeReader = () => 'journey';
export function setDifficultyReader(fn) {
  if (typeof fn === 'function') modeReader = fn;
}

export function currentDifficultyMode() {
  try {
    const m = modeReader();
    return m in MODE_DAMAGE_MUL ? m : 'journey';
  } catch {
    return 'journey';
  }
}

export function effectiveEnemyScale(mode = currentDifficultyMode()) {
  return ENEMY_DAMAGE_SCALE * (MODE_DAMAGE_MUL[mode] ?? 0.85);
}

export function rewardMultiplier(mode = currentDifficultyMode()) {
  return MODE_REWARD_MUL[mode] ?? 1.0;
}

export function enemyDamage(amount) {
  return Math.max(0.5, Math.round(amount * effectiveEnemyScale() * 100) / 100);
}

export function pierceExtra(atk, pierce, rank, hakkai = true) {
  const p = Math.max(0, pierce - (hakkai ? 0.08 : 0));
  return Math.round(Math.min(PIERCE_CAP[rank] ?? 3, atk * p) * 10) / 10;
}

// 裂け目の襲撃・天落の結晶・巨獣の好機（地形を一切壊さない代替イベント）。
// 旧版の地形破壊（クレーター・地割れ・陥没など）に代わり、
// 視覚的な迫力・連続撃破ボーナス・希少素材の報酬で冒険を盛り上げる。
import { ItemStack, system, world } from '@minecraft/server';
import { addMerit } from './ranks.js';
import { rewardMultiplier } from './core/balance.js';
import { OVERWORLD, soundAll, surfaceY } from './common.js';
import { getStory } from './store.js';
import { pickCreature } from './core/creatures.js';
import { spawnCreature } from './creature_ai.js';

const STREAK_KEY = 'tengai:breach_streak';
const BREACH_INTERVAL = 20 * 60 * 6; // 6分ごと（戦闘中でないとき）
const BREACH_RADIUS = 18;
const BREACH_DURATION = 20 * 90; // 90秒で掃討できれば成功

let activeBreach = null;
let breachCooldown = 20 * 90;

function readStreak() {
  try { return Math.max(0, Math.floor(Number(world.getDynamicProperty(STREAK_KEY)) || 0)); } catch { return 0; }
}
function saveStreak(n) {
  try { world.setDynamicProperty(STREAK_KEY, Math.max(0, Math.floor(n))); } catch { /* noop */ }
}

function safeParticle(dimension, id, at) {
  try { dimension.spawnParticle(id, at); } catch { /* noop */ }
}
function safeDrop(dimension, at, itemId, count) {
  if (!count || count <= 0) return;
  try { dimension.spawnItem(new ItemStack(itemId, Math.max(1, Math.min(64, Math.round(count)))), at); } catch { /* noop */ }
}
function safeNotify(player, msg, mode = 'chat') {
  try {
    if (mode === 'actionbar') player.onScreenDisplay?.setActionBar(msg);
    else player.sendMessage(msg);
  } catch { /* noop */ }
}
function groundY(dimension, x, z, fallback = 64) {
  try {
    const y = surfaceY(dimension, Math.floor(x), Math.floor(z));
    return typeof y === 'number' ? y + 1 : fallback;
  } catch { return fallback; }
}

/** 巨獣や空の隕石の代わりに、地形を壊さず光と報酬を降らせる。 */
export function spawnSkyfallCrystal(dimension, x, z, chapter = 1) {
  try {
    const y = groundY(dimension, x, z, 65);
    const at = { x, y, z };
    safeParticle(dimension, 'minecraft:totem_particle', at);
    safeParticle(dimension, 'minecraft:endrod', { x, y: y + 1.5, z });
    safeParticle(dimension, 'minecraft:flash', { x, y: y + 0.5, z });
    soundAll('random.levelup', dimension.id, at, 64, { volume: 1.0, pitch: 1.3 });
    soundAll('beacon.activate', dimension.id, at, 64, { volume: 0.8, pitch: 1.5 });
    const mul = rewardMultiplier();
    safeDrop(dimension, at, 'tengai:tenkou', Math.max(1, Math.round((2 + Math.floor(chapter / 2)) * mul)));
    safeDrop(dimension, at, 'tengai:star_fragment', Math.max(1, Math.round(mul)));
    if (chapter >= 3 && Math.random() < 0.45) safeDrop(dimension, at, 'tengai:void_core', 1);
    if (Math.random() < 0.35) safeDrop(dimension, at, 'minecraft:diamond', Math.max(1, Math.round(mul)));
    if (Math.random() < 0.5) safeDrop(dimension, at, 'minecraft:gold_ingot', Math.max(2, Math.round(2 * mul)));
    for (const p of dimension.getPlayers({ location: at, maxDistance: 64 })) {
      safeNotify(p, '§b✦ 天落の結晶§rが近くに落ちた！ 地形は無傷だ — 光る欠片を回収しよう', 'actionbar');
    }
  } catch { /* noop */ }
}

/** 巨獣の大技を地形破壊なしの衝撃波＋好機演出に変える。 */
export function shockwavePulse(dimension, at, radius = 10, colorParticle = 'minecraft:sonic_explosion') {
  try {
    safeParticle(dimension, colorParticle, { x: at.x, y: at.y + 1, z: at.z });
    const ringCount = Math.min(24, Math.max(10, Math.round(radius * 2)));
    for (let i = 0; i < ringCount; i++) {
      const ang = (Math.PI * 2 * i) / ringCount;
      safeParticle(dimension, 'minecraft:flame_particle', {
        x: at.x + Math.cos(ang) * radius,
        y: at.y + 0.6,
        z: at.z + Math.sin(ang) * radius,
      });
    }
    soundAll('mob.warden.sonic_boom', dimension.id, at, 72, { volume: 0.9, pitch: 0.75 });
  } catch { /* noop */ }
}

/** 裂け目の襲撃（波状防衛ミニイベント）を開始する。 */
export function startRiftBreach(player) {
  if (activeBreach || !player?.isValid) return false;
  const story = getStory();
  const dimension = player.dimension;
  const ang = Math.random() * Math.PI * 2;
  const dist = 14 + Math.random() * 6;
  const x = Math.floor(player.location.x + Math.cos(ang) * dist);
  const z = Math.floor(player.location.z + Math.sin(ang) * dist);
  const y = groundY(dimension, x, z, Math.floor(player.location.y));
  const center = { x: x + 0.5, y, z: z + 0.5 };
  const chapter = Math.max(1, story.chapter ?? 1);
  const count = Math.min(8, 3 + chapter);
  const ids = [];
  for (let i = 0; i < count; i++) {
    try {
      const rank = i === 0 && chapter >= 2 ? 'e' : 'z';
      const c = pickCreature({ hab: 'g', rank, chapter });
      if (!c) continue;
      const sx = center.x + (Math.random() - 0.5) * 6;
      const sz = center.z + (Math.random() - 0.5) * 6;
      const e = spawnCreature(dimension, { x: sx, y: center.y + 0.5, z: sz }, c);
      if (e?.id) ids.push(e.id);
    } catch { /* noop */ }
  }
  activeBreach = {
    dimId: dimension.id,
    center,
    started: system.currentTick,
    endsAt: system.currentTick + BREACH_DURATION,
    chapter,
    ids,
  };
  safeParticle(dimension, 'minecraft:flash', center);
  soundAll('ambient.weather.thunder', dimension.id, center, 80, { volume: 1.0, pitch: 0.9 });
  soundAll('mob.wither.spawn', dimension.id, center, 72, { volume: 0.7, pitch: 1.3 });
  for (const p of dimension.getPlayers({ location: center, maxDistance: 72 })) {
    safeNotify(p, `§5◆ 裂け目の襲撃！§r 周囲の敵を 90 秒以内に掃討せよ（連続撃破 ${readStreak()} 回）`);
  }
  return true;
}

function tickBreach() {
  if (!getStory().started) return;
  const now = system.currentTick;
  if (!activeBreach) {
    breachCooldown -= 20;
    if (breachCooldown <= 0) {
      breachCooldown = BREACH_INTERVAL;
      const players = world.getAllPlayers().filter(p => p.dimension.id === OVERWORLD);
      if (players.length) {
        const pick = players[Math.floor(Math.random() * players.length)];
        startRiftBreach(pick);
      }
    }
    return;
  }
  let dimension;
  try { dimension = world.getDimension(activeBreach.dimId); } catch { activeBreach = null; return; }
  const { center } = activeBreach;
  for (let i = 0; i < 6; i++) {
    const a = (now * 0.1) + (Math.PI * 2 * i) / 6;
    safeParticle(dimension, 'minecraft:portal_reverse_particle', {
      x: center.x + Math.cos(a) * 1.8,
      y: center.y + 1.0 + Math.sin(now * 0.08 + i) * 0.6,
      z: center.z + Math.sin(a) * 1.8,
    });
  }
  const alive = activeBreach.ids.filter(id => {
    try { const e = world.getEntity(id); return e && e.isValid; } catch { return false; }
  });
  if (alive.length === 0 && (activeBreach.ids.length > 0 || now - activeBreach.started >= 20 * 10)) {
    const streak = readStreak() + 1;
    saveStreak(streak);
    const streakMul = Math.min(2.0, 1 + (streak - 1) * 0.25);
    const mul = rewardMultiplier() * streakMul;
    const merit = Math.round((20 + activeBreach.chapter * 10) * mul);
    safeDrop(dimension, center, 'tengai:tenkou', Math.max(2, Math.round(4 * mul)));
    safeDrop(dimension, center, 'tengai:star_fragment', Math.max(1, Math.round(mul)));
    if (streak >= 2) safeDrop(dimension, center, 'tengai:void_core', 1);
    if (activeBreach.chapter >= 4 || streak >= 4) safeDrop(dimension, center, 'tengai:pillar_seal', 1);
    for (const p of dimension.getPlayers({ location: center, maxDistance: BREACH_RADIUS * 2.5 })) {
      try { addMerit(p, merit); } catch { /* noop */ }
      try { p.addExperience?.(Math.round(40 * mul)); } catch { /* noop */ }
      soundAll('ui.toast.challenge_complete', dimension.id, p.location, 16, { volume: 0.9, pitch: 1.0 });
      safeNotify(p, `§a✦ 裂け目の襲撃を掃討！§r 連続 ${streak} 回（報酬 ${streakMul.toFixed(2)}倍 / 戦功 +${merit}）`);
    }
    safeParticle(dimension, 'minecraft:totem_particle', center);
    activeBreach = null;
    breachCooldown = BREACH_INTERVAL;
    return;
  }
  if (now >= activeBreach.endsAt) {
    saveStreak(0);
    for (const p of dimension.getPlayers({ location: center, maxDistance: BREACH_RADIUS * 2.5 })) {
      safeNotify(p, '§7裂け目が閉じた……（連続撃破ボーナスがリセットされた）', 'actionbar');
    }
    activeBreach = null;
    breachCooldown = BREACH_INTERVAL;
  }
}

export function breachStatus() {
  return {
    active: Boolean(activeBreach),
    streak: readStreak(),
    remainingSec: activeBreach ? Math.max(0, Math.round((activeBreach.endsAt - system.currentTick) / 20)) : 0,
  };
}

export function initRiftEvents() {
  system.runInterval(() => {
    try { tickBreach(); } catch { /* noop */ }
  }, 20);
}

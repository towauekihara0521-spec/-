// 構造物設置の実行エンジン（統合版：地形破壊は完全無効化）。
// 物語の必須構造物（楔の遺跡・天柱・逆さ城・崩れる天柱の撤去）のみを実行する。
// クレーター・地割れ・隆起・陥没・ネザー化・エンド化・凍獄・枯死などの地形破壊仕事は
// すべて無効化（安全に無視）され、拠点や世界は一切傷つかない。
// さらにモンスター・天蓋の爆発によるブロック破壊もすべて無効化する。
import { BlockVolume, system, world } from '@minecraft/server';
import { opCost, splitBox } from './core/destruction_core.js';
import { announceHeavy } from './hakkai_link.js';
import { dim, isStoryDim, loadFactor, perm } from './common.js';

// 壊さないブロック（物語に必要なもの・エンドの出口など）
export const NEVER = Object.freeze([
  'minecraft:bedrock', 'minecraft:end_portal', 'minecraft:end_portal_frame', 'minecraft:end_gateway',
  'tengai:kusabi', 'tengai:forge',
]);
const NEVER_SET = new Set(NEVER);

// 設置を許可する物語構造物のラベル（これ以外の地形破壊仕事は一切実行しない）
const ALLOWED_STRUCTURES = new Set(['楔の遺跡', '天柱', '逆さ城', '崩れる天柱']);
const MAX_RETRY = 30;

const queue = [];
let running = false;
const stats = { jobs: 0, blocks: 0, skipped: 0, deferred: 0 };

/**
 * 物語構造物の設置仕事を入れる。
 * 地形破壊（クレーター・地割れ・変換など）は安全のため実行せず、onDone コールバックだけ呼ぶ。
 */
export function enqueue(dimId, ops, opts = {}) {
  if (!isStoryDim(dimId)) return false;
  const label = opts.label ?? '破壊';
  if (!ALLOWED_STRUCTURES.has(label) && !opts.structure) {
    stats.skipped += ops?.length ?? 0;
    if (opts.onDone) {
      system.run(() => { try { opts.onDone({ changed: 0, deferred: 0 }); } catch { /* noop */ } });
    }
    return false;
  }
  if (!ops?.length) return false;
  const job = {
    dimId, ops, label, onDone: opts.onDone, retry: opts.retry ?? false,
    tries: 0, source: opts.source, protectCheck: false,
    onlyReplaceAir: Boolean(opts.onlyReplaceAir),
    filterTypes: opts.filterTypes ? new Set(opts.filterTypes) : undefined,
  };
  if (opts.front) queue.unshift(job); else queue.push(job);
  kick();
  return true;
}

export function destructionStats() {
  return { ...stats, queue: queue.length, running };
}

function kick() {
  if (running || !queue.length) return;
  running = true;
  announceHeavy(true);
  system.runJob(worker());
}

function* worker() {
  try {
    while (queue.length) {
      const job = queue.shift();
      yield* runJob(job);
    }
  } finally {
    running = false;
    announceHeavy(false);
  }
}

// 地形保護アイテム廃止に伴い互換スタブを残す（常に保護不要）
export function guardNameAt() { return undefined; }
export function nearWardAt() { return false; }
export function recordPlaced() {}
export function recordRecent() {}
export function forgetRecent() {}
export function recentPlacedNear() { return []; }

// 天蓋の敵およびモンスターによる爆発は、衝撃・ダメージ・ノックバックのみ残して
// 地形ブロックは一切破壊しない。
function onExplosion(ev) {
  let blockSafe = false;
  try {
    const src = ev.source;
    if (!src) return;
    const id = String(src.typeId ?? '');
    if (id.startsWith('tengai:')) blockSafe = true;
    else if (src.getComponent?.('minecraft:type_family')?.hasTypeFamily('monster')) blockSafe = true;
  } catch { blockSafe = false; }
  if (!blockSafe) return;
  try {
    const blocks = ev.getImpactedBlocks();
    if (blocks.length) ev.setImpactedBlocks([]);
  } catch { /* noop */ }
}

const FILL_OPTS = { blockFilter: { excludeTypes: [...NEVER] } };

function fillColumn(dimension, x, z, y0, y1, p, filterOpts) {
  const v = new BlockVolume({ x, y: y0, z }, { x, y: y1, z });
  dimension.fillBlocks(v, p, filterOpts);
}

function* runJob(job) {
  const dimension = dim(job.dimId);
  const deferred = [];
  let budget = 0;
  let changed = 0;
  const filterOpts = job.onlyReplaceAir
    ? { blockFilter: { includeTypes: ['minecraft:air'] } }
    : job.filterTypes
      ? { blockFilter: { includeTypes: [...job.filterTypes] } }
      : FILL_OPTS;
  for (let i = 0; i < job.ops.length; i++) {
    const op = job.ops[i];
    try {
      changed += doOp(dimension, op, filterOpts);
    } catch {
      deferred.push(op);
    }
    budget += opCost(op);
    if (budget >= 4000 * loadFactor()) {
      budget = 0;
      yield;
    }
  }
  stats.jobs++;
  stats.blocks += changed;
  if (deferred.length && job.retry && job.tries < MAX_RETRY) {
    stats.deferred += deferred.length;
    const again = { ...job, ops: deferred, tries: job.tries + 1 };
    system.runTimeout(() => { queue.push(again); kick(); }, 200);
    return;
  }
  try { job.onDone?.({ changed, deferred: deferred.length }); } catch (err) { console.warn(`[天蓋戦争] ${job.label}の後始末: ${String(err)}`); }
}

function doOp(dimension, op, filterOpts) {
  if (op.k === 'col') {
    const p = perm(op.b);
    if (!p) return 0;
    const lo = Math.min(op.y0, op.y1), hi = Math.max(op.y0, op.y1);
    fillColumn(dimension, op.x, op.z, lo, hi, p, filterOpts);
    return hi - lo + 1;
  }
  if (op.k === 'box') {
    const p = perm(op.b, op.s);
    if (!p) return 0;
    let n = 0;
    for (const part of splitBox(op)) {
      dimension.fillBlocks(new BlockVolume(part.from, part.to), p, filterOpts);
      n += opCost(part);
    }
    return n;
  }
  if (op.k === 'set') {
    const p = perm(op.b, op.s);
    if (!p) return 0;
    const b = dimension.getBlock({ x: op.x, y: op.y, z: op.z });
    if (!b || NEVER_SET.has(b.typeId)) return 0;
    if (filterOpts.blockFilter?.includeTypes && !filterOpts.blockFilter.includeTypes.includes(b.typeId)) return 0;
    dimension.setBlockPermutation({ x: op.x, y: op.y, z: op.z }, p);
    return 1;
  }
  // 地形変換（tf）は廃止
  return 0;
}

export function initDestruction() {
  try { world.beforeEvents.explosion.subscribe(ev => { try { onExplosion(ev); } catch { /* noop */ } }); } catch { /* 古い版 */ }
}

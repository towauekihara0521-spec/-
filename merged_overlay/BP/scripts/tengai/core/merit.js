// 戦功・位・寝返り・周期の癖・八界風記との相互利用（統合版）。
// 地形破壊の廃止に伴い、結界石・大結界の柱・天守の要石の褒美を
// 武具素材・特殊消耗品・希少鉱石に置き換えた。

export const MERIT_KEY = 'tengai:merit';
export const MERIT_RANK_KEY = 'tengai:merit_rank';
export const RANK_TAG = 'tengai_rank_';
export const HAKKAI_TAG = 'hakkai_explorer_';

// 位：[要る戦功, 名前, 褒美 [[アイテム, 数]...]]
export const MERIT_RANKS = Object.freeze([
  Object.freeze([20, '足軽頭', [['tengai:tenkou', 8], ['minecraft:golden_apple', 2]]]),
  Object.freeze([60, '物頭', [['tengai:white_flag', 2], ['tengai:tenkou', 12], ['tengai:star_fragment', 2]]]),
  Object.freeze([150, '侍大将', [['tengai:void_core', 2], ['tengai:tenkou', 16], ['minecraft:enchanted_golden_apple', 1]]]),
  Object.freeze([300, '天蓋の将', [['tengai:pillar_seal', 2], ['tengai:white_flag', 3], ['minecraft:diamond', 8]]]),
  Object.freeze([550, '天蓋大将', [['tengai:castle_relic', 2], ['minecraft:netherite_ingot', 1], ['minecraft:enchanted_golden_apple', 2]]]),
  Object.freeze([900, '天下の守り手', [['tengai:calamity_heart', 1], ['minecraft:totem_of_undying', 1], ['minecraft:enchanted_golden_apple', 3]]]),
  Object.freeze([1500, '天蓋を討つ者', [['tengai:calamity_heart', 2], ['minecraft:nether_star', 1], ['minecraft:netherite_ingot', 2]]]),
]);

export function meritRank(merit) {
  let r = -1;
  for (let i = 0; i < MERIT_RANKS.length; i++) if ((Number(merit) || 0) >= MERIT_RANKS[i][0]) r = i;
  return r;
}
export function rankName(r) {
  return r >= 0 ? MERIT_RANKS[r][1] : '無位';
}
export function meritToNext(merit) {
  const r = meritRank(merit);
  return r + 1 < MERIT_RANKS.length ? MERIT_RANKS[r + 1][0] - (Number(merit) || 0) : 0;
}

export const KILL_MERIT = Object.freeze({ z: 1, e: 3, c: 15, d: 50 });
export function killMerit(rank, quirk) {
  const base = KILL_MERIT[rank] ?? 0;
  return quirk === 'iron' && (rank === 'c' || rank === 'd') ? base * 2 : base;
}

// 年代記の褒美（結界系アイテムを素材・希少品に変更）
export const CHRONICLE_REWARDS = Object.freeze([
  Object.freeze({ re: /守り抜かれた/, merit: 30, items: [['tengai:tenkou', 8], ['tengai:star_fragment', 2]], label: '楔を守り抜いた' }),
  Object.freeze({ re: /天柱が崩された/, merit: 40, items: [['tengai:pillar_seal', 1], ['tengai:tenkou', 10]], label: '天柱を崩した' }),
  Object.freeze({ re: /天喰い「.+」が倒された/, merit: 60, items: [['tengai:tenkou', 12], ['minecraft:diamond', 4], ['tengai:kui_fang', 2]], label: '天喰いを倒した' }),
  Object.freeze({ re: /裏天王」が倒された/, merit: 120, items: [['tengai:castle_relic', 2], ['minecraft:nether_star', 1]], label: '裏天王を倒した' }),
  Object.freeze({ re: /が倒れた$/, merit: 50, items: [['tengai:tenkou', 10], ['minecraft:netherite_scrap', 2]], label: '二柱を倒した' }),
  Object.freeze({ re: /大侵攻を退けた/, merit: 25, items: [['tengai:han_crest', 1], ['tengai:tenkou', 8]], label: '大侵攻を退けた' }),
  Object.freeze({ re: /寝返った/, merit: 10, items: [], label: '将を寝返らせた' }),
  Object.freeze({ re: /結末「.+」を迎えた/, merit: 100, items: [['minecraft:enchanted_golden_apple', 2], ['tengai:calamity_heart', 1]], label: '周期を終えた' }),
]);
export function chronicleReward(what) {
  const s = String(what ?? '');
  return CHRONICLE_REWARDS.find(r => r.re.test(s));
}

export function tagRank(tags, prefix) {
  let best = -1;
  for (const t of tags ?? []) {
    if (typeof t !== 'string' || !t.startsWith(prefix)) continue;
    const n = Number(t.slice(prefix.length));
    if (Number.isInteger(n) && n > best) best = n;
  }
  return best;
}
export function combinedRank(tengaiRank, hakkaiRank) {
  return Math.max(0, (tengaiRank ?? -1) + 1) + Math.floor(Math.max(0, (hakkaiRank ?? -1) + 1) / 2);
}
export function allyCap(combined, armorFour = false) {
  return Math.min(8, 1 + Math.floor(Math.max(0, combined) / 2)) + (armorFour ? 2 : 0);
}
export const YIELD_NEED = Object.freeze({ e: 1, c: 3 });
export function canYield({ c, hpRatio = 1, staggered = false, turned = false, combined = 0, allies = 0, cap = 1, quirk } = {}) {
  if (!c || turned) return { ok: false, why: 'none' };
  if (c.faction !== 'han' || !(c.rank in YIELD_NEED) || c.quiet) return { ok: false, why: 'never' };
  const low = quirk === 'lords' ? 0.4 : 0.3;
  if (!(hpRatio <= low || staggered)) return { ok: false, why: 'strong' };
  if (combined < YIELD_NEED[c.rank]) return { ok: false, why: 'rank', need: YIELD_NEED[c.rank] };
  if (allies >= cap) return { ok: false, why: 'full' };
  return { ok: true };
}

export const QUIRKS = Object.freeze({
  blood_moon: { name: '紅い月', text: '異形の攻撃が 2 割強いかわりに、倒すと素材を落としやすい' },
  swarm: { name: '群れの周期', text: '夜の部隊が 1.5 倍に増える。ほとんどが雑兵' },
  lords: { name: '将の周期', text: '手練れと将が出やすい。体力 4 割で寝返らせられる' },
  calm: { name: '凪の周期', text: '大侵攻の間がのびるが、来るときは将が 2 体' },
  starfall: { name: '星降り', text: '夜、ときどき空から星のかけらが降ってくる' },
  iron: { name: '鉄の周期', text: '異形の体幹が 3 割固い。将・災厄を倒した戦功が 2 倍' },
});
export const QUIRK_IDS = Object.freeze(Object.keys(QUIRKS));
export function quirkOf(cycle) {
  const c = Math.floor(Number(cycle) || 1);
  if (c <= 1) return undefined;
  let h = (c * 2654435761) >>> 0;
  h ^= h >>> 15;
  return QUIRK_IDS[h % QUIRK_IDS.length];
}
export const quirkAttack = q => (q === 'blood_moon' ? 1.2 : 1);
export const quirkPoise = q => (q === 'iron' ? 1.3 : 1);
export const quirkSpawn = q => (q === 'swarm' ? 1.5 : 1);
export const quirkDropBonus = q => (q === 'blood_moon' ? 0.5 : 0);
export const quirkInvasionStretch = q => (q === 'calm' ? 1.5 : 1);
export const quirkCaptains = q => (q === 'calm' ? 2 : 1);
export function quirkRankShift(q, r) {
  if (q === 'lords') return r === 'z' ? 'e' : r;
  if (q === 'swarm') return r === 'e' ? 'z' : r;
  return r;
}

export const MEI_RANKS = Object.freeze(['良品', '逸品', '秘宝', '伝説']);
export const MEI_FOE_BONUS = Object.freeze([0.08, 0.14, 0.22, 0.32]);
export function meiRank(lore) {
  for (const line of lore ?? []) {
    const m = /【銘品・(良品|逸品|秘宝|伝説)】/.exec(String(line));
    if (m) return MEI_RANKS.indexOf(m[1]);
  }
  return -1;
}
export function meiRankOfItem(typeId, lore) {
  const r = meiRank(lore);
  if (r >= 0) return r;
  return /^hakkai:legend_[0-7]$/.test(String(typeId ?? '')) ? 3 : -1;
}
export const HAKKAI_BOSS = /^hakkai:(?:time_warden|eclipse_colossus|fushi_chief|keeper_[0-9]|titan_lord_(?:[0-9]|1[0-9]|2[0-3])|warden_.+|(?:king_)?guardian_[0-7].*)$/;
export const ARM_HAKKAI_BONUS = 0.2;
export const isHakkaiBoss = typeId => HAKKAI_BOSS.test(String(typeId ?? ''));

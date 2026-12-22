// 天蓋戦争の設定（統合版）。
// 地形破壊はすべて廃止されたため、「地形破壊の守り」設定は削除した。

export const SETTINGS_KEY = 'tengai:settings';

export const SCALES = Object.freeze(['standard', 'large', 'max']);
export const SCALE_LABELS = Object.freeze(['標準', '大', '最大']);
export const SCALE_RADIUS = Object.freeze({ standard: 4, large: 6, max: 8 });

export const LINKS = Object.freeze(['deep', 'light']);
export const LINK_LABELS = Object.freeze(['深い（大門の防衛戦まで）', '浅い（味方として加わるだけ）']);

export const DEFAULTS = Object.freeze({
  startDay: 3,      // 物語が始まる日（3日目）
  scale: 'max',     // 規模
  link: 'deep',     // 八界風記との連動の深さ
  fog: true,        // 裏界の霧
});

const pick = (list, value, fallback) => (list.includes(value) ? value : fallback);

export function normalizeSettings(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  const day = Math.round(Number(s.startDay));
  return {
    startDay: Number.isFinite(day) ? Math.min(30, Math.max(1, day)) : DEFAULTS.startDay,
    scale: pick(SCALES, s.scale, DEFAULTS.scale),
    link: pick(LINKS, s.link, DEFAULTS.link),
    fog: typeof s.fog === 'boolean' ? s.fog : DEFAULTS.fog,
  };
}

// 設定画面の入力値（並び順は menu.js と同じ）を設定に戻す
export function settingsFromForm(values, previous) {
  const v = Array.isArray(values) ? values : [];
  const prev = normalizeSettings(previous);
  const at = (i, list, key) => (Number.isInteger(v[i]) && list[v[i]] !== undefined ? list[v[i]] : prev[key]);
  return normalizeSettings({
    startDay: typeof v[0] === 'number' ? v[0] : prev.startDay,
    scale: at(1, SCALES, 'scale'),
    link: at(2, LINKS, 'link'),
    fog: typeof v[3] === 'boolean' ? v[3] : prev.fog,
  });
}

// 奈落落下救済（全8界共通・v2.4.1）。
// 旧版の「空の浮島群で Y<30（安全域 Y>=40）まで落ちたら直前の島へ戻す」機能を廃止し、
// すべての追加ディメンション（hakkai:realm_0〜hakkai:realm_7）で
// Y <= -70 まで落下したときだけ、その界のスポーン地点へ戻す。
export const SKY_REALM = 'hakkai:realm_6';
export const VOID_RETURN_Y = -70;
export const RESCUE_COOLDOWN = 60;

export function realmIndexOf(dimId) {
  const m = /^hakkai:realm_([0-7])$/.exec(String(dimId ?? ''));
  return m ? Number(m[1]) : -1;
}

export function createSkySafety({ notice = () => {}, report = () => {}, onVoidReturn } = {}) {
  const cooldown = new Map();
  function tick(p, t) {
    try {
      const realm = realmIndexOf(p.dimension?.id);
      if (realm < 0) return;
      const y = p.location?.y;
      if (!Number.isFinite(y) || y > VOID_RETURN_Y) return;
      if ((cooldown.get(p.id) ?? -1e9) > t) return;
      cooldown.set(p.id, t + RESCUE_COOLDOWN);
      if (typeof onVoidReturn === 'function') {
        void onVoidReturn(p, realm);
        return;
      }
      // フォールバック：そのディメンションの原点付近へ戻す
      p.teleport({ x: 0.5, y: 100, z: 0.5 }, { dimension: p.dimension });
      try { p.addEffect('slow_falling', 100, { amplifier: 0, showParticles: false }); } catch {}
      notice(p, '§b奈落から引き上げられ、この界のスポーン地点へ戻りました');
    } catch (err) {
      report('奈落落下救済', err);
    }
  }
  function clear(id) { cooldown.delete(id); }
  return { tick, clear };
}

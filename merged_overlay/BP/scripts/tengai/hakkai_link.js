// 統合版（8界風記＋天蓋戦争）：常に八界風記と一体化して動く。
// 単体動作の判定や重さ通知は互換性のために残し、scriptevent で天蓋戦争の将・災厄を
// 八界風記側の tengai_link.js（体幹・被ダメージの床）へ知らせ続ける。
import { system } from '@minecraft/server';

export function hakkaiPresent() {
  return true;
}

let heavy = false;
export function announceHeavy(on) {
  if (heavy === on) return;
  heavy = on;
  try {
    system.sendScriptEvent('tengai:heavy', on ? '1' : '0');
  } catch {
    // 通知に失敗しても遊びには影響しない
  }
}

export const TENGAI_VERSION = '2.4.0';
export function announceHello() {
  system.runTimeout(() => {
    try { system.sendScriptEvent('tengai:hello', TENGAI_VERSION); } catch { /* 通知に失敗しても遊べる */ }
  }, 60);
}

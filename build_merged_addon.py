#!/usr/bin/env python3
"""Merge Hakkai-Complete-v2.3.13.mcaddon and Tengai-v2.2.8.mcaddon into
Hakkai-Tengai-Merged-v2.4.1.mcaddon with zero terrain destruction, no terrain
protection items, Rift Breach & Skyfall Crystal events, linked difficulty,
and upgraded custom dimension terrain & structures.

Supports either:
  - extracted pack dirs (--hakkai-dir / --tengai-dir), OR
  - real .mcaddon archives (--hakkai-mcaddon / --tengai-mcaddon).
"""
import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

REMOVE_BP_FILES = {
    'blocks/ward.json',
    'blocks/great_ward.json',
    'blocks/keystone.json',
    'blocks/shizume.json',
    'items/territory_map.json',
    'recipes/ward.json',
    'recipes/great_ward.json',
    'recipes/keystone.json',
    'recipes/shizume.json',
    'recipes/territory_map.json',
    'scripts/tengai/wards.js',
    'scripts/tengai/territory.js',
    'scripts/tengai/shizume.js',
    'scripts/tengai/core/guards.js',
    'scripts/tengai/core/shizume_core.js',
}

REMOVE_RP_FILES = {
    'textures/blocks/tengai_ward.png',
    'textures/blocks/tengai_great_ward.png',
    'textures/blocks/tengai_keystone.png',
    'textures/blocks/tengai_shizume.png',
    'textures/blocks/tengai_shizume_off.png',
    'textures/items/tengai_territory_map.png',
}

REMOVE_TERRAIN_KEYS = {
    'tengai_ward',
    'tengai_great_ward',
    'tengai_keystone',
    'tengai_shizume',
    'tengai_shizume_off',
}

REMOVE_ITEM_KEYS = {
    'tengai_territory_map',
}

REMOVE_LANG_PREFIXES = (
    'tile.tengai:ward.name=',
    'tile.tengai:shizume.name=',
    'tile.tengai:great_ward.name=',
    'tile.tengai:keystone.name=',
    'item.tengai:territory_map.name=',
)

RP_MANUAL_MERGE = {
    'manifest.json',
    'pack_icon.png',
    'texts/en_US.lang',
    'texts/ja_JP.lang',
    'texts/languages.json',
    'textures/item_texture.json',
    'textures/terrain_texture.json',
}

BP_SKIP_TENGAI = {
    'manifest.json',
    'pack_icon.png',
}


def find_bp_rp(root: Path):
    """Find BehaviorPack and ResourcePack directories inside an extracted .mcaddon."""
    bp = rp = None
    for p in sorted(root.rglob('manifest.json')):
        data = json.loads(p.read_text(encoding='utf-8'))
        types = {m.get('type') for m in data.get('modules', [])}
        if 'data' in types or 'script' in types:
            bp = p.parent
        elif 'resources' in types:
            rp = p.parent
    if not bp or not rp:
        raise RuntimeError(f'Could not locate BP/RP manifests under {root} (bp={bp}, rp={rp})')
    return bp, rp


def unpack_mcaddon(mcaddon_path: Path, dest: Path):
    """Unpack a .mcaddon (including nested .mcpack zips) into dest."""
    with zipfile.ZipFile(mcaddon_path, 'r') as zf:
        zf.extractall(dest)
    for mp in list(dest.rglob('*.mcpack')) + list(dest.rglob('*.zip')):
        out = mp.parent / (mp.name + '__ZIP__')
        out.mkdir(parents=True, exist_ok=True)
        with zipfile.ZipFile(mp, 'r') as zf:
            zf.extractall(out)
        mp.unlink()


def copy_tree(src: Path, dst: Path, remap=None, skip=None):
    count = 0
    for root, _, files in os.walk(src):
        root_p = Path(root)
        for fn in files:
            src_f = root_p / fn
            rel = src_f.relative_to(src).as_posix()
            if skip and rel in skip:
                continue
            dst_rel = remap(rel) if remap else rel
            if dst_rel is None:
                continue
            out = dst / dst_rel
            out.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src_f, out)
            count += 1
    return count


def merge_texture_json(hakkai_path: Path, tengai_path: Path, out_path: Path, remove_keys: set):
    h = json.loads(hakkai_path.read_text(encoding='utf-8'))
    t = json.loads(tengai_path.read_text(encoding='utf-8'))
    td = dict(h.get('texture_data', {}))
    collisions = []
    for k, v in t.get('texture_data', {}).items():
        if k in remove_keys:
            continue
        if k in td and td[k] != v:
            collisions.append(k)
        td[k] = v
    if collisions:
        raise RuntimeError(f'Texture key collisions in {out_path.name}: {collisions}')
    h['texture_data'] = td
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(h, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    return len(td)


def merge_lang(hakkai_path: Path, tengai_path: Path, out_path: Path):
    h_lines = hakkai_path.read_text(encoding='utf-8').splitlines() if hakkai_path.exists() else []
    t_lines = tengai_path.read_text(encoding='utf-8').splitlines() if tengai_path.exists() else []
    kept_t = [l for l in t_lines if not l.startswith(REMOVE_LANG_PREFIXES)]
    merged = h_lines + ['', '## === 天蓋戦争 (Tengai) ==='] + kept_t
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text('\n'.join(merged) + '\n', encoding='utf-8')
    return len(merged)


def merge_languages_json(hakkai_path: Path, tengai_path: Path, out_path: Path):
    h = json.loads(hakkai_path.read_text(encoding='utf-8')) if hakkai_path.exists() else []
    t = json.loads(tengai_path.read_text(encoding='utf-8')) if tengai_path.exists() else []
    out = list(dict.fromkeys(list(h) + list(t)))
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(out, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    return out


def zip_dir(src: Path, out_zip: Path):
    with zipfile.ZipFile(out_zip, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        for root, _, files in os.walk(src):
            root_p = Path(root)
            for fn in sorted(files):
                f = root_p / fn
                arc = f.relative_to(src).as_posix()
                zf.write(f, arc)


def validate_merged(bp: Path, rp: Path, check_all_js=False):
    # 1. Removed files must not exist
    for rel in REMOVE_BP_FILES:
        assert not (bp / rel).exists(), f'Removed BP file still exists: {rel}'
    for rel in REMOVE_RP_FILES:
        assert not (rp / rel).exists(), f'Removed RP file still exists: {rel}'

    # 2. Check cataclysm & han_siege non-destructive
    cat = json.loads((bp / 'entities/cataclysm.json').read_text(encoding='utf-8'))
    exp = cat['minecraft:entity']['component_groups']['tengai:blast']['minecraft:explode']
    assert exp['breaks_blocks'] is False, 'cataclysm breaks_blocks must be false'
    assert exp['destroy_affected_by_griefing'] is False, 'cataclysm destroy_affected_by_griefing must be false'
    assert exp['causes_fire'] is False, 'cataclysm causes_fire must be false'
    han = json.loads((bp / 'entities/han_siege.json').read_text(encoding='utf-8'))
    assert 'minecraft:break_blocks' not in han['minecraft:entity']['components'], 'han_siege break_blocks must be removed'


    # 2b. Verify all 8 guardians are scaled to 3x3x3
    for i in range(8):
        g = json.loads((bp / f'entities/guardian_{i}.json').read_text(encoding='utf-8'))
        gc = g['minecraft:entity']['components']
        cb = gc.get('minecraft:collision_box', {})
        sc = gc.get('minecraft:scale', {}).get('value', 1.0)
        assert cb.get('width') == 3.0 and cb.get('height') == 3.0, f'guardian_{i} collision_box not 3x3: {cb}'
        assert sc >= 1.9, f'guardian_{i} scale too small: {sc}'

    # 3. Check texture JSONs & manifests
    for j in [bp / 'manifest.json', rp / 'manifest.json', rp / 'textures/item_texture.json', rp / 'textures/terrain_texture.json']:
        json.loads(j.read_text(encoding='utf-8'))
    tt = json.loads((rp / 'textures/terrain_texture.json').read_text(encoding='utf-8'))['texture_data']
    it = json.loads((rp / 'textures/item_texture.json').read_text(encoding='utf-8'))['texture_data']
    for k in REMOVE_TERRAIN_KEYS:
        assert k not in tt, f'Removed terrain key still present: {k}'
    for k in REMOVE_ITEM_KEYS:
        assert k not in it, f'Removed item key still present: {k}'
    for lg in ['ja_JP.lang', 'en_US.lang']:
        txt = (rp / 'texts' / lg).read_text(encoding='utf-8')
        for pref in REMOVE_LANG_PREFIXES:
            assert pref not in txt, f'Removed lang key {pref} still in {lg}'

    # 4. Validate JS syntax (with node --check if available)
    if shutil.which('node'):
        scripts_to_check = list((bp / 'scripts').rglob('*.js')) if check_all_js else [
            bp / 'scripts/main.js',
            bp / 'scripts/terrain_features.js',
            bp / 'scripts/realm_blueprint.js',
            bp / 'scripts/realm_strongholds.js',
            bp / 'scripts/seeded_worlds.js',
            bp / 'scripts/sky_realm_safety.js',
            bp / 'scripts/realm_loot.js',
            bp / 'scripts/industry_guide.js',
            bp / 'scripts/realm_outposts.js',
            *list((bp / 'scripts/tengai').rglob('*.js')),
        ]
        failed = []
        for sf in sorted(scripts_to_check):
            res = subprocess.run(['node', '--check', str(sf)], capture_output=True, text=True)
            if res.returncode != 0:
                failed.append((str(sf), res.stderr.strip()))
        if failed:
            msg = '\n'.join(f'{f}: {e}' for f, e in failed[:10])
            raise RuntimeError(f'JS syntax check failed ({len(failed)} files):\n{msg}')
        print(f'[verify] node --check passed for {len(scripts_to_check)} JS files')

    # 5. Validate JSON files in BP & RP
    j_count = 0
    for base in (bp, rp):
        for jf in base.rglob('*.json'):
            try:
                json.loads(jf.read_text(encoding='utf-8'))
                j_count += 1
            except Exception as exc:
                raise RuntimeError(f'Invalid JSON: {jf}: {exc}')
    print(f'[verify] Validated {j_count} JSON files')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--hakkai-dir', type=Path)
    ap.add_argument('--tengai-dir', type=Path)
    ap.add_argument('--hakkai-mcaddon', type=Path)
    ap.add_argument('--tengai-mcaddon', type=Path)
    ap.add_argument('--overlay', type=Path, default=Path(__file__).parent / 'merged_overlay')
    ap.add_argument('--out', type=Path, default=Path('Hakkai-Tengai-Merged-v2.4.1.mcaddon'))
    ap.add_argument('--check-all-js', action='store_true')
    ap.add_argument('--no-zip', action='store_true', help='Skip zipping .mcaddon (for fast local validation)')
    args = ap.parse_args()

    with tempfile.TemporaryDirectory(prefix='ht_merge_') as td:
        tmp = Path(td)
        if args.hakkai_mcaddon:
            h_dir = tmp / 'hakkai_unpacked'
            h_dir.mkdir()
            unpack_mcaddon(args.hakkai_mcaddon, h_dir)
        elif args.hakkai_dir:
            h_dir = args.hakkai_dir
        else:
            ap.error('Provide --hakkai-dir or --hakkai-mcaddon')

        if args.tengai_mcaddon:
            t_dir = tmp / 'tengai_unpacked'
            t_dir.mkdir()
            unpack_mcaddon(args.tengai_mcaddon, t_dir)
        elif args.tengai_dir:
            t_dir = args.tengai_dir
        else:
            ap.error('Provide --tengai-dir or --tengai-mcaddon')

        h_bp, h_rp = find_bp_rp(h_dir)
        t_bp, t_rp = find_bp_rp(t_dir)
        print(f'[merge] Hakkai BP={h_bp} RP={h_rp}')
        print(f'[merge] Tengai BP={t_bp} RP={t_rp}')

        m_bp = tmp / 'merged_BP'
        m_rp = tmp / 'merged_RP'
        m_bp.mkdir()
        m_rp.mkdir()

        # Copy Hakkai base BP & RP
        nb_h = copy_tree(h_bp, m_bp)
        nr_h = copy_tree(h_rp, m_rp)
        print(f'[merge] Copied Hakkai base: BP={nb_h} RP={nr_h}')

        # Copy Tengai BP (scripts/* relocated to scripts/tengai/*)
        def tengai_bp_map(rel):
            if rel in BP_SKIP_TENGAI:
                return None
            if rel.startswith('scripts/'):
                return 'scripts/tengai/' + rel[len('scripts/'):]
            return rel

        nb_t = copy_tree(t_bp, m_bp, remap=tengai_bp_map)
        nr_t = copy_tree(t_rp, m_rp, skip=RP_MANUAL_MERGE)
        print(f'[merge] Merged Tengai files: BP={nb_t} RP={nr_t}')

        # Merge RP metadata JSON & lang files
        ntt = merge_texture_json(
            h_rp / 'textures/terrain_texture.json',
            t_rp / 'textures/terrain_texture.json',
            m_rp / 'textures/terrain_texture.json',
            REMOVE_TERRAIN_KEYS,
        )
        nit = merge_texture_json(
            h_rp / 'textures/item_texture.json',
            t_rp / 'textures/item_texture.json',
            m_rp / 'textures/item_texture.json',
            REMOVE_ITEM_KEYS,
        )
        for lg in ['en_US.lang', 'ja_JP.lang']:
            merge_lang(h_rp / 'texts' / lg, t_rp / 'texts' / lg, m_rp / 'texts' / lg)
        langs = merge_languages_json(
            h_rp / 'texts/languages.json',
            t_rp / 'texts/languages.json',
            m_rp / 'texts/languages.json',
        )
        print(f'[merge] Merged textures: terrain={ntt}, item={nit}, langs={langs}')

        # Apply overlay patches
        ov_bp = args.overlay / 'BP'
        ov_rp = args.overlay / 'RP'
        n_ov_bp = copy_tree(ov_bp, m_bp) if ov_bp.exists() else 0
        n_ov_rp = copy_tree(ov_rp, m_rp) if ov_rp.exists() else 0
        print(f'[merge] Applied overlay: BP={n_ov_bp} RP={n_ov_rp}')

        # Delete removed terrain-protection files
        for rel in REMOVE_BP_FILES:
            p = m_bp / rel
            if p.exists():
                p.unlink()
        for rel in REMOVE_RP_FILES:
            p = m_rp / rel
            if p.exists():
                p.unlink()
        print(f'[merge] Removed {len(REMOVE_BP_FILES)} BP and {len(REMOVE_RP_FILES)} RP protection files')

        # Run validations
        validate_merged(m_bp, m_rp, check_all_js=args.check_all_js)

        if args.no_zip:
            print('[done] Validation succeeded (--no-zip)')
            return

        # Pack BP & RP into .mcpack inside .mcaddon
        pack_stage = tmp / 'pack_stage'
        pack_stage.mkdir()
        bp_mcpack = pack_stage / 'Hakkai-Tengai-Merged-v2.4.1-BP.mcpack'
        rp_mcpack = pack_stage / 'Hakkai-Tengai-Merged-v2.4.1-RP.mcpack'
        zip_dir(m_bp, bp_mcpack)
        zip_dir(m_rp, rp_mcpack)
        args.out.parent.mkdir(parents=True, exist_ok=True)
        zip_dir(pack_stage, args.out)
        size_mb = args.out.stat().st_size / (1024 * 1024)
        print(f'[done] Built {args.out} ({size_mb:.2f} MB)')


if __name__ == '__main__':
    main()

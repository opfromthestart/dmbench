"""Concatenate src/*.js and inline the PNG textures into a single offline HTML."""
import base64, json, os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
ORDER = ['00_core.js', '10_util.js', '20_player.js', '30_waves.js', '40_boss.js',
         '50_dialogue.js', '60_render.js', '70_ui.js', '75_audio.js', '80_main.js']

asset_dir = os.path.join(ROOT, 'assets')
assets = {}
for name in sorted(os.listdir(asset_dir)):
    if name.endswith('.png'):
        key = name[:-4]
        with open(os.path.join(asset_dir, name), 'rb') as f:
            assets[key] = 'data:image/png;base64,' + base64.b64encode(f.read()).decode('ascii')

asset_js = 'const ASSET_DATA = ' + json.dumps(assets, separators=(',', ':')) + ';'

parts = []
for fn in ORDER:
    code = open(os.path.join(ROOT, 'src', fn), encoding='utf-8').read()
    if fn == '00_core.js':
        assert '/*__ASSETS__*/' in code
        code = code.replace('/*__ASSETS__*/', asset_js)
    parts.append(code)

shell = open(os.path.join(ROOT, 'src', 'shell.html'), encoding='utf-8').read()
assert '/*__GAME__*/' in shell
out = shell.replace('/*__GAME__*/', '\n'.join(parts))
target = os.path.join(ROOT, 'index.html')
with open(target, 'w', encoding='utf-8') as f:
    f.write(out)
print(f'wrote {target}  ({len(out)} bytes, {len(assets)} textures)')

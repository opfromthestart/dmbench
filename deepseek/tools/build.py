import base64, glob, io, json, os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(ROOT, 'src')
ASSETS = os.path.join(ROOT, 'assets')

from PIL import Image

ORDER = ['00_core.js', '10_util.js', '20_player.js', '30_waves.js', '40_boss.js',
         '50_dialogue.js', '60_render.js', '70_ui.js', '75_audio.js', '80_main.js']


def data_uri(path, colors=80):
    im = Image.open(path).convert('RGBA')
    q = im.quantize(colors=colors, method=Image.FASTOCTREE, dither=Image.NONE)
    buf = io.BytesIO()
    q.save(buf, format='PNG', optimize=True)
    return 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()


def build():
    js_parts = []
    for name in ORDER:
        with open(os.path.join(SRC, name), encoding='utf-8') as f:
            js_parts.append(f.read())
    js = '\n'.join(js_parts)

    table = {}
    for p in sorted(glob.glob(os.path.join(ASSETS, '*.png'))):
        key = os.path.splitext(os.path.basename(p))[0]
        table[key] = data_uri(p)
    js = js.replace('/*__ASSETS__*/', 'const ASSET_DATA = ' + json.dumps(table) + ';')

    with open(os.path.join(SRC, 'shell.html'), encoding='utf-8') as f:
        shell = f.read()
    html = shell.replace('/*__GAME__*/', js)
    out = os.path.join(ROOT, 'index.html')
    with open(out, 'w', encoding='utf-8') as f:
        f.write(html)
    print(f'{out}  {len(html)/1024:.1f} KB  ({len(table)} textures)')


if __name__ == '__main__':
    build()

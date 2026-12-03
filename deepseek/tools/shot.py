import base64, glob, io, json, os, subprocess, sys, tempfile, threading, time
from http.server import BaseHTTPRequestHandler, HTTPServer
from PIL import Image

PORT = 8731

class _H(BaseHTTPRequestHandler):
    def do_GET(self):
        time.sleep(1.4)
        body = b'/* wait */'
        self.send_response(200)
        self.send_header('Content-Type', 'application/javascript')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(body)
    def log_message(self, *a):
        pass

def _serve():
    srv = HTTPServer(('127.0.0.1', PORT), _H)
    srv.serve_forever()

threading.Thread(target=_serve, daemon=True).start()

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(ROOT, 'src')
ASSETS = os.path.join(ROOT, 'assets')

ORDER = ['00_core.js', '10_util.js', '20_player.js', '30_waves.js', '40_boss.js',
         '50_dialogue.js', '60_render.js', '70_ui.js', '75_audio.js', '80_main.js']


def data_uri(path):
    im = Image.open(path).convert('RGBA')
    q = im.quantize(colors=80, method=Image.FASTOCTREE, dither=Image.NONE)
    buf = io.BytesIO()
    q.save(buf, format='PNG', optimize=True)
    return 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()


def render(ticks=0, boss=None, attack=0, dialog_line=None, out='/tmp/shot.png', size=(480, 640), opts_clear=False, opts_over=False):
    js = '\n'.join(open(os.path.join(SRC, f), encoding='utf-8').read() for f in ORDER)

    table = {}
    for p in sorted(glob.glob(os.path.join(ASSETS, '*.png'))):
        table[os.path.splitext(os.path.basename(p))[0]] = data_uri(p)
    js = js.replace('/*__ASSETS__*/', 'const ASSET_DATA = ' + json.dumps(table) + ';')

    warp = []
    warp.append("for (const k of Object.keys(ASSET_DATA)) { IMG[k] = document.getElementById('a_' + k); }")
    warp.append("imagesReady = true; state = 'stage';")
    if boss is not None:
        warp.append("stageTime = 6900; bullets.length = 0; enemies.length = 0;")
        warp.append("startBoss();")
        warp.append(f"startAttack({attack});")
        warp.append(f"for (let i = 0; i < {max(0, ticks)}; i++) {{ player.lives = 99; player.invuln = 1e9; update(); }}")
        warp.append("player.invuln = 1e9;")
    else:
        warp.append(f"for (let i = 0; i < {ticks}; i++) {{ player.lives = 99; player.invuln = 1e9; update(); }}")
        if opts_clear:
            warp.append("state = 'clear';")
        if opts_over:
            warp.append("state = 'gameover';")
        if dialog_line is not None:
            warp.append("startDialogue(); dialogueState.lineIndex = %d; dialogueState.timer = 300; dialogueState.held = true;" % dialog_line)
    warp.append("""try { render(); } catch (e) {
      ctx.setTransform(1,0,0,1,0,0); ctx.fillStyle = '#300'; ctx.fillRect(0,0,480,640);
      ctx.fillStyle = '#f66'; ctx.font = '11px monospace'; ctx.textAlign = 'left';
      const msg = (e && (e.stack || e.message)) || String(e);
      msg.split('\\n').forEach((l, i) => ctx.fillText(l.slice(0, 74), 6, 20 + i * 13));
    }""")
    idx = js.rfind("requestAnimationFrame(loop);")
    js = js[:idx] + "\n".join(warp) + js[idx + len("requestAnimationFrame(loop);"):]

    imgs = ''.join(f'<img id="a_{k}" src="{v}">' for k, v in table.items())
    html = f"""<!DOCTYPE html><html><head><meta charset="UTF-8"><title>p</title>
<style>html,body{{margin:0;height:100%}}body{{background:#000;display:flex;justify-content:center;align-items:center;overflow:hidden}}
canvas{{background:#0a0a1a;max-height:100vh}}</style></head>
<body><div style="position:absolute;visibility:hidden;width:1px;height:1px;overflow:hidden">{imgs}</div>
<canvas id="game" width="480" height="640"></canvas>
<script src="http://127.0.0.1:{PORT}/slow.js"></script>
<script>{js}</script></body></html>"""
    path = out.replace('.png', '.html')
    open(path, 'w', encoding='utf-8').write(html)
    subprocess.run(['firefox', '--headless', '--screenshot', out,
                    f'--window-size={size[0]},{size[1]}', 'file://' + path],
                   capture_output=True, timeout=120)
    return out


if __name__ == '__main__':
    ticks = int(sys.argv[1]) if len(sys.argv) > 1 else 300
    out = sys.argv[2] if len(sys.argv) > 2 else '/tmp/shot.png'
    print(render(ticks, out=out))

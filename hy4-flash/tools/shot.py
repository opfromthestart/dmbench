"""Headless Firefox frame capture at an arbitrary gameplay tick.

Usage: python3 tools/shot.py <ticks> <out.png> [--boss --attack N] [--dialogue N]
"""
import base64, glob, json, os, subprocess, sys, threading, time
from http.server import BaseHTTPRequestHandler, HTTPServer

PORT = 8737

class _H(BaseHTTPRequestHandler):
    def do_GET(self):
        time.sleep(1.4)
        body = b'/* wait for images */'
        self.send_response(200)
        self.send_header('Content-Type', 'application/javascript')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(body)
    def log_message(self, *a): pass

def _serve():
    HTTPServer(('127.0.0.1', PORT), _H).serve_forever()
threading.Thread(target=_serve, daemon=True).start()

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(ROOT, 'src')
ORDER = ['00_core.js','10_util.js','20_player.js','30_waves.js','40_boss.js',
         '50_dialogue.js','60_render.js','70_ui.js','75_audio.js','80_main.js']

def render(ticks=300, out='/tmp/shot.png', boss=None, attack=0, dialog_line=None,
           opts_clear=False, opts_over=False):
    js = '\n'.join(open(os.path.join(SRC, f), encoding='utf-8').read() for f in ORDER)
    table = {}
    for p in sorted(glob.glob(os.path.join(ROOT, 'assets', '*.png'))):
        with open(p, 'rb') as f:
            table[os.path.splitext(os.path.basename(p))[0]] = 'data:image/png;base64,' + \
                base64.b64encode(f.read()).decode()
    js = js.replace('/*__ASSETS__*/', 'const ASSET_DATA = ' + json.dumps(table) + ';')

    w = ["for (const k of Object.keys(ASSET_DATA)) { IMG[k] = document.getElementById('a_' + k); }",
         "imagesReady = true; state = 'stage';"]
    if boss is not None:
        w += ["stageTime = 7200; bullets.length = 0; entities.length = 0;",
              "startBoss();", f"startAttack({attack});",
              f"for (let i=0;i<{max(0,ticks)};i++) {{ player.lives=5; player.invuln=1e9; update(); }}",
              "player.invuln=1e9;"]
    else:
        w += [f"for (let i=0;i<{max(0,ticks)};i++) {{ player.lives=5; player.invuln=1e9; update(); }}",
              "player.invuln=1e9;"]
        if opts_clear: w.append("state='clear';")
        if opts_over: w.append("state='gameover';")
        if dialog_line is not None:
            w.append("startDialogue(); dialogueState.lineIndex=%d; dialogueState.timer=300;" % dialog_line)
    w.append("""try { render(); } catch (e) {
      ctx.setTransform(1,0,0,1,0,0); ctx.fillStyle='#300'; ctx.fillRect(0,0,480,640);
      ctx.fillStyle='#f66'; ctx.font='11px monospace'; ctx.textAlign='left';
      ((e && (e.stack || e.message)) || String(e)).split('\\n').forEach((l,i)=>ctx.fillText(l.slice(0,72),6,20+i*13));
    }""")
    idx = js.rfind('requestAnimationFrame(loop);')
    js = js[:idx] + '\n'.join(w) + js[idx + len('requestAnimationFrame(loop);'):]

    imgs = ''.join(f'<img id="a_{k}" src="{v}">' for k, v in table.items())
    html = f"""<!DOCTYPE html><html><head><meta charset="UTF-8"><title>p</title>
<style>html,body{{margin:0;height:100%}}body{{background:#000;display:flex;justify-content:center;align-items:center;overflow:hidden}}
canvas{{background:#0a0a1a;max-height:100vh}}</style></head><body>
<div style="position:absolute;visibility:hidden;width:1px;height:1px;overflow:hidden">{imgs}</div>
<canvas id="game" width="480" height="640"></canvas>
<script src="http://127.0.0.1:{PORT}/slow.js"></script><script>{js}</script></body></html>"""
    hp = out.replace('.png', '.html')
    open(hp, 'w', encoding='utf-8').write(html)
    prof = os.path.join('/tmp', 'hy4-flash-ff-profile')
    os.makedirs(prof, exist_ok=True)
    subprocess.run(['firefox','--headless','--new-instance','-profile',prof,
                    '--screenshot',out,'--window-size=480,640','file://'+hp],
                   capture_output=True, timeout=120)
    return out

if __name__ == '__main__':
    a = sys.argv[1:]
    ticks = int(a[0]) if a else 300
    out = a[1] if len(a)>1 else '/tmp/shot.png'
    print(render(ticks, out=out))

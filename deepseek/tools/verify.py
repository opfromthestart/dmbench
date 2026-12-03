import json, re, subprocess, sys, os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
HTML = os.path.join(ROOT, 'index.html')

ok = True


def check(label, cond, detail=''):
    global ok
    if not cond:
        ok = False
    print(('  ok  ' if cond else ' FAIL ') + label + (('  ' + detail) if detail else ''))


def main():
    src = open(HTML, encoding='utf-8').read()
    js = '\n'.join(open(os.path.join(ROOT, 'src', f), encoding='utf-8').read()
                   for f in sorted(os.listdir(os.path.join(ROOT, 'src'))) if f.endswith('.js'))

    print('--- structure ---')
    check('single self-contained html', 'src="http' not in src and "href=\"http" not in src)
    check('no Math.random in game code', 'Math.random' not in js)
    check('header: seed', 'Seed: 42' in js)
    check('header: controls', 'Controls:' in js)
    check('header: timeline', '18,100' in js)

    waves = re.findall(r"\{ start: \d+,\s+end: \d+,\s+name: '([^']+)'", js)
    check('wave count 8-12', 8 <= len(waves) <= 12, f'{len(waves)} waves')
    bounds = re.findall(r"start: (\d+),\s+end: (\d+)", js)
    total = 0
    contiguous = True
    for i, (a, b) in enumerate(bounds[:len(waves)]):
        total += int(b) - int(a)
        if i and int(a) != int(bounds[i - 1][1]):
            contiguous = False
    check('stage waves contiguous', contiguous, f'{total} ticks')
    check('stage length matches 6900', total == 6900, str(total))

    atks = re.findall(r"\{ type: '(nonspell|spell)',\s+name: '([^']+)',\s+sub: '([^']+)',\s+time: (\d+)", js)
    order = [a[0] for a in atks]
    check('six boss attacks', len(atks) == 6, str(len(atks)))
    check('order NS,S,NS,S,NS,S', order == ['nonspell', 'spell', 'nonspell', 'spell', 'nonspell', 'spell'], str(order))
    check('all attacks named', all(a[1] for a in atks))
    boss_total = sum(int(a[3]) for a in atks)
    check('boss length 11200', boss_total == 11200, str(boss_total))
    check('gameplay timeline 18100', total + boss_total == 18100, str(total + boss_total))

    lines = re.findall(r"\{ who: '(RIN|MIKU)',\s+text: '", js)
    check('dialogue ~10 lines', 9 <= len(lines) <= 14, f'{len(lines)} lines')
    check('dialogue alternates', len(lines) > 4 and all(lines[i] != lines[i + 1] for i in range(len(lines) - 1)))

    for fn in ('drawBossHud', 'drawGameOver', 'drawClear', 'drawDialogue', 'drawHitbox'):
        check(f'render fn {fn}', f'function {fn}' in js)
    check('HUD shows attack index', 'ATTACK ${boss.phase + 1} / 6' in js)
    check('HUD shows countdown', 'boss.timer / 60' in js)
    check('HUD shows attack name', 'currentAttackName' in js)
    check('HUD shows lives', 'function drawLives' in js)

    print('--- runtime ---')
    det = subprocess.run(['node', os.path.join(HERE, 'determinism.js')],
                         capture_output=True, text=True, timeout=300)
    d = json.loads(det.stdout.strip())
    check('deterministic over 6000 ticks', d['same'], str(d['finals']))

    sim = subprocess.run(['node', '-e', '''
const {load}=require("./tools/harness.js");
const g=load(); g.imagesReady=true; g.resetGame();
const seen=new Set(); let clearTick=null;
for(let i=0;i<30000;i++){
  g.player.lives=5; g.player.invuln=4; g.player.x=240; g.player.y=560;
  g.update(); seen.add(g.state);
  if(g.state==="clear"&&clearTick===null){clearTick=g.stageTime;break;}
}
console.log(JSON.stringify({states:[...seen],clearTick,maxBullets:0}));
'''], capture_output=True, text=True, timeout=300, cwd=ROOT)
    r = json.loads(sim.stdout.strip())
    check('stage -> dialogue -> boss -> clear', set(r['states']) == {'stage', 'dialogue', 'boss', 'clear'}, str(r['states']))
    check('clears at 18100 on timeout path', r['clearTick'] == 18100, str(r['clearTick']))

    n_tex = len(re.findall(r'"enemy_[a-z]+"\s*:\s*"data:image', src))
    check('3 enemy textures', n_tex == 3, str(n_tex))
    check('image data inlined', src.count('data:image/png;base64') >= 1)
    print('\nRESULT:', 'PASS' if ok else 'FAIL')


if __name__ == '__main__':
    main()

"""Structural + runtime checklist for the deliverable."""
import json, os, re, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
HTML = os.path.join(ROOT, 'index.html')
ok = True

def check(label, cond, detail=''):
    global ok
    if not cond: ok = False
    print(('  ok  ' if cond else ' FAIL ') + label + (('  ' + str(detail)) if detail else ''))

def main():
    src = open(HTML, encoding='utf-8').read()
    js = '\n'.join(open(os.path.join(ROOT, 'src', f), encoding='utf-8').read()
                   for f in sorted(os.listdir(os.path.join(ROOT, 'src'))) if f.endswith('.js'))

    print('--- structure ---')
    check('single self-contained html', 'src="http' not in src and 'href="http' not in src)
    check('no Math.random in game code', 'Math.random' not in js)
    check('header: seed', 'Seed: 42' in js)
    check('header: controls', 'Controls:' in js)
    check('header: timeline', '18,000 gameplay ticks' in js)

    waves = re.findall(r"\{ start: (\d+),\s+end: (\d+),\s+name: '([^']+)'", js)
    check('wave count 8-12', 8 <= len(waves) <= 12, f'{len(waves)} waves')
    total = sum(int(b)-int(a) for a,b,_ in waves)
    contiguous = all(int(waves[i][1]) == int(waves[i+1][0]) for i in range(len(waves)-1))
    check('stage waves contiguous', contiguous)
    check('stage length 7200', total == 7200, total)
    check('waves start at 0', waves[0][0] == '0' if waves else False)

    atks = re.findall(r"\{ type: '(nonspell|spell)',\s+name: '([^']+)',\s+sub: '([^']+)',\s+time: (\d+),\s+hp: (\d+)", js)
    order = [a[0] for a in atks]
    check('six boss attacks', len(atks) == 6, len(atks))
    check('order NS,S,NS,S,NS,S', order == ['nonspell','spell','nonspell','spell','nonspell','spell'], order)
    check('all attacks named', all(a[1] and a[2] for a in atks))
    boss_total = sum(int(a[3]) for a in atks)
    check('boss length 10800', boss_total == 10800, boss_total)
    check('gameplay timeline 18000', total + boss_total == 18000, total + boss_total)

    lines = re.findall(r"\{ who: '(MIKU|LEN)',\s+text: '", js)
    check('dialogue ~10 lines', 9 <= len(lines) <= 14, f'{len(lines)} lines')
    check('dialogue alternates', all(lines[i] != lines[i+1] for i in range(len(lines)-1)))

    for fn in ('drawStageHud','drawBossHud','drawDialogue','drawGameOver','drawClear','drawBanner','drawCardBanner'):
        check(f'render fn {fn}', f'function {fn}' in js)
    check('HUD shows boss phase', "'PHASE ' + (boss.phase + 1)" in js)
    check('HUD shows countdown', 'boss.attackDur - boss.timer' in js)
    check('HUD shows attack name', 'currentAttackName' in js)
    check('HUD shows lives', 'drawHearts' in js)
    check('procedural audio present', 'createOscillator' in js and 'initMusic' in js)
    check('graceful audio guard', 'audioCtx ? audioCtx.currentTime : 0' in js)

    print('--- assets ---')
    n = src.count('data:image/png;base64')
    check('all textures inlined', n >= 16, n)
    check('no external src/href', 'http://' not in src and 'https://' not in src)

    print('--- runtime ---')
    det = subprocess.run(['node', os.path.join(HERE, 'determinism.js')],
                         capture_output=True, text=True, timeout=300, cwd=ROOT)
    d = json.loads(det.stdout.strip())
    check('deterministic replays', d['same'], str(d['a']['hash']) + ' / ' + str(d['b']['hash']))
    check('reaches boss', 'boss' in d['a']['states'], d['a']['states'])
    check('reaches clear', d['a']['stageTime'] >= 18000, d['a']['stageTime'])

    flow = subprocess.run(['node', '-e', '''
      const {load}=require("./tools/harness.js"); const g=load(); g.resetGame();
      const seen=new Set(); let clearTick=null;
      for(let i=0;i<26000;i++){
        g.player.lives=9; g.player.invuln=4; g.player.x=240; g.player.y=560;
        g.press("z"); g.update(); seen.add(g.state);
        if(g.state==="clear"&&clearTick===null){clearTick=g.stageTime;break;}
      }
      console.log(JSON.stringify({states:[...seen],clearTick,phase:g.boss.phase}));
    '''], capture_output=True, text=True, timeout=300, cwd=ROOT)
    f = json.loads(flow.stdout.strip())
    check('stage->dialogue->boss->clear', set(f['states']) == {'stage','dialogue','boss','clear'}, f['states'])
    check('total runtime 18k-19k ticks', 18000 <= f['clearTick'] <= 19500, f['clearTick'])

    print('\nRESULT:', 'PASS' if ok else 'FAIL')
    return 0 if ok else 1

if __name__ == '__main__':
    raise SystemExit(main())

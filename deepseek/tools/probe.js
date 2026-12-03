const { load } = require('./harness.js');
const g = load();
g.imagesReady = true;
const clamp = (v,a,b)=>v<a?a:v>b?b:v;
const CELL=16, GW=Math.floor(480/CELL)+1, GH=Math.floor(640/CELL)+1;
let plan=null, planAge=0;

function dangerAt(cx,cy,horizon){
  let cost=0;
  for(const b of g.bullets){
    const dx=b.x-cx, dy=b.y-cy;
    if(dx>230||dx<-230||dy>230||dy<-230) continue;
    const vx=b.vx*3.4, vy=b.vy*3.4;
    const rx=cx-b.x, ry=cy-b.y;
    const a=vx*vx+vy*vy;
    let t = a>1e-6 ? -(rx*vx+ry*vy)/a : 0;
    t=clamp(t,0,horizon);
    const d=Math.hypot(rx+vx*t, ry+vy*t);
    if(d<30) cost+=(30-d)*(30-d);
  }
  for(const e of g.enemies){ const d=Math.hypot(e.x-cx,e.y-cy); if(d<46) cost+=(46-d)*60; }
  if(g.boss.active){ const d=Math.hypot(g.boss.x-cx,(g.boss.y+6)-cy); if(d<52) cost+=(52-d)*90; cost += Math.abs(cx-g.boss.x)*0.22; }
  if(cy>600) cost+=(cy-600)*12;
  if(cy<40) cost+=(40-cy)*12;
  const ax = Math.abs(cx-240);
  if(ax>170) cost += (ax-150)*(ax-150)*0.9;
  return cost;
}
function makePlan(){
  const p=g.player; let best=null,bestScore=Infinity;
  for(let gy=2;gy<GH;gy++) for(let gx=0;gx<GW;gx++){
    const cx=gx*CELL, cy=gy*CELL;
    if(cy<34||cy>628||cx<8||cx>472) continue;
    let cost=dangerAt(cx,cy,26)+Math.hypot(cx-p.x,cy-p.y)*0.55;
    if(cost<bestScore){bestScore=cost;best={x:cx,y:cy};}
  }
  return best||{x:240,y:400};
}
function aiTick(){
  const p=g.player; planAge++;
  if(!plan||planAge>5){plan=makePlan();planAge=0;}
  const dx=plan.x-p.x, dy=plan.y-p.y;
  g.keys['shift']=Math.hypot(dx,dy)<26;
  g.keys['arrowleft']=dx<-3; g.keys['arrowright']=dx>3;
  g.keys['arrowup']=dy<-3; g.keys['arrowdown']=dy>3;
}

function testAttack(idx, ticks){
  g.resetGame(); g.keys['shoot']=true; g.keys['z']=true; plan=null;
  g.state='boss'; g.boss.active=true; g.startAttack(idx);
  let deaths=0, maxB=0, phaseHp=g.boss.maxHp, start=g.currentTick;
  let lastLives=g.player.lives;
  const t0=g.stageTime;
  let hpEnd = g.boss.maxHp, lastHp = g.boss.hp;
  for(let i=0;i<ticks;i++){
    lastHp = g.boss.hp;
    aiTick(); g.update();
    if(g.player.lives<lastLives){deaths++; lastLives=g.player.lives;}
    if(g.player.lives<3) g.player.lives=9;
    maxB=Math.max(maxB,g.bullets.length);
    if(g.boss.phase!==idx) break;
  }
  if(g.boss.phase===idx) hpEnd = g.boss.hp; else hpEnd = Math.max(0,lastHp);
  const dmg = phaseHp - hpEnd;
  return {atk: idx+1, ticks: g.stageTime-t0,
    deaths, dmg: Math.round(dmg), dps: Math.round(dmg/((g.stageTime-t0)/60)),
    maxHp: phaseHp, maxB, timedOut: g.boss.phase!==idx && hpEnd>0};
}

for(let i=0;i<6;i++){
  const r = testAttack(i, 2400);
  console.log(JSON.stringify(r));
}

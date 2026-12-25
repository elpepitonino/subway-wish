const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const src=html.split('<script type="module">')[1].split('</script>')[0];
new Function(src.replace(/import .*?;/,''));
const constants=src.slice(src.indexOf('const U ='),src.indexOf('const canvas ='));
const level=src.slice(src.indexOf('const PATTERN_LEN'),src.indexOf('function spawnPattern'));
const specs={};
for(const m of src.matchAll(/obstacles\.push\(\{ mesh: g, type: '([a-z]+)'.*?halfW: ([^,]+), halfD: ([^,]+),/g)){
  specs[m[1]]=vm.runInNewContext(constants+'\n({w:'+m[2]+', d:'+m[3]+'})');
}
assert.deepEqual(Object.keys(specs).sort(),['dual','high','low','train']);
const {rows,allowed,spacing,LANE,PLAYER_HALF,SPEED_MAX,LANE_TIME,FIRST_ROW,PATTERN_LEN}=
  vm.runInNewContext(constants+level+'\n({rows,allowed,spacing,LANE,PLAYER_HALF,SPEED_MAX,LANE_TIME,FIRST_ROW,PATTERN_LEN})');
assert(src.includes('allowed(previousLane,row)') && src.includes('previousLane=row.safe'));
assert(src.includes('spawnCursorZ -= spawnSection(spawnCursorZ)') && src.includes('let z = -FIRST_ROW'));
assert(src.includes('Math.min(clock.getDelta(), 0.05)'));
assert(src.includes('Math.abs(o.x - o.originX) > LANE') && src.includes('Math.max(-LANE,Math.min(LANE,o.x))'));
assert(rows.length);
function depth(row,sign=1){
  assert([0,1,2].includes(row.safe));
  let d=row.items.length?8.4:0; // Inclut toutes les pièces au sol et leur rayon.
  for(const [type,lane,v,off=0] of row.items){
    const box=specs[type];
    assert(box && [0,1,2].includes(lane));
    // Toute la zone balayée par le train mobile est considérée occupée.
    const gap=(Math.abs(row.safe-lane)-(v?1:0))*LANE;
    assert(gap>box.w+PLAYER_HALF,'Voie bloquée '+JSON.stringify(row));
    d=Math.max(d,sign*off+box.d+PLAYER_HALF);
  }
  return d;
}
function check(from,to,dist){
  const free=dist-depth(from,-1)-depth(to);
  // Marge de deux images au pas de simulation maximal.
  const need=SPEED_MAX*(Math.abs(from.safe-to.safe)*LANE_TIME+.10);
  assert(free>need,'Transition impossible '+JSON.stringify([from,to]));
  return (free-need)/SPEED_MAX;
}
let count=0,min=Infinity;
for(const from of [{safe:1,items:[]},...rows]){
  const choices=rows.filter(to=>allowed(from.safe,to));
  for(const n of [1,2])assert(choices.some(r=>r.items.filter(item=>!item[3]).length===n&&!r.items[0][2]));
  for(const to of choices){
    min=Math.min(min,check(from,to,from.items.length?spacing(from):FIRST_ROW));
    count++;
  }
}
assert.throws(()=>depth({safe:1,items:[['train',0,5]]}),/Voie bloquée/);
assert.throws(()=>check({safe:0,items:[]},{safe:2,items:[]},1),/Transition impossible/);
const physics=src.slice(src.indexOf('function jump()'),src.indexOf("window.addEventListener('keydown'"))+
 src.slice(src.indexOf('function surface('),src.indexOf('const warning='));
const simulate=vm.runInNewContext(constants+physics+`
let run,state='playing',obstacles;
(speed,dt,style,delay)=>{
 const r=run={speed,x:0,y:0,vy:0,onGround:true,rolling:false};
 const make=(type,z,maxY,minY=0)=>({type,x:0,z,maxY,minY,halfD:specs[type].d,halfW:specs[type].w});
 obstacles=[make('low',-speed*.41,1.625),make('train',-speed*.41-barrierOffset(speed),TRAIN_H),
 make('train',-speed*.41-barrierOffset(speed)-TRAIN_LEN,TRAIN_H)];
 if(style==='switch'){
   for(const train of obstacles.slice(1))obstacles.push({...train,x:LANE});
 }
 if(style!=='line')obstacles.push(make('dual',-speed*.41-barrierOffset(speed)-13,TRAIN_H+1.42,TRAIN_H+1.06));
 jump();
 let phase=0;
 for(let i=0;i<600;i++){
   for(const o of obstacles)o.z+=speed*dt;
   if(style==='switch' && obstacles[1].z>=1)r.x=Math.min(LANE,r.x+LANE*dt/LANE_TIME);
   vertical(r,dt);
   if(collide(r.x,r.y,PLAYER_H))throw Error('Collision phase '+phase+' à '+speed);
   const z=obstacles[1].z;
   if(phase===0&&obstacles[0].z>=-speed*.09){
     roll();phase++;if(delay<0){jump();phase++;}
   }else if(phase===1&&obstacles[0].z>=speed*delay){jump();phase++}
   else if(phase===2&&z>=-7&&r.y>=TRAIN_H){
     roll();if(r.y!==TRAIN_H||!r.onGround)throw Error('Toit');phase++;
   }else if(phase===3&&style==='jump'&&z>=13-speed*.37){jump();phase++}
   if(style==='jump'&&phase===4&&z>15&&r.y>=TRAIN_H)roll();
   if(z>TRAIN_LEN*1.5+1 && phase>=3 && !r.onGround && r.y<TRAIN_H)return style!=='switch'||r.x===LANE;
 }
 return false;
}`,{specs});
let tests=0;
for(const speed of [40,45,50,55,60,65,70,75,80,85,90,95,100].map(k=>k/3.6))for(const fps of [20,30,60,120])for(const delay of [-1,.07,.11])for(const style of ['line','jump','switch']){
 assert(simulate(speed,1/fps,style,delay));tests++;
}
console.log(tests+' simulations de saut et de réception réussies');
console.log('OK - '+rows.length+' configurations, '+count+' transitions (départ inclus), marge minimale '+min.toFixed(3)+' s');

const spawn=src.slice(src.indexOf('function spawnPattern'),src.indexOf('// ---------- Contrôles'));
const coin=src.slice(src.indexOf('function addCoin'),src.indexOf('  const m = new THREE.Mesh(G.coin'));
const verifyCoins=vm.runInNewContext(constants+level+spawn+coin+' placed.push({x,y,z});}'+`
const THREE={MathUtils:{clamp:(x,a,b)=>Math.max(a,Math.min(x,b)),lerp:(x,y,t)=>x+(y-x)*t}};
let obstacles=[],placed=[],run={distance:1800};
function stub(type){return (z,lane,vx)=>obstacles.push({type,x:LANES[lane],z,vx,halfD:specs[type].d,halfW:specs[type].w,maxY:TRAIN_H})}
const addTrain=stub('train'),addLow=stub('low'),addHigh=stub('high'),addDual=(z,lane)=>stub('dual')(z,lane);
returnTest();
function returnTest(){
 const all=rows.slice();let n=0;
 for(const row of all)for(const speed of [SPEED_START,SPEED_MAX]){
   for(const [type,lane] of row.items)if(type==='low')assert(row.items.some(([t,l])=>t==='train'&&l===lane));
   run.speed=speed;previousLane=row.safe;placed=[];obstacles=[];
   rows.splice(0,rows.length,row);
   const two=row.items.filter(i=>!i[3]).length===2;
   const picks=[two?0:.99,row.style?0:.99,0,.99];
   Math.random=()=>picks.shift();
   spawnPattern(-100);
   for(const c of placed){
     assert(Math.abs(c.x-LANES[row.safe])>PICK_X,'Pièce sur la voie de repli');
     if(c.y<TRAIN_H)assert(Math.abs(c.z+100)+PICK_Z<=8.4);
     for(const b of placed)if(c!==b&&Math.abs(c.x-b.x)<LANE*.8)
       assert(Math.abs(c.z-b.z)>=COIN_STEP,'Pièces trop proches');
   }
   if(row.style)assert(placed.some(c=>c.y>TRAIN_H));
   for(const c of placed)for(const o of obstacles){
     if(Math.abs(c.x-o.x)>o.halfW+.44+(o.vx?LANE:0)||Math.abs(c.z-o.z)>o.halfD+1.5)continue;
     assert(o.type==='train'&&!o.vx&&c.y>TRAIN_H+.44,'Pièce sur obstacle '+o.type);
   }
   n++;
 }
 return n;
}`,{specs,assert});
console.log(verifyCoins+' contrôles de placement et de passage sans pièce réussis');

const checks=vm.runInNewContext(constants+physics+`
let obstacles=[],n=0;
function test(){
  function runner(){return {x:0,lane:1,stumble:0,chase:0,retry:0}}
  function obstacle(type,x=0){
    return {type,x,z:0,halfW:specs[type].w,halfD:specs[type].d,minY:type==='high'?1.105:type==='dual'?1.06:0,maxY:type==='train'?TRAIN_H:type==='high'?3.1:type==='dual'?1.42:1.625}
  }
  function contact(r,o){
    obstacles=[o];return impact(r,collide(r.x,0,PLAYER_H));
  }
  for(const type of ['low','high','dual']){
    const r=runner(),o=obstacle(type);
    assert(!contact(r,o)&&r.chase===CHASE_TIME);n++;
    assert(!contact(r,o));n++;
    assert(contact(r,obstacle(type))==='Le garde t’a rattrapé');n++;
    tickChase(r,5.1);assert(!r.chase&&!contact(r,obstacle(type)));n++;
  }
  for(const type of ['train']){
    const r=runner(),o=obstacle(type);
    assert(contact(r,o).startsWith('Choc'));n++;

    for(const dir of [-1,1]){
      const side=obstacle(type,LANE*dir);
      const p=runner();p.x=dir*1.35;
      assert(!contact(p,side)&&p.chase>0&&p.lane===1);n++;
    }
  }
  for(const type of ['dual','low','high']){
    for(const [y,h,hit] of [[0,PLAYER_H,true],[0,ROLL_H,type==='low'],[JUMP_V**2/(2*GRAVITY),PLAYER_H,type==='high']]){
      obstacles=[obstacle(type)];assert.equal(Boolean(collide(0,y,h)),hit);n++;
    }
  }
  obstacles=[obstacle('train')];assert(!collide(0,TRAIN_H,PLAYER_H));n++;
  return n;
}
test()`,{specs,assert});
console.log(checks+' contrôles de collision et de poursuite réussis');

const {speedAt,scoreFor}=vm.runInNewContext(constants+'\n({speedAt,scoreFor})');
assert.equal(speedAt(0),55/3.6);
assert.equal(speedAt(18000),100/3.6);
assert.equal(speedAt(1e9),100/3.6);
assert.equal(scoreFor({distance:18000,coins:0}),540000);
assert.equal(scoreFor({distance:18000,coins:3600}),576000);
for(let d=1;d<=18000;d++)assert(speedAt(d)>speedAt(d-1)&&speedAt(d)<=100/3.6);
assert(src.includes('r.speed=speedAt(r.distance)'));
console.log('55 → 100 km/h, plafond vérifié à 18 km, 540 000 points hors pièces');

const sequences=vm.runInNewContext(constants+level+physics+`
let obstacles=[], run,state='playing';
function addHigh(z,l){add('high',z,l,1.105,3.1)}
function addDual(z,l){add('dual',z,l,1.06,1.42)}
function addTrain(z,l){add('train',z,l,0,TRAIN_H)}
function add(type,z,l,minY,maxY){
 obstacles.push({type,z,x:LANES[l],minY,maxY,halfW:specs[type].w,halfD:specs[type].d});
}
function addCoin(x,y,z){assert(y>TRAIN_H||x!==LANES[previousLane])}
let total=0;
for(const slot of [1,2,6])for(const k of [40,60,80,100])for(const lane of [0,1,2])for(const mode of ['jump','roll']){
 sectionIndex=slot;previousLane=lane;obstacles=[];
 const speed=k/3.6;
 run={speed,x:0,y:0,vy:0,onGround:true,rolling:false,edgeTime:0};
 const span=spawnClassic(-20,slot);
 run.x=LANES[previousLane];
 const path=obstacles.filter(o=>o.x===run.x);
 assert(path.length===(slot===1?1:slot===2?3:5));
 const dt=1/120;
 for(let t=0;t<(span-15)/speed;t+=dt){
   for(const o of obstacles)o.z+=speed*dt;
   for(const o of path){
     const leap=o.type==='dual'&&mode==='jump';
     if(!o.done && o.z>=-speed*(leap?.38:.19)){
       if(leap)jump();else roll();
       o.done=true;
     }
   }
   vertical(run,dt);
   if(run.rolling&&(run.rollT+=dt)>=ROLL_TIME)run.rolling=false;
   assert(!collide(run.x,run.y,run.rolling?ROLL_H:PLAYER_H),'Enchaînement impossible');
 }
 assert(path.every(o=>o.done));total++;
}
total`,{specs,assert});
console.log(sequences+' passages entre trains et séries de barrières validés');

const rebound=vm.runInNewContext(constants+physics+`
let run,state='playing',obstacles;let count=0;
for(const base of [0,TRAIN_H])for(const km of [55,70,85,100])for(const fps of [30,60,120])for(const delay of [-.04,.04,.10]){
 const speed=km/3.6;
 const r=run={x:0,y:base,vy:0,onGround:true,speed,rolling:false,edgeTime:0};
 obstacles=[{type:'dual',x:0,z:-speed*.41,halfW:1.05,halfD:.3,minY:base+1.06,maxY:base+1.42}];
 if(base)obstacles.push({type:'train',x:0,z:0,halfW:1.3,halfD:8.1,minY:0,maxY:base});
 jump();let dropped=false,again=false;
 for(let f=0;f<fps*.75;f++){
   const o=obstacles[0];o.z+=speed/fps;vertical(r,1/fps);
   if(!dropped&&o.z>=-speed*.09){roll();dropped=true;}
   if(!again&&o.z>=speed*delay){jump();again=true;}
   assert(!collide(0,r.y,PLAYER_H));
 }
 assert(again&&r.y>base+2.7,'Second saut absent');count++;
}
count`,{assert});
console.log(rebound+' doubles sauts sur traverse validés au sol et sur train');
﻿
// Rejouer les commandes sur des toits voisins, puis avec une voie vide entre deux trains.
const roofControls=src.slice(src.indexOf('function moveLane('),src.indexOf('function jump()'))+physics;
const runRoof=vm.runInNewContext(constants+roofControls+`
let state='playing',run,obstacles;
function test(gap,dir,speed,rate){
 const dt=1/rate;
 const first=dir<0?2:0;
 const r=run={x:LANES[first],y:TRAIN_H,vy:0,lane:first,onGround:true,speed,rolling:false,rollT:0,retry:0,edgeTime:0,chase:0};
 obstacles=[];
 for(let i=0;i<3;i++)if(i!==1||!gap){
   for(let j=0;j<3;j++)obstacles.push({type:'train',x:LANES[i],z:-j*TRAIN_LEN,halfW:1.3,halfD:TRAIN_LEN/2,minY:0,maxY:TRAIN_H});
 }
 // Traverse rencontrée après la fin de la première roulade.
 obstacles.push({type:'dual',x:LANES[2-first],z:-speed*.74,halfW:1.05,halfD:.3,minY:TRAIN_H+1.06,maxY:TRAIN_H+1.42});
 const events=[[0,()=>moveLane(dir)],[.09,roll],[.27,()=>moveLane(dir)],[.32,roll]];
 for(let i=0;i<rate*.97;i++){
  while(events.length&&events[0][0]<=i*dt)events.shift()[1]();
  const dx=LANES[r.lane]-r.x;
  r.x+=Math.sign(dx)*Math.min(Math.abs(dx),LANE/LANE_TIME*dt);
  for(const o of obstacles)o.z+=speed*dt;
  vertical(r,dt);
  ${src.slice(src.indexOf('    // roulade\n    if (r.rolling)'),src.indexOf('    const ph = r.rolling'))}
  const hit=collide(r.x,r.y,r.rolling?ROLL_H:PLAYER_H);
  if(hit)return hit.o.type+' à '+(i*dt).toFixed(3)+' s';
 }
 return r.y===TRAIN_H&&r.lane===2-first?'ok':'sortie du toit';
}
test`,{});

let roofTests=0;
for(const gap of [false,true])for(const dir of [-1,1])for(const k of [55,70,85,100])for(const fps of [90,120,144]){
 const outcome=runRoof(gap,dir,k/3.6,fps);
 assert.equal(outcome,'ok',JSON.stringify({gap,dir,k,fps,outcome}));
 roofTests++;
}
console.log(roofTests+' enchaînements voie / roulade / voie / roulade validés');
assert(!/shieldBox|addPowerUp|powerups|r\.shield/.test(src));
assert(src.includes('if (collects(r,c))')&&src.includes('coinPing();'));
const routeTests=vm.runInNewContext(constants+level+`
let run,placed,barriers;
function addCoin(x,y,z){placed.push({x,y,z})}
function addHigh(z,l){barriers.push({z,x:LANES[l]})}
function addDual(z,l){addHigh(z,l)}
let tested=0;
for(const speed of [55,70,85,100].map(k=>k/3.6)){
 for(let index=0;index<routes.length;index++){
  const route=routes[index];
  run={speed,x:LANES[Number(route[0])],y:0,rolling:false};placed=[];barriers=[];
  const span=spawnRoute(-10,index),step=(span-PATTERN_LEN)/(route.length-1);
  assert(previousLane===Number(route.at(-1)));
  for(let d=0;d<span-25;d+=speed/90){
    const i=Math.max(0,Math.min(route.length-1,Math.floor((d-10+step/2)/step)));
    const delta=LANES[Number(route[i])]-run.x;
    run.x+=Math.sign(delta)*Math.min(Math.abs(delta),LANE/LANE_TIME/90);
    for(const o of barriers)assert(Math.abs(o.z+d)>.61||Math.abs(o.x-run.x)>1.35,'Barrière');
    for(const c of placed)assert(!collects(run,{...c,z:c.z+d}),'Pièce imposée');
  }
  tested++;
 }
}
const c={x:0,y:1,z:0};
assert(collects({x:0,y:0},c));
assert(!collects({x:.45,y:0},c));
assert(!collects({x:0,y:0,rolling:true},c));
assert(!collects({x:0,y:1},c));
tested`,{assert});
console.log(routeTests+' slaloms et couloirs sans pièce validés');

const wallChecks=vm.runInNewContext(constants+roofControls+`
let state='playing',run,obstacles=[],tests=0;
for(const dir of [-1,1])for(const fps of [60,90,120,144]){
 const step=n=>{for(let i=0;i<Math.ceil(fps*n);i++){
   tickChase(run,1/fps);
   const result=advanceLane(run,1/fps);if(result)return result;
 }};
 run={x:0,lane:1,retry:0,stumble:0,chase:0};
 moveLane(dir);step(.31);assert.equal(run.x,LANE*dir);assert(!run.chase);
 moveLane(dir);step(.04);moveLane(-dir);step(.55);assert.equal(run.x,0);assert(!run.chase);
 moveLane(dir);step(.31);moveLane(dir);step(.18);
 assert(Math.abs(run.x)>3.92&&!run.chase,'La bordure doit être accessible avant le choc');
 step(.1);assert(Math.abs(Math.abs(run.x)-(FENCE_X-.16-SIDE_RADIUS))<.001);
 assert(run.chase>0&&run.push===-dir);
 moveLane(dir);step(.4);assert.equal(run.x,LANE*dir);
 step(5);moveLane(dir);assert(!step(.6));assert(run.chase>0);
 moveLane(dir);assert.equal(step(.4),'Le garde t’a rattrapé');tests+=8;
 for(const delay of [.02,.08,.15,.23]){
  run={x:0,lane:1,retry:0,stumble:0,chase:0};
  moveLane(dir);step(delay);moveLane(dir);step(.55-delay);
  assert(run.chase>0&&run.push===-dir);
  assert(Math.abs(run.x)<=FENCE_X-.16-SIDE_RADIUS+.001);
  step(.37);assert.equal(run.x,LANE*dir);tests++;
 }
}
tests`,{assert});
console.log(wallChecks+' contrôles des limites latérales validés');

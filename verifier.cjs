'use strict';
/* Vérificateur du clone local Subway Surfers.
   node verifier.cjs — code de sortie 0 si tout passe. */
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const LF=html.replace(/\r\n/g,'\n');

/* ---------- 1. Page et syntaxe du module ---------- */
const OPEN='<script type="module">';
const a=html.indexOf(OPEN), b=html.lastIndexOf('</script>');
assert(a>0 && b>a, 'module JavaScript introuvable dans index.html');
const src=html.slice(a+OPEN.length, b).replace(/\r\n/g,'\n');
new Function(src.replace(/^import .*$/gm, '')); // lève une SyntaxError si le module est cassé
assert(!/__JS_[A-Z]+__/.test(html), 'marqueur de génération restant');
assert(html.includes('"three":"https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js"'), 'importmap three 0.160.0 absent');
assert.equal((html.match(/new THREE\.WebGLRenderer\(/g)||[]).length, 1, 'un seul rendu WebGL est attendu');
assert(html.includes('/* ===== LOGIQUE PURE'), 'bloc LOGIQUE PURE absent');
assert(html.includes('[hidden]{display:none!important}'), 'règle CSS [hidden] absente');
assert(html.includes('<title>Subway Surfers — clone local non officiel'), 'titre du jeu');
assert(html.includes('<div class="load-logo">SUBWAY SURFERS</div>'), 'logo de chargement');
assert(html.includes('class="wordmark" data-act="home">Subway Surfers</div>'), 'nom du jeu dans le hall');
assert(/clone local non officiel/i.test(html), 'mention « clone local non officiel »');

const IDS=['loading','loadcv','loadfill','gl','lobby','auth','menu','playbtn','playlabel','modes','panelwrap','panel','game','endcard','pausemenu','gpausebtn','banner','toast',
  'top-coins','top-keys','hud-name','hud-score','hud-mult','hud-dist','hud-power','hud-power-ic','hud-power-name','hud-power-bar','hud-power-t','hud-hover','hud-hover-bar','hud-hover-t',
  'hud-coins-n','hud-keys-n','boardbtn','board-n','gh-keys','gh-bar','rank-name','rank-medal','rank-bar','notif-badge','boost-head-n','boost-score-n','me-av','me-name','me-rank','me-elo'];
for(const id of IDS) assert(html.includes('id="'+id+'"'), 'élément #'+id+' absent');
for(const id of ['authform','auth-name','auth-pass','auth-msg']) assert(src.includes('id="'+id+'"'), 'champ #'+id+' absent du formulaire de connexion');
for(const id of ['end-score','end-reward','btn-save','btn-box']) assert(src.includes('id="'+id+'"'), 'élément #'+id+' absent de l’écran de fin');

const PANEL_IDS=['shop','missions','daily','locker','leaderboard','career','support','notifications','settings','profile'];
for(const p of PANEL_IDS){
  assert(html.includes('data-panel="'+p+'"'), 'bouton du panneau '+p+' absent');
  assert(new RegExp('\\b'+p+':\\{').test(src), 'panneau '+p+' non déclaré dans PANELS');
}
assert.equal((html.match(/data-act="panel" data-panel="/g)||[]).length, PANEL_IDS.length, '7 boutons de menu + notifications, réglages et profil');
assert(html.includes('data-act="boost" data-boost="head"') && html.includes('data-act="boost" data-boost="score"'), 'boosts de départ Fusée et Score ×2');

const FNS=['buildLobby','buildGame','makeCharacter','drawLoading','renderAuth','doAuth','openPanel','handleAct','updateUI',
  'startRun','finishRun','renderEnd','openRunBox','continueRun','useBoard','startPower','spawnPower','powerTex','checkMissions','completeMissionSet','track','advanceRunMissions','grantBox','syncDaily',
  'updateGame','moveLane','doJump','doRoll','checkCollisions','hit','crash','setPaused','togglePause','updateGameCamera','applyLook','applySettings','settleBoard',
  'avatarSVG','paintBoard'];
for(const fn of FNS) assert(new RegExp('function '+fn+'\\s*\\(').test(src), 'fonction '+fn+' absente');
assert(src.includes("window.__rsx="), 'point de test window.__rsx absent');

/* Aucun reste de l’ancien système 1v1 / Elo / modes. */
for(const old of ['eloDelta','rankOf(','startMatch','finishMatch','showMatchFound','forfeitMatch','renderRoundScreen','updateRaceHUD','hud-race','hud-foe','gh-voice','data-mode=','Match trouvé','1v1 classé','P.hurt','hurtRule','syncPass','selectedMode','TOURNAMENTS','PASS_GRANTS','ITEMS['])
  assert(!LF.includes(old), 'ancien système encore présent : '+old);
assert(!/Manche \d|Manche \$\{|gagnée|perdue/.test(src), 'écrans de manche retirés');

/* ---------- 2. Logique pure (score, pouvoirs, clés, coffres, missions, défis, rythme, générateur) ---------- */
const p0=src.indexOf('/* ===== LOGIQUE PURE'), p1=src.indexOf('/* ===== FIN LOGIQUE PURE');
assert(p0>0 && p1>p0, 'délimiteurs LOGIQUE PURE invalides');
function rng32(seed){let x=seed>>>0;return function(){x|=0;x=x+0x6D2B79F5|0;let t=Math.imul(x^x>>>15,1|x);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const PURE='const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));\n'+src.slice(p0,p1)+
  '\n({MAX_MULT,MAX_LEVEL,HOVER_DUR,MAX_CONTINUES,multFor,scoreOf,powerDur,upgradeCost,continueCost,BOX_TABLE,boxRoll,MISSION_POOL,missionGoal,missionsFor,missionText,DAILY_POOL,dailySeed,dailyFor,gapFor,curveSpeed,pickRow})';
const pure=vm.runInNewContext(PURE, {rng32});
const {MAX_MULT,MAX_LEVEL,HOVER_DUR,MAX_CONTINUES,multFor,scoreOf,powerDur,upgradeCost,continueCost,BOX_TABLE,boxRoll,MISSION_POOL,missionGoal,missionsFor,missionText,DAILY_POOL,dailySeed,dailyFor,gapFor,curveSpeed,pickRow}=pure;

// Multiplicateur : 1 + séries terminées, plafonné à ×30.
assert.equal(MAX_MULT, 30, 'multiplicateur maximal ×30');
assert.equal(HOVER_DUR, 30, 'planche : 30 s');
assert.equal(MAX_LEVEL, 6, 'pouvoirs : 6 niveaux');
assert.equal(multFor(0), 1); assert.equal(multFor(1), 2); assert.equal(multFor(2), 3);
assert.equal(multFor(28), 29); assert.equal(multFor(29), 30); assert.equal(multFor(30), 30); assert.equal(multFor(500), 30);
assert.equal(multFor(-5), 1, 'multiplicateur jamais sous ×1');
for(let s=0;s<40;s++) assert(multFor(s)<=30 && multFor(s)>=1);
assert.deepEqual(Array.from({length:31},(_,i)=>multFor(i)), Array.from({length:31},(_,i)=>Math.min(30,1+i)), 'progression ×1 → ×30');

// Score : (distance + 10 × pièces) × multiplicateur × 2 si ×2 actif × 2 si boost.
assert.equal(scoreOf(100, 0, 1, false, false), 100);
assert.equal(scoreOf(100.9, 0, 1, false, false), 100, 'score arrondi vers le bas');
assert.equal(scoreOf(100, 5, 1, false, false), 150, 'une pièce vaut 10 points');
assert.equal(scoreOf(100, 5, 3, false, false), 450, 'multiplicateur ×3');
assert.equal(scoreOf(100, 5, 3, true, false), 900, 'bonus ×2 temporaire');
assert.equal(scoreOf(100, 5, 3, false, true), 900, 'boost Score ×2');
assert.equal(scoreOf(100, 5, 3, true, true), 1800, '×2 temporaire et boost cumulés');
assert.equal(scoreOf(100, 5, 99, false, false), 150*30, 'multiplicateur plafonné à ×30');
assert.equal(scoreOf(-50, -9, 1, false, false), 0, 'rien de négatif');
assert.equal(scoreOf(0, 0, 1, false, false), 0);
for(let mult=1; mult<=30; mult+=3) for(const dbl of [false,true]) for(const bo of [false,true])
  assert(scoreOf(500, 20, mult, dbl, bo)===Math.floor((500+200)*mult*(dbl?2:1)*(bo?2:1)));

// Pouvoirs : 6 niveaux ; jetpack 5 → 25 s (+4 s/niveau), les autres 5 → 30 s (+5 s/niveau).
assert.deepEqual([1,2,3,4,5,6].map(l=>powerDur('jetpack',l)), [5,9,13,17,21,25], 'durées jetpack');
for(const k of ['sneakers','magnet','dbl']) assert.deepEqual([1,2,3,4,5,6].map(l=>powerDur(k,l)), [5,10,15,20,25,30], 'durées '+k);
assert.equal(powerDur('jetpack',0), 5, 'niveau minimal 1'); assert.equal(powerDur('jetpack',99), 25, 'niveau maximal 6');
assert.equal(powerDur('magnet',99), 30); assert.equal(powerDur('dbl',2.4), 10, 'niveau arrondi');
assert.deepEqual([1,2,3,4,5].map(upgradeCost), [200,400,800,1600,3200], 'coût pour passer au niveau suivant');
assert.equal(upgradeCost(6), 0, 'niveau 6 : maximum atteint, aucun achat');
assert.equal(upgradeCost(7), 0);
assert.equal(upgradeCost(0), 200, 'niveau plancher 1');
for(let l=1;l<MAX_LEVEL-1;l++) assert(upgradeCost(l)>0 && upgradeCost(l+1)>upgradeCost(l), 'coûts croissants');
assert.equal(powerDur('magnet',MAX_LEVEL)-powerDur('magnet',MAX_LEVEL-1), 5, 'dernier niveau : +5 s');

// Clés : 1, 2, 4, 8… pour sauver la course.
assert.deepEqual([0,1,2,3,4,5,6].map(continueCost), [1,2,4,8,16,32,64], 'prix de la sauvegarde');
assert.equal(continueCost(99), 64, 'prix plafonné à 64 clés'); assert.equal(continueCost(-1), 1);

// Coffre mystère : table de poids, jackpot 100 000 pièces, tirages valides.
assert.equal(BOX_TABLE.reduce((s,e)=>s+e.w,0), 100, 'poids du coffre = 100');
{
  const first=boxRoll(()=>0);
  assert.equal(first.kind, 'coins'); assert.equal(first.amount, 100, 'premier palier : 100 pièces au minimum');
  const jack=boxRoll(()=>0.999);
  assert.equal(jack.kind, 'coins'); assert.equal(jack.amount, 100000); assert.equal(jack.jackpot, true, 'jackpot à 100 000 pièces');
  const rnd=rng32(20261226), kinds={}, amounts={}; let jackpots=0;
  for(let i=0;i<20000;i++){
    const r=boxRoll(rnd); kinds[r.kind]=(kinds[r.kind]||0)+1;
    if(r.kind==='coins'){ assert(r.amount>=100 && r.amount<=900 || r.amount===100000, 'montant de pièces valide'); if(r.amount===100000){ jackpots++; assert.equal(r.jackpot,true);} else assert(!r.jackpot); }
    else if(r.kind==='keys') assert(r.amount===1 || r.amount===2, 'clés : 1 ou 2');
    else if(r.kind==='board') assert.equal(r.amount, 1, 'une planche');
    else if(r.kind==='boost'){ assert(r.boost==='head' || r.boost==='score'); assert.equal(r.amount, 1); }
    else assert.fail('type de coffre inconnu : '+r.kind);
    amounts[r.kind+':'+(r.amount||r.boost||'')]=(amounts[r.kind+':'+(r.amount||r.boost||'')]||0)+1;
  }
  for(const k of ['coins','keys','board','boost']) assert(kinds[k]>0, 'le coffre doit donner '+k);
  assert(jackpots>50 && jackpots<350, 'jackpot rare mais présent ('+jackpots+' / 20000, attendu ≈ 200)');
  assert(kinds.coins>9000 && kinds.coins<13000, 'les pièces restent le lot le plus fréquent ('+kinds.coins+')');
}

// Missions : 3 par série, types distincts, objectifs croissants, texte lisible.
const MTYPES=MISSION_POOL.map(m=>m.type);
for(let s=0;s<44;s++){
  const list=missionsFor(s);
  assert.equal(list.length, 3, 'trois missions par série');
  assert.equal(new Set(list.map(m=>m.type)).size, 3, 'missions distinctes dans une série (série '+s+')');
  for(const m of list){
    assert(MTYPES.includes(m.type), 'type de mission connu');
    assert.equal(m.goal, missionGoal(m.type, s), 'objectif cohérent');
    assert.equal(m.prog, 0); assert.equal(m.done, false);
    const txt=missionText(m);
    assert(typeof txt==='string' && txt.includes(String(m.goal)) && txt.length>6, 'texte de mission avec objectif : '+txt);
  }
}
assert.equal(JSON.stringify(Array.from(missionsFor(0), m=>m.type+':'+m.goal)), JSON.stringify(['run_dist:300','jumps:8','magnet_coins:15']), 'première série');
assert.equal(JSON.stringify(Array.from(missionsFor(1), m=>m.type+':'+m.goal)), JSON.stringify(['run_coins:28','powerups:3','run_dist:450']), 'deuxième série');
for(const t of MTYPES){ assert(missionGoal(t,5)>missionGoal(t,0), 'objectif croissant : '+t); assert(missionGoal(t,0)>=1); }
assert.equal(JSON.stringify(missionsFor(0)), JSON.stringify(missionsFor(0)), 'tirage déterministe');
for(const t of MTYPES){
  assert.equal(missionText({type:t,goal:42,prog:0,done:false}).includes('42'), true, 'texte de '+t);
}

// Défis du jour : même date = même tirage, 3 défis distincts, récompenses de la liste.
assert.equal(dailySeed('2026-12-26'), dailySeed('2026-12-26'));
assert.notEqual(dailySeed('2026-12-26'), dailySeed('2026-12-27'));
{
  const d1=dailyFor('2026-12-26'), d2=dailyFor('2026-12-26');
  assert.equal(JSON.stringify(d1), JSON.stringify(d2), 'défis stables pour une date');
  assert.equal(d1.length, 3);
  assert.equal(new Set(d1.map(m=>m.type)).size, 3, 'défis distincts');
  for(const m of d1){ const def=DAILY_POOL.find(x=>x.type===m.type); assert(def && m.goal===def.base && m.reward===def.reward, 'défi issu de la liste'); }
  const seen=new Set();
  for(let day=1; day<=20; day++){ const key='2027-01-'+String(day).padStart(2,'0'); seen.add(dailyFor(key).map(m=>m.type).sort().join(',')); }
  assert(seen.size>=4, 'les défis changent selon le jour ('+seen.size+' tirages distincts sur 20 jours)');
  for(const m of d1){ assert(missionText(m).includes(String(m.goal))); }
}

// Rythme : écart minimal entre rangées et courbe de vitesse.
assert.equal(gapFor(10), 15, 'écart plancher de 15 m');
assert.equal(gapFor(32), 40);
assert.equal(gapFor(40), 50);
const JUMP_V=9.4, GRAV=25, AIRTIME=2*JUMP_V/GRAV;
assert(Math.abs(AIRTIME-0.752)<1e-9);
assert(Math.abs(2*(JUMP_V*1.42)/GRAV-1.06784)<1e-4, 'temps de saut avec super baskets');
for(let s=10; s<=40; s+=0.5) assert(gapFor(s)/s >= AIRTIME+0.2, 'une rangée au moins tous les '+gapFor(s).toFixed(1)+' m à '+s+' m/s');
assert.equal(curveSpeed(15,38,0,750), 15);
for(let d=1; d<=6000; d+=7) assert(curveSpeed(15,38,d,750)>curveSpeed(15,38,d-7,750) && curveSpeed(15,38,d,750)<38, 'vitesse croissante sous le plafond');
assert(Math.abs(curveSpeed(15,38,1e9,750)-38)<1e-6);
assert(curveSpeed(15,38,300,750) > curveSpeed(15,30,300,900), 'la course sans fin monte plus vite que l’ancienne courbe');

// Générateur de rangées : la voie sûre reste atteignable, aucune rangée infranchissable.
let rowsChecked=0, trains=0, ramps=0, safeItems=0;
for(const barriersOnly of [false,true]) for(let prev=0; prev<3; prev++) for(let k=0;k<600;k++){
  const rnd=rng32(prev*7919+k*104729+ (barriersOnly?17:0));
  const row=pickRow(prev, rnd, {barriersOnly});
  rowsChecked++;
  assert(row.safe>=0 && row.safe<=2 && Math.abs(row.safe-prev)<=1, 'la voie sûre ne saute pas deux voies');
  const blocked=new Set();
  for(const it of row.items){
    assert(it.lane>=0 && it.lane<=2);
    if(it.type==='train'){ assert(!barriersOnly, 'pas de train en mode barrières'); assert(it.lane!==row.safe, 'train sur la voie sûre'); blocked.add(it.lane); trains++; if(it.ramp) ramps++; }
    else if(it.type==='low' || it.type==='gate'){
      if(it.lane===row.safe){ safeItems++; assert(!blocked.has(it.lane), 'double obstacle sur la voie sûre'); blocked.add(it.lane); }
      else blocked.add(it.lane);
    } else assert.fail('type inconnu '+it.type);
  }
  assert(blocked.size===3 || (blocked.size===2 && !blocked.has(row.safe)), 'toutes les voies sauf la voie sûre sont bloquées');
  if(blocked.has(row.safe)) assert.equal(row.items.filter(it=>it.lane===row.safe && it.type!=='train').length, 1, 'un seul obstacle contournable par la voie sûre');
  assert.equal(row.hasTrain, row.items.some(it=>it.type==='train'));
  const trainLanes=row.items.filter(it=>it.type==='train').map(it=>it.lane);
  if(trainLanes.length===2) assert(row.safe===3-trainLanes[0]-trainLanes[1], 'voie libre entre deux trains');
}
assert(trains>700 && ramps>80 && safeItems>150, 'le générateur doit produire trains, rampes et obstacles contournables');
assert(rowsChecked===3600);
assert.equal(pickRow(1, rng32(5), undefined).safe, pickRow(1, rng32(5), {}).safe, 'opts facultatifs');

/* ---------- 3. Règles du jeu inscrites dans le code ---------- */
assert(src.includes("game.cfg={base:15,max:38,scale:750};"), 'vitesse de la course sans fin 15 → 38 m/s');
assert(src.includes("const game={scene:new THREE.Scene(),cam:new THREE.PerspectiveCamera(62,1,.1,430),state:'idle',t:0,"), 'état du jeu sans mode ni manche');
assert(!/game\.watch|watchA|toggleWatch|watch\)|'watch'|roundTime/.test(src), 'plus de vue libre ni de manche morte');
assert(src.includes("jetT:0,sneakT:0,magnetT:0,dblT:0,hoverT:0};"), 'minuteurs du joueur');
assert(LF.includes("game.run={kind:'run',coins:0,boosts,continues:0,powerups:0,magnetCoins:0,boards:0,saves:0,box:false,boxUsed:false,boxReward:null,last:null,tag:'PARTIE'};"), 'course unique sans fin');
assert(src.includes("game.nextPowerAt=130;"), 'premier bonus à 130 m');
assert(src.includes("if(boosts.head){ P.dist=1000; game.spawnAt=1070; game.nextPowerAt=1130; }"), 'fusée de départ : +1 000 m');
assert(src.includes("if(DB.boostsOn[k] && (p.boosts[k]||0)>0){ p.boosts[k]--; boosts[k]=true; DB.boostsOn[k]=false; }"), 'un boost consommé par course');
assert(src.includes("const sc=scoreOf(P.dist, run.coins, mult, P.dblT>0, !!(run.boosts&&run.boosts.score));"), 'score calculé par scoreOf');
assert(src.includes("set('#hud-score',fmt(sc));"), 'HUD : score');

// Saut, super baskets, roulade, jetpack.
assert(src.includes('const JUMP_V=9.4, GRAV=25;'));
assert(src.includes("function jumpVel(){ return JUMP_V*(P.sneakT>0?1.42:1); }"), 'super baskets : saut ×1,42');
const apex=JUMP_V*JUMP_V/(2*GRAV), apexSneak=(JUMP_V*1.42)*(JUMP_V*1.42)/(2*GRAV);
assert(apex>0.55+0.3 && apex<2.0, 'le saut normal franchit une barrière basse sans atteindre une grille ('+apex.toFixed(2)+' m)');
assert(apexSneak>TRAIN_H_CONST(), 'le saut avec super baskets dépasse la hauteur d’un train'); function TRAIN_H_CONST(){ return 2.62+0.3; }
assert(src.includes("P.vy=jumpVel(); P.grounded=false; P.coyote=0; sfx('jump');"), 'saut : vitesse et son');
assert(src.includes("P.vy=Math.min(P.vy,-17); P.rollQueued=true;"), 'roulade en l’air : retomber vite');
assert(src.includes("if(P.jetT>0){") && src.includes("P.y+=(JET_Y-P.y)*Math.min(1,dt*4.5);"), 'jetpack : montée vers l’altitude de vol');
assert(src.includes("const TRAIN_H=2.62, RAMP_LEN=7, JET_Y=4.35;") && src.includes("const LANES=[-2.1,0,2.1];"), 'voies, train, altitude jetpack');
assert(src.includes("if(P.jetT<=0){"), 'pas de collision pendant le jetpack');
assert(src.includes("P.jetT=Math.max(P.jetT,dur); P.rolling=0; P.rollQueued=false; P.grounded=false; P.vy=0; P.coyote=0;"), 'jetpack : état propre');
assert(src.includes("else if(kind==='sneakers'){ P.sneakT=Math.max(P.sneakT,dur); }") && src.includes("else if(kind==='magnet'){ P.magnetT=Math.max(P.magnetT,dur); }") && src.includes("else if(kind==='dbl'){ P.dblT=Math.max(P.dblT,dur); }"), 'démarrage des autres bonus');
assert(src.includes("const p=profile(), lv=(p&&p.upgrades[kind])||1, dur=powerDur(kind,lv);"), 'durée de bonus issue du niveau acheté');
assert(src.includes("const cy=P.jetT>0?JET_Y+0.9:1.08;"), 'pièces du ciel pendant le jetpack');
assert(src.includes("for(const k of POWER_ORDER){ if(P[POWER_T[k]]>0){ pk=k; break; } }"), 'HUD : bonus actif affiché');

// Aimant : fenêtre élargie sur les trois voies.
assert(src.includes("const wide=P.magnetT>0, wr=wide?7:1.15, wx=wide?3.3:0.8, wy=wide?4.2:1.25;"), 'aimant : champ élargi');
assert(src.includes("if(P.magnetT>0){\n    run.magnetCoins=(run.magnetCoins||0)+1;"), 'compteur de pièces aimantées');
assert(src.includes("track('magnet_coins',1);"), 'mission aimant suivie');

// Planche : 30 s, un choc encaissé, la course continue.
assert(src.includes("P.hoverT=HOVER_DUR; P.invuln=Math.max(P.invuln,0.5);"), 'planche : 30 s');
assert(src.includes("if(n<=0){ toast('Plus de planche : achète-en une dans la Boutique.',2600); return; }"), 'planche : stock obligatoire');
assert(src.includes("if(P.hoverT>0){\n    P.hoverT=0; P.invuln=1.8; P.rolling=0; P.rollQueued=false;\n    clearAhead(14);"), 'planche brisée : invulnérabilité et piste dégagée');
assert(src.includes("showBanner('Planche brisée !',1000);"), 'planche brisée : message');
assert(src.includes("if(P.hoverT>0){ toast('Planche déjà active.'); return; }"), 'pas deux planches à la fois');
assert(src.includes("if(P.jetT>0){ toast('Planche indisponible pendant le jetpack.'); return; }"), 'pas de planche pendant le jetpack');
assert(src.includes("if(k==='b'){ e.preventDefault(); if(!e.repeat) useBoard(); }"), 'touche B : planche');
assert(src.includes("if(now-lastTap.t<360 && Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<48){ lastTap.t=0; useBoard(); }"), 'double-tap : planche');
assert(html.includes('data-act="board"'), 'bouton Planche à l’écran');
assert(src.includes("if(game.hoverGlow) game.hoverGlow.visible=P.hoverT>0 && P.jetT<=0;"), 'halo de planche visible');

// Seuils de collision : saut > barrière basse, saut < grille, roulade sous la grille, train.
assert(src.includes("if(o.kind==='low'){ if(P.y<0.55){ hit(); return; } }"), 'seuil barrière basse');
assert(src.includes("else if(o.kind==='gate'){ if(!(P.rolling>0||P.y>2.0)){ hit(); return; } }"), 'seuil grille');
assert(src.includes("if(o.kind==='train'){ if(dx<1.08 && P.y<TRAIN_H-0.3){ hit(); return; } continue; }"), 'seuil train');
assert(src.includes("if(P.y<TRAIN_H-0.35){ hit(); return; }"), 'choc latéral contre un train');
assert(src.includes("if(P.dist>=b.frontAt && P.dist<=b.backAt) s=Math.max(s,TRAIN_H);"), 'toit du train');
assert(src.includes("else if(b.ramp && P.dist>=b.frontAt-RAMP_LEN && P.dist<b.frontAt) s=Math.max(s,TRAIN_H*(P.dist-(b.frontAt-RAMP_LEN))/RAMP_LEN);"), 'pente de rampe');
assert(src.includes("const rel=o.at-P.dist, crossed=o.prev>0.25 && rel<=0.25;"), 'détection par franchissement');
assert(src.includes('const dt=Math.min(0.05,clock.getDelta());'), 'pas de temps borné à 0,05 s');
assert(src.includes("if(Math.abs(c.at-P.dist)<wr && Math.abs(c.x-P.x)<wx && Math.abs(c.y-(P.y+0.9))<wy){"), 'fenêtre de collecte des pièces');
assert(src.includes("if(Math.abs(pw.at-P.dist)<1.2 && Math.abs(pw.x-P.x)<0.95 && Math.abs(pw.y-(P.y+0.9))<1.6){"), 'fenêtre de collecte des bonus');
assert(src.includes("P.speed=curveSpeed(game.cfg.base,game.cfg.max,P.dist,game.cfg.scale);"), 'vitesse liée à la distance');
assert(src.includes("if(game.state==='playing') checkCollisions();"), 'collisions seulement en course');

// Chute, fin de course, coffre, sauvegarde aux clés.
assert(src.includes("run.box=true; run.boxUsed=false; run.boxReward=null;"), 'un coffre proposé à la fin de chaque course');
assert(src.includes("p.history.unshift({score,dist,coins:run.coins,date:Date.now()}); run.histed=true;"), 'historique des courses');
assert(src.includes("if(!run.counted){ s.runs++; run.counted=true; }"), 'parties comptées une seule fois même après sauvegarde');
assert(src.includes("const dDist=Math.max(0,dist-(run.bankedDist||0)), dCoins=Math.max(0,run.coins-(run.bankedCoins||0));"), 'gains comptés sans doublon après une sauvegarde');
assert(src.includes("const cost=continueCost(run.continues), open=run.box&&!run.boxUsed, canSave=open&&p.keys>=cost;"), 'sauvegarde : prix en clés et coffre exclusif');
assert(src.includes("p.keys-=cost; run.continues++;"), 'sauvegarde : clés débitées');
assert(src.includes("run.box=false; run.boxUsed=false; run.boxReward=null; run.last=null;"), 'après sauvegarde : nouveau coffre à la prochaine chute');
assert(src.includes("game.state='playing'; saveDB(); updateUI(); updateHUD();\n  showBanner('Sauvé !',900); sfx('power');"), 'sauvegarde : la course reprend');
assert(src.includes("const r=grantBox(p); r.label=boxLabel(r);\n  run.boxUsed=true; run.boxReward=r;"), 'coffre ouvert : récompense appliquée');
assert(src.includes("game.state='ended';\n  const dist=Math.floor(P.dist), mult=multFor(p.missionsDone);"), 'état de fin de course');
assert(src.includes('function openRunBox(){'), 'ouverture du coffre');
for(const act of ["case 'box': openRunBox(); break;","case 'save': continueRun(); break;","case 'replay': replayRun(); break;","case 'restart': restartRun(); break;"]) assert(src.includes(act), 'action '+act);

// Missions, défis, récompenses.
assert(src.includes("function completeMissionSet(p){\n  const set=p.missionsDone;\n  p.missionsDone=Math.min(29,set+1);"), 'série terminée : multiplicateur +1, plafonné à 29 séries (×30)');
assert(src.includes("if(set>=29){ p.keys+=1; toast('Multiplicateur au maximum (×30) : +1 clé pour cette série !',3200); }"), 'au-delà de ×30 : une clé par série');
assert(src.includes("p.missions=missionsFor(p.missionsDone);"), 'nouvelle série de missions');
assert(src.includes("toast('Série terminée : multiplicateur de score ×'+multFor(p.missionsDone)+' !',3000); sfx('win');"), 'annonce du nouveau multiplicateur');
assert(src.includes("else { saveDB(); updateUI(); if(openPanelId) refreshPanel(); sfx('win'); toast('Mission réussie ! '+done+'/3'); }"), 'mission réussie : message');
assert(src.includes("p.coins+=m.reward; dNew=true; sfx('win'); toast('Défi du jour réussi : +'+m.reward+' pièces');"), 'défi du jour : récompense en pièces');
assert(src.includes("p.keys+=1; toast('Les 3 défis du jour sont réussis : +1 clé ! Série de '+d.streak+' jour'+(d.streak>1?'s':'')+'.',3200);"), 'les 3 défis : +1 clé et série');
assert(src.includes("if(d.lastDay && d.lastDay!==yesterdayKey() && d.lastDay!==key) d.streak=0;"), 'série remise à zéro si un jour est manqué');
assert(src.includes("d.streak=(d.lastDay===yesterdayKey())?(d.streak||0)+1:1;"), 'série prolongée si les défis sont réussis la veille');
assert(src.includes("d.date=key; d.list=dailyFor(key);"), 'défis du jour tirés par date');
assert(src.includes("if((p.boosts[k]||0)<=0){ toast('Aucun boost '+BOOSTS[k].name+' : achète-en un dans la Boutique.'); openPanel('shop'); return; }"), 'boost sans stock : renvoi vers la Boutique');
assert(src.includes("p.coins-=MISSION_SKIP; m.prog=m.goal; saveDB(); checkMissions(p); updateUI(); refreshPanel(); sfx('click'); break; }") && src.includes("const BOX_PRICE=500, MISSION_SKIP=100;"), 'passer une mission : 100 pièces');
assert(src.includes("case 'upgrade':") && src.includes("p.upgrades[k]=lv+1;") && src.includes("const lv=p.upgrades[k]||1, cost=upgradeCost(lv);"), 'boutique : amélioration des pouvoirs');
assert(src.includes("case 'buy-box':") && src.includes("p.coins-=BOX_PRICE; const r=grantBox(p);"), 'boutique : coffre mystère à 500 pièces');
assert(src.includes("case 'buy-skin':") && src.includes("case 'buy-board':") && src.includes("case 'buy-boost':"), 'boutique : personnages, planches, boosts');
assert(src.includes("else if(r.kind==='board') p.stock.board_teal=(p.stock.board_teal||0)+r.amount;"), 'coffre : planche ajoutée au stock');
assert(src.includes("else if(r.kind==='boost') p.boosts[r.boost]=(p.boosts[r.boost]||0)+r.amount;"), 'coffre : boost ajouté au stock');
assert(src.includes("const BOX_PRICE=500, MISSION_SKIP=100;"), 'prix : coffre 500, mission passée 100');

// Sauvegarde locale et migration depuis l’ancienne version.
assert(src.includes("localStorage"), 'sauvegarde locale');
assert(src.includes("const LS_KEY='rsx-save-v1';"), 'clé de sauvegarde conservée');
assert(src.includes("if(typeof p.coins!=='number') p.coins=typeof p.shards==='number'?Math.max(0,Math.round(p.shards)):d.coins;"), 'migration : Éclats → pièces');
assert(src.includes("p.mult=multFor(p.missionsDone);"), 'multiplicateur recalculé au chargement');
assert(src.includes("if(typeof p.missionsDone!=='number'||p.missionsDone<0) p.missionsDone=0;") && src.includes("p.missionsDone=Math.min(29,Math.floor(p.missionsDone));"), 'séries bornées au chargement');
assert(src.includes("if(!Array.isArray(p.missions)||p.missions.length!==3) p.missions=missionsFor(p.missionsDone);"), 'missions réparées au chargement');
assert(src.includes("if(!Array.isArray(p.daily.list)) p.daily.list=[];"), 'défis réparés au chargement');
assert(src.includes("function newProfile(name){" ) && src.includes("return {name,coins:250,keys:3,missionSet:0,missionsDone:0,mult:1,missions:missionsFor(0),"), 'profil neuf : 250 pièces, 3 clés, ×1');
assert(src.includes("stock:{board_teal:3,board_neon:0,board_gold:0},") && src.includes("skins:['nova'],equipped:{skin:'nova',board:'board_teal'},"), 'profil neuf : 3 planches, Nova, planche Givre');
assert(src.includes("for(const id of BOARD_ORDER){") && src.includes("if((p.stock[id]||0)<=0){ toast('Aucune planche en stock : achète-en une dans la Boutique.'); break; }"), 'casier : planche équipable seulement avec stock');
assert(src.includes("for(const k of ['aura','hat','cape']) delete p.equipped[k];"), 'migration : anciens champs d’apparence retirés');
assert(src.includes("if(!SKINS[p.equipped.skin] || !p.skins.includes(p.equipped.skin)) p.equipped.skin='nova';"), 'migration : skin non possédé remis sur Nova');
assert(src.includes("function settleBoard(p){ if(!p||!p.equipped) return false; if(BOARDS[p.equipped.board] && (p.stock[p.equipped.board]||0)>0) return false; const alt=BOARD_ORDER.find(id=>(p.stock[id]||0)>0); if(alt){ p.equipped.board=alt; return true; } return false; }"), 'settleBoard : modèle en stock choisi seulement hors course');
assert(src.includes("if(!p.eqSettled){ p.eqSettled=true; settleBoard(p); }") && src.includes("history:[],created:Date.now(),eqSettled:true};"), 'migration : planche équipée remise sur un modèle en stock une seule fois');
assert(src.includes("if(settleBoard(p)){ applyLook(); updateUI(); }\n  const boosts={head:false,score:false};"), 'départ de course : planche en stock choisie avant de lancer');
assert(src.includes("if(settleBoard(profile())) applyLook();\n  saveDB();"), 'retour au hall : planche rééquipée et progression de la course sauvegardée');
assert(src.includes("if(lobby.setAura) lobby.setAura(p.equipped.board);") && src.includes("if(p && lobby.setAura) lobby.setAura(p.equipped.board);"), 'halo du hall coloré par la planche équipée');

// Entrées : une touche tenue ne répète pas l’action, clavier = tactile.
assert(src.includes("if(!e.repeat) moveLane(-1);") && src.includes("if(!e.repeat) doJump();") && src.includes("if(!e.repeat) doRoll();"), 'répétition clavier bloquée');
assert(src.includes("const stage=$('#gl');"), 'zone tactile : le canvas #gl (pas #game, qui laisse passer les clics)');
assert(src.includes("stage.addEventListener('pointerdown',e=>{") && src.includes("stage.addEventListener('pointerup',e=>{"), 'gestes tactiles branchés sur le canvas');
assert(html.includes('#gl{position:fixed;inset:0;width:100%;height:100%;display:block;z-index:0;touch-action:none}'), 'touch-action:none sur le canvas');
assert(html.includes('white-space:nowrap;pointer-events:auto}'), 'le titre du hall (retour à l’accueil) reste cliquable');
assert(src.includes("moveLane(dx>0?1:-1)") && src.includes("else if(dy<0) doJump(); else doRoll();"), 'glissement tactile = même fonctions');
assert(src.includes("case 'board': useBoard(); break;"), 'bouton Planche : action');
assert(src.includes("case 'boost': toggleBoost(el.dataset.boost); break;"), 'boutons de boost : action');
assert(src.includes("if(e.code==='Space'){ e.preventDefault(); if(!e.repeat) onPlay(); return; }"), 'Espace lance la course');
assert(src.includes("function onPlay(){\n  if(!profile()){ openAuth("), 'Jouer exige un profil (compte ou invité)');
assert(!src.includes('modeKey'), 'plus de modes de match ni de mode réservé aux comptes');
assert(src.includes("case 'auth-guest': DB.guest=true; DB.current=null; saveDB(); closeAuth(); updateUI(); toast('Mode invité : lance une course !'); break;"), 'mode invité');

/* ---------- 3 bis. Carte du Japon (baie ensoleillée) ---------- */
for(const fn of ['jpMats','jpPart','makeSakura','makeBamboo','makeStoneLantern','makePaperLantern','makePagoda','makeMachiya','makeToriiGate','makeJapanBackdrop','chevronMat','rampTex','buildGame'])
  assert(new RegExp('function '+fn+'\\s*\\(').test(src), 'décor Japon : fonction '+fn+' absente');
for(const piece of ['mer','mont Fuji','skyline de la baie','tablier du pont : dalle bleu-gris, voie ferrée sur chaque voie','poteaux bleus du garde-corps','cerisiers en fleurs et bosquets de bambous sur les accotements','lanternes de pierre et lanternes rouges','pagodes et maisons de bois sur des îlots au large','grands torii rouges au-dessus de la voie','portiques du pont (piles bleu clair)','pétales de cerisier qui tombent'])
  assert(src.includes('/* '+piece+' */'), 'décor Japon : '+piece+' absent');
assert((src.match(/function buildGame\s*\(/g)||[]).length===1, 'un seul décor de course');
assert(src.includes('buildLobby(); buildGame(); applyLook(); applySettings(); updateUI();'), 'le décor Japon est construit une fois au démarrage');
assert(!/makeCityTree|makeLampPost|makeGantry|facadeTex|game\.rain|night city/i.test(src), 'ancien décor de ville retiré');
assert(src.includes('makeJapanBackdrop(sc);'), 'fond Japon (ciel clair, mer, Fuji, skyline)');
assert(src.includes('vec3 hor=vec3(0.91,0.95,0.99)') && src.includes('vec3 top=vec3(0.40,0.60,0.86)'), 'ciel clair de jour');
assert(src.includes('new THREE.PlaneGeometry(900,640),new THREE.MeshLambertMaterial({color:0x6c84b4})'), 'mer autour du pont');
assert(src.includes('new THREE.ConeGeometry(76,62,28,1,true)') && src.includes('color:0xf1f6fd'), 'mont Fuji enneigé');
assert(src.includes("const rnd=rng32(53), mats=[new THREE.MeshBasicMaterial({color:0xa7bcd9})"), 'skyline de la baie');
assert(src.includes('new THREE.BoxGeometry(12.6,0.5,560),new THREE.MeshLambertMaterial({color:0x5a6a84})') && src.includes('new THREE.BoxGeometry(0.085,0.09,560)'), 'tablier et rails du pont');
assert(src.includes('color:0xb8a184') && src.includes('color:0x4f7f95') && src.includes('color:0x2f6478'), 'accotements sable et garde-corps teal');
assert(src.includes('game.postL=new THREE.InstancedMesh(new THREE.BoxGeometry(0.36,1.25,0.36),G.postMat,120)'), '120 poteaux par côté');
assert(src.includes('game.pylons.push({g,span:5*64});') && src.includes('for(const py of game.pylons){ py.g.position.z+=step;'), 'portiques du pont défilent');
assert(src.includes('G.trainMats=[0xf2c8cf,0xcbb8ea,0x8fd4cc,0xf2e2c4]') && src.includes('new THREE.CylinderGeometry(0.17,0.17,0.08,12),G.headlightMat'), 'trains pastel à phares jaunes');
assert(src.includes('const mouth=new THREE.Mesh(new THREE.BoxGeometry(1.12,0.36,0.07),G.trainDark); mouth.position.set(0,0.86,len/2+0.12);'), 'visage de train (bouche-grille)');
assert(src.includes("G.lowBoardMat=new THREE.MeshLambertMaterial({map:vstripe()})") && src.includes("'#e8343e':'#fff4ea'") && src.includes('G.lowBaseMat=new THREE.MeshLambertMaterial({color:0x8f9bd6})'), 'barrière rouge et blanche sur socle lavande');
assert(src.includes("G.gateBoardMat=new THREE.MeshLambertMaterial({map:chevronMat('#1f6f7a','#ffd23e')})"), 'grille en chevrons teal et jaune');
assert(src.includes('G.rampMat=new THREE.MeshLambertMaterial({map:rampTex(),side:THREE.DoubleSide})') && src.includes("c.fillStyle='#b38350'"), 'rampe en bois clair');
assert(src.includes('G.coinGeo=new THREE.TorusGeometry(0.3,0.11,8,20)') && src.includes('G.coinInnerGeo=new THREE.TorusGeometry(0.15,0.045,8,18)'), 'pièces en anneau jaune et orange');
assert(src.includes("spawnTrain(it.lane,at,it.ramp,Math.floor(game.rnd()*4));"), 'quatre couleurs de train');
assert((src.match(/const g=new THREE\.Group\(\); g\.position\.x=x;/g)||[]).length===3, 'barrière basse et grille placées sur leur voie (x), comme les trains');
assert(src.includes('new THREE.CylinderGeometry(5.1,7.6,7.5,9,1)'), 'îlots à sommet plat');
assert(src.includes('game.trees.push') && src.includes('game.lamps.push') && src.includes('game.buildings.push') && src.includes('game.gantries.push'), 'les quatre familles de décor défilent');
assert(src.includes('l.position.set(side*4.55,0.14,-16-i*42)') && src.includes('islet.position.set(side*(22+((i*3)%3)*2.4),0,-6-i*31)'), 'lanternes sur le pont, pagodes sur les îlots');
assert(src.includes('game.petals={pts,pos,drops,N,rnd:rng32(991)};') && src.includes('if(game.petals) game.petals.pts.visible=!!DB.settings.weather;'), 'pétales de cerisier');
assert(src.includes('if(dr.z>3.5){ dr.z-=62; dr.x=(pt.rnd()*2-1)*13; }'), 'pétales retirés avant la caméra, tirage déterministe');
assert(src.includes("sw('weather','Météo','Neige dans le hall, pétales de cerisier sur la piste.',S.weather)"), 'réglage météo');
assert(!/0x0a1030|0x0c1438/.test(src), 'plus de ciel bleu de ville');

/* ---------- 3 ter. Hall d'hiver, personnage cubique et interface ---------- */
for(const fn of ['groundGlow','addTree','addMountain','makeHoverboard','dressCharacter','makeCharacter','paintBoard','avatarSVG'])
  assert(new RegExp('function '+fn+'\\s*\\(').test(src), 'hall : fonction '+fn+' absente');
assert(src.includes('function makeCharacter(){') && src.includes('const smile=new THREE.Mesh(new THREE.TorusGeometry'), 'personnage : visage dessiné (yeux, sourcils, nez, moustache, bouche)');
assert(LF.includes('const mats={\n    skin:new THREE.MeshStandardMaterial') && src.includes('emblem:new THREE.MeshStandardMaterial') && src.includes('outline:new THREE.MeshBasicMaterial({color:0xff2f3c,side:THREE.BackSide})'), 'personnage : matières complètes et contour rouge');
assert(src.includes("nova:{name:'Nova',price:0,sweater:0xf5f3ee,sleeve:0xf5f3ee,pants:0xe9e6de,hair:0x4a2f22,streak:0x2f9d5b,skin:0xdfa680}"), 'skin Nova par défaut : survêtement blanc, col vert');
assert(src.includes('const torso=add(body,box(0.68,0.72,0.36),mats.sweater,0,1.28,0,true);') && src.includes('add(g,box(0.31,0.84,0.33),mats.pants,0,-0.44,0,true);') && src.includes('add(g,box(0.25,0.6,0.3),mats.sleeve,0,-0.29,0,true);'), 'personnage cubique : torse, jambes et bras en blocs');
assert(src.includes('const skull=new THREE.Mesh(new THREE.CapsuleGeometry(0.27,0.1,6,20),mats.skin);') && src.includes('const mu=new THREE.Mesh(new THREE.BoxGeometry(0.095,0.038,0.04),mats.hair);'), 'tête arrondie et moustache');
assert(src.includes('if(m.trim) m.trim.color.setHex(s.streak); if(m.emblem) m.emblem.color.setHex(s.streak);'), 'col, poignets et bas suivent la couleur d’accent');
assert(!src.includes('equipped.cape') && !src.includes('equipped.hat'), 'plus de chapeaux ni de capes : système personnages + planches');
assert(src.includes('new THREE.CylinderGeometry(0.68,0.68,0.14,30)') && src.includes('pat.magFilter=THREE.NearestFilter;') && src.includes('const pad=new THREE.Mesh(new THREE.BoxGeometry(0.52,0.035,0.86)'), 'hoverboard : planche ovale en pixels turquoise');
assert(src.includes('function avatarSVG(equipped,opts){') && src.includes('<text x="100" y="162"'), 'avatar SVG du casier');
assert(src.includes("game.board=makeHoverboard(); game.board.position.y=-0.02; game.charRoot.add(game.board);"), 'planche du coureur dans la course');
assert(src.includes("const hg=ch.userData.hatG; hg.clear();\n  const cg=ch.userData.capeG; cg.clear();"), 'dressCharacter : équipement vidé');
assert(src.includes("function paintBoard(board,id){\n  const it=BOARDS[id]||BOARDS.board_teal; if(!board) return;"), 'planche peinte depuis BOARDS');
assert(src.includes('game.char.userData.outline.forEach(o=>o.visible=true);') && src.includes('game.rollBall=new THREE.Group();') && src.includes('if(game.rollBall) game.rollBall.visible=rolling;'), 'contour rouge et boule de roulade en course');
/* hall : lumière, sapin, panneau, réverbère, tapis */
assert(src.includes("const _pineMats=[0x1e6268,0x18525b,0x13434d]") && src.includes('function groundGlow(color,w,d,opacity){'), 'hall : palette de sapins et halo au sol');
assert(src.includes('const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,') && src.includes('vec3 low=vec3(0.20,0.32,0.62)'), 'hall : ciel bleu nuit');
assert(src.includes("g.fillStyle='#c3d4f1';") && src.includes('snowTex.repeat.set(22,22);') && src.includes('color:0xdfe9fb,roughness:.88'), 'hall : sol enneigé bleuté');
assert(src.includes('sc.add(new THREE.HemisphereLight(0xb8ceff,0x33467c,0.95));') && src.includes('const moonLight=new THREE.DirectionalLight(0xdfe9ff,1.3);'), 'hall : lumière de nuit plus douce');
assert(src.includes("const tx=5.3, tz=-4.8, S=0.47;") && src.includes('new THREE.InstancedMesh(new THREE.SphereGeometry(0.14,8,6),new THREE.MeshBasicMaterial({}),N)') && src.includes('new THREE.TubeGeometry(helix(2.7,9.3,3.1,0.98,4.5,0,0.08),150,0.2,6)') && src.includes('emissive:0xffab1f,emissiveIntensity:1'), 'hall : grand sapin (boules, ruban rouge, étoile)');
assert(src.includes('const inner=new THREE.Mesh(new THREE.BoxGeometry(3.6,1.86,0.06),new THREE.MeshStandardMaterial({color:0x7d5437,roughness:.85}));'), 'hall : dos du panneau en bois plein');
assert(src.includes('/* réverbère à deux lanternes */') && src.includes('const g=new THREE.Group(); g.position.set(-2.9,0,-2.6); g.scale.setScalar(0.8);'), 'hall : réverbère à deux lanternes');
assert(src.includes('/* tapis vert sous la planche */') && src.includes('const pad=new THREE.Mesh(new THREE.CircleGeometry(1.62,44)'), 'hall : tapis vert sous la planche');
assert(src.includes('const pts=new THREE.Points(g,new THREE.PointsMaterial({color:0xd4def5,size:1.1,map:dotTex,transparent:true,opacity:.26,depthWrite:false}));') && LF.includes('const sm=lobby.smoke;\n  if(sm){'), 'hall : fumée des cheminées animée');
assert(src.includes('const HOUSES=[[-9.4,0,-10.6,0.6,6.2,4.6,3.2,0x8a5a3c,0x2b3a6a]') && src.includes('const roof=new THREE.Mesh(roofGeo,new THREE.MeshLambertMaterial({color:0xf2f7ff})); roof.position.y=h; g.add(roof);'), 'hall : maisons à toit enneigé');
assert(src.includes('addStringLights(-7.2,4.5,0.8, 5.3,5.8,-4.8, 1.3,26);') && src.includes('addFence(-12.6,3.0,-7.4,2.2); addFence(11.2,3.4,16.2,2.4);'), 'hall : guirlandes et barrières');
assert(src.includes('const N=800, pos=new Float32Array(N*3)') && src.includes('lobby.snow={pts,pos,sp,N};'), 'hall : 800 flocons');
assert(src.includes('lobby.board.position.set(0,0.14,0); cg.add(lobby.board);') && src.includes('cg.scale.setScalar(1.12); lobby.charRoot=cg;') && src.includes('const tx=narrow?0.2:0, ty=narrow?1.0:1.42, tz=0'), 'hall : cadrage du personnage');
assert(src.includes('lobby.radius=clamp(lobby.radius-dt*5,5.2,12.5)') && src.includes('if(moved){ lobby.orbit=clamp(lobby.orbit,-0.6,0.6); lobby.userMoved=true; }'), 'caméra libre bornée (ni panneau ni sapin traversés)');

/* interface : design du clip conservé (Nunito, cartes crème, boutons rouges, pastilles blanches) */
assert(html.includes("--pixel:'Nunito',system-ui,-apple-system,'Segoe UI',sans-serif; --body:'Nunito'"), 'interface en Nunito');
assert(html.includes(".load-logo{font-family:'Pixelify Sans',var(--body);"), 'logo de chargement en pixel art conservé');
assert(html.includes('#lobby{background:radial-gradient(120% 95% at 50% 42%,transparent 52%,rgba(3,8,30,.5) 100%)}'), 'vignette du hall');
assert(html.includes('.play{position:absolute;right:20px;bottom:20px;width:min(430px,calc(100vw - 300px));display:flex;flex-direction:column;gap:7px}'), 'panneau de jeu en bas à droite');
assert(html.includes('.playbtn::before,.playbtn::after{content:"✦";'), 'bouton Jouer à deux étoiles');
assert(html.includes('.mode-head{background:linear-gradient(180deg,#fffaf1,#f7e6cf);') && html.includes('.modes button.on{background:linear-gradient(180deg,#c8203a,#93102a);color:#fff;'), 'cartes crème et onglet actif rouge');
assert(html.includes('.menu button{position:relative;display:flex;align-items:center;gap:9px;width:100%;text-align:left;font-family:var(--body);font-weight:800;font-size:19px;'), 'boutons de menu rouges en Nunito');
assert(html.includes('.invite{position:absolute;left:25%;top:45%;') && html.includes('<button class="invite" data-act="invite"') && html.includes('<button class="inviteplus" data-act="invite"'), 'bouton Inviter un ami près du personnage');
assert(html.includes('.icon-btn[data-panel="settings"]{background:linear-gradient(180deg,#c8203a,#93102a);border-color:#ffdcc6;'), 'bouton réglages rouge');
assert(html.includes('.chip.wallet{background:rgba(255,250,242,.95);border:2px solid #fff;') && html.includes('id="top-coins"') && html.includes('id="top-keys"'), 'pastille blanche pièces et clés');
assert(html.includes('<span class="coin">◎</span><b id="top-coins">0</b>') && html.includes('<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="12" r="4"/><path d="M12 12h9M17 12v4M21 12v3"/></svg><b id="top-keys">0</b>'), 'contenu de la pastille pièces et clés');
assert(html.includes('.me{display:flex;align-items:center;gap:8px;border-radius:22px;border:2px solid #f1c6b0;background:linear-gradient(180deg,#a3132c,#7a0b1f);'), 'profil rouge foncé');
assert(html.includes('.explore{position:fixed;left:20px;bottom:104px;') && html.includes('  .explore{position:static;font-size:12px;padding:6px 10px}'), 'carte Explorer à gauche sur ordinateur, dans le flux sur mobile');
assert(html.includes('<div class="mode-head"><h2 id="mode-title">Partie sans fin</h2>') && html.includes('<span id="playlabel">JOUER</span>'), 'panneau de jeu : Partie sans fin et bouton JOUER');
assert(html.includes('aria-label="Multiplicateur de score"') && html.includes('<b>MULTIPLICATEUR</b>'), 'carte multiplicateur en bas à gauche');
assert(src.includes("const rm=$('#rank-medal'); if(rm) rm.textContent='×'+mult;") && src.includes("const rn=$('#rank-name'); if(rn) rn.textContent=p?('Missions '+done+'/3'):'Missions';"), 'carte multiplicateur mise à jour');
/* HUD clair */
assert(html.includes('<div class="pill score"><span class="who" id="hud-name">Nova</span><b id="hud-score">0</b></div>') && html.includes('<div class="pill mult">×<b id="hud-mult">1</b></div>'), 'HUD : pastille score et multiplicateur');
assert(html.includes('.pill{display:inline-flex;align-items:center;gap:8px;border-radius:18px;border:2px solid #fff;background:rgba(250,247,243,.93);'), 'HUD : pastilles blanches arrondies');
assert(html.includes('<div class="pill coins">◎ <b id="hud-coins-n">0</b></div>') && html.includes('<div class="pill keys">'), 'HUD : pièces et clés en haut à droite');
assert(html.includes('class="power-pill" id="hud-power" hidden') && html.includes('class="power-pill hover" id="hud-hover" hidden'), 'HUD : minuteurs de bonus et de planche');
assert(html.includes('<button class="boardbtn" id="boardbtn" data-act="board"') && html.includes('<b id="board-n">0</b>'), 'HUD : bouton Planche avec stock');
assert(html.includes('.gh-keys{position:absolute;left:16px;bottom:14px;') && html.includes('<div class="gh-bar" id="gh-bar">B planche · R recommencer · Échap pause</div>'), 'HUD : aide clavier et barre d’astuces');
assert(html.includes('.endcard{position:absolute;left:50%;top:50%;bottom:auto;transform:translate(-50%,-50%);width:min(430px,92vw);'), 'écran de fin : carte blanche centrée');
assert(html.includes('.ec-info .ec-big{font-weight:900;font-size:46px;') && html.includes('.ec-reward{'), 'écran de fin : score géant et récompense');
assert(!html.includes('vs-overlay') && !html.includes('round-overlay') && !html.includes('hud-race') && !html.includes('hud-foe'), 'écrans 1v1 retirés');
assert(html.includes('.pausemenu{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;'), 'menu pause conservé');
assert(src.includes("B ou double-tap : planche de 30 s<br>R : recommencer · Échap / P : pause<br>Mobile : glisse le doigt"), 'pause : aide planche');

/* ---------- 4. Scénarios chiffrés ---------- */
// Une course de 1 000 m avec 40 pièces, multiplicateur ×3, bonus ×2 temporaire : score attendu.
assert.equal(scoreOf(1000, 40, 3, true, false), Math.floor((1000+400)*3*2));
// Série de missions : 30 séries mènent au multiplicateur ×30, puis chaque série donne une clé (plafond à 29 séries).
let sets=0, m=1, extraKeys=0;
for(let i=0;i<35;i++){
  if(sets>=29){ extraKeys++; }
  else { sets++; m=multFor(sets); }
}
assert.equal(sets, 29); assert.equal(m, 30); assert.equal(extraKeys, 6, '6 séries au-delà de ×30 donnent 6 clés');
// Sauvegardes successives dans une même course : 1+2+4+8 = 15 clés pour quatre sauvetages.
assert.equal([0,1,2,3].reduce((s,n)=>s+continueCost(n),0), 15);
// Dépassement des 6 sauvetages : 1+2+4+8+16+32+64 = 127 clés pour sept sauvetages.
assert.equal([0,1,2,3,4,5,6].reduce((s,n)=>s+continueCost(n),0), 127);
// Progression de vitesse : à 1 000 m la course sans fin dépasse 30 m/s sans atteindre 38 m/s.
assert(curveSpeed(15,38,1000,750)>30 && curveSpeed(15,38,1000,750)<38);
// Coffre : espérance des pièces (hors jackpot) positive et jackpot rare.
{
  const rnd=rng32(7); let sum=0, n=0, total=0;
  for(let i=0;i<40000;i++){ const r=boxRoll(rnd); if(r.kind==='coins'){ total+=r.amount; if(!r.jackpot){ sum+=r.amount; n++; } } }
  assert(n>21000 && n<25000, '≈ 58 % de pièces hors jackpot ('+n+'/40000)');
  assert(sum/n>330 && sum/n<420, 'gain moyen d’un coffre en pièces ('+(sum/n).toFixed(0)+')');
  assert(total/40000>1050 && total/40000<1400, 'jackpot compris, espérance ≈ 1 217 pièces ('+(total/40000).toFixed(0)+')');
}

console.log('OK — page, '+PANEL_IDS.length+' panneaux, '+FNS.length+' fonctions clés et règles vérifiées');
console.log('OK — logique pure : score, multiplicateur, pouvoirs, clés, coffres, missions, défis, 3600 rangées ('+trains+' trains, '+ramps+' rampes, '+safeItems+' obstacles sur voie sûre)');
console.log('OK — scénarios : 35 séries → ×30 + '+extraKeys+' clés, 4 sauvegardes = 15 clés, vitesse à 1 000 m = '+curveSpeed(15,38,1000,750).toFixed(1)+' m/s');

// main.js — MUARA KACA: Secrets Beneath the Current.
// Observe the living currents -> charge a cast -> drift with the ribbon ->
// read the bite -> fight by countering the fish's telegraphed pattern ->
// land it in a splash -> sell and upgrade at the dock -> day's worth at 18:00.
// Deterministic showcase states via ?shot=cover|current|fight|trade&seed=7
// compose real game state and render through the normal pipeline.

import { SPECIES, SPOTS, DEPTHS, speciesById, spotById, pickSpecies, rollWeightKg } from './species-table.js';
import { SURFACE_Y, CURRENTS, currentAt, currentCenterY, driftVelocity, depthToY, paintCurrents, paintCurrentLegend } from './living-current-system.js';
import { castLandingX, castQuality, biteDelaySeconds, strikeWindowSeconds, strikeVerdict,
         nextPattern, newFight, fightStep, patternDuration } from './cast-bite-fight.js';
import { GEAR, BAITS, fishPrice, qualityStars, buyGear, buyBait, sellBasket, dayWorth,
         clockLabel, SECONDS_PER_HOUR, DAY_END } from './market-gear-day.js';
import { paintSkyAndMangroves, paintWater, paintSurface, paintNearMangroves,
         paintBoatAndFisher, paintLine, paintBobber, paintSplash, paintBubbles } from './paint-estuary-world.js';
import { paintFish } from './paint-species-fish.js';
import { paintTopHud, paintCatchLog, paintSpotBar, paintHint, paintBanner, paintPowerMeter,
         paintFightPanel, paintCatchCard, paintShopPanel, paintDayEnd, hudText } from './paint-hud-panels.js';
import { audioInit, audioToggleMute, audioMuted, sfx } from './river-audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let seed = (parseInt(params.get('seed')||'7',10)>>>0) || 7;
function rand(){ seed=(seed*1664525+1013904223)>>>0; return seed/4294967296; }

const s = {
  day:1, hour:7.4, coins:140, gear:{}, bait:'soft',
  spot:'reed', depth:1, mode:'observe', t:0,
  caughtToday:0, kgToday:0, earnedToday:0, basket:[], log:[], bestToday:null,
  power:0, powerDir:1, castAnim:null, bobber:null, baitPos:null, hooked:null,
  fight:null, fightFish:null, landing:null, lastCatch:null, recap:null,
  message:'', messageT:0, shake:0, splashFx:[], nibbleT:0,
};
Object.defineProperty(s,'spotName',{ get(){ return spotById(s.spot).name; } });
Object.defineProperty(s,'basketValue',{ get(){ return s.basket.reduce((a,c)=>a+c.price,0); } });
Object.defineProperty(s,'worthTotal',{ get(){ return s.earnedToday + s.basketValue; } });
window.__muaraKaca = s;

// ambient fish shadows gathering inside the current ribbons
const ambient = [];
function seedAmbient(){
  ambient.length=0;
  const kinds=['cyan','gold','green','cyan','gold','green'];
  const ids=['bluecurrent','sunflare','glassfin','hollowfang','violetfan','ribbondart'];
  for (let i=0;i<6;i++){
    ambient.push({ sp:speciesById(ids[i]), kind:kinds[i],
      x:430+rand()*760, len:84+rand()*62, dir:rand()<0.6?-1:1, speed:14+rand()*26, ph:rand()*6.28 });
  }
}
seedAmbient();

function say(msg, dur=2.6){ s.message=msg; s.messageT=dur; }
function addSplash(x,y,scale=1){ s.splashFx.push({x,y,scale,t:0,seed:Math.floor(rand()*9999)}); }

function saveProgress(){
  try { localStorage.setItem('muara-kaca', JSON.stringify({coins:s.coins,gear:s.gear,day:s.day,bait:s.bait})); } catch {}
}
function loadProgress(){
  if (shot) return;
  try {
    const d=JSON.parse(localStorage.getItem('muara-kaca')||'null');
    if (d){ s.coins=d.coins??s.coins; s.gear=d.gear||{}; s.day=d.day||1; s.bait=d.bait||'soft'; }
  } catch {}
}
loadProgress();

// ---------- flow ----------
function startCharge(){
  if (s.mode!=='observe') return;
  s.mode='charging'; s.power=0; s.powerDir=1;
}
function releaseCast(){
  if (s.mode!=='charging') return;
  const quality=castQuality(s.power);
  const landX=castLandingX(s.power, !!s.gear.currentRod, rand()*2-1);
  s.castAnim={ t:0, dur:0.85, fromX:438, fromY:118, toX:landX, quality };
  s.mode='casting'; sfx.cast();
}
function landCast(){
  const a=s.castAnim;
  s.bobber={ x:a.toX, y:SURFACE_Y };
  s.baitPos={ x:a.toX, y:depthToY(s.depth) };
  const kind=currentAt(s.baitPos.x, s.baitPos.y, s.spot);
  const sp=pickSpecies(s.spot, s.depth, s.hour, s.bait, kind, rand);
  s.hooked={ sp, kg:rollWeightKg(sp,rand), kind };
  s.biteIn=biteDelaySeconds(a.quality, s.bait, rand);
  s.nibbleT=0.8;
  s.mode='waiting';
  addSplash(a.toX, SURFACE_Y, 0.55); sfx.plip();
  say(kind?`Bait drifting in the ${CURRENTS[kind].label.toLowerCase()}…`:'Bait settling… watch the float.',2.2);
}
function openBite(){
  s.mode='bite'; s.biteT=0; sfx.bite();
}
function strike(){
  if (s.mode==='waiting'){
    say('Too soon — the fish spooks and melts into the current.',2.4);
    s.mode='observe'; s.bobber=null; s.hooked=null; return;
  }
  if (s.mode!=='bite') return;
  const verdict=strikeVerdict(s.biteT, !!s.gear.glassFloat);
  if (verdict!=='hooked'){
    say('Too late — it slips the hook.',2.2);
    s.mode='observe'; s.bobber=null; s.hooked=null; return;
  }
  s.fight=newFight(s.hooked.sp, s.hooked.kg);
  s.fight.pattern=nextPattern(s.hooked.sp.fight,'REST',rand);
  s.fight.patternDur=patternDuration(s.fight.pattern,s.fight.strength,rand);
  s.fightFish={ x:Math.max(560,Math.min(1020,s.baitPos.x)), y:s.baitPos.y, angle:0 };
  s.mode='fight'; s.shake=5; sfx.hook(); addSplash(s.bobber.x,SURFACE_Y,0.8);
  say(`Hooked — ${s.hooked.sp.name}! Read its pattern.`,2.4);
}
function landFish(){
  const { sp, kg }=s.hooked;
  const stars=qualityStars(sp,kg);
  const price=fishPrice(sp,kg,stars);
  const c={ name:sp.name, spId:sp.id, kg, price, stars, legendary:!!sp.legendary,
            spotName:s.spotName, time:clockLabel(s.hour) };
  s.lastCatch=c;
  s.caughtToday++; s.kgToday=Math.round((s.kgToday+kg)*10)/10;
  s.basket.push(c); s.log.push(c);
  if (!s.bestToday || price>s.bestToday.price) s.bestToday=c;
  s.landing={ t:0, dur:1.15, fromX:s.fightFish.x, fromY:SURFACE_Y };
  s.mode='landing'; s.shake=7;
  addSplash(s.fightFish.x,SURFACE_Y,1.25); sfx.splash(true);
  saveProgress();
}
function finishLanding(){
  s.mode='catch'; sfx.catchJingle();
  addSplash(560,SURFACE_Y,0.9);
}
function endDay(){
  s.recap=dayWorth(s);
  sellBasket(s);
  s.mode='dayend'; saveProgress();
}
function nextDay(){
  s.day++; s.hour=6.3; s.caughtToday=0; s.kgToday=0; s.earnedToday=0;
  s.log=[]; s.bestToday=null; s.mode='observe'; seedAmbient();
  say(`Day ${s.day} — dawn on the estuary. The currents have shifted.`,3);
}

// ---------- input ----------
const keys=new Set();
let pumpQueued=false;
function pressAction(){
  audioInit();
  if (s.mode==='observe') startCharge();
  else if (s.mode==='waiting' || s.mode==='bite') strike();
  else if (s.mode==='fight') pumpQueued=true;
  else if (s.mode==='catch'){ s.mode='observe'; s.hooked=null; s.bobber=null; }
  else if (s.mode==='dayend') nextDay();
}
function releaseAction(){
  if (s.mode==='charging') releaseCast();
}
addEventListener('keydown',e=>{
  if (e.repeat) { if (e.code==='Space') e.preventDefault(); return; }
  audioInit();
  const k=e.key.toLowerCase();
  keys.add(k);
  if (e.code==='Space'){ e.preventDefault(); pressAction(); }
  else if (k==='m'){ say(audioToggleMute()?'Sound off (M)':'Sound on (M)',1.4); }
  else if (s.mode==='shop'){
    if (k==='b'||k==='escape'||k==='tab'){ e.preventDefault(); s.mode='observe'; }
    else if (k==='s'){ const g=sellBasket(s); if (g){ sfx.coin(); say(`Sold the catch for ${g} coins.`,2.2); saveProgress(); } }
    else if (['1','2','3'].includes(k)){
      const r=buyGear(s,GEAR[Number(k)-1].id);
      if (r.ok){ sfx.buy(); say(`${r.gear.name} fitted — feel the difference.`,2.6); saveProgress(); }
      else say(r.reason==='owned'?'Already fitted.':'Not enough coins yet.',1.8);
    }
    else if (['z','x','c'].includes(k)){
      const r=buyBait(s,BAITS[['z','x','c'].indexOf(k)].id);
      if (r.ok){ sfx.buy(); say(`${r.bait.name} on the hook.`,2); saveProgress(); }
      else say(r.reason==='equipped'?'Already on the hook.':'Not enough coins yet.',1.8);
    }
  }
  else if (k==='b'||k==='tab'){ e.preventDefault(); if (s.mode==='observe'||s.mode==='catch') s.mode='shop'; }
  else if (['1','2','3','4'].includes(k) && (s.mode==='observe'||s.mode==='charging')){
    s.spot=SPOTS[Number(k)-1].id; seedAmbient();
    say(`${s.spotName} — ${spotById(s.spot).desc}.`,2.4);
  }
  else if (k==='q' && s.mode==='observe'){ s.depth=Math.max(0,s.depth-1); say(`Depth: ${DEPTHS[s.depth]}`,1.4); }
  else if (k==='e' && s.mode==='observe'){ s.depth=Math.min(4,s.depth+1); say(`Depth: ${DEPTHS[s.depth]}`,1.4); }
});
addEventListener('keyup',e=>{
  keys.delete(e.key.toLowerCase());
  if (e.code==='Space') releaseAction();
});
function canvasPos(e){
  const r=canvas.getBoundingClientRect();
  return { x:(e.clientX-r.left)*1280/r.width, y:(e.clientY-r.top)*720/r.height };
}
canvas.addEventListener('pointerdown',e=>{
  audioInit();
  const p=canvasPos(e);
  if (s.mode==='shop'){
    if (p.x>898&&p.x<1236&&p.y>202&&p.y<248){ const g=sellBasket(s); if(g){sfx.coin();saveProgress();} return; }
    for (let i=0;i<3;i++){ const y=296+i*76;
      if (p.x>898&&p.x<1236&&p.y>y&&p.y<y+66){ const r=buyGear(s,GEAR[i].id); if(r.ok){sfx.buy();saveProgress();} return; } }
    for (let i=0;i<3;i++){ const y=548+i*34;
      if (p.x>898&&p.x<1236&&p.y>y&&p.y<y+32){ const r=buyBait(s,BAITS[i].id); if(r.ok){sfx.buy();saveProgress();} return; } }
    return;
  }
  if (s.mode==='observe' && p.y>640 && p.y<702 && p.x>428 && p.x<988){
    const i=Math.min(3,Math.floor((p.x-438)/138));
    s.spot=SPOTS[i].id; seedAmbient(); say(`${s.spotName} — ${spotById(s.spot).desc}.`,2.4); return;
  }
  pressAction();
});
addEventListener('pointerup',()=>releaseAction());

// ---------- update ----------
function update(dt){
  s.t+=dt;
  if (s.messageT>0) s.messageT-=dt;
  s.shake=Math.max(0,s.shake-dt*14);
  for (const fx of s.splashFx) fx.t+=dt;
  s.splashFx=s.splashFx.filter(fx=>fx.t<1.4);
  for (const a of ambient){
    a.x+=a.dir*a.speed*dt;
    if (a.x<360){a.dir=1;} if (a.x>1220){a.dir=-1;}
  }
  if (!shot && s.mode!=='dayend'){
    s.hour+=dt/SECONDS_PER_HOUR;
    if (s.hour>=DAY_END && (s.mode==='observe'||s.mode==='shop'||s.mode==='catch')) endDay();
    else if (s.hour>=DAY_END+0.4) endDay();
  }
  switch(s.mode){
    case 'charging':
      s.power+=s.powerDir*dt/1.05;
      if (s.power>=1){s.power=1;s.powerDir=-1;}
      if (s.power<=0){s.power=0;s.powerDir=1;}
      break;
    case 'casting': {
      const a=s.castAnim; a.t+=dt;
      if (a.t>=a.dur) landCast();
      break;
    }
    case 'waiting': {
      const drift=driftVelocity(s.baitPos.x,s.baitPos.y,s.spot,!!s.gear.currentRod);
      s.baitPos.x+=drift.vx*dt; s.baitPos.y+=(depthToY(s.depth)-s.baitPos.y)*dt*1.6+drift.vy*dt*0.4;
      s.bobber.x+=(s.baitPos.x-s.bobber.x)*dt*2.2;
      if (s.baitPos.x>1210){ say('The current carried your bait away. Cast again.',2.4); s.mode='observe'; s.bobber=null; break; }
      s.biteIn-=dt; s.nibbleT-=dt;
      if (s.nibbleT<=0 && s.biteIn>0.7){ s.nibbleT=0.7+rand()*0.9; sfx.nibble(); }
      if (s.biteIn<=0) openBite();
      break;
    }
    case 'bite':
      s.biteT+=dt;
      if (s.biteT>strikeWindowSeconds(!!s.gear.glassFloat)+0.25){
        say('Too late — it slips the hook.',2.2);
        s.mode='observe'; s.bobber=null; s.hooked=null;
      }
      break;
    case 'fight': {
      const f=s.fight;
      const input={
        left:keys.has('a')||keys.has('arrowleft'),
        right:keys.has('d')||keys.has('arrowright'),
        lift:keys.has('w')||keys.has('arrowup'),
        pumpPressed:pumpQueued,
        pumpHeld:keys.has(' '),
        drag:keys.has('shift'),
      };
      pumpQueued=false;
      const events=fightStep(f,input,dt,s.gear);
      if (events.includes('pump')) sfx.pump();
      if (events.includes('pattern-end') && !f.snapped && !f.landed){
        f.pattern=nextPattern(s.hooked.sp.fight,f.pattern,rand);
        f.patternT=0; f.patternDur=patternDuration(f.pattern,f.strength,rand);
      }
      // fish movement reads the pattern
      const ff=s.fightFish, pull=f.progress/100;
      const homeX=980-pull*430;
      if (f.pattern==='LEFT_DASH') ff.x-=150*dt;
      else if (f.pattern==='BOTTOM_PULL') ff.y+=95*dt;
      else if (f.pattern==='CIRCLE'){ ff.x+=Math.sin(s.t*2.6)*130*dt; ff.y+=Math.cos(s.t*2.6)*80*dt; }
      else { ff.y+=(SURFACE_Y+66-ff.y)*dt*0.9; }
      ff.x+=(homeX-ff.x)*dt*0.55;
      ff.y+=(depthToY(s.depth)-ff.y)*dt*(f.pattern==='REST'?0.25:0.5);
      ff.x=Math.max(430,Math.min(1130,ff.x));
      ff.y=Math.max(SURFACE_Y+52,Math.min(656,ff.y));
      if (rand()<dt*2.2) addSplash(ff.x,SURFACE_Y,0.4);
      if (f.snapped){
        sfx.snap(); s.shake=8;
        say('SNAP — the line parts. Give drag (SHIFT) on a dash; never mash.',3.2);
        s.mode='observe'; s.bobber=null; s.hooked=null; s.fight=null;
      } else if (f.landed) landFish();
      break;
    }
    case 'landing': {
      const l=s.landing; l.t+=dt;
      if (l.t>=l.dur) finishLanding();
      break;
    }
  }
}

// ---------- render ----------
function fishLen(kg, sp){ return (sp&&sp.legendary?430:250) + Math.min(190, kg*34); }

function render(){
  const pal=paintSkyAndMangroves(ctx,s.hour,s.t);
  ctx.save();
  if (s.shake>0) ctx.translate((rand()-0.5)*s.shake,(rand()-0.5)*s.shake);
  paintWater(ctx,pal,s.t,spotById(s.spot).tint);
  paintCurrents(ctx,s.spot,s.t, s.mode==='shop'?0.75:1);
  // ambient shadows gathering in the ribbons
  for (const a of ambient){
    const y=currentCenterY(a.kind,a.x,s.spot)+Math.sin(s.t*1.4+a.ph)*12;
    paintFish(ctx,a.sp,a.x,y,a.len,0,{flip:a.dir<0,wag:Math.sin(s.t*3+a.ph)*0.7,alpha:s.mode==='fight'?0.32:0.5});
  }
  paintNearMangroves(ctx,pal,s.t);
  paintSurface(ctx,pal,s.t);

  const inFight=s.mode==='fight';
  const rodBend= inFight? 0.35+s.fight.tension/130 : s.mode==='landing'||s.mode==='catch'||s.mode==='showcase'?0.9: s.mode==='charging'?0.12+s.power*0.3:0.22;
  const rodLift= keys.has('w')&&inFight?0.7:0;
  const rod=paintBoatAndFisher(ctx,s.t,rodBend,rodLift);

  // mode-specific actors
  if (s.mode==='observe'||s.mode==='shop'){
    paintLine(ctx,rod.tipX,rod.tipY,512,SURFACE_Y+4,0.12,s.t);
    paintBobber(ctx,512,SURFACE_Y,s.t,false);
  }
  if (s.mode==='charging'){
    const landX=castLandingX(s.power,!!s.gear.currentRod,0);
    ctx.save(); ctx.strokeStyle='rgba(255,233,176,0.75)'; ctx.lineWidth=2.4; ctx.setLineDash([2,9]); ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(rod.tipX,rod.tipY);
    ctx.quadraticCurveTo((rod.tipX+landX)/2,Math.min(rod.tipY,SURFACE_Y)-150-s.power*70,landX,SURFACE_Y);
    ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle='#ffe9b0'; ctx.lineWidth=2.6;
    ctx.beginPath(); ctx.ellipse(landX,SURFACE_Y+3,30,8,0,0,6.283); ctx.stroke(); ctx.restore();
    paintLine(ctx,rod.tipX,rod.tipY,rod.tipX+26,rod.tipY+58,0.08,s.t);
  }
  if (s.mode==='casting'){
    const a=s.castAnim, u=Math.min(1,a.t/a.dur);
    const x=a.fromX+(a.toX-a.fromX)*u;
    const y=a.fromY+(SURFACE_Y-a.fromY)*u - Math.sin(u*Math.PI)*(150+s.power*80);
    paintLine(ctx,rod.tipX,rod.tipY,x,y,0.3,s.t);
    ctx.fillStyle='#e83a2a'; ctx.beginPath(); ctx.arc(x,y,8,0,6.283); ctx.fill();
    ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(x-2.5,y-3,2.4,0,6.283); ctx.fill();
  }
  if ((s.mode==='waiting'||s.mode==='bite') && s.bobber){
    // approaching fish shadow under the bait
    const approach=s.mode==='bite'?1:Math.max(0,1-s.biteIn/4);
    const fx=s.baitPos.x+ (1-approach)*190, fy=s.baitPos.y+Math.sin(s.t*3)*8;
    paintFish(ctx,s.hooked.sp,fx,fy,fishLen(s.hooked.kg,s.hooked.sp)*0.92,0,
      {flip:true,wag:Math.sin(s.t*5)*0.8,silhouette:approach<0.55,alpha:0.55+approach*0.45});
    paintBubbles(ctx,s.baitPos.x,s.baitPos.y,s.t,s.mode==='bite'?14:8,40);
    paintLine(ctx,rod.tipX,rod.tipY,s.bobber.x,SURFACE_Y-14,s.mode==='bite'?0.75:0.32,s.t);
    ctx.save(); ctx.strokeStyle='rgba(255,252,240,0.55)'; ctx.lineWidth=1.6;
    ctx.beginPath(); ctx.moveTo(s.bobber.x,SURFACE_Y); ctx.quadraticCurveTo(s.baitPos.x+8,(SURFACE_Y+s.baitPos.y)/2,s.baitPos.x,s.baitPos.y); ctx.stroke();
    ctx.fillStyle='#ffd23a'; ctx.beginPath(); ctx.arc(s.baitPos.x,s.baitPos.y,4.5,0,6.283); ctx.fill(); ctx.restore();
    paintBobber(ctx,s.bobber.x,SURFACE_Y,s.t,s.mode==='bite');
    if (s.mode==='bite'){
      const remain=1-s.biteT/strikeWindowSeconds(!!s.gear.glassFloat);
      ctx.save();
      ctx.strokeStyle=remain>0.35?'#8affc9':'#ff5a4a'; ctx.lineWidth=5;
      ctx.beginPath(); ctx.arc(s.bobber.x,SURFACE_Y-58,26,-Math.PI/2,-Math.PI/2+Math.max(0,remain)*6.283); ctx.stroke();
      hudText(ctx,'!',s.bobber.x,SURFACE_Y-40,44,900,'#ffd23a','center');
      ctx.restore();
    }
  }
  if (inFight && s.fightFish){
    const ff=s.fightFish;
    const ang=fightAngle();
    const mouth=paintFish(ctx,s.hooked.sp,ff.x,ff.y,fishLen(s.hooked.kg,s.hooked.sp),ang,
      {flip:true,wag:Math.sin(s.t*7)*0.9,glow:s.hooked.sp.legendary});
    paintLine(ctx,rod.tipX,rod.tipY,mouth.mouthX,mouth.mouthY,s.fight.tension/100,s.t);
    paintBubbles(ctx,ff.x,ff.y-30,s.t,10,90);
  }
  if (s.mode==='landing' && s.landing){
    const l=s.landing, u=Math.min(1,l.t/l.dur);
    const x=l.fromX+(600-l.fromX)*u;
    const y=SURFACE_Y- Math.sin(u*Math.PI)*215 + u*30;
    const mouth=paintFish(ctx,s.hooked.sp,x,y,fishLen(s.hooked.kg,s.hooked.sp),
      0.75-u*1.15,{flip:true,wag:Math.sin(s.t*10)*1,glow:true});
    paintLine(ctx,rod.tipX,rod.tipY,mouth.mouthX,mouth.mouthY,0.85,s.t);
    paintSplash(ctx,l.fromX,SURFACE_Y,1.3,s.t,31);
    if (u>0.55) paintSplash(ctx,x,SURFACE_Y,0.8,s.t,47);
  }
  if (s.mode==='catch' && s.lastCatch){
    const sp=speciesById(s.lastCatch.spId);
    const y=SURFACE_Y-118+Math.sin(s.t*2.2)*9;
    const mouth=paintFish(ctx,sp,640,y,fishLen(s.lastCatch.kg,sp),0.34,
      {flip:true,wag:Math.sin(s.t*6)*0.8,glow:true});
    paintLine(ctx,rod.tipX,rod.tipY,mouth.mouthX,mouth.mouthY,0.8,s.t);
    paintSplash(ctx,700,SURFACE_Y,1.05,s.t,53);
  }
  if (s.showcase) s.showcase(rod);
  for (const fx of s.splashFx) paintSplash(ctx,fx.x,fx.y,fx.scale*(0.7+fx.t*0.5),s.t,fx.seed);
  ctx.restore();

  // HUD
  paintTopHud(ctx,s);
  paintCatchLog(ctx,s);
  if (s.mode==='observe') paintSpotBar(ctx,s);
  if (s.mode==='charging') paintPowerMeter(ctx,s.power);
  if (inFight) paintFightPanel(ctx,s.fight);
  if (s.mode==='catch' && s.lastCatch) paintCatchCard(ctx,s.lastCatch,872,300);
  if (s.mode==='shop'){
    if (s.lastCatch) paintCatchCard(ctx,s.lastCatch,438,356);
    paintShopPanel(ctx,s);
  }
  if (s.mode==='dayend' && s.recap){
    paintDayEnd(ctx,{...s.recap,day:s.day,caughtToday:s.recap.caught,kgToday:s.recap.kg,
      earnedToday:s.recap.earned,basketValue:s.recap.basketValue,worthTotal:s.recap.total,bestToday:s.recap.best});
  }
  if (s.banner) paintBanner(ctx,s.banner[0],s.banner[1],s.banner[2]||150);
  if (s.legend) paintCurrentLegend(ctx,478,190);
  if (s.messageT>0 && s.message) paintHint(ctx,s.message);
  else if (!shot){
    const hints={
      observe:'Hold SPACE / click to charge the cast · 1-4 spot · Q/E depth · B dock market · M sound',
      waiting:'Watch the float — strike with SPACE when the “!” flashes',
      bite:'STRIKE! SPACE!',
      fight:'Counter the pattern: A/D steer · W lift · SPACE pump on REST · SHIFT give drag',
      catch:'SPACE — cast again · B — sell & upgrade at the dock',
      shop:'S sell · 1-3 gear · Z/X/C bait · B back to the water',
    };
    if (hints[s.mode]) paintHint(ctx,hints[s.mode]);
  }
  if (audioMuted()) hudText(ctx,'MUTED',1242,700,13,800,'#ffb09a','right');
}
function fightAngle(){
  if (!s.fight) return 0;
  return { LEFT_DASH:0.22, BOTTOM_PULL:0.62, CIRCLE:Math.sin(s.t*2.6)*0.4, REST:0.12 }[s.fight.pattern]||0;
}

// ---------- deterministic showcase states (real state, normal render) ----------
function showcaseLog(){
  const mk=(spId,kg,price,stars)=>{ const sp=speciesById(spId);
    return { name:sp.name, spId, kg, price, stars, legendary:!!sp.legendary, spotName:'Golden Bend', time:'17:12' }; };
  s.log=[mk('bluecurrent',1.8,205,3), mk('violetfan',1.4,238,4), mk('sunflare',3.4,420,4)];
  s.basket=[s.log[2]]; s.earnedToday=405; s.caughtToday=14; s.kgToday=18.6;
  s.coins=825; s.bestToday=s.log[2]; s.lastCatch=s.log[2];
}
function setupShot(){
  s.t=12.7;
  if (shot==='cover'){
    s.day=3; s.hour=17.35; s.spot='golden'; s.depth=2; s.mode='showcase';
    showcaseLog(); seedAmbient();
    s.showcase=(rod)=>{
      const sp=speciesById('sunflare');
      paintSplash(ctx,1036,SURFACE_Y,1.65,s.t,97);
      const mouth=paintFish(ctx,sp,852,252,478,0.44,{flip:true,wag:0.55,glow:true});
      paintLine(ctx,rod.tipX,rod.tipY,mouth.mouthX,mouth.mouthY,0.88,s.t);
      paintSplash(ctx,1064,SURFACE_Y,0.8,s.t,61);
    };
  } else if (shot==='current'){
    s.day=3; s.hour=8.3; s.spot='junction'; s.depth=2; s.mode='charging'; s.power=0.62;
    showcaseLog(); s.caughtToday=6; s.kgToday=7.9; s.earnedToday=310; s.basket=[]; s.coins=460;
    const mkLog=(spId,kg,price,stars)=>{ const sp=speciesById(spId);
      return { name:sp.name, spId, kg, price, stars, legendary:false, spotName:'Current Junction', time:'08:02' }; };
    s.log=[mkLog('glassfin',0.6,48,3), mkLog('emberfin',1.1,112,3), mkLog('bluecurrent',1.3,150,4)];
    s.bestToday=s.log[2]; s.lastCatch=s.log[2];
    s.banner=['READ THE CURRENT','cyan = fast predators · gold = rich swirl · green = calm feeders',120];
    seedAmbient();
  } else if (shot==='fight'){
    s.day=3; s.hour=16.45; s.spot='junction'; s.depth=3; s.mode='fight';
    showcaseLog(); s.caughtToday=9; s.kgToday=11.4;
    s.hooked={ sp:speciesById('hollowfang'), kg:4.6 };
    s.fight=newFight(s.hooked.sp,4.6);
    s.fight.pattern='LEFT_DASH'; s.fight.tension=64; s.fight.stamina=32; s.fight.progress=58;
    s.fightFish={ x:688, y:478, angle:0 };
    seedAmbient();
  } else if (shot==='trade'){
    s.day=3; s.hour=17.5; s.spot='golden'; s.depth=2; s.mode='shop';
    showcaseLog(); seedAmbient();
    s.showcase=(rod)=>{
      const sp=speciesById('sunflare');
      paintSplash(ctx,596,SURFACE_Y,1.0,s.t,71);
      const mouth=paintFish(ctx,sp,512,202,318,0.42,{flip:true,wag:0.5,glow:true});
      paintLine(ctx,rod.tipX,rod.tipY,mouth.mouthX,mouth.mouthY,0.8,s.t);
    };
  }
}
if (shot) setupShot();

let last=performance.now();
function frame(now){
  const dt=Math.min(0.05,(now-last)/1000); last=now;
  if (!shot) update(dt);
  else { s.t=12.7; }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

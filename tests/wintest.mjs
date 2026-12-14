// wintest.mjs — pure-logic proof for Muara Kaca: species/spot/depth/hour bite
// tables, living-current drift, cast + bite timing, reader-vs-masher fight
// simulation, prices/stars/gear/day-worth economy. Run: node tests/wintest.mjs
import { SPECIES, SPOTS, DEPTHS, speciesById, biteWeight, pickSpecies, rollWeightKg } from '../game/src/species-table.js';
import { CURRENTS, currentAt, currentCenterY, driftVelocity, depthToY } from '../game/src/living-current-system.js';
import { PATTERNS, castLandingX, castQuality, biteDelaySeconds, strikeWindowSeconds, strikeVerdict,
         nextPattern, newFight, fightStep, patternDuration, tensionBand } from '../game/src/cast-bite-fight.js';
import { GEAR, BAITS, fishPrice, qualityStars, buyGear, buyBait, sellBasket, dayWorth,
         clockLabel, dayPhase } from '../game/src/market-gear-day.js';

let checks=0, failures=0;
function ok(cond, label){ checks++; if (!cond){ failures++; console.log('FAIL', label); } }
function rng(seed){ let s=seed>>>0; return ()=>{ s=(s*1664525+1013904223)>>>0; return s/4294967296; }; }

// --- species table integrity ---
ok(SPECIES.length===11, 'eleven species');
ok(SPECIES.filter(s=>s.legendary).length===1, 'one legendary');
ok(new Set(SPECIES.map(s=>s.id)).size===11, 'unique species ids');
ok(new Set(SPECIES.map(s=>s.tail)).size>=5, 'varied tail silhouettes');
ok(new Set(SPECIES.map(s=>s.pattern)).size>=7, 'varied patterns');
for (const sp of SPECIES){
  ok(sp.kg[0]<sp.kg[1] && sp.value[0]<sp.value[1], sp.id+' ranges');
  ok(sp.depth>=0&&sp.depth<=4&&sp.hour[0]<sp.hour[1], sp.id+' depth/hour');
  ok(SPOTS.some(s=>s.id===sp.spot), sp.id+' home spot exists');
  ok(PATTERNS.every(p=>(sp.fight[p]||0)>=0) && PATTERNS.some(p=>sp.fight[p]>0), sp.id+' fight weights');
  ok(sp.colors.length===3, sp.id+' palette');
}
ok(SPOTS.length===4 && DEPTHS.length===5, 'four spots, five depths');

// --- bite tables: right place/time/depth beats wrong, for every species ---
for (const sp of SPECIES){
  const home=biteWeight(sp,sp.spot,sp.depth,(sp.hour[0]+sp.hour[1])/2,'soft',null);
  const away=biteWeight(sp,sp.spot==='reed'?'mud':'reed',(sp.depth+2)%5,6,'soft',null);
  ok(home>away*2, sp.id+' bites at home water');
}
{
  const aurel=speciesById('aurel');
  ok(biteWeight(aurel,'reed',2,12,'glow','gold')<0.01, 'Aurel hidden outside golden dusk');
  ok(biteWeight(aurel,'golden',2,17.5,'glow','gold')>3, 'Aurel possible at Golden Bend dusk');
  const blue=speciesById('bluecurrent');
  ok(biteWeight(blue,'junction',2,14,'spinner','cyan')>biteWeight(blue,'junction',2,14,'soft','green'),
     'spinner+cyan favours predators');
  const night=speciesById('nightwhisker');
  ok(biteWeight(night,'junction',3,17,'glow',null)>biteWeight(night,'junction',3,17,'soft',null),
     'glow bait favours deep fish');
  // pickSpecies distribution sanity over seeded draws
  const r=rng(99), tally={};
  for (let i=0;i<4000;i++){ const sp=pickSpecies('golden',2,17.3,'glow','gold',r); tally[sp.id]=(tally[sp.id]||0)+1; }
  ok((tally.sunflare||0)>400, 'Sunflare common at Golden Bend dusk: '+tally.sunflare);
  ok((tally.aurel||0)>0 && (tally.aurel||0)<700, 'Aurel rare but reachable: '+tally.aurel);
  const r2=rng(7); let reedSmall=0;
  for (let i=0;i<2000;i++){ const sp=pickSpecies('reed',1,8,'soft','green',r2); if (sp.strength<0.9) reedSmall++; }
  ok(reedSmall>900, 'Reed Bank morning favours small fish: '+reedSmall);
  for (const sp of SPECIES){
    const r3=rng(5);
    for (let i=0;i<40;i++){ const kg=rollWeightKg(sp,r3);
      ok(kg>=sp.kg[0]-0.05&&kg<=sp.kg[1]+0.05, sp.id+' rolled kg in range'); }
  }
}

// --- living currents: drift follows the ribbons ---
for (const spot of SPOTS){
  for (const kind of ['cyan','gold','green']){
    const y=currentCenterY(kind,800,spot.id);
    ok(currentAt(800,y,spot.id)===kind, `${spot.id} ${kind} ribbon found`);
    const d=driftVelocity(800,y,spot.id,true);
    ok(d.kind===kind && d.vx===CURRENTS[kind].speed, `${kind} drift speed with Current Rod`);
    const d2=driftVelocity(800,y,spot.id,false);
    ok(d2.vx<d.vx, `${kind} drift weaker without Current Rod`);
  }
}
ok(CURRENTS.cyan.speed>CURRENTS.gold.speed && CURRENTS.gold.speed>CURRENTS.green.speed,'cyan fastest, green calmest');
ok(depthToY(0)<depthToY(2)&&depthToY(2)<depthToY(4),'depth maps downward');
{
  // bait in cyan ribbon travels far; bait in calm green barely moves
  let x1=600,x2=600;
  for (let i=0;i<100;i++){ x1+=driftVelocity(x1,currentCenterY('cyan',x1,'junction'),'junction',true).vx*0.05;
                          x2+=driftVelocity(x2,currentCenterY('green',x2,'reed'),'reed',true).vx*0.05; }
  ok(x1-x2>150,'cyan drift carries bait much further than green');
}

// --- cast + bite timing ---
ok(castLandingX(0,false)<castLandingX(0.6,false)&&castLandingX(0.6,false)<castLandingX(1,false),'power = distance');
ok(castLandingX(1,true)>castLandingX(1,false),'Current Rod casts further');
for (let p=0;p<=1.001;p+=0.05){
  const x=castLandingX(p,true,0); ok(x>=430&&x<=1230,'landing on screen p='+p.toFixed(2));
}
ok(castQuality(0.6)==='soft'&&castQuality(0.95)==='long'&&castQuality(0.2)==='short','cast quality zones');
{
  const r=rng(3);
  for (let i=0;i<200;i++){
    ok(biteDelaySeconds('soft','soft',r)<biteDelaySeconds('long','glow',r)+1.6,'soft cast bites sooner-ish');
  }
}
ok(strikeWindowSeconds(true)>strikeWindowSeconds(false),'Glass Float widens bite window');
ok(strikeVerdict(-0.1,false)==='early'&&strikeVerdict(0.3,false)==='hooked'&&strikeVerdict(2,false)==='late','strike verdicts');
ok(strikeVerdict(1.0,true)==='hooked'&&strikeVerdict(1.0,false)==='late','Glass Float saves a late strike');

// --- fight: reading beats mashing ---
function simulateFight(sp, kg, strategy, gear={}, seedN=11){
  const r=rng(seedN);
  const f=newFight(sp,kg);
  f.pattern=nextPattern(sp.fight,'REST',r);
  f.patternDur=patternDuration(f.pattern,f.strength,r);
  let circleFlip=0;
  for (let tick=0; tick<60*90; tick++){
    const dt=1/60;
    let input={left:false,right:false,lift:false,pumpPressed:false,pumpHeld:false,drag:false};
    if (strategy==='reader'){
      if (f.pattern==='LEFT_DASH') input.right=true;
      if (f.pattern==='BOTTOM_PULL') input.lift=true;
      if (f.pattern==='CIRCLE'){ circleFlip^=1; input.left=!!circleFlip; input.right=!circleFlip; }
      if (f.pattern==='REST' && f.patternT<0.05) input.pumpPressed=true;
      if (f.tension>82) input.drag=true;
    } else if (strategy==='masher'){
      input.pumpHeld=true; input.pumpPressed=(tick%9===0);
    } else if (strategy==='idle'){ /* do nothing */ }
    const ev=fightStep(f,input,dt,gear);
    if (ev.includes('pattern-end')&&!f.snapped&&!f.landed){
      f.pattern=nextPattern(sp.fight,f.pattern,r); f.patternT=0;
      f.patternDur=patternDuration(f.pattern,f.strength,r);
    }
    if (f.snapped||f.landed) break;
  }
  return f;
}
for (const sp of SPECIES){
  const mid=(sp.kg[0]+sp.kg[1])/2;
  const reader=simulateFight(sp,mid,'reader');
  ok(reader.landed&&!reader.snapped, 'reader lands '+sp.id);
  const masher=simulateFight(sp,mid,'masher');
  ok(!masher.landed, 'masher fails '+sp.id+' (snapped='+masher.snapped+')');
}
{
  const sun=speciesById('sunflare');
  ok(simulateFight(sun,5.6,'masher').snapped,'mashing a big Sunflare snaps the line');
  ok(simulateFight(sun,5.6,'reader').landed,'reading lands a big Sunflare');
  const aurel=speciesById('aurel');
  ok(simulateFight(aurel,9,'reader',{balancedReel:true}).landed,'reader+reel lands Aurel');
  ok(simulateFight(aurel,9,'masher').snapped,'masher snaps on Aurel');
  // Balanced Reel measurably slows tension climb in a dash
  const mk=gear=>{ const f=newFight(sun,4); f.pattern='LEFT_DASH'; f.patternDur=99;
    for (let i=0;i<60;i++) fightStep(f,{pumpHeld:false},1/60,gear); return f.tension; };
  ok(mk({balancedReel:true})<mk({})-6,'Balanced Reel slows tension climb');
  // drag saves a critical line
  const f=newFight(sun,4); f.pattern='LEFT_DASH'; f.patternDur=99; f.tension=92;
  for (let i=0;i<90;i++) fightStep(f,{drag:true},1/60,{});
  ok(!f.snapped&&f.tension<92,'giving drag saves the line');
  // pump only pays on REST
  const rest=newFight(sun,3); rest.pattern='REST'; rest.patternDur=99;
  const before=rest.stamina;
  fightStep(rest,{pumpPressed:true},1/60,{});
  ok(rest.stamina<before-8,'pump on REST drains stamina');
  ok(tensionBand(30)==='safe'&&tensionBand(60)==='watch'&&tensionBand(80)==='critical'&&tensionBand(95)==='snap-zone','tension bands');
  const r=rng(21); let last='REST', restTwice=0;
  for (let i=0;i<500;i++){ const p=nextPattern(sun.fight,last,r); if(p==='REST'&&last==='REST')restTwice++; last=p; }
  ok(restTwice===0,'never REST twice in a row');
}

// --- economy: prices, stars, gear, baits, day worth ---
for (const sp of SPECIES){
  const lo=fishPrice(sp,sp.kg[0],3), hi=fishPrice(sp,sp.kg[1],5);
  ok(hi>lo, sp.id+' bigger fish pays more');
  ok(fishPrice(sp,(sp.kg[0]+sp.kg[1])/2,5)>fishPrice(sp,(sp.kg[0]+sp.kg[1])/2,1), sp.id+' stars pay');
  ok(qualityStars(sp,sp.kg[1])>=4, sp.id+' max weight is high quality');
}
ok(fishPrice(speciesById('aurel'),9,5)>1500,'Aurel is a fortune');
ok(GEAR.length===3&&BAITS.length===3,'three upgrades, three baits');
{
  const st={coins:1000,gear:{},bait:'soft',basket:[{price:120},{price:80}],
            caughtToday:2,kgToday:3.4,earnedToday:50,bestToday:{name:'Sunflare Carp',kg:3.4,price:420}};
  ok(buyGear(st,'currentRod').ok&&st.coins===750,'buy Current Rod');
  ok(!buyGear(st,'currentRod').ok,'cannot buy twice');
  ok(buyGear(st,'glassFloat').ok&&st.coins===570,'buy Glass Float');
  ok(!buyGear(st,'balancedReel').ok||st.coins===170,'reel affordability respected');
  const poor={coins:10,gear:{},bait:'soft'};
  ok(!buyGear(poor,'currentRod').ok&&poor.coins===10,'poor cannot buy gear');
  ok(buyBait(st,'glow').ok&&st.bait==='glow','buy Glow Bait');
  ok(!buyBait(st,'glow').ok,'cannot re-buy equipped bait');
  const worth=dayWorth(st);
  ok(worth.basketValue===200&&worth.total===250&&worth.caught===2,'day worth sums basket+earned');
  const gained=sellBasket(st);
  ok(gained===200&&st.basket.length===0&&st.earnedToday===250,'sell basket banks coins');
  ok(dayWorth(st).total===250,'worth stable after selling');
}
ok(clockLabel(6)==='06:00'&&clockLabel(17.5)==='17:30'&&clockLabel(18)==='18:00','clock labels');
ok(dayPhase(7)==='morning'&&dayPhase(12)==='midday'&&dayPhase(15.5)==='afternoon'&&dayPhase(17.4)==='dusk','day phases');

console.log(`wintest: ${checks} checks, ${failures} failures`);
process.exit(failures?1:0);

// living-current-system.js — THE identity of Muara Kaca: three visible rivers
// inside the river. Cyan = fast predator water, green = calm feeding water,
// gold = a swirling food eddy where the rich and legendary fish gather.
// The ribbons are painted flowing, they drift the bait, and fish gather in them.
// Pure drift math is exported for Node tests; painting takes a canvas ctx.

export const SURFACE_Y = 262;

export const CURRENTS = {
  cyan:  { kind:'cyan',  label:'FAST CURRENT',  speed: 86, color:'rgba(64,224,255,',  core:'#aef4ff', depthBand:[300,392] },
  green: { kind:'green', label:'CALM WATER',    speed: 26, color:'rgba(74,230,160,',  core:'#c2ffd9', depthBand:[486,578] },
  gold:  { kind:'gold',  label:'GOLDEN SWIRL',  speed: 44, color:'rgba(255,196,64,',  core:'#ffeeb0', depthBand:[398,486] },
};

// Ribbon centre-line y for a current at x (gentle sine meander, spot shifts phase).
export function currentCenterY(kind, x, spotId){
  const phase = spotId==='junction' ? 1.7 : spotId==='golden' ? 3.4 : spotId==='mud' ? 5.1 : 0;
  if (kind==='cyan')  return 346 + Math.sin(x*0.0042 + phase)*26;
  if (kind==='gold')  return 442 + Math.sin(x*0.0034 + phase + 2.1)*30;
  return 532 + Math.sin(x*0.003 + phase + 4.2)*24;
}

// Which current is a point swimming in? Returns kind or null.
export function currentAt(x, y, spotId){
  let best=null, bestD=1e9;
  for (const kind of ['cyan','gold','green']){
    const d = Math.abs(y - currentCenterY(kind, x, spotId));
    if (d < bestD){ bestD=d; best=kind; }
  }
  return bestD < 52 ? best : null;
}

// Drift velocity (px/s) the water gives a bait/float at a point.
// Current Rod lets the bait ride the ribbon instead of fighting it.
export function driftVelocity(x, y, spotId, hasCurrentRod){
  const kind = currentAt(x, y, spotId);
  if (!kind) return { vx: 7, vy: 0, kind: null };
  const c = CURRENTS[kind];
  const ride = hasCurrentRod ? 1 : 0.45;
  const pullToCentre = (currentCenterY(kind, x, spotId) - y) * 0.35 * ride;
  return { vx: c.speed * ride, vy: pullToCentre, kind };
}

// Depth index (0 surface .. 4 bottom) -> bait resting y.
export function depthToY(depth){ return [282, 356, 446, 548, 648][Math.max(0, Math.min(4, depth))]; }

// ---- painting -------------------------------------------------------------
function ribbonPath(ctx, kind, spotId, t, widthScale){
  const half = 38*widthScale;
  ctx.beginPath();
  for (let x=235; x<=1280; x+=32){
    const y = currentCenterY(kind, x, spotId) - half + Math.sin(x*0.01 + t*0.7)*4;
    x===300 ? ctx.moveTo(x,y) : ctx.lineTo(x,y);
  }
  for (let x=1280; x>=235; x-=32){
    const y = currentCenterY(kind, x, spotId) + half + Math.cos(x*0.009 + t*0.6)*4;
    ctx.lineTo(x,y);
  }
  ctx.closePath();
}

export function paintCurrents(ctx, spotId, t, alpha=1){
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const kind of ['green','cyan','gold']){
    const c = CURRENTS[kind];
    // feathered glow body: nested ribbons, no hard slab edges
    for (const [ws,aa] of [[1.55,0.07],[1.2,0.10],[0.85,0.14],[0.52,0.18]]){
      ribbonPath(ctx, kind, spotId, t, ws);
      const g = ctx.createLinearGradient(235,0,1280,0);
      g.addColorStop(0, c.color+'0)');
      g.addColorStop(0.3, c.color+(aa*alpha)+')');
      g.addColorStop(0.8, c.color+(aa*1.25*alpha)+')');
      g.addColorStop(1, c.color+(aa*0.8*alpha)+')');
      ctx.fillStyle = g; ctx.fill();
    }
    // flowing dash-streaks: the water visibly moves, faster in cyan
    ctx.lineCap = 'round';
    for (let i=0;i<26;i++){
      const speed = c.speed;
      const span = 980;
      let x = 320 + ((i*173 + t*speed) % span);
      const lane = ((i*37)%5 - 2) * 13;
      const y = currentCenterY(kind, x, spotId) + lane + Math.sin(x*0.02 + i)*3;
      const len = 26 + (i%4)*14 + speed*0.25;
      ctx.strokeStyle = c.color+((0.85 - Math.abs(lane)*0.014)*alpha)+')';
      ctx.lineWidth = 3.6 - Math.abs(lane)*0.04;
      ctx.beginPath(); ctx.moveTo(x-len, y); ctx.quadraticCurveTo(x-len/2, y-3, x, y); ctx.stroke();
    }
    // drifting motes of food/plankton riding the ribbon
    for (let i=0;i<22;i++){
      const span=980;
      const x = 320 + ((i*211 + t*c.speed*1.15) % span);
      const y = currentCenterY(kind, x, spotId) + Math.sin(i*2.7 + t*1.3)*30;
      ctx.fillStyle = c.color+(0.85*alpha)+')';
      ctx.beginPath(); ctx.arc(x, y, 1.6+(i%3), 0, 6.283); ctx.fill();
    }
  }
  // golden eddy spiral at the bend (right side) — the legendary tell
  const ex=1015, ey=currentCenterY('gold',1015,spotId);
  ctx.strokeStyle = 'rgba(255,214,110,'+(0.5*alpha)+')';
  for (let arm=0; arm<3; arm++){
    ctx.lineWidth = 3-arm*0.7;
    ctx.beginPath();
    for (let a=0; a<4.6; a+=0.18){
      const r = 8 + a*15;
      const ang = a + arm*2.09 + t*0.55;
      const x = ex + Math.cos(ang)*r*1.5, y = ey + Math.sin(ang)*r*0.52;
      a===0 ? ctx.moveTo(x,y) : ctx.lineTo(x,y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

// Small legend chips naming the three currents (used in observe/current shot).
export function paintCurrentLegend(ctx, x, y){
  const rows = [['cyan','FAST — predators'],['gold','GOLD SWIRL — rich fish'],['green','CALM — small & soft bait']];
  ctx.save();
  ctx.fillStyle='rgba(6,32,42,0.62)';
  ctx.beginPath(); ctx.roundRect(x-14,y-14,300,86,14); ctx.fill();
  ctx.strokeStyle='rgba(255,214,140,0.4)'; ctx.lineWidth=1.3; ctx.stroke();
  ctx.font = '700 13px system-ui, sans-serif';
  rows.forEach(([kind,label],i)=>{
    const c = CURRENTS[kind];
    ctx.fillStyle = c.color+'0.9)';
    ctx.beginPath(); ctx.roundRect(x, y+i*24, 30, 9, 5); ctx.fill();
    ctx.fillStyle = 'rgba(240,255,250,0.92)';
    ctx.fillText(label, x+40, y+i*24+9);
  });
  ctx.restore();
}

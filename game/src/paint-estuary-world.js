// paint-estuary-world.js — the painterly estuary: layered sky, sun, fogged
// mangrove silhouettes in three depths, god rays through the water, plankton,
// roots and rocks below, the wooden boat and fisher, bent rod, taut line,
// splash crowns. Everything procedural canvas, no image assets.

import { SURFACE_Y } from './living-current-system.js';

function rng(seed){ let s=seed>>>0; return ()=>{ s=(s*1664525+1013904223)>>>0; return s/4294967296; }; }
function lerp(a,b,t){ return a+(b-a)*t; }
function hexRgb(h){ if (h[0]!=='#') return h.match(/\d+/g).slice(0,3).map(Number);
  return [parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]; }
function mix(h1,h2,t){ const a=hexRgb(h1),b=hexRgb(h2);
  return `rgb(${a.map((v,i)=>Math.round(lerp(v,b[i],t))).join(',')})`; }

// sky/water palettes across the day: dawn peach -> turquoise noon -> violet -> dusk gold-teal
const PALETTES = [
  { h:6,  skyTop:'#7a6ab8', skyMid:'#e8909a', skyLow:'#ffd9a0', sun:'#fff0c0', waterTop:'#2e8a96', waterMid:'#14606e', waterDeep:'#08303e', mangFar:'#8a7a9e', mangMid:'#4a5e6e', mangNear:'#1e3a34' },
  { h:9,  skyTop:'#4aa8d8', skyMid:'#9adcf0', skyLow:'#e8f8e0', sun:'#fffbe8', waterTop:'#2eb8b0', waterMid:'#12808a', waterDeep:'#0a4452', mangFar:'#7ab8a8', mangMid:'#3e7a66', mangNear:'#1c4636' },
  { h:13, skyTop:'#2e96d8', skyMid:'#8ad4f2', skyLow:'#d8f4e8', sun:'#ffffff', waterTop:'#22b4ac', waterMid:'#0e7c8c', waterDeep:'#083e50', mangFar:'#6ab09c', mangMid:'#35705c', mangNear:'#18402f' },
  { h:16, skyTop:'#b8a8c8', skyMid:'#f2c49a', skyLow:'#ffe3ae', sun:'#fff0c0', waterTop:'#3aa89e', waterMid:'#17707c', waterDeep:'#0a3d4a', mangFar:'#9aa87e', mangMid:'#55784e', mangNear:'#24402c' },
  { h:18, skyTop:'#8a7ab0', skyMid:'#e8a878', skyLow:'#ffd98e', sun:'#ffdf8e', waterTop:'#2e9690', waterMid:'#12606e', waterDeep:'#07333f', mangFar:'#8a966e', mangMid:'#49683f', mangNear:'#1d3626' },
];
export function paletteAt(hour){
  const p = PALETTES;
  if (hour<=p[0].h) return p[0];
  for (let i=1;i<p.length;i++){
    if (hour<=p[i].h){
      const t=(hour-p[i-1].h)/(p[i].h-p[i-1].h), out={h:hour};
      for (const k of Object.keys(p[i])) if (k!=='h') out[k]=mix(p[i-1][k],p[i][k],t);
      return out;
    }
  }
  return p[p.length-1];
}

function canopy(ctx, x, y, r, color, seed, alpha){
  const rand = rng(seed);
  ctx.save();
  // layered leaf masses: deep base, mid green, sunlit gold-green rim (not lollipops)
  const layers=[[color,1,0],[mix(color,'#5d8a44',0.55),0.82,-0.1],[mix(color,'#a8b85e',0.62),0.55,-0.24]];
  for (const [col,sc,lift] of layers){
    ctx.globalAlpha=alpha*(sc===1?0.96:0.75); ctx.fillStyle=col;
    for (let i=0;i<22;i++){
      const a=rand()*6.283, d=Math.pow(rand(),0.6)*r*0.82*sc;
      const lx=x+Math.cos(a)*d*1.15, ly=y+lift*r+Math.sin(a)*d*0.52;
      ctx.beginPath();
      ctx.ellipse(lx,ly,r*(0.18+rand()*0.26)*sc,r*(0.14+rand()*0.18)*sc,rand()*0.9-0.45,0,6.283);
      ctx.fill();
    }
  }
  // individual sunlit leaf flecks on the lit side
  ctx.globalAlpha=alpha*0.5; ctx.fillStyle='#e8d88a';
  for (let i=0;i<26;i++){
    const lx=x+(rand()-0.28)*r*1.7, ly=y-r*0.34+rand()*r*0.5;
    ctx.beginPath(); ctx.ellipse(lx,ly,3+rand()*6,1.6+rand()*2.6,-0.5+rand()*0.6,0,6.283); ctx.fill();
  }
  ctx.restore();
}

function mangroveRow(ctx, baseY, color, seed, scale, alpha, trunks=true){
  const rand = rng(seed);
  ctx.save(); ctx.globalAlpha=alpha;
  for (let x=-40; x<1340; x+=64+rand()*70){
    const h=(70+rand()*80)*scale, r=(52+rand()*46)*scale;
    if (trunks){
      ctx.strokeStyle=mix(color,'#5a3d24',0.62); ctx.lineCap='round';
      ctx.lineWidth=8*scale;
      ctx.beginPath(); ctx.moveTo(x,baseY+18); ctx.quadraticCurveTo(x+10*scale,baseY-h*0.5,x+2,baseY-h*0.84); ctx.stroke();
      ctx.lineWidth=4.5*scale;
      for (const s of [-1,-0.45,0.45,1]){ ctx.beginPath(); ctx.moveTo(x+2,baseY-h*0.58);
        ctx.quadraticCurveTo(x+s*r*0.5,baseY-h*0.84,x+s*r*0.78,baseY-h*(0.92+Math.abs(s)*0.08)); ctx.stroke(); }
      // arched prop roots reaching into the water
      ctx.lineWidth=3.4*scale;
      for (const s of [-1.6,-1,-0.45,0.45,1,1.6]){ ctx.beginPath(); ctx.moveTo(x,baseY-14*scale);
        ctx.quadraticCurveTo(x+s*18*scale,baseY+8,x+s*30*scale,baseY+42*scale); ctx.stroke(); }
    }
    canopy(ctx, x, baseY-h, r, color, seed+x, alpha);
  }
  ctx.restore();
}

export function paintSkyAndMangroves(ctx, hour, t){
  const pal = paletteAt(hour);
  const sky = ctx.createLinearGradient(0,0,0,SURFACE_Y+30);
  sky.addColorStop(0,pal.skyTop); sky.addColorStop(0.55,pal.skyMid); sky.addColorStop(1,pal.skyLow);
  ctx.fillStyle=sky; ctx.fillRect(0,0,1280,SURFACE_Y+30);
  // sun with halo, travelling west as the day ends
  const sunT = Math.max(0,Math.min(1,(hour-6)/12));
  const sunX = lerp(980, 1080, sunT), sunY = lerp(150, 218, Math.pow(sunT,1.6)) - Math.sin(sunT*Math.PI)*70;
  const halo = ctx.createRadialGradient(sunX,sunY,6,sunX,sunY,240);
  halo.addColorStop(0,'rgba(255,236,180,0.95)'); halo.addColorStop(0.25,'rgba(255,210,130,0.45)'); halo.addColorStop(1,'rgba(255,200,120,0)');
  ctx.fillStyle=halo; ctx.fillRect(sunX-240,sunY-240,480,480);
  ctx.fillStyle=pal.sun; ctx.beginPath(); ctx.arc(sunX,sunY,34,0,6.283); ctx.fill();
  // puffy sunset clouds, cream tops over peach shadow
  const rand=rng(42);
  for (let i=0;i<7;i++){
    const cx=((rand()*1400 + t*(3+i))%1420)-70, cy=18+rand()*62, s=0.34+rand()*0.55;
    for (const [dy,col,al] of [[9,'rgba(232,150,120,0.3)',0.32],[0,'rgba(255,244,220,0.55)',0.48]]){
      ctx.save(); ctx.globalAlpha=al; ctx.fillStyle=col;
      for (let j=0;j<7;j++){ ctx.beginPath();
        ctx.ellipse(cx+(j-3)*30*s, cy+dy*s+Math.sin(j*1.7)*8*s, (30+((j*13)%22))*s, (15+((j*7)%9))*s, 0, 0, 6.283); ctx.fill(); }
      ctx.restore();
    }
  }
  // limestone karst humps on the far shore, hazed by distance
  for (const [kx,kw,kh,al] of [[300,190,128,0.5],[520,130,84,0.38],[760,160,102,0.44],[985,110,70,0.34]]){
    ctx.save(); ctx.globalAlpha=al;
    const kg=ctx.createLinearGradient(kx,SURFACE_Y-kh,kx,SURFACE_Y);
    kg.addColorStop(0,mix(pal.mangFar,'#7d8a72',0.5)); kg.addColorStop(1,mix(pal.mangFar,'#c9b490',0.55));
    ctx.fillStyle=kg; ctx.beginPath();
    ctx.moveTo(kx-kw/2,SURFACE_Y-8);
    ctx.quadraticCurveTo(kx-kw*0.42,SURFACE_Y-kh*0.82,kx-kw*0.16,SURFACE_Y-kh);
    ctx.quadraticCurveTo(kx+kw*0.2,SURFACE_Y-kh*1.04,kx+kw*0.38,SURFACE_Y-kh*0.66);
    ctx.quadraticCurveTo(kx+kw/2,SURFACE_Y-kh*0.3,kx+kw/2,SURFACE_Y-8);
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha=al*0.5; ctx.fillStyle='#5d7a4a';
    ctx.beginPath(); ctx.ellipse(kx,SURFACE_Y-kh*0.94,kw*0.3,kh*0.14,0,0,6.283); ctx.fill();
    ctx.restore();
  }
  // birds
  ctx.strokeStyle='rgba(30,30,50,0.65)'; ctx.lineWidth=2; ctx.lineCap='round';
  for (let i=0;i<5;i++){
    const bx=((i*263 + t*17)%1380)-50, by=52+((i*37)%70)+Math.sin(t*2+i)*4, f=Math.sin(t*7+i*2)*5;
    ctx.beginPath(); ctx.moveTo(bx-11,by+f); ctx.quadraticCurveTo(bx-4,by-4,bx,by);
    ctx.quadraticCurveTo(bx+4,by-4,bx+11,by+f); ctx.stroke();
  }
  // three fogged mangrove depths
  mangroveRow(ctx, SURFACE_Y-24, pal.mangFar, 101, 0.72, 0.55);
  ctx.fillStyle='rgba(255,230,200,0.16)'; ctx.fillRect(0,SURFACE_Y-120,1280,86); // fog band
  mangroveRow(ctx, SURFACE_Y-6, pal.mangMid, 202, 0.92, 0.85);
  ctx.fillStyle='rgba(255,225,190,0.10)'; ctx.fillRect(0,SURFACE_Y-64,1280,58);
  return pal;
}

export function paintWater(ctx, pal, t, spotTint){
  const w = ctx.createLinearGradient(0,SURFACE_Y,0,720);
  w.addColorStop(0,pal.waterTop); w.addColorStop(0.4,pal.waterMid); w.addColorStop(1,pal.waterDeep);
  ctx.fillStyle=w; ctx.fillRect(0,SURFACE_Y,1280,720-SURFACE_Y);
  if (spotTint){ ctx.fillStyle=spotTint; ctx.globalAlpha=0.1; ctx.fillRect(0,SURFACE_Y,1280,720-SURFACE_Y); ctx.globalAlpha=1; }
  // bright reflective surface skin: sky mirrored in the top of the water
  const skin=ctx.createLinearGradient(0,SURFACE_Y,0,SURFACE_Y+96);
  skin.addColorStop(0,'rgba(255,226,170,0.5)'); skin.addColorStop(0.45,'rgba(150,220,205,0.22)'); skin.addColorStop(1,'rgba(150,220,205,0)');
  ctx.fillStyle=skin; ctx.fillRect(0,SURFACE_Y,1280,96);
  // sun glitter column under the low sun
  ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.lineCap='round';
  for (let i=0;i<54;i++){
    const gy=SURFACE_Y+8+((i*37)%210), spread=40+(gy-SURFACE_Y)*0.55;
    const gx=1010+Math.sin(i*12.9+t*0.7)*spread;
    ctx.strokeStyle=`rgba(255,222,150,${0.5-((i*37)%210)/520})`; ctx.lineWidth=2.4;
    ctx.beginPath(); ctx.moveTo(gx-14-((i*17)%26),gy); ctx.lineTo(gx+14+((i*23)%26),gy); ctx.stroke();
  }
  // god rays slanting through the trees into the water
  for (let i=0;i<8;i++){
    const rx = 520 + i*102 + Math.sin(t*0.24+i*1.7)*22;
    const grad = ctx.createLinearGradient(rx,SURFACE_Y-190,rx-210,720);
    grad.addColorStop(0,'rgba(255,240,190,0.09)'); grad.addColorStop(0.45,'rgba(255,240,190,0.04)'); grad.addColorStop(1,'rgba(255,240,190,0)');
    ctx.fillStyle=grad;
    ctx.beginPath();
    ctx.moveTo(rx,SURFACE_Y-190); ctx.lineTo(rx+78,SURFACE_Y-190);
    ctx.lineTo(rx-120,720); ctx.lineTo(rx-230,720); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // wavy tree reflections hanging below both banks
  ctx.save(); ctx.lineCap='round';
  for (let i=0;i<44;i++){
    const side=i%2, rx=side? 1050+((i*53)%220) : ((i*47)%250);
    const ry=SURFACE_Y+16+((i*61)%190), len=26+((i*29)%54);
    ctx.strokeStyle=i%3?'rgba(30,70,50,0.3)':'rgba(120,150,80,0.3)'; ctx.lineWidth=3.2;
    ctx.beginPath(); ctx.moveTo(rx+Math.sin(t*1.6+i)*4,ry);
    ctx.quadraticCurveTo(rx+Math.sin(t*1.6+i+1)*7,ry+len/2,rx+Math.sin(t*1.6+i+2)*4,ry+len); ctx.stroke();
  }
  ctx.restore();
  // sandy bottom with rocks and roots
  const sand = ctx.createLinearGradient(0,660,0,720);
  sand.addColorStop(0,'rgba(190,170,120,0)'); sand.addColorStop(1,'rgba(150,128,86,0.55)');
  ctx.fillStyle=sand; ctx.fillRect(0,650,1280,70);
  const rand=rng(777);
  for (let i=0;i<16;i++){
    const x=rand()*1280, y=668+rand()*42, r=14+rand()*38;
    ctx.fillStyle='rgba(38,58,60,0.75)';
    ctx.beginPath(); ctx.ellipse(x,y,r,r*0.45,0,Math.PI,0); ctx.fill();
    ctx.fillStyle='rgba(200,230,220,0.18)';
    ctx.beginPath(); ctx.ellipse(x-r*0.25,y-r*0.22,r*0.5,r*0.16,-0.3,0,6.283); ctx.fill();
  }
  // swaying water plants
  for (let i=0;i<22;i++){
    const x=30+i*58+((i*29)%23), h=52+((i*47)%80);
    ctx.strokeStyle= i%3? 'rgba(46,160,110,0.55)' : 'rgba(90,200,140,0.5)';
    ctx.lineWidth=4; ctx.lineCap='round';
    for (const s of [-7,0,7]){
      ctx.beginPath(); ctx.moveTo(x+s,720);
      ctx.quadraticCurveTo(x+s+Math.sin(t*0.9+i)*10, 720-h*0.6, x+s*1.6+Math.sin(t*0.9+i+1)*16, 720-h);
      ctx.stroke();
    }
  }
  // underwater mangrove root silhouettes, left and right banks
  ctx.strokeStyle='rgba(8,34,36,0.55)'; ctx.lineCap='round';
  for (const baseX of [18,52,88,1150,1196,1240]){
    ctx.lineWidth=7;
    ctx.beginPath(); ctx.moveTo(baseX,SURFACE_Y);
    ctx.quadraticCurveTo(baseX+22,SURFACE_Y+120,baseX+8,SURFACE_Y+250); ctx.stroke();
    ctx.lineWidth=4;
    ctx.beginPath(); ctx.moveTo(baseX+10,SURFACE_Y+90);
    ctx.quadraticCurveTo(baseX+44,SURFACE_Y+150,baseX+52,SURFACE_Y+230); ctx.stroke();
  }
  // plankton motes everywhere
  ctx.fillStyle='rgba(220,255,240,0.5)';
  for (let i=0;i<70;i++){
    const x=((i*173 + t*(6+(i%5)*3))%1280), y=SURFACE_Y+18+((i*97)%420)+Math.sin(t+i)*5;
    ctx.globalAlpha=0.14+((i*13)%10)/38;
    ctx.beginPath(); ctx.arc(x,y,1+(i%3)*0.7,0,6.283); ctx.fill();
  }
  ctx.globalAlpha=1;
}

export function paintSurface(ctx, pal, t){
  // sun glitter path + ripple strokes on the surface line
  ctx.save();
  const glit = ctx.createLinearGradient(820,0,1280,0);
  glit.addColorStop(0,'rgba(255,220,150,0)'); glit.addColorStop(1,'rgba(255,220,150,0.35)');
  ctx.fillStyle=glit; ctx.fillRect(820,SURFACE_Y-3,460,10);
  ctx.lineCap='round';
  for (let i=0;i<46;i++){
    const x=((i*149 + t*22)%1320)-20, y=SURFACE_Y-2+((i*31)%9);
    const len=14+((i*17)%38);
    ctx.strokeStyle= i%4? 'rgba(255,255,255,0.4)' : 'rgba(255,224,160,0.75)';
    ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(x,y); ctx.quadraticCurveTo(x+len/2,y-2.5,x+len,y); ctx.stroke();
  }
  ctx.strokeStyle='rgba(255,246,220,0.85)'; ctx.lineWidth=2.4;
  ctx.beginPath();
  for (let x=0;x<=1280;x+=32){ const y=SURFACE_Y+Math.sin(x*0.02+t*1.8)*2.2; x===0?ctx.moveTo(x,y):ctx.lineTo(x,y); }
  ctx.stroke();
  ctx.restore();
}

// Near mangrove framing (left bank behind boat + right edge roots)
export function paintNearMangroves(ctx, pal, t){
  ctx.save(); ctx.lineCap='round';
  const trunk=mix(pal.mangNear,'#5a3d24',0.66);
  // right framing tree with arched prop roots
  ctx.strokeStyle=trunk; ctx.lineWidth=19;
  ctx.beginPath(); ctx.moveTo(1258,SURFACE_Y+96); ctx.quadraticCurveTo(1236,SURFACE_Y-90,1248,SURFACE_Y-216); ctx.stroke();
  ctx.lineWidth=11;
  for (const [cx,cy,ex,ey] of [[1242,118,1136,50],[1244,152,1158,116],[1246,84,1196,14]]){
    ctx.beginPath(); ctx.moveTo(1246,cy+44); ctx.quadraticCurveTo(cx,cy,ex,ey); ctx.stroke();
  }
  canopy(ctx,1188,48,128,pal.mangNear,909,0.97);
  canopy(ctx,1272,92,104,pal.mangNear,910,0.97);
  ctx.strokeStyle=trunk; ctx.lineWidth=5;
  for (let i=0;i<7;i++){ const x=1148+i*19;
    ctx.beginPath(); ctx.moveTo(1246,SURFACE_Y-26-i*5);
    ctx.quadraticCurveTo(x+26,SURFACE_Y+34,x,SURFACE_Y+118+i*13); ctx.stroke(); }
  // left framing tree behind the boat
  ctx.lineWidth=17;
  ctx.beginPath(); ctx.moveTo(26,SURFACE_Y+92); ctx.quadraticCurveTo(38,SURFACE_Y-96,24,SURFACE_Y-210); ctx.stroke();
  ctx.lineWidth=10;
  for (const [cx,cy,ex,ey] of [[36,116,142,52],[34,150,126,118],[30,82,92,16]]){
    ctx.beginPath(); ctx.moveTo(30,cy+42); ctx.quadraticCurveTo(cx,cy,ex,ey); ctx.stroke();
  }
  canopy(ctx,86,44,126,pal.mangNear,707,0.97);
  canopy(ctx,4,96,100,pal.mangNear,708,0.96);
  ctx.lineWidth=4.6;
  for (let i=0;i<6;i++){ const x=4+i*24;
    ctx.beginPath(); ctx.moveTo(28,SURFACE_Y-24-i*5);
    ctx.quadraticCurveTo(x+8,SURFACE_Y+38,x+26,SURFACE_Y+104+i*12); ctx.stroke(); }
  ctx.restore();
}

// Wooden boat + fisher + bent rod. rodBend 0..1 (fight tension), rodLift raises tip.
// Returns rod tip + hands so the line can be drawn to the fish/bobber.
export function paintBoatAndFisher(ctx, t, rodBend=0.25, rodLift=0){
  const bob = Math.sin(t*1.25)*3;
  const bx=58, by=SURFACE_Y+6+bob;
  // foreground scale: boat + fisher anchor the left of frame like the reference
  const BS=1.42, OX=6, OY=SURFACE_Y+34;
  ctx.save();
  ctx.translate(OX,OY); ctx.scale(BS,BS); ctx.translate(-OX,-OY);
  // reflection
  ctx.globalAlpha=0.22; ctx.fillStyle='#0a2e38';
  ctx.beginPath(); ctx.ellipse(bx+118,by+44,138,15,0,0,6.283); ctx.fill();
  ctx.globalAlpha=1;
  // hull with planks
  const hull=ctx.createLinearGradient(0,by-16,0,by+40);
  hull.addColorStop(0,'#9a5c2e'); hull.addColorStop(0.5,'#74401e'); hull.addColorStop(1,'#4a2812');
  ctx.fillStyle=hull;
  ctx.beginPath();
  ctx.moveTo(bx,by-14); ctx.quadraticCurveTo(bx+118,by+8,bx+252,by-20);
  ctx.quadraticCurveTo(bx+238,by+34,bx+170,by+52);
  ctx.quadraticCurveTo(bx+80,by+60,bx+26,by+38);
  ctx.quadraticCurveTo(bx+2,by+10,bx,by-14); ctx.closePath(); ctx.fill();
  ctx.strokeStyle='rgba(40,20,6,0.55)'; ctx.lineWidth=2;
  for (let i=1;i<4;i++){ ctx.beginPath();
    ctx.moveTo(bx+8,by-8+i*11); ctx.quadraticCurveTo(bx+120,by+4+i*10,bx+240,by-14+i*10); ctx.stroke(); }
  ctx.strokeStyle='#c98a4a'; ctx.lineWidth=5;
  ctx.beginPath(); ctx.moveTo(bx,by-14); ctx.quadraticCurveTo(bx+118,by+8,bx+252,by-20); ctx.stroke();
  // weathered teal trim + inner deck + bow post, like a working river boat
  ctx.strokeStyle='rgba(64,160,152,0.85)'; ctx.lineWidth=4;
  ctx.beginPath(); ctx.moveTo(bx+4,by-6); ctx.quadraticCurveTo(bx+118,by+15,bx+246,by-13); ctx.stroke();
  ctx.fillStyle='#6e4423';
  ctx.beginPath(); ctx.moveTo(bx+22,by-13); ctx.quadraticCurveTo(bx+120,by+4,bx+238,by-18);
  ctx.quadraticCurveTo(bx+196,by+2,bx+120,by+6); ctx.quadraticCurveTo(bx+52,by+4,bx+22,by-13); ctx.fill();
  ctx.fillStyle='#8a5a30';
  for (const px of [70,118,166]) ctx.fillRect(bx+px,by-9,34,6);
  ctx.strokeStyle='#5a3a1c'; ctx.lineWidth=6;
  ctx.beginPath(); ctx.moveTo(bx+240,by-18); ctx.lineTo(bx+250,by-40); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bx+8,by-14); ctx.lineTo(bx+2,by-42); ctx.stroke();
  // crate + coiled rope + net in the stern
  ctx.fillStyle='#9a6c38'; ctx.fillRect(bx+52,by-30,38,24);
  ctx.strokeStyle='rgba(70,42,16,0.8)'; ctx.lineWidth=2; ctx.strokeRect(bx+52,by-30,38,24);
  ctx.beginPath(); ctx.moveTo(bx+52,by-18); ctx.lineTo(bx+90,by-18); ctx.stroke();
  ctx.strokeStyle='rgba(210,190,150,0.9)'; ctx.lineWidth=3;
  ctx.beginPath(); ctx.ellipse(bx+112,by-12,17,6,0,0,6.283); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(bx+112,by-15,12,4.5,0,0,6.283); ctx.stroke();
  ctx.strokeStyle='rgba(220,235,225,0.55)'; ctx.lineWidth=1.4;
  for (let i=0;i<5;i++){ ctx.beginPath(); ctx.moveTo(bx+150+i*9,by-26); ctx.lineTo(bx+158+i*9,by-4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx+148,by-24+i*5); ctx.lineTo(bx+196,by-18+i*5); ctx.stroke(); }
  // basket of fish + lantern on the bow
  ctx.fillStyle='#b8894a';
  ctx.beginPath(); ctx.moveTo(bx+196,by-16); ctx.lineTo(bx+234,by-16); ctx.lineTo(bx+226,by+8); ctx.lineTo(bx+204,by+8); ctx.closePath(); ctx.fill();
  ctx.strokeStyle='rgba(90,55,20,0.7)'; ctx.lineWidth=2;
  for (let i=0;i<4;i++){ ctx.beginPath(); ctx.moveTo(bx+198+i*9,by-16); ctx.lineTo(bx+202+i*7,by+8); ctx.stroke(); }
  // lantern gallows frame in the stern, warm glass glowing
  ctx.strokeStyle='#5a3a1c'; ctx.lineWidth=6; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(bx+22,by-8); ctx.lineTo(bx+22,by-104); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bx+72,by-10); ctx.lineTo(bx+72,by-104); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bx+12,by-104); ctx.lineTo(bx+84,by-104); ctx.stroke();
  const lg=ctx.createRadialGradient(bx+47,by-74,2,bx+47,by-74,52);
  lg.addColorStop(0,'rgba(255,220,140,0.95)'); lg.addColorStop(1,'rgba(255,220,140,0)');
  ctx.fillStyle=lg; ctx.beginPath(); ctx.arc(bx+47,by-74,52,0,6.283); ctx.fill();
  ctx.strokeStyle='#4a2e12'; ctx.lineWidth=2.4;
  ctx.beginPath(); ctx.moveTo(bx+47,by-104); ctx.lineTo(bx+47,by-92); ctx.stroke();
  ctx.fillStyle='#ffd98a'; ctx.beginPath(); ctx.roundRect(bx+37,by-92,20,30,6); ctx.fill();
  ctx.strokeRect(bx+37,by-92,20,30);
  ctx.beginPath(); ctx.moveTo(bx+37,by-77); ctx.lineTo(bx+57,by-77); ctx.stroke();
  ctx.fillStyle='#fff3c0'; ctx.beginPath(); ctx.ellipse(bx+47,by-77,4.5,8,0,0,6.283); ctx.fill();

  // fisher: seated, straw hat, teal shirt, leaning into the rod
  const fx=bx+128, fy=by-18;
  const lean = rodBend*10;
  ctx.lineCap='round';
  // legs in olive trousers + brown boots, braced against the gunwale
  ctx.strokeStyle='#5d6248'; ctx.lineWidth=13;
  ctx.beginPath(); ctx.moveTo(fx-4,fy-2); ctx.lineTo(fx+34,fy+2); ctx.lineTo(fx+40,fy+16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(fx-12,fy); ctx.lineTo(fx+14,fy+10); ctx.stroke();
  ctx.strokeStyle='#4a2e16'; ctx.lineWidth=9;
  ctx.beginPath(); ctx.moveTo(fx+40,fy+14); ctx.lineTo(fx+52,fy+16); ctx.stroke();
  // cream shirt under a brown fishing vest, leaning into the rod
  ctx.strokeStyle='#e8dcc0'; ctx.lineWidth=25;
  ctx.beginPath(); ctx.moveTo(fx-8,fy-2); ctx.quadraticCurveTo(fx+2+lean*0.4,fy-38,fx+10+lean,fy-64); ctx.stroke();
  ctx.strokeStyle='#7a5a34'; ctx.lineWidth=15;
  ctx.beginPath(); ctx.moveTo(fx-4,fy-6); ctx.quadraticCurveTo(fx+4+lean*0.4,fy-38,fx+11+lean,fy-60); ctx.stroke();
  ctx.strokeStyle='#f4ecd8'; ctx.lineWidth=6;
  ctx.beginPath(); ctx.moveTo(fx+8,fy-10); ctx.quadraticCurveTo(fx+14+lean*0.4,fy-38,fx+17+lean,fy-58); ctx.stroke();
  // head, face, straw caping
  const hx=fx+16+lean, hy=fy-80;
  ctx.fillStyle='#c98a5e'; ctx.beginPath(); ctx.arc(hx,hy,13.5,0,6.283); ctx.fill();
  ctx.fillStyle='#2c1c10'; ctx.beginPath(); ctx.arc(hx+7,hy-1,1.9,0,6.283); ctx.fill();
  ctx.strokeStyle='rgba(90,45,20,0.8)'; ctx.lineWidth=1.8;
  ctx.beginPath(); ctx.arc(hx+6,hy+5,4.5,0.15*Math.PI,0.75*Math.PI); ctx.stroke();
  ctx.fillStyle='rgba(40,26,16,0.9)';
  ctx.beginPath(); ctx.ellipse(hx-4,hy-6,10,8,-0.3,Math.PI*0.85,Math.PI*1.9); ctx.fill();
  ctx.fillStyle='#e8c877';
  ctx.beginPath(); ctx.ellipse(hx+1,hy-11,23,6.5,-0.16,0,6.283); ctx.fill();
  ctx.beginPath(); ctx.ellipse(hx,hy-15,12,8.5,-0.12,Math.PI,0); ctx.fill();
  ctx.strokeStyle='#b8933e'; ctx.lineWidth=2;
  ctx.beginPath(); ctx.ellipse(hx+1,hy-11,23,6.5,-0.16,0,6.283); ctx.stroke();
  ctx.strokeStyle='rgba(160,120,50,0.7)'; ctx.lineWidth=1.3;
  for (const rr of [16,9]){ ctx.beginPath(); ctx.ellipse(hx+1,hy-11,rr,rr*0.28,-0.16,0,6.283); ctx.stroke(); }
  // arms to rod grip
  const gripX=fx+52+lean, gripY=fy-46-rodLift*14;
  ctx.strokeStyle='#e8dcc0'; ctx.lineWidth=11;
  ctx.beginPath(); ctx.moveTo(fx+12+lean,fy-58); ctx.quadraticCurveTo(fx+34+lean,fy-52,gripX,gripY); ctx.stroke();
  ctx.strokeStyle='#b87a4e'; ctx.lineWidth=8;
  ctx.beginPath(); ctx.moveTo(fx+30+lean,fy-40); ctx.quadraticCurveTo(fx+44+lean,fy-34,gripX-14,gripY+12); ctx.stroke();
  ctx.fillStyle='#c98a5e'; ctx.beginPath(); ctx.arc(gripX,gripY,6.5,0,6.283); ctx.fill();

  // rod: long, bent by tension toward the fish
  const tipX=gripX+196-rodBend*46, tipY=gripY-118-rodLift*36+rodBend*58;
  const midX=gripX+118, midY=gripY-84-rodLift*20+rodBend*16;
  ctx.strokeStyle='#3a2412'; ctx.lineWidth=5.5;
  ctx.beginPath(); ctx.moveTo(gripX-26,gripY+16); ctx.quadraticCurveTo(midX,midY,tipX,tipY); ctx.stroke();
  ctx.strokeStyle='#7a4e24'; ctx.lineWidth=2.4;
  ctx.beginPath(); ctx.moveTo(gripX-26,gripY+16); ctx.quadraticCurveTo(midX,midY,tipX,tipY); ctx.stroke();
  // guides
  ctx.fillStyle='#d8d8e0';
  for (const u of [0.35,0.6,0.82,1]){
    const qx=(1-u)*(1-u)*(gripX-26)+2*(1-u)*u*midX+u*u*tipX;
    const qy=(1-u)*(1-u)*(gripY+16)+2*(1-u)*u*midY+u*u*tipY;
    ctx.beginPath(); ctx.arc(qx,qy+4,3.2,0,6.283); ctx.fill();
  }
  // reel
  ctx.fillStyle='#2c2c34'; ctx.beginPath(); ctx.arc(gripX-8,gripY+14,10,0,6.283); ctx.fill();
  ctx.strokeStyle='#c8c8d4'; ctx.lineWidth=2.4; ctx.beginPath(); ctx.arc(gripX-8,gripY+14,6.5,0,6.283); ctx.stroke();
  ctx.restore();
  const px=x=>OX+(x-OX)*BS, py=y=>OY+(y-OY)*BS;
  return { tipX:px(tipX), tipY:py(tipY), gripX:px(gripX), gripY:py(gripY) };
}

// Taut/slack fishing line from rod tip to a target (fish mouth or bobber).
export function paintLine(ctx, tipX, tipY, tx, ty, tension=0.4, t=0){
  const dist=Math.hypot(tx-tipX,ty-tipY);
  const sag=(1-Math.min(1,tension))*Math.min(90,dist*0.22);
  const vib = tension>0.62 ? Math.sin(t*46)*2.2*(tension-0.6)*2.4 : 0;
  const mx=(tipX+tx)/2+vib, my=(tipY+ty)/2+sag;
  ctx.save(); ctx.lineCap='round';
  ctx.strokeStyle='rgba(20,40,50,0.35)'; ctx.lineWidth=3.4;
  ctx.beginPath(); ctx.moveTo(tipX,tipY+1.6); ctx.quadraticCurveTo(mx,my+1.6,tx,ty+1.6); ctx.stroke();
  ctx.strokeStyle= tension>0.6 ? '#ff5a4a' : tension>0.55 ? '#ffe9b0' : 'rgba(255,252,240,0.92)';
  ctx.lineWidth=2.1;
  ctx.beginPath(); ctx.moveTo(tipX,tipY); ctx.quadraticCurveTo(mx,my,tx,ty); ctx.stroke();
  ctx.restore();
}

export function paintBobber(ctx, x, y, t, bite=false){
  const dip = bite ? Math.sin(t*26)*5+4 : Math.sin(t*2.4)*2.5;
  ctx.save(); ctx.translate(x,y+dip);
  ctx.strokeStyle='rgba(255,255,255,0.65)'; ctx.lineWidth=2;
  for (const r of [16,30]){ ctx.globalAlpha=0.5-r*0.008;
    ctx.beginPath(); ctx.ellipse(0,4-dip,r,r*0.3,0,0,6.283); ctx.stroke(); }
  ctx.globalAlpha=1;
  const g=ctx.createLinearGradient(-8,-14,8,8);
  g.addColorStop(0,'#ff8a6a'); g.addColorStop(0.5,'#e83a2a'); g.addColorStop(1,'#fff4e0');
  ctx.fillStyle=g; ctx.beginPath(); ctx.arc(0,0,9,0,6.283); ctx.fill();
  ctx.strokeStyle='#7a1a10'; ctx.lineWidth=1.6; ctx.stroke();
  ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(-3,-4,2.6,0,6.283); ctx.fill();
  ctx.strokeStyle='#333'; ctx.lineWidth=2.4;
  ctx.beginPath(); ctx.moveTo(0,-8); ctx.lineTo(0,-19); ctx.stroke();
  ctx.fillStyle='#ffd23a'; ctx.beginPath(); ctx.arc(0,-21,3.6,0,6.283); ctx.fill();
  ctx.restore();
}

// Dramatic splash: crown jets, droplet arcs, foam, expanding rings.
export function paintSplash(ctx, x, y, scale=1, t=0, seed=7){
  const rand=rng(seed);
  ctx.save(); ctx.translate(x,y); ctx.scale(scale,scale);
  // rings
  for (let i=0;i<4;i++){
    ctx.strokeStyle=`rgba(255,255,255,${0.75-i*0.16})`; ctx.lineWidth=3-i*0.5;
    ctx.beginPath(); ctx.ellipse(0,6,44+i*40,11+i*9,0,0,6.283); ctx.stroke();
  }
  // crown jets
  for (let i=0;i<15;i++){
    const a=-Math.PI*(0.08+ (i/14)*0.84);
    const len=64+rand()*96;
    const ex=Math.cos(a)*len*1.25, ey=Math.sin(a)*len;
    const grad=ctx.createLinearGradient(0,0,ex,ey);
    grad.addColorStop(0,'rgba(255,255,255,0.95)'); grad.addColorStop(1,'rgba(190,240,255,0.12)');
    ctx.strokeStyle=grad; ctx.lineWidth=4.5-rand()*2.4; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo((rand()-0.5)*36,0);
    ctx.quadraticCurveTo(ex*0.55,ey*1.15,ex,ey+34); ctx.stroke();
    ctx.fillStyle='rgba(255,255,255,0.92)';
    ctx.beginPath(); ctx.arc(ex,ey+34,2.4+rand()*3.4,0,6.283); ctx.fill();
  }
  // airborne droplets
  for (let i=0;i<46;i++){
    const a=-Math.PI*rand(), d=30+rand()*175;
    const dx=Math.cos(a)*d*1.3, dy=Math.sin(a)*d*0.82+rand()*46;
    ctx.fillStyle=`rgba(240,252,255,${0.45+rand()*0.55})`;
    ctx.beginPath(); ctx.arc(dx,dy,1.4+rand()*3.6,0,6.283); ctx.fill();
  }
  // foam base
  for (let i=0;i<20;i++){
    const fx=(rand()-0.5)*250, fy=(rand()-0.5)*20+4, r=7+rand()*17;
    ctx.fillStyle=`rgba(255,255,255,${0.35+rand()*0.45})`;
    ctx.beginPath(); ctx.ellipse(fx,fy,r,r*0.42,0,0,6.283); ctx.fill();
  }
  ctx.restore();
}

export function paintBubbles(ctx, x, y, t, n=9, spread=44){
  ctx.save();
  for (let i=0;i<n;i++){
    const ph=((t*0.55 + i/n)%1);
    const bx=x+Math.sin(i*2.4+t*2)*spread*0.5, by=y-ph*130;
    ctx.strokeStyle=`rgba(220,250,255,${0.75*(1-ph)})`; ctx.lineWidth=1.6;
    ctx.beginPath(); ctx.arc(bx,by,2.5+ph*5,0,6.283); ctx.stroke();
    ctx.fillStyle='rgba(255,255,255,0.7)';
    ctx.beginPath(); ctx.arc(bx-2,by-2,1.3,0,6.283); ctx.fill();
  }
  ctx.restore();
}

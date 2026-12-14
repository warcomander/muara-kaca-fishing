// paint-hud-panels.js — clean premium glass HUD that stays out of the water:
// big catch counter, today's value, a short catch log, spot/depth chips,
// fight pattern + tension/stamina, catch card, and the right-side dock shop.

import { GEAR, BAITS, clockLabel } from './market-gear-day.js';
import { SPOTS, DEPTHS } from './species-table.js';
import { PATTERN_LABEL, PATTERN_COUNTER, tensionBand } from './cast-bite-fight.js';

const FONT = 'system-ui, "Segoe UI", sans-serif';
export function panel(ctx,x,y,w,h,r=16,alpha=0.62){
  ctx.save();
  ctx.shadowColor='rgba(0,20,30,0.45)'; ctx.shadowBlur=18; ctx.shadowOffsetY=5;
  ctx.fillStyle=`rgba(6,32,42,${alpha})`;
  ctx.beginPath(); ctx.roundRect(x,y,w,h,r); ctx.fill();
  ctx.shadowBlur=0; ctx.shadowOffsetY=0;
  ctx.strokeStyle='rgba(255,214,140,0.4)'; ctx.lineWidth=1.4;
  ctx.beginPath(); ctx.roundRect(x,y,w,h,r); ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x+2,y+2,w-4,h-4,r-2); ctx.stroke();
  ctx.restore();
}
function text(ctx,str,x,y,size,weight=700,color='#f4fff8',align='left'){
  ctx.save(); ctx.font=`${weight} ${size}px ${FONT}`; ctx.textAlign=align;
  ctx.shadowColor='rgba(0,20,26,0.7)'; ctx.shadowBlur=4; ctx.shadowOffsetY=1.5;
  ctx.fillStyle=color; ctx.fillText(str,x,y); ctx.restore();
}
export { text as hudText };

// Top-left: the counter the cover must prove. Top-right: day/clock/spot/coins.
export function paintTopHud(ctx, s){
  // small corner pills like the reference; the water stays the picture
  panel(ctx,16,16,252,58,29,0.55);
  ctx.save(); ctx.fillStyle='#ffd98a';
  ctx.beginPath(); ctx.ellipse(52,45,17,9,0,0,6.283); ctx.fill();
  ctx.beginPath(); ctx.moveTo(38,45); ctx.lineTo(26,35); ctx.lineTo(26,55); ctx.closePath(); ctx.fill();
  ctx.fillStyle='#17303a'; ctx.beginPath(); ctx.arc(60,42,2.4,0,6.283); ctx.fill(); ctx.restore();
  text(ctx,`${s.caughtToday} CAUGHT`,82,56,30,900,'#ffffff');
  text(ctx,`MUARA KACA · ${s.kgToday.toFixed(1)} KG`,42,92,13,800,'rgba(255,240,210,0.92)');
  panel(ctx,986,16,278,58,29,0.55);
  text(ctx,`☀ DAY ${s.day}   ${clockLabel(s.hour)}`,1240,56,26,900,'#ffffff','right');
  text(ctx,`${s.spotName.toUpperCase()} · ${DEPTHS[s.depth].toUpperCase()} · ◉ ${s.coins}`,1240,92,13,800,'rgba(220,250,240,0.92)','right');
}

// Bottom-left mini log + today's value (cover evidence).
export function paintCatchLog(ctx, s){
  const rows = s.log.slice(-3).reverse();
  panel(ctx,18,596,348,108,16,0.52);
  text(ctx,`TODAY'S WORTH  ${s.worthTotal} COINS`,34,622,16,900,'#ffd98a');
  if (!rows.length) text(ctx,'No catch yet — read the current, then cast.',34,650,14.5,600,'#cfeee4');
  rows.forEach((c,i)=>{
    text(ctx,`${c.name} · ${c.kg.toFixed(1)} kg`,34,648+i*22,14.5,700,'#f4fff8');
    text(ctx,`+${c.price}`,348,648+i*22,14.5,900,'#8affc9','right');
  });
}

export function paintSpotBar(ctx, s){
  panel(ctx,428,640,560,62,16,0.55);
  SPOTS.forEach((spot,i)=>{
    const x=444+i*138, active=s.spot===spot.id;
    if (active){ ctx.save(); ctx.fillStyle='rgba(255,196,64,0.28)';
      ctx.beginPath(); ctx.roundRect(x-6,650,130,42,11); ctx.fill();
      ctx.strokeStyle='#ffc440'; ctx.lineWidth=1.6; ctx.stroke(); ctx.restore(); }
    text(ctx,`${spot.key} ${spot.name}`,x,668,14.5,active?900:700,active?'#ffe9b0':'#d8f2ea');
    text(ctx,spot.current.toUpperCase()+' WATER',x,686,10.5,800,'#8fd8c8');
  });
}

export function paintHint(ctx, str){
  ctx.save();
  ctx.font=`700 16px ${FONT}`;
  const w=ctx.measureText(str).width+44;
  panel(ctx,(1280-w)/2,600,w,40,20,0.55);
  text(ctx,str,640,626,16,700,'#eafff4','center');
  ctx.restore();
}

export function paintBanner(ctx, big, small, y=150){
  ctx.save(); ctx.textAlign='center';
  ctx.font=`900 54px ${FONT}`;
  ctx.shadowColor='rgba(0,26,34,0.85)'; ctx.shadowBlur=16; ctx.shadowOffsetY=4;
  ctx.fillStyle='#ffffff'; ctx.fillText(big,640,y);
  if (small){ ctx.font=`800 21px ${FONT}`; ctx.fillStyle='#ffe9b0'; ctx.fillText(small,640,y+38); }
  ctx.restore();
}

export function paintPowerMeter(ctx, power, x=470, y=560){
  panel(ctx,x,y,340,54,14,0.6);
  text(ctx,'CAST POWER',x+18,y+24,13,900,'#aef4ff');
  text(ctx,power<0.45?'SHORT':power<=0.8?'SOFT LANDING':'LONG CAST',x+322,y+24,13,900,
    power>=0.45&&power<=0.8?'#8affc9':'#ffd98a','right');
  ctx.save();
  ctx.fillStyle='rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(x+18,y+32,304,12,6); ctx.fill();
  ctx.fillStyle='rgba(138,255,201,0.4)';
  ctx.beginPath(); ctx.roundRect(x+18+304*0.45,y+32,304*0.35,12,6); ctx.fill();
  const g=ctx.createLinearGradient(x+18,0,x+322,0);
  g.addColorStop(0,'#37c8e8'); g.addColorStop(0.65,'#8affc9'); g.addColorStop(1,'#ffc440');
  ctx.fillStyle=g;
  ctx.beginPath(); ctx.roundRect(x+18,y+32,Math.max(12,304*power),12,6); ctx.fill();
  ctx.restore();
}

function meter(ctx,x,y,w,label,pct,color){
  text(ctx,label,x,y,14,900,'#eafff4');
  text(ctx,`${Math.round(pct)}%`,x+w,y,16,900,color,'right');
  ctx.save();
  ctx.fillStyle='rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(x,y+8,w,14,7); ctx.fill();
  ctx.fillStyle=color;
  ctx.beginPath(); ctx.roundRect(x,y+8,Math.max(14,w*Math.min(1,pct/100)),14,7); ctx.fill();
  ctx.restore();
}

export function paintFightPanel(ctx, fight){
  panel(ctx,902,300,360,196,18,0.66);
  text(ctx,'FISH PATTERN',926,334,13,900,'#aef4ff');
  const danger = fight.pattern==='LEFT_DASH' || fight.pattern==='BOTTOM_PULL';
  text(ctx,PATTERN_LABEL[fight.pattern]+(danger?' !':''),926,372,34,900,
    fight.pattern==='REST' ? '#8affc9' : danger ? '#ffb09a' : '#ffe9b0');
  text(ctx,PATTERN_COUNTER[fight.pattern],926,398,16,800,'#ffffff');
  const band=tensionBand(fight.tension);
  meter(ctx,926,428,312,'LINE TENSION',fight.tension,
    band==='safe'?'#8affc9':band==='watch'?'#ffd23a':'#ff5a4a');
  meter(ctx,926,472,312,'FISH STAMINA',fight.stamina,'#37c8e8');
}

export function paintCatchCard(ctx, c, x=700, y=120){
  panel(ctx,x,y,330,158,18,0.72);
  text(ctx,c.legendary?'★ LEGENDARY CATCH ★':'CATCH!',x+24,y+38,15,900,'#ffd98a');
  text(ctx,c.name,x+24,y+76,27,900,'#ffffff');
  text(ctx,`${c.kg.toFixed(1)} KG   ${'★'.repeat(c.stars)}${'☆'.repeat(5-c.stars)}`,x+24,y+108,19,800,'#aef0d8');
  text(ctx,`+${c.price} COINS`,x+306,y+140,24,900,'#8affc9','right');
  text(ctx,c.spotName+' · '+c.time,x+24,y+140,14,700,'#cfeee4');
}

// Right dock shop: water stays visible on the left two-thirds.
export function paintShopPanel(ctx, s){
  panel(ctx,872,118,390,556,20,0.78);
  text(ctx,'DOCK MARKET',898,158,26,900,'#ffffff');
  text(ctx,`◉ ${s.coins} COINS`,1236,158,19,900,'#ffd98a','right');
  text(ctx,`Basket: ${s.basket.length} fish · ${s.basketValue} coins`,898,188,16,700,'#cfeee4');
  // sell button
  ctx.save();
  ctx.fillStyle= s.basket.length? '#e8a81c' : 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.roundRect(898,202,338,46,13); ctx.fill();
  ctx.restore();
  text(ctx,s.basket.length?`SELL CATCH  +${s.basketValue}  [S]`:'BASKET EMPTY — GO FISH',1067,232,17,900,'#2a1a04','center');
  text(ctx,'GEAR — changes how you fish',898,282,14,900,'#aef4ff');
  GEAR.forEach((g,i)=>{
    const y=296+i*76, owned=s.gear[g.id];
    ctx.save(); ctx.fillStyle=owned?'rgba(138,255,201,0.14)':'rgba(255,255,255,0.07)';
    ctx.beginPath(); ctx.roundRect(898,y,338,66,13); ctx.fill();
    ctx.strokeStyle=owned?'rgba(138,255,201,0.6)':'rgba(255,255,255,0.16)'; ctx.stroke(); ctx.restore();
    text(ctx,g.name,916,y+27,18,900,'#ffffff');
    text(ctx,owned?'OWNED ✓':`${g.price}  [${i+1}]`,1220,y+27,16,900,owned?'#8affc9':'#ffd98a','right');
    // wrap desc to two short lines by hand-length
    const words=g.desc.split(' '); let line='', lines=[];
    for (const w of words){ if ((line+' '+w).length>44){ lines.push(line); line=w; } else line=line?line+' '+w:w; }
    lines.push(line);
    lines.slice(0,2).forEach((l,j)=>text(ctx,l,916,y+47+j*15,12.5,600,'#cfeee4'));
  });
  text(ctx,'BAIT',898,536,14,900,'#aef4ff');
  BAITS.forEach((b,i)=>{
    const y=548+i*34, eq=s.bait===b.id;
    text(ctx,(eq?'● ':'○ ')+b.name,916,y+16,15.5,eq?900:700,eq?'#ffe9b0':'#eafff4');
    text(ctx,eq?'EQUIPPED':(b.price?`${b.price}  [${['Z','X','C'][i]}]`:`FREE  [${['Z','X','C'][i]}]`),1220,y+16,13,800,'#ffd98a','right');
  });
  text(ctx,`TODAY'S WORTH: ${s.worthTotal} COINS`,898,662,16,900,'#8affc9');
}

export function paintDayEnd(ctx, s){
  panel(ctx,390,150,500,400,24,0.8);
  text(ctx,`DAY ${s.day} COMPLETE`,640,216,38,900,'#ffffff','center');
  text(ctx,'The estuary exhales. The currents keep their secrets.',640,252,16,600,'#cfeee4','center');
  const rows=[
    ['Fish caught',`${s.caughtToday}`],
    ['Total weight',`${s.kgToday.toFixed(1)} kg`],
    ['Coins earned',`${s.earnedToday}`],
    ['Basket value',`${s.basketValue}`],
    ["DAY'S WORTH",`${s.worthTotal} COINS`],
    ['Best catch',s.bestToday?`${s.bestToday.name} · ${s.bestToday.kg.toFixed(1)} kg`:'—'],
  ];
  rows.forEach(([k,v],i)=>{
    const y=300+i*38;
    text(ctx,k,452,y,17,i===4?900:700,i===4?'#ffd98a':'#cfeee4');
    text(ctx,v,828,y,17,900,i===4?'#8affc9':'#ffffff','right');
  });
  text(ctx,'SPACE — fish the next day',640,528,17,900,'#ffe9b0','center');
}

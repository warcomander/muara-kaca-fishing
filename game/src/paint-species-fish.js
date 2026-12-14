// paint-species-fish.js — every species painted procedurally with its own
// silhouette: forked / fan / ribbon / veil / spiked tails, glass or saw or
// long fins, scale rows, species patterns, gill, eye and mouth. Fish are
// painted BIG and detailed — the cover fish spans a third of the screen.

function bodyPath(ctx, L, H){
  ctx.beginPath();
  ctx.moveTo(L*0.52, H*0.04);                                       // pointed nose, mouth low
  ctx.bezierCurveTo(L*0.42,-H*0.3, L*0.24,-H*0.52, L*0.02,-H*0.56); // arched back
  ctx.bezierCurveTo(-L*0.2,-H*0.52, -L*0.36,-H*0.3, -L*0.44,-H*0.1);
  ctx.bezierCurveTo(-L*0.46,-H*0.03, -L*0.46,H*0.03, -L*0.44,H*0.1); // narrow peduncle
  ctx.bezierCurveTo(-L*0.34,H*0.34, -L*0.12,H*0.54, L*0.1,H*0.54);   // deep belly
  ctx.bezierCurveTo(L*0.32,H*0.5, L*0.46,H*0.3, L*0.52,H*0.04);
  ctx.closePath();
}

function tailPath(ctx, sp, L, H, wag){
  const x=-L*0.42, sway=wag*H*0.22;
  ctx.beginPath();
  switch(sp.tail){
    case 'fork':
      ctx.moveTo(x,0);
      ctx.quadraticCurveTo(x-L*0.2,-H*0.34+sway, x-L*0.3,-H*0.78+sway);
      ctx.quadraticCurveTo(x-L*0.16,-H*0.1+sway*0.5, x-L*0.13,0);
      ctx.quadraticCurveTo(x-L*0.16,H*0.1+sway*0.5, x-L*0.3,H*0.78+sway);
      ctx.quadraticCurveTo(x-L*0.2,H*0.34+sway, x,0);
      break;
    case 'fan': case 'veil': {
      const r = sp.tail==='veil' ? 1.25 : 0.95;
      // two rounded lobes with a centre notch — a carp tail, not a trapezoid
      ctx.moveTo(x,-H*0.08);
      ctx.bezierCurveTo(x-L*0.14*r,-H*0.5*r+sway, x-L*0.3*r,-H*0.78*r+sway, x-L*0.34*r,-H*0.62*r+sway);
      ctx.bezierCurveTo(x-L*0.3*r,-H*0.34*r+sway*0.7, x-L*0.2*r,-H*0.14*r, x-L*0.16*r,sway*0.4);
      ctx.bezierCurveTo(x-L*0.2*r,H*0.14*r, x-L*0.3*r,H*0.34*r+sway*0.7, x-L*0.34*r,H*0.62*r+sway);
      ctx.bezierCurveTo(x-L*0.3*r,H*0.78*r+sway, x-L*0.14*r,H*0.5*r+sway, x,H*0.08);
      break;
    }
    case 'ribbon':
      ctx.moveTo(x,-H*0.1);
      ctx.bezierCurveTo(x-L*0.3,-H*0.5+sway, x-L*0.55,H*0.3+sway*1.6, x-L*0.72,H*0.05+sway*2);
      ctx.bezierCurveTo(x-L*0.5,H*0.42+sway, x-L*0.25,H*0.3+sway*0.5, x,H*0.12);
      break;
    case 'spike':
      ctx.moveTo(x,0);
      ctx.lineTo(x-L*0.26,-H*0.72+sway); ctx.lineTo(x-L*0.13,-H*0.16);
      ctx.lineTo(x-L*0.3,0+sway*0.4); ctx.lineTo(x-L*0.13,H*0.16);
      ctx.lineTo(x-L*0.26,H*0.72+sway); ctx.closePath();
      break;
    default: // round
      ctx.moveTo(x,0);
      ctx.quadraticCurveTo(x-L*0.3,-H*0.62+sway, x-L*0.3,0+sway*0.4);
      ctx.quadraticCurveTo(x-L*0.3,H*0.62+sway, x,0);
  }
  ctx.closePath();
}

function finShape(ctx, x, y, len, wid, angle, color, alpha){
  ctx.save(); ctx.translate(x,y); ctx.rotate(angle);
  ctx.fillStyle = color; ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(0,0);
  ctx.quadraticCurveTo(len*0.55,-wid, len,0);
  ctx.quadraticCurveTo(len*0.5,wid*0.55, 0,wid*0.3);
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = alpha*0.55; ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth=1;
  for (let i=1;i<=3;i++){ ctx.beginPath(); ctx.moveTo(2,wid*0.1); ctx.quadraticCurveTo(len*0.5,-wid*(1-i*0.22), len*0.96, -wid*0.1+i*wid*0.12); ctx.stroke(); }
  ctx.restore();
}

// paintFish(ctx, species, x, y, length, angle, opts{flip,wag,alpha,silhouette,glow})
export function paintFish(ctx, sp, x, y, L, angle=0, opts={}){
  const H = L*sp.body*1.02; // carp-slim, never balloon
  const wag = opts.wag ?? 0;
  ctx.save();
  ctx.translate(x,y); ctx.rotate(angle);
  if (opts.flip) ctx.scale(-1,1);
  ctx.globalAlpha = opts.alpha ?? 1;
  const [cTop,cMid,cBelly] = sp.colors;
  const sil = opts.silhouette;

  if (opts.glow || sp.legendary){
    const g = ctx.createRadialGradient(0,0,L*0.1,0,0,L*0.85);
    g.addColorStop(0,'rgba(255,220,120,0.5)'); g.addColorStop(1,'rgba(255,220,120,0)');
    ctx.fillStyle=g; ctx.beginPath(); ctx.arc(0,0,L*0.85,0,6.283); ctx.fill();
  }

  // tail (layered translucent, two passes for depth)
  for (const [scale,alpha] of [[1.06,0.4],[1,0.88]]){
    ctx.save(); ctx.scale(scale,scale);
    tailPath(ctx, sp, L, H, wag);
    const tg = ctx.createLinearGradient(-L*0.75,0,-L*0.4,0);
    tg.addColorStop(0, sil?'#0a2e3a':cBelly); tg.addColorStop(1, sil?'#0a2e3a':cMid);
    ctx.fillStyle=tg; ctx.globalAlpha=(opts.alpha??1)*alpha; ctx.fill();
    if (!sil){ ctx.strokeStyle='rgba(255,255,255,0.5)'; ctx.lineWidth=1.4;
      for(let i=-2;i<=2;i++){ ctx.beginPath(); ctx.moveTo(-L*0.43,0);
        ctx.quadraticCurveTo(-L*0.58,i*H*0.22+wag*H*0.15,-L*0.7,i*H*0.36+wag*H*0.2); ctx.stroke(); } }
    ctx.restore();
  }
  ctx.globalAlpha = opts.alpha ?? 1;

  // far pectoral fin (behind body)
  if (!sil) finShape(ctx, L*0.16, H*0.16, L*0.26, H*0.3, 0.85+wag*0.25, cMid, 0.4);

  // body
  bodyPath(ctx, L, H);
  const bg = ctx.createLinearGradient(0,-H*0.6,0,H*0.6);
  if (sil){ bg.addColorStop(0,'#0d3542'); bg.addColorStop(1,'#07222c'); }
  else { bg.addColorStop(0,cMid); bg.addColorStop(0.3,cTop); bg.addColorStop(0.55,cTop); bg.addColorStop(0.78,cBelly); bg.addColorStop(1,cMid); }
  ctx.fillStyle=bg; ctx.fill();
  if (!sil){ ctx.strokeStyle='rgba(110,55,5,0.5)'; ctx.lineWidth=Math.max(1.4,L*0.005); ctx.stroke(); }

  if (!sil){
    ctx.save(); bodyPath(ctx,L,H); ctx.clip();
    // dense scale rows — small overlapping arcs, dark rim + lit lip per scale
    const sr = Math.max(5, L*0.024);
    ctx.lineWidth = Math.max(1, L*0.0035);
    for (let row=0; row<11; row++){
      const yy = -H*0.48 + row*(H*0.096);
      for (let col=0; col<21; col++){
        const xx = -L*0.44 + col*(L*0.045) + (row%2)*sr*0.85;
        ctx.strokeStyle = row<7 ? 'rgba(140,65,0,0.45)' : 'rgba(255,255,255,0.5)';
        ctx.beginPath(); ctx.arc(xx, yy, sr, 0.1*Math.PI, 0.92*Math.PI); ctx.stroke();
        if ((row+col)%4===0){ ctx.fillStyle='rgba(255,252,225,0.5)';
          ctx.beginPath(); ctx.arc(xx-sr*0.28, yy+sr*0.4, sr*0.17, 0, 6.283); ctx.fill(); }
      }
    }
    // species pattern
    ctx.fillStyle = sp.accent;
    if (sp.pattern==='stripe' || sp.pattern==='current'){
      ctx.globalAlpha=0.75;
      ctx.beginPath(); ctx.moveTo(-L*0.44,-H*0.06);
      ctx.quadraticCurveTo(0,-H*0.2,L*0.46,-H*0.04); ctx.lineTo(L*0.46,H*0.06);
      ctx.quadraticCurveTo(0,-H*0.04,-L*0.44,H*0.08); ctx.closePath(); ctx.fill();
      ctx.globalAlpha=1;
    } else if (sp.pattern==='spots' || sp.pattern==='glow' || sp.pattern==='mud' || sp.pattern==='ember'){
      for (let i=0;i<26;i++){
        const px=-L*0.4+((i*67)%88)/100*L*0.9, py=-H*0.4+((i*41)%80)/100*H*0.8;
        ctx.globalAlpha = sp.pattern==='glow' ? 0.95 : 0.5;
        ctx.beginPath(); ctx.arc(px,py,Math.max(2,L*0.016)*(1+(i%3)*0.5),0,6.283); ctx.fill();
      }
      ctx.globalAlpha=1;
    } else if (sp.pattern==='armor'){
      ctx.globalAlpha=0.55;
      for (let i=0;i<6;i++){ const px=-L*0.36+i*L*0.13;
        ctx.beginPath(); ctx.moveTo(px,-H*0.5); ctx.lineTo(px+L*0.07,0); ctx.lineTo(px,H*0.5); ctx.lineTo(px-L*0.05,0); ctx.closePath(); ctx.fill(); }
      ctx.globalAlpha=1;
    } else if (sp.pattern==='sunscale' || sp.pattern==='aurel'){
      const sg=ctx.createRadialGradient(L*0.1,-H*0.2,4,L*0.05,0,L*0.6);
      sg.addColorStop(0,'rgba(255,240,190,0.4)'); sg.addColorStop(0.5,'rgba(255,150,30,0.32)'); sg.addColorStop(1,'rgba(230,90,10,0.18)');
      ctx.fillStyle=sg; ctx.fillRect(-L*0.5,-H*0.6,L,H*1.2);
      ctx.strokeStyle='rgba(160,60,0,0.34)'; ctx.lineWidth=Math.max(1.4,L*0.006);
      for (let i=0;i<5;i++){ ctx.beginPath(); ctx.arc(L*0.34-i*L*0.15,0,H*0.52,Math.PI*0.62,Math.PI*1.38); ctx.stroke(); }
    } else if (sp.pattern==='fang'){
      ctx.globalAlpha=0.34;
      for (let i=0;i<5;i++){ const px=-L*0.3+i*L*0.15;
        ctx.beginPath(); ctx.moveTo(px,-H*0.5); ctx.lineTo(px+L*0.05,H*0.1); ctx.lineTo(px-L*0.04,H*0.5); ctx.lineTo(px-L*0.07,0); ctx.closePath(); ctx.fill(); }
      ctx.globalAlpha=1;
    }
    // wet highlight along the back
    const hg=ctx.createLinearGradient(0,-H*0.6,0,0);
    hg.addColorStop(0,'rgba(255,255,255,0.55)'); hg.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=hg; ctx.fillRect(-L*0.5,-H*0.62,L,H*0.5);
    ctx.restore();
  }

  // dorsal fin by type
  if (!sil){
    if (sp.fin==='saw'){
      ctx.fillStyle=cMid; ctx.globalAlpha=0.9; ctx.beginPath();
      ctx.moveTo(L*0.22,-H*0.44);
      for (let i=0;i<7;i++){ const px=L*0.22-i*L*0.075;
        ctx.lineTo(px-L*0.03,-H*(0.72-(i%2)*0.14)); ctx.lineTo(px-L*0.06,-H*0.46); }
      ctx.closePath(); ctx.fill(); ctx.globalAlpha=opts.alpha??1;
    } else if (sp.fin==='long' || sp.fin==='veil' || sp.fin==='fan'){
      finShape(ctx, L*0.05,-H*0.4, L*0.36, H*0.34, Math.PI+0.5+wag*0.2, cTop, 0.45);
      finShape(ctx, L*0.02,-H*0.42, L*0.42, H*0.4, Math.PI+0.32+wag*0.2, cBelly, 0.6);
    } else if (sp.fin==='glass'){
      finShape(ctx, L*0.08,-H*0.38, L*0.34, H*0.4, Math.PI+0.45, '#dffaff', 0.45);
    } else if (sp.fin==='swept'){
      finShape(ctx, L*0.14,-H*0.42, L*0.34, H*0.3, Math.PI+0.42, cTop, 0.72);
    } else {
      finShape(ctx, L*0.1,-H*0.4, L*0.28, H*0.3, Math.PI+0.4, cMid, 0.75);
    }
    // near pectoral + pelvic fins, translucent layered
    finShape(ctx, L*0.2, H*0.14, L*0.24, H*0.3, 0.7+wag*0.35, cBelly, 0.62);
    finShape(ctx, -L*0.08, H*0.4, L*0.22, H*0.26, 1.05+wag*0.2, cTop, 0.6);
  }

  // gill curve
  if (!sil){
    ctx.strokeStyle='rgba(60,30,0,0.45)'; ctx.lineWidth=Math.max(1.6,L*0.008);
    ctx.beginPath(); ctx.arc(L*0.3,0,H*0.46,Math.PI*0.6,Math.PI*1.42); ctx.stroke();
    ctx.strokeStyle='rgba(255,255,255,0.5)'; ctx.lineWidth=Math.max(1,L*0.004);
    ctx.beginPath(); ctx.arc(L*0.33,0,H*0.46,Math.PI*0.62,Math.PI*1.4); ctx.stroke();
  }

  // mouth (+ jaw teeth / whiskers)
  if (!sil){
    ctx.strokeStyle='rgba(70,35,10,0.8)'; ctx.lineWidth=Math.max(1.6,L*0.007); ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(L*0.5,H*0.02); ctx.quadraticCurveTo(L*0.42,H*0.1,L*0.36,H*0.09); ctx.stroke();
    if (sp.jaw){
      ctx.fillStyle='#f4ffe8';
      for (let i=0;i<5;i++){ const px=L*0.47-i*L*0.028;
        ctx.beginPath(); ctx.moveTo(px,H*0.05); ctx.lineTo(px-L*0.012,H*0.17); ctx.lineTo(px-L*0.024,H*0.05); ctx.closePath(); ctx.fill(); }
    }
    if (sp.whiskers){
      ctx.strokeStyle=sp.accent; ctx.lineWidth=Math.max(1.4,L*0.006);
      for (const s of [-1,1]){ ctx.beginPath(); ctx.moveTo(L*0.47,s*H*0.08);
        ctx.quadraticCurveTo(L*0.62,s*H*0.34,L*0.5,s*H*0.62); ctx.stroke();
        ctx.fillStyle=sp.accent; ctx.beginPath(); ctx.arc(L*0.5,s*H*0.62,Math.max(2,L*0.012),0,6.283); ctx.fill(); }
    }
  }

  // eye — big, glossy, alive
  if (!sil){
    const ex=L*0.37, ey=-H*0.15, er=Math.max(3,L*0.021);
    ctx.fillStyle='#fff8e8'; ctx.beginPath(); ctx.arc(ex,ey,er*1.25,0,6.283); ctx.fill();
    const eg=ctx.createRadialGradient(ex-er*0.3,ey-er*0.3,1,ex,ey,er);
    eg.addColorStop(0,'#5a3a10'); eg.addColorStop(0.6,'#241505'); eg.addColorStop(1,'#000');
    ctx.fillStyle=eg; ctx.beginPath(); ctx.arc(ex,ey,er,0,6.283); ctx.fill();
    ctx.fillStyle='rgba(255,255,255,0.95)';
    ctx.beginPath(); ctx.arc(ex-er*0.35,ey-er*0.4,er*0.34,0,6.283); ctx.fill();
    ctx.beginPath(); ctx.arc(ex+er*0.3,ey+er*0.35,er*0.16,0,6.283); ctx.fill();
    ctx.strokeStyle='rgba(90,50,10,0.6)'; ctx.lineWidth=Math.max(1.2,L*0.005);
    ctx.beginPath(); ctx.arc(ex,ey,er*1.25,0,6.283); ctx.stroke();
  }
  ctx.restore();
  // mouth world position (hook point), honouring flip
  const mx = opts.flip ? -L*0.52 : L*0.52;
  return { mouthX: x + Math.cos(angle)*mx, mouthY: y + Math.sin(angle)*mx };
}

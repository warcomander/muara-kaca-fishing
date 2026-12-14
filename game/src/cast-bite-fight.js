// cast-bite-fight.js — pure fishing logic: cast distance, the bite window,
// and the read-the-pattern fight. The fight rewards reading, not mashing:
// counter the telegraphed pattern, pump only while it rests, give drag on a
// dash. Mash SPACE and tension climbs until the line snaps. No DOM: Node-tested.

export const PATTERNS = ['LEFT_DASH','BOTTOM_PULL','CIRCLE','REST'];
export const PATTERN_LABEL = { LEFT_DASH:'LEFT DASH', BOTTOM_PULL:'BOTTOM PULL', CIRCLE:'CIRCLE', REST:'REST' };
export const PATTERN_COUNTER = {
  LEFT_DASH:'COUNTER RIGHT — hold D',
  BOTTOM_PULL:'LIFT — hold W / pump',
  CIRCLE:'STEER WITH IT — tap A then D',
  REST:'PUMP NOW — SPACE',
};

// Cast: power 0..1 -> landing x. Current Rod reaches further and steadier.
export function castLandingX(power, hasCurrentRod, wobble=0){
  const p = Math.max(0, Math.min(1, power));
  const reach = hasCurrentRod ? 760 : 620;
  const spread = hasCurrentRod ? 26 : 58;
  return Math.round(430 + p*reach + wobble*spread);
}
export function castQuality(power){ // sweet zone = soft landing, fish stay calm
  if (power>=0.45 && power<=0.8) return 'soft';
  if (power>0.8) return 'long';
  return 'short';
}

// Bite: seconds until the strike window opens; Glass Float widens the window.
export function biteDelaySeconds(quality, baitId, rand){
  const base = quality==='soft' ? 2.2 : quality==='long' ? 3.4 : 3.0;
  const baitBonus = baitId==='soft' ? -0.5 : baitId==='spinner' ? -0.3 : 0;
  return Math.max(1.2, base + baitBonus + rand()*2.4);
}
export function strikeWindowSeconds(hasGlassFloat){ return hasGlassFloat ? 1.15 : 0.72; }
export function strikeVerdict(elapsedInWindow, hasGlassFloat){
  if (elapsedInWindow < 0) return 'early';
  if (elapsedInWindow <= strikeWindowSeconds(hasGlassFloat)) return 'hooked';
  return 'late';
}

// Next fight pattern from species weights (never REST twice in a row).
export function nextPattern(weights, lastPattern, rand){
  let total = 0;
  for (const p of PATTERNS){ if (!(p==='REST' && lastPattern==='REST')) total += weights[p]||0; }
  let r = rand()*total;
  for (const p of PATTERNS){
    if (p==='REST' && lastPattern==='REST') continue;
    r -= weights[p]||0;
    if (r<=0) return p;
  }
  return 'REST';
}

export function newFight(species, kg){
  return {
    pattern:'REST', patternT:0, patternDur:1.1,
    tension:34, stamina:100, progress:0,
    strength: species.strength * (0.75 + kg*0.09),
    pumps:0, mashes:0, snapped:false, landed:false, escaped:false,
  };
}

// One fight tick. input: {left,right,lift,pumpPressed,pumpHeld,drag}
// Returns events list. dt in seconds.
export function fightStep(f, input, dt, gear={}){
  const events = [];
  if (f.snapped || f.landed) return events;
  f.patternT += dt;
  const reel = gear.balancedReel ? 0.68 : 1; // Balanced Reel: tension climbs slower
  const S = f.strength;
  const counterRight = input.right && !input.left;
  const counterLeft = input.left && !input.right;

  switch (f.pattern){
    case 'LEFT_DASH':
      if (input.drag){ f.tension -= 26*dt; f.stamina -= 3.2*dt; }
      else if (counterRight){ f.tension -= 7*dt; f.stamina -= 10.5*dt; f.progress += 2.2*dt; }
      else { f.tension += 30*S*reel*dt; f.progress -= 3.5*dt; }
      if (input.pumpPressed || input.pumpHeld){ f.tension += 16*S*reel*dt + (input.pumpPressed?3.5:0); f.mashes++; }
      break;
    case 'BOTTOM_PULL':
      if (input.lift){ f.tension -= 5*dt; f.stamina -= 11*dt; f.progress += 2.6*dt; }
      else if (input.drag){ f.tension -= 20*dt; f.stamina -= 2*dt; }
      else { f.tension += 24*S*reel*dt; f.progress -= 2.5*dt; }
      if (input.pumpPressed && !input.lift){ f.tension += 4; f.mashes++; }
      break;
    case 'CIRCLE':
      if (counterLeft || counterRight){ f.tension -= 6*dt; f.stamina -= 9.5*dt; f.progress += 2*dt; }
      else { f.tension += 18*S*reel*dt; }
      if (input.pumpHeld){ f.tension += 13*S*reel*dt; }
      break;
    case 'REST':
      f.tension -= 13*dt;
      if (input.pumpPressed){ f.stamina -= 14; f.progress += 8; f.pumps++; f.tension += 5; events.push('pump'); }
      else if (input.pumpHeld){ f.stamina -= 4.5*dt; f.progress += 3*dt; }
      break;
  }
  // slack line for too long lets it shake free
  if (f.tension < 4 && f.pattern!=='REST'){ f.progress -= 6*dt; }
  f.tension = Math.max(0, Math.min(112, f.tension));
  f.stamina = Math.max(0, Math.min(100, f.stamina));
  f.progress = Math.max(0, Math.min(100, f.progress));

  if (f.tension >= 100){ f.snapped = true; events.push('snap'); return events; }
  if (f.stamina <= 0 || f.progress >= 100){ f.landed = true; events.push('landed'); return events; }
  if (f.patternT >= f.patternDur){ events.push('pattern-end'); }
  return events;
}

export function patternDuration(pattern, strength, rand){
  const base = { LEFT_DASH:1.15, BOTTOM_PULL:1.5, CIRCLE:1.7, REST:1.25 }[pattern] || 1.3;
  return base * (1.12 - Math.min(0.35, strength*0.12)) * (0.85 + rand()*0.4);
}

export function tensionBand(tension){
  if (tension < 46) return 'safe';
  if (tension < 71) return 'watch';
  if (tension < 91) return 'critical';
  return 'snap-zone';
}

// market-gear-day.js — pure economy: fish prices, star quality, the three
// real upgrades, baits, and the day's-worth recap. No DOM: Node-tested.

export const GEAR = [
  { id:'currentRod',   name:'Current Rod',   price:250, desc:'Drift Cast rides ribbons, casts further' },
  { id:'balancedReel', name:'Balanced Reel', price:400, desc:'Precise drag, tension climbs slower' },
  { id:'glassFloat',   name:'Glass Float',   price:180, desc:'Wider bite window, clearer “!”' },
];
export const BAITS = [
  { id:'soft',    name:'Soft Bait',       price:0,  desc:'Calm green water, small bright fish' },
  { id:'glow',    name:'Glow Bait',       price:45, desc:'Deep fish rise to the light' },
  { id:'spinner', name:'Current Spinner', price:60, desc:'Predators strike in fast cyan water' },
];

export function gearById(id){ return GEAR.find(g=>g.id===id); }
export function baitById(id){ return BAITS.find(b=>b.id===id) || BAITS[0]; }

// Price = species base scaled by weight within its range, quality stars add.
export function fishPrice(species, kg, stars=3){
  const span = species.value[1]-species.value[0];
  const kgT = Math.max(0, Math.min(1, (kg-species.kg[0])/(species.kg[1]-species.kg[0])));
  const base = species.value[0] + span*Math.pow(kgT,0.8);
  const starMul = [0,0.8,0.95,1.1,1.3,1.6][Math.max(1,Math.min(5,stars))];
  return Math.max(5, Math.round(base*starMul));
}

export function qualityStars(species, kg){
  const t = (kg-species.kg[0])/(species.kg[1]-species.kg[0]);
  if (species.legendary) return 5;
  return t>0.82 ? 5 : t>0.6 ? 4 : t>0.36 ? 3 : t>0.16 ? 2 : 1;
}

export function canAfford(coins, price){ return coins >= price; }

export function buyGear(state, gearId){
  const gear = gearById(gearId);
  if (!gear) return { ok:false, reason:'unknown' };
  if (state.gear[gearId]) return { ok:false, reason:'owned' };
  if (!canAfford(state.coins, gear.price)) return { ok:false, reason:'coins' };
  state.coins -= gear.price;
  state.gear[gearId] = true;
  return { ok:true, gear };
}

export function buyBait(state, baitId){
  const bait = baitById(baitId);
  if (state.bait === baitId) return { ok:false, reason:'equipped' };
  if (!canAfford(state.coins, bait.price)) return { ok:false, reason:'coins' };
  state.coins -= bait.price;
  state.bait = baitId;
  return { ok:true, bait };
}

// Sell everything in the basket; returns coins gained.
export function sellBasket(state){
  const gained = state.basket.reduce((a,c)=>a+c.price,0);
  state.coins += gained;
  state.earnedToday += gained;
  state.basket = [];
  return gained;
}

export function dayWorth(state){
  const basketValue = state.basket.reduce((a,c)=>a+c.price,0);
  return {
    caught: state.caughtToday,
    kg: Math.round(state.kgToday*10)/10,
    basketValue,
    earned: state.earnedToday,
    total: state.earnedToday + basketValue,
    best: state.bestToday,
  };
}

// In-game clock: 06:00 -> 18:00. One game hour = 55 real seconds.
export const DAY_START = 6, DAY_END = 18, SECONDS_PER_HOUR = 55;
export function clockLabel(hourFloat){
  const h = Math.floor(hourFloat), m = Math.floor((hourFloat-h)*60);
  return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0');
}
export function dayPhase(hourFloat){
  if (hourFloat < 8.5) return 'morning';
  if (hourFloat < 14.5) return 'midday';
  if (hourFloat < 16.8) return 'afternoon';
  return 'dusk';
}

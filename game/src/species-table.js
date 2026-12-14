// species-table.js — the eleven estuary species, four fishing spots, and the
// pure tables that decide who bites where, at what depth, and at what hour.
// No DOM here: tests/wintest.mjs imports this file directly in Node.

export const DEPTHS = ['Surface', 'Shallow', 'Mid-water', 'Deep', 'Bottom'];

// pattern weights: how a species fights (LEFT_DASH / BOTTOM_PULL / CIRCLE / REST)
export const SPECIES = [
  { id:'glassfin', name:'River Glassfin', spot:'reed', depth:1, hour:[6,11], kg:[0.2,0.9], value:[35,55],
    body:0.26, tail:'fork', fin:'glass', pattern:'stripe', colors:['#bfeef2','#5fb8c9','#eafcff'], accent:'#2e7f96',
    fight:{LEFT_DASH:3,BOTTOM_PULL:1,CIRCLE:3,REST:3}, strength:0.55, blurb:'Transparent fins over a silver ribbon of a body.' },
  { id:'mudscale', name:'Mudscale', spot:'mud', depth:4, hour:[7,16], kg:[0.8,2.6], value:[45,75],
    body:0.36, tail:'round', fin:'short', pattern:'mud', colors:['#8a6b45','#5d4630','#c9a877'], accent:'#3d2c1c',
    fight:{LEFT_DASH:1,BOTTOM_PULL:5,CIRCLE:1,REST:3}, strength:0.8, blurb:'A broad mud-armoured head that pulls like a stone.' },
  { id:'emberfin', name:'Emberfin', spot:'mud', depth:2, hour:[10,16], kg:[0.5,1.6], value:[75,115],
    body:0.34, tail:'fork', fin:'saw', pattern:'ember', colors:['#ffb03a','#e85d1f','#ffe3a3'], accent:'#8f2d08',
    fight:{LEFT_DASH:5,BOTTOM_PULL:1,CIRCLE:2,REST:2}, strength:0.95, blurb:'Serrated dorsal fin, sudden orange dashes.' },
  { id:'nightwhisker', name:'Nightwhisker', spot:'junction', depth:3, hour:[16,18], kg:[1.2,3.4], value:[90,130],
    body:0.36, tail:'round', fin:'short', pattern:'glow', colors:['#3a4a7a','#232c52','#8fa3e8'], accent:'#bfe9ff', whiskers:true,
    fight:{LEFT_DASH:1,BOTTOM_PULL:5,CIRCLE:2,REST:2}, strength:1.05, blurb:'Long whiskers tipped with river-light.' },
  { id:'ribbondart', name:'Ribbon Dart', spot:'reed', depth:0, hour:[6,9], kg:[0.3,1.0], value:[70,110],
    body:0.2, tail:'ribbon', fin:'glass', pattern:'stripe', colors:['#ffd9ec','#f278b8','#fff0f8'], accent:'#a83a78',
    fight:{LEFT_DASH:2,BOTTOM_PULL:0,CIRCLE:6,REST:2}, strength:0.7, blurb:'A pink ribbon that circles the surface film.' },
  { id:'thornback', name:'Thornback', spot:'mud', depth:4, hour:[11,17], kg:[1.0,2.8], value:[110,160],
    body:0.34, tail:'spike', fin:'saw', pattern:'armor', colors:['#7d8a6a','#4c5a3e','#c4cfae'], accent:'#2c3623',
    fight:{LEFT_DASH:1,BOTTOM_PULL:4,CIRCLE:1,REST:4}, strength:1.1, blurb:'Armoured plates and a spine like a saw.' },
  { id:'bluecurrent', name:'Blue Current', spot:'junction', depth:2, hour:[12,17], kg:[0.9,2.4], value:[170,230],
    body:0.3, tail:'fork', fin:'swept', pattern:'current', colors:['#37c8e8','#1266a8','#c8f4ff'], accent:'#0a3d66',
    fight:{LEFT_DASH:5,BOTTOM_PULL:2,CIRCLE:2,REST:1}, strength:1.25, blurb:'A cyan spear that swims against the fast water.' },
  { id:'violetfan', name:'Violet Fan', spot:'reed', depth:1, hour:[15,18], kg:[0.6,1.8], value:[190,260],
    body:0.38, tail:'fan', fin:'fan', pattern:'spots', colors:['#b78ae8','#6a3fb8','#ecd9ff'], accent:'#3d1f73',
    fight:{LEFT_DASH:2,BOTTOM_PULL:1,CIRCLE:5,REST:2}, strength:1.15, blurb:'A fan tail opening like a violet flower.' },
  { id:'hollowfang', name:'Hollow Fang', spot:'junction', depth:3, hour:[16,18], kg:[2.0,5.2], value:[300,430],
    body:0.36, tail:'spike', fin:'swept', pattern:'fang', colors:['#5a6e5e','#2e4034','#a9c4a4'], accent:'#7dff9a', jaw:true,
    fight:{LEFT_DASH:5,BOTTOM_PULL:3,CIRCLE:1,REST:1}, strength:1.5, blurb:'Green eyes, a jaw of hollow teeth, long dashes.' },
  { id:'sunflare', name:'Sunflare Carp', spot:'golden', depth:2, hour:[15,18], kg:[2.4,5.6], value:[400,550],
    body:0.335, tail:'fan', fin:'long', pattern:'sunscale', colors:['#ffc93a','#e86a1c','#fff3b0'], accent:'#9c3d08',
    fight:{LEFT_DASH:3,BOTTOM_PULL:3,CIRCLE:2,REST:2}, strength:1.45, blurb:'Gold-red scales that flare when it leaps.' },
  { id:'aurel', name:'Aurel — Keeper of the Current', spot:'golden', depth:2, hour:[17,18], kg:[6.0,11.0], value:[1500,2500],
    body:0.335, tail:'veil', fin:'veil', pattern:'aurel', colors:['#ffe98a','#e8a81c','#fffbe0'], accent:'#fff2b0', legendary:true,
    fight:{LEFT_DASH:4,BOTTOM_PULL:4,CIRCLE:4,REST:1}, strength:1.9, blurb:'Scarf fins of translucent gold. The estuary keeps her.' },
];

export const SPOTS = [
  { id:'reed',     name:'Reed Bank',        key:'1', current:'green',  tint:'#1d7a6e', desc:'Calm green water, small bright fish' },
  { id:'mud',      name:'Mud Hollow',       key:'2', current:'green',  tint:'#5d6e3a', desc:'Slow muddy swirl, heavy bottom fish' },
  { id:'junction', name:'Current Junction', key:'3', current:'cyan',   tint:'#0f6e9e', desc:'Fast cyan current, predators run here' },
  { id:'golden',   name:'Golden Bend',      key:'4', current:'gold',   tint:'#8a6a1c', desc:'Gold food-swirl, rich and legendary fish' },
];

export function speciesById(id){ return SPECIES.find(s=>s.id===id) || SPECIES[0]; }
export function spotById(id){ return SPOTS.find(s=>s.id===id) || SPOTS[0]; }

// Weight of a species biting: right spot/depth/hour/bait/current all matter.
export function biteWeight(sp, spotId, depth, hour, baitId, currentKind){
  let w = 1;
  if (sp.spot === spotId) w += 9; else if (spotId==='golden' && sp.value[0]>=170) w += 2.5;
  const dd = Math.abs(sp.depth - depth);
  w += dd===0 ? 7 : dd===1 ? 2.5 : 0.2;
  const inHour = hour >= sp.hour[0] && hour <= sp.hour[1];
  w += inHour ? 6 : 0.15;
  if (baitId==='soft' && sp.depth<=1) w += 3;
  if (baitId==='glow' && sp.depth>=3) w += 4;
  if (baitId==='spinner' && sp.strength>=1.1) w += 4;
  if (currentKind==='gold' && sp.value[0]>=300) w += 4;
  if (currentKind==='cyan' && sp.strength>=1.2) w += 3;
  if (currentKind==='green' && sp.strength<0.9) w += 2.5;
  if (sp.legendary) w = (spotId==='golden' && hour>=17) ? w*0.16 : 0.001; // legendary stays rare
  return w;
}

export function pickSpecies(spotId, depth, hour, baitId, currentKind, rand){
  const weights = SPECIES.map(sp => biteWeight(sp, spotId, depth, hour, baitId, currentKind));
  const total = weights.reduce((a,b)=>a+b,0);
  let r = rand() * total;
  for (let i=0;i<SPECIES.length;i++){ r -= weights[i]; if (r<=0) return SPECIES[i]; }
  return SPECIES[SPECIES.length-1];
}

export function rollWeightKg(sp, rand){
  const t = Math.pow(rand(), 1.35); // most fish modest, a few giants
  return Math.round((sp.kg[0] + t*(sp.kg[1]-sp.kg[0]))*10)/10;
}

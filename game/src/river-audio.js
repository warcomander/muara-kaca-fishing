// river-audio.js — tiny synthesized WebAudio: cast whoosh, bobber plip,
// splash, bite ping, catch jingle. Starts only after first input; M mutes.

let ctx=null, muted=false;
export function audioInit(){
  if (ctx) { if (ctx.state==='suspended') ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx=null; }
}
export function audioToggleMute(){ muted=!muted; return muted; }
export function audioMuted(){ return muted; }

function tone(freq, dur, type='sine', gain=0.12, slideTo=null, delay=0){
  if (!ctx || muted) return;
  const t0=ctx.currentTime+delay;
  const o=ctx.createOscillator(), g=ctx.createGain();
  o.type=type; o.frequency.setValueAtTime(freq,t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30,slideTo),t0+dur);
  g.gain.setValueAtTime(0,t0);
  g.gain.linearRampToValueAtTime(gain,t0+0.015);
  g.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
  o.connect(g).connect(ctx.destination); o.start(t0); o.stop(t0+dur+0.05);
}
function noise(dur, gain=0.14, freq=900, delay=0){
  if (!ctx || muted) return;
  const t0=ctx.currentTime+delay;
  const len=Math.floor(ctx.sampleRate*dur);
  const buf=ctx.createBuffer(1,len,ctx.sampleRate);
  const d=buf.getChannelData(0);
  for (let i=0;i<len;i++) d[i]=(Math.random()*2-1)*(1-i/len);
  const src=ctx.createBufferSource(); src.buffer=buf;
  const f=ctx.createBiquadFilter(); f.type='bandpass'; f.frequency.value=freq; f.Q.value=0.8;
  const g=ctx.createGain(); g.gain.setValueAtTime(gain,t0);
  g.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
  src.connect(f).connect(g).connect(ctx.destination); src.start(t0);
}

export const sfx = {
  cast(){ noise(0.32,0.1,1400); tone(620,0.28,'sine',0.05,180); },
  plip(){ tone(520,0.16,'sine',0.14,190); noise(0.12,0.06,2000); },
  nibble(){ tone(880,0.07,'triangle',0.06); },
  bite(){ tone(1180,0.12,'triangle',0.16); tone(1560,0.16,'triangle',0.14,null,0.09); },
  hook(){ noise(0.2,0.16,700); tone(240,0.2,'sawtooth',0.06,420); },
  splash(big=false){ noise(big?0.7:0.4, big?0.26:0.15, 620); tone(160,0.4,'sine',0.1,60); },
  pump(){ tone(330,0.14,'triangle',0.1,520); },
  snap(){ tone(1400,0.1,'square',0.08,300); noise(0.18,0.12,2600); },
  coin(){ tone(1320,0.09,'triangle',0.12); tone(1760,0.16,'triangle',0.12,null,0.07); },
  catchJingle(){ [523,659,784,1046].forEach((f,i)=>tone(f,0.24,'triangle',0.13,null,i*0.1)); },
  buy(){ tone(784,0.12,'triangle',0.12); tone(1174,0.2,'triangle',0.12,null,0.09); },
};

# muara-kaca-fishing

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/warcomander/muara-kaca-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/warcomander/muara-kaca-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Muara Kaca — Secrets Beneath the Current.** A painterly tropical mangrove-estuary fishing game built around one idea no flat fishing game has: the **Living Current System**. Three rivers flow visibly inside the river — a fast cyan current where predators run, a calm green feeding water for small bright fish and soft bait, and a golden food-swirl eddy where rich fish gather and the legendary Aurel, Keeper of the Current, circles at dusk. Fish shadows gather inside the ribbons, your bait drifts with the water you cast into, and where you cast matters as much as when.

The full loop is playable with mouse and keyboard: **observe** four spots (Reed Bank, Mud Hollow, Current Junction, Golden Bend) across five depths and a living day clock from peach dawn to gold-teal dusk; **charge and cast** with a soft-landing sweet zone and a dotted trajectory; **drift** with the current while bubbles rise and a shadow closes on the bait; **strike** inside the flashing bite window (too early spooks it, too late loses it); then **fight by reading, not mashing** — the fish telegraphs LEFT DASH, BOTTOM PULL, CIRCLE or REST, and you counter with A/D steering, W lift, SPACE pump only while it rests, and SHIFT drag on a dash, watching line tension and fish stamina. Mash and the line snaps. Land it in a leaping splash with a catch card (species, kg, star quality, coin value), watch the catch counter and log climb, then **trade** at the right-side dock market — the water never leaves the frame — and buy three upgrades that genuinely change how you fish: the **Current Rod** (drift casts that ride the ribbons and reach further), the **Balanced Reel** (precise drag, tension climbs far slower), and the **Glass Float** (a wider bite window), plus soft, glow and spinner baits. At 18:00 the day's worth is reckoned — fish, kilos, coins, best catch — and the next dawn shifts the currents.

Eleven original species each have their own silhouette, tail, fins, scale pattern and fight personality — glass-finned River Glassfin, mud-armoured Mudscale, saw-finned Emberfin, glowing Nightwhisker, ribbon-tailed Ribbon Dart, armoured Thornback, cyan-spear Blue Current, fan-tailed Violet Fan, hollow-toothed Hollow Fang, gold-red Sunflare Carp, and Aurel with her translucent gold scarf fins — biting by spot, depth, hour, bait and current. Procedural canvas art with layered fogged mangroves, god rays, plankton and reflections; synthesized WebAudio (cast, plip, splash, catch jingle, M to mute); fully offline static files, no build step, no network.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Controls: hold SPACE/click to charge, release to cast · 1–4 spot · Q/E depth · SPACE strike and pump · A/D steer · W lift · SHIFT drag · B dock market (S sell, 1–3 gear, Z/X/C bait) · M mute.

Tests (bite tables by spot/depth/hour/bait/current, living-current drift, reader-vs-masher fight simulation, prices and economy):

```sh
node tests/wintest.mjs
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=t8eh7z42&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>

# Alien V3.1 Alpha.3 + Alpha.4
Preview only. Baseline 102717c7677d770f17cd5399304d095204a152a4 (Alpha.2 R2).
- Original three-layer cached pixel scenery across ten stages; existing terrain/platform collisions and hazards unchanged. No new external assets.
- Ten original boss silhouettes, visible cannon, warning phase glow; original boss health, patterns, warning times/projectile speeds and caps maintained.
- Animation: running/air legs, recoil, muzzle flashes, enemy movement/attack/impact states, separate enemy entry cue, impact sparks, original explosions, boss defeat animation before result, restrained reduced-motion-aware shake. Six weapon SFX and hit/pickup effects use existing Web Audio synthesis; existing music unchanged.
- Enemy positions only from stage 3 onward receive small alternating offsets (+/-12px), heavy units on those stages get a minimum 0.85s initial cooldown on screen entry. First two stages remain exact engine parity with Alpha.2. All stage enemy counts and damage budgets unchanged.
- Existing save key, ten stages, four difficulties, six weapons, controls, settings and navigation retained. Offline cache version changed; procedural visuals no longer require previous unused background/sprite PNGs. Previous bundles and assets retained for rollback.
- Run `node alpha4-test.cjs` in this directory or by path. 40 stage/difficulty runs, exact frame parity for first two stages (8 runs), 240 weapon tests, terrain/hazards/HP/count/caps, 40 mock render frames. Real device and disconnected PWA acceptance remain separate.
- Source branch alien-alpha not changed, following gh-pages-only preview scope. Subsequent source rebuild must incorporate these changes before replacing preview.

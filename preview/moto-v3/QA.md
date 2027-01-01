# V3.0 Alpha.3 + Alpha.4 — engine regression
Run: `node preview/moto-v3/regression.cjs` from repository checkout.
Node VM executes the actual game scripts with a mock DOM; not a physical-device test.
- Moto: 1,000 dual-input sequences; heat, lane change, legacy save isolation; 30 track/mode/difficulty race simulations, 30 finished, 2 total falls. All finishers recorded three ordered split times; ghost storage and interpolation checked; medal endpoints checked. Driver uses lane-planning AI and periodic boost, not a human skill/difficulty rating. Medal thresholds are provisional design values.
- Swarm: 1,000 short taps; cooldown buffer; rotation; 200 stage/difficulty simulations, up to 12 seconds each; 4 independent enemy roles and 26,112 multi-dive ticks. Five boss HP values unchanged (34,54,74,94,114). All five telegraphs and shot patterns checked. Support drone collection and support projectile checked. Optional bonus checks 15 targets and preserved life count. These are not 200 complete stage clears.
- Original icons, manifests, modes, save keys and existing controls retained. Ghost data uses separate keys. Bonus/combo points extend scoring; historical scores preserved but not necessarily comparable.
- Preview SW cache version 300a4, scoped to each preview. iPhone standalone/offline acceptance remains a real-device test.

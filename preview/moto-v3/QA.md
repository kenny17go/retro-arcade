# V3.0 Alpha.1 + Alpha.2 — engine regression
Run from repository checkout: `node preview/moto-v3/regression.cjs`.
Tests run against the actual game scripts in a Node VM with mock DOM; not browser or physical device tests.
- Moto: 1000 paired gas/boost input sequences, heat warning and release cooling, continuous lane and legacy save isolation; 30 built-in track × difficulty race simulations, 30 finished, 2 total falls. The test driver uses the existing lane-planning AI and periodic boost, so these are not human difficulty ratings.
- Swarm: 1000 isolated quick taps, cooldown input buffer, resize motion/coordinates, 200 stage × difficulty simulations of up to 12 seconds each; four distinct roles observed, 26,556 simulation ticks with at least two diving enemies; original five boss HP unchanged (34,54,74,94,114). No claim of 200 full clears; life count deliberately high for engine testing.
- Original icons copied byte-for-byte. Preview SW cache uses registration scope; original localStorage values are read as fallback, new records are written to V3 keys.
- Original modes, maps, scores and difficulty choices retained; game physics changes may make historical best times non-comparable.

# Garden V2.0 Alpha.3 + Alpha.4
- 50 original, independently authored campaign wave/lane scenarios; five environments, existing nine plants and nine enemies, four difficulty multipliers unchanged.
- Campaign test: node campaign-test.cjs 3. 600 of 600 level/difficulty/seed combinations cleared by at least one of two rule-based strategies. Second strategy retries losses using legal inputs, threat-aware defense and the same initial seed. Auto-collection enabled; policy can see the next two waves, so the result proves sampled playable routes, not human difficulty, not an exhaustive solvability guarantee. See campaign-results.json. 
- Input regressions: node test.cjs — 1,000 repeated input assertions and nine scripted scenarios passed.
- Stage rules: valid and distinct wave/lane configurations; blocked/inactive cells reject planting; night disables sky sun; newspaper acceleration once and dancer backup once; endless spawns; practice completion does not alter career storage.
- Offline: 15 cache asset paths verified; cache namespace isolated from production. Real iOS Safari/PWA device verification still needed.
- Only preview/garden-v2/ changed. Existing visual/audio assets reused, no external assets or paid services added.
- Browser test caught a reference error in the plant drawing branch; fixed by restricting the rage overlay to zombie drawing. Added render-test.cjs, with 102 mocked-canvas frame calls across all 51 stage paths. Cache revision a4r1 forces updated renderer assets.

# Garden Defenders V2.0
Released from user-approved Alpha.4.1. Gameplay, 50 original stages, 5 worlds, four difficulties, nine plants/enemies, practice/endless, mobile input and artwork are unchanged from the accepted candidate.
- Input: 1,000 assertions and 9 scripted scenarios passed; 51 stage render paths / 102 frames passed.
- Alpha campaign: 600/600 sampled level/difficulty/seed combinations won by at least one of two strategies (auto-collect and limited wave lookahead; not proof of universal solvability); see preview test evidence.
- Release migration: merge legacy and preview progress on first load, preserving maximum unlocked level (including 51), score and per-level stars. Original keys remain untouched; subsequent release saves use independent keys. Old stars retain their historical meaning, not a new clear.
- Existing PWA manifest identity retained; 16 scoped assets checked. Separate production and preview caches.
- Rollback: branch backup/garden-v1-before-v2, commit 2139a434b6f0b38c2c13af12c1cdb071749e3078. Restore the garden directory from that commit and refresh the garden and lobby service-worker cache versions; do not reset the shared branch or other games.

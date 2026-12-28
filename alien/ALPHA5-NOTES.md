# Alien V3.1 Alpha.5 — controls
- Preview only. Baseline c177fb23431a236cc8c31f7f3d05fa8431fc4bc5.
- Landscape default large: visible D-pad ×1.25, fire ×1.30, jump ×1.25 compared with Alpha.4. All three hit targets ×1.10 relative to visible diameter, with safe-inset and small-screen caps. Standard and XL controls available in home settings and pause dialog; preference stored independently of existing game-save data. Portrait size and positioning preserved.
- Independent Pointer Events IDs, capture and releases. Cancel, loss of capture, pause, blur, pagehide and orientation changes clear stale input. Keyboard, directions and game-frame input semantics unchanged.
- No new image/audio/game assets, no engine/art/difficulty changes. New versioned bundle and service worker precache. Prior assets retained for rollback.
- `node alpha5-test.cjs` verifies unchanged engine, audio, artwork and frame update, mock pointer-handler multi-touch/release/cancel/orientation/setting checks, and 72 mathematical screen-size/inset layout combinations. Local Chromium binary unavailable, so these are not a hardware or mobile-browser emulation pass. Deployed browser and iOS hardware tests separate.
- gh-pages preview only; source branch alien-alpha unchanged.

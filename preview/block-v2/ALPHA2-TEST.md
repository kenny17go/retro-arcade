# Maze + Block Alpha.2
- `node --check` passed on all JS files; 2,032 deterministic input/movement assertions passed including 250 repeated keyboard/touch controller sequences, four maze difficulty settings, all 244 pellets reachable, repeat timing and single hard drop, pause and scoped cache paths.
- `layout-test.html` runs 16 same-origin iframe viewport and synthetic input cases. Not physical iOS testing.
- V14 sources and saved sessions remain untouched. V2 uses separate progress and scores; previous score records intentionally not mixed with new difficulty/handling.

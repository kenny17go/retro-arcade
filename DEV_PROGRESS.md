# Retro Arcade / Tank Legends Beta · 2026-12-14
僅 Beta，未通過 iPhone Safari 驗收前不得升正式版。
## 研究與授權
完整 clone https://github.com/hec9527/BattleCity @ 62d7bc667709c33b7c008a2049e2d30cb8f032fd。
npm install --ignore-scripts --legacy-peer-deps，npm run build 成功，PWA 預快取 6 項。Chromium 桌機、觸控視窗啟動冒煙測試。上游沒有 npm test，test 為搖桿範例。原控制器和全域事件、固定圖集及視窗耦合，無法直接換入本作 21×15 格與隊友狀態。
port.ts 沿用 util/index 的 AABB 和 randomInt、object/ticker，改編 entity-moveable 轉向對格與位移、enemy-controller 偏向目標的隨機方向。Copyright (c) 2022 hec9527，完整 MIT 見 public/MIT.txt。上游圖片、地圖、聲音未確認獨立授權，一律未用。另兩個參考庫未取碼。畫面為原創 Canvas 程序繪圖，無外部素材。Vite、Prettier (MIT) 與 TypeScript (Apache-2.0) 僅開發用。
## 第一階段
核心、地形、原創封面與戰場繪圖已寫入。50 張地圖初步通路檢查成功。待整合 UI、操作、存檔、PWA、測試及預覽。

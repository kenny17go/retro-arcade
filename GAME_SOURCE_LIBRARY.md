# Retro Arcade 開源遊戲引擎索引
2026-12-16｜與 ASSET_LIBRARY.md 雙軌研究；本表是候選，不代表授權已核實、已試玩或已整合。

## 強制開發流程
1. 每款新遊戲先讀本索引、ASSET_LIBRARY.md、DEV_PROGRESS.md；同步搜尋可試玩的完整開源網頁遊戲及免費素材。
2. 核實原始 repo、固定 commit、LICENSE、第三方依賴及圖像/音樂/商標的獨立授權。公開原始碼不等於允許重用；無明確授權不得複製。
3. 檢查核心玩法、測試、維護狀態、手機觸控、效能、離線及靜態部署相容性。優先 HTML5 Canvas + TypeScript/Vite，不引入 Phaser 或付費依賴。
4. 比較直接重用、移植及自行開發；記錄選擇理由。保留必要 copyright、LICENSE、NOTICE，記錄來源 commit、使用檔案、修改內容及依賴版本。不得直接沿用商業遊戲角色、商標、音樂或未授權素材。
5. 原創化名稱、美術、音樂及 UI；大廳純美術橫幅與遊戲首頁標題封面分離，版本由程式顯示。
6. 獨立 PWA scope、存檔鍵、離線快取；iPhone/iPad/桌面測試、CI、部署讀回；保留已發布遊戲及存檔。零額外費用、noindex。
7. 更新本索引與 DEV_PROGRESS.md；素材另記 ASSET_LIBRARY.md。未實際驗證不得標為完成。

## 候選（待逐項核實）
| 遊戲 | 原始碼 | 試玩候選 | 研究重點 |
|---|---|---|---|
| 08 迷宮小精靈 | https://github.com/hammadshakeelai/pacman | https://hammadshakeelai.github.io/pacman/ | 優先候選：迷宮移動、敵人 AI、觸控、測試 |
| 08 | https://github.com/pacmanjs/pacmanjs.github.io | https://pacmanjs.github.io/ | 多關卡、簡化架構 |
| 08 | https://github.com/philipptrenz/pacman | 待查 | 模組化地圖及角色 |
| 09 方塊物語 | https://github.com/Zpd8x/Tetris-Web | https://zpd8x.github.io/Tetris-Web/ | 優先候選：旋轉、暫存、競速、PWA |
| 09 | https://github.com/tilman-schieber/jtris | https://gh.tschieber.de/jtris/ | TypeScript/Vite、多模式 |
| 09 | https://github.com/0xsalt/tetris-demo | 待查 | 7-bag、旋轉、落地延遲 |
| 10 極速公路及未來遊戲 | https://github.com/freemany/gamedoh | https://freemany.github.io/gamedoh/ | 共用引擎與多類型遊戲，逐項核實 |

所有候選的連結有效性、授權、功能與實際程式品質均待重新查核；目前未採用任何外部程式碼。

## 後續研究紀錄格式
遊戲編號／候選網址／查核日期／固定 commit／授權與第三方授權／實測功能／技術相容性／重用範圍／決策與原因／測試結果／部署狀態。

### 原創品牌與玩法規範（2026-12-16）
依使用者確認，雙軌研究不得變成開源遊戲搬運集合。重用成熟底層技術與合法素材，但每款須有實質自製內容：專屬角色或視覺設計、原創封面、統一 Retro Arcade UI、獨立關卡或玩法特色、原創音樂音效優先。免費素材可混合自製內容，不要求固定比例；不得僅換名稱或外皮。研究決策記錄重用與自製範圍，驗收時確認品牌一致性與各遊戲辨識度。08 優先自製迷宮、敵人造型及關卡主題；09 優先自製方塊視覺、消除特效及挑戰模式（具體設計待驗收）。

### 08／09 經典復刻例外（2026-12-16）
使用者確認小精靈與俄羅斯方塊採大家熟悉的經典外觀及版本，不強制創新玩法、角色或複雜特殊機制。08 優先黑底藍迷宮、黃色圓形角色、四色幽靈、豆子與經典追逐；09 優先標準七種方塊、10×20 棋盤、經典配色及經典模式。上述細節為開發預設，可依實測調整。自製圖形、合法程式及原創音效，不擷取商業原版資產或商標。Retro Arcade 品牌特色保留於大廳、封面、UI、觸控、PWA、存檔及品質；此例外優先於先前08/09強制自製特殊玩法的規劃，其他遊戲原創規範不變。

### 08/09 初次整合（2026-12-16）
maze-alpha 新增 maze/ 與 block/，來源 hammadshakeelai/pacman@eb338b520ff5d88e909776b0f41be0a1265cb86b、Zpd8x/Tetris-Web@66ecc2fcdb91c01fec01e27e78627ccff15906ca，已讀原始 MIT LICENSE 並保留。重用 JS 核心、觸控、戰績；新增品牌、霓虹 CSS、方塊漸層、manifest、SVG icon、獨立 SW 生成及 preview workflow。暫保留原生 JS 避免未驗證移植破壞玩法，尚未完成 TypeScript、完整中文化、原創音樂、雙封面、三主題、遊戲中途續玩或實機測試。未修改正式大廳。CI 與部署需查核；不宣稱正式版完成。

### 10 Moto Cross 候選
Planck.js https://github.com/piqnt/planck.js 車輪關節候選；Excitebike https://joshbrading.com/excitebike 玩法參考；Moto Racer https://github.com/lrusso/MotoRacer 物理參考。未導入第三方程式；Alpha 0.1 自製簡化物理基準。授權與固定版本待導入前核實。

### 2026-12-19｜11 星光馬戲團、12 星際大蜜蜂
檢索 dannam83/Wall_E_Ball（反彈移動）、ChristianOellers/Silent-Space（實驗射擊）。玩法不完全符合，未核實完整再發布權，無移植。沿用靜態原生 Canvas JS，觸控和鍵盤共用輸入，兩個資料夾各自部署至 preview/ 下，game.js 以 bee 常數切換，同步修改兩份。無第三方依賴。

# Retro Arcade / Tank Legends Beta · 2026-12-14
僅 Beta，未通過 iPhone Safari 驗收前不得升正式版。
## 研究與授權
完整 clone https://github.com/hec9527/BattleCity @ 62d7bc667709c33b7c008a2049e2d30cb8f032fd。
npm install --ignore-scripts --legacy-peer-deps，npm run build 成功，PWA 預快取 6 項。Chromium 桌機、觸控視窗啟動冒煙測試。上游沒有 npm test，test 為搖桿範例。原控制器和全域事件、固定圖集及視窗耦合，無法直接換入本作 21×15 格與隊友狀態。
port.ts 沿用 util/index 的 AABB 和 randomInt、object/ticker，改編 entity-moveable 轉向對格與位移、enemy-controller 偏向目標的隨機方向。Copyright (c) 2022 hec9527，完整 MIT 見 public/MIT.txt。上游圖片、地圖、聲音未確認獨立授權，一律未用。另兩個參考庫未取碼。畫面為原創 Canvas 程序繪圖，無外部素材。Vite、Prettier (MIT) 與 TypeScript (Apache-2.0) 僅開發用。
## 第一階段
核心、地形、原創封面與戰場繪圖已寫入。50 張地圖初步通路檢查成功。待整合 UI、操作、存檔、PWA、測試及預覽。

## 第二階段
已整合五種模式、四難度、關卡解鎖、最高分與最近十局、編輯器、操作與音量、合成音效、離線建置、noindex。自動保存至已解鎖關卡，未保存關內位置。雙人同機需鍵盤或手把。每關重置生命與升級，連關累計分數。隨機生存以第 50 關強度為上限。
npm test、npm run build 成功，50 張不重複與清磚後通路、末敵擊殺勝利、基地歸零失敗、1000 張生成圖、AI、計時、碰撞與升級通過。非 50 關全程通關。mobile.py Chromium 844×390、667×375、1024×768、390×844、1280×800 走過啟動、自訂圖存取、暫停恢復、離線重載；前四組 CDP 雙點觸控。待 CI、預覽及實機。

## Beta 預覽
https://tank-legends-beta.folksycockatoo128.chatgpt.site 已由平台確認部署成功，僅擁有者可用。未發布正式版。
GitHub Actions 頁面實查成功，#1 (4a5703a，49213686924) 11 秒、#2 (7e2f767，49213806621) 12 秒。含 npm ci、核心測試、TypeScript、Vite 及 Beta 成品封裝，瀏覽器測試另於本機執行。
## 實機清單與後續
- Safari 橫向開啟並旋轉，確認瀏海、底部手勢條不遮擋。
- 左手轉向穿窄道，右手連射，交替放開兩指，確認不黏鍵。
- 靜音與音量、切背景自動暫停、重試、過關自動銜接及重整解鎖。
- 加入主畫面，先連線啟動完成，再飛航模式冷啟動，檢查登入頁及快取。
- 尚待實體手把、雙人、後段難度與長局效能。優先處理實機回報與 AI 繞障、難度曲線，再決定是否升版。

## Beta 1.1 手機橫向顯示與手勢
移動 HUD 與暫停至左右側，保留操作空間及原比例。遊戲內抑制連點與縮放，不改大廳與遊戲規則。npm test、npm run build、mobile.py 6 組 Chromium 尺寸通過。932×279 視窗戰場由約 326×233 增至 391×279。四組橫向觸控連點黑邊四次比例維持 1，重新驗證搖桿與射擊、暫停及離線重載。待 iPhone 實機複測 ChatGPT 內嵌檢視器與 Safari，外層工具列不受網頁控制。


## GitHub Pages Beta 預覽
https://kenny17go.github.io/retro-arcade/preview/ 已上線。gh-pages 分支 53d46d759ebd6da83f5b3e67f7eff47b8e1067c4 僅發布 preview/ 靜態成品並保留 noindex，公開免登入。Pages 部署 #1 (49220618542)。npm test、npm run build 通過。未登入 GET 200，線上 8 個檔案逐一比對與 dist 一致。自動瀏覽器直連回 ERR_EMPTY_RESPONSE，待 iPhone Safari 實玩。新網域不會讀取舊私人站存檔。後續更新需另同步 gh-pages 的 preview/，main 工作流僅建置。未升正式版。

## Beta 1.2 · GitHub Pages /preview/
僅同步 GitHub Pages，gh-pages e6a1a68ea36c0404eaf17588f1352a636e15d5bc。保留 1.1 戰場大小、碰撞範圍、三點生命及原存檔。
- 敵我子彈半幀檢查、一對一抵銷，藍白火花。坦克外觀 +15%，子彈 12→14，履帶、後座、受擊閃色、重甲血格、護盾、爆炸煙塵和分層音效。受擊無敵 48 幀，支援裝置有震動。
- 六秒連擊每階加 50 分、單次上限加 200，受傷重算。生涯通關一星、基地無損二星、再加全隊無傷三星；依模式、難度、關卡分別保存最高星數。
- 大廳讀取快取後顯示離線狀態，更新後重開可載入。npm test、npm run build 通過。mobile.py 在本機相同子路徑 Chromium 六尺寸均通過斷網重載與離線關頁重開，包含 5 組觸控，未代表 Safari 實機。
- 下一步在 iPhone Safari 加入主畫面後連線開一次，確認 BETA 1.2 和已可離線遊玩，再飛航模式重啟。驗收連射抵銷是否過強、受擊辨識與後段三星難度，未升正式版。

## Beta 1.3 · 五個戰區與加分挑戰
GitHub Pages gh-pages 0cc07a309868abcae6327aa6e39e823ba576c72e，只更新 /preview/，保留原戰場大小、碰撞、原關卡種子與存檔。松林防線、赤砂峽谷、極光冰原、霓虹港灣、火山要塞各十關；天氣特效不影響物理。
- 生涯與生存從第 5 關加入金邊精英，較高耐久與射速，擊破另加 150 分。自訂地圖不套用精英或挑戰。
- 第 10、20、30、40、50 關分別抵銷三次、三連擊、基地無損、擊破三精英、全隊無傷。達成並通關 +500，生涯記錄 ◆，未達成仍可過關。生存每五十波輪替。
- ❄ 凍結敵車四秒（已發射的子彈繼續移動），» 全隊速射七秒。暫停可查看說明。
- npm run build、npm test 通過，含 50 關精英排程與基本勝敗、五項加分成功與失敗、道具時效。mobile.py 在本機以測試存檔分別開啟五個挑戰關與第一關，六種 Chromium 尺寸均可離線重開。尚待 iPhone Safari 驗收、逐關完整實戰、難度平衡與長局效能。未升正式版。

## Beta 1.4 · 首領戰
gh-pages e5b5d4b29f033d5f204219d0f2cf547208b5d13b 僅 /preview/。第 10、20、30、40、50 關最後一台改為首領，生存每五十波輪替。依序二連發、衝刺、間歇護盾、四向齊射、半血狂暴。登場 75 幀保護，專屬血條，額外 1000 分，原加分挑戰保留。首領擴大外觀與受擊區，沿用單格移動碰撞避免卡在窄道。
npm test、npm run build、五種首領 Chromium 繪製及六組尺寸離線重開通過。尚未實機全程通關。下階段驗收首領難度、窄道視覺重疊、Safari 操作與離線。未經確認不得升正式版。

## Beta 1.5 · 遊戲說明
僅更新 GitHub Pages /preview/，gh-pages c47c18e3312bed1f3ae5ac52234313768604aeb9。大廳與暫停選單可查閱鍵盤、觸控、手把、規則、道具、敵軍、首領、評分。依輸入裝置預選，鍵位表與設定同步，無更改遊戲規則或存檔。
npm test、npm run build、mobile.py 六尺寸 Chromium 通過，涵蓋八頁切換、互換鍵位、暫停返回、離線重開說明。短橫向畫面可滑動右欄閱讀。待 iPhone Safari 與實體手把驗收。

## 正式版 V1.0 與第二款遊戲
使用者已確認上架。gh-pages 1f5437d 正式版位於 https://kenny17go.github.io/retro-arcade/ ，/preview/ 保留 Beta 1.5。npm test、build、六尺寸 mobile.py 通過，同一瀏覽器測試存檔承接、兩區離線重開成功。正式八檔線上核對通過。兩區共用同源 localStorage、獨立 SW 快取。主畫面獨立環境可能需要重建進度。
第二款暫名蒼潮飛行隊 α 0.1，gh-pages 09557bd，https://kenny17go.github.io/retro-arcade/preview/sky/ 。sky/ 獨立 Canvas、TypeScript，沿用 shared.ts 音效與存檔，npm run build:sky 產生 sky-dist。直向相對拖曳、方向鍵、自動射擊、暫停、單關六波與首領。兩檔線上比對通過。Chromium 觸控開局、暫停、恢復、腳本方向鍵至首領、失敗重試通過。未驗證完整勝利及實機。下一步調整難度、道具與飛機畫面，再規劃遊戲大廳與獨立離線。未發布第二款正式版。
部署注意：保留 gh-pages 根目錄、preview/ 與 preview/sky/ 三區。不要只用單一 dist 覆蓋整棵樹。

## 蒼潮飛行隊 Alpha 0.2
gh-pages 6056641，只更新 /preview/sky/。原創螺旋槳戰機、轉向傾斜、六種出場排列、四引擎旗艦、命中閃光、受擊保護圈、彈道和音效。每三架交替掉 W（雙僚機 12 秒）及 +（修復一點，上限四點）。保留單指相對拖曳、鍵盤、最高分。
TypeScript、Vite、坦克回歸測試通過。Chromium 390×844 觸控開局與暫停、方向鍵操作、加速模擬六波後擊破首領並重試成功。待 iPhone 真機與道具平衡、獨立離線、後續關卡。未升正式版。

## 蒼潮飛行隊 Alpha 0.2.1
gh-pages 9a4507d。可見頁面短暫 blur 僅清除鍵盤狀態，保留 hidden、pagehide 和手動暫停。忽略暫停鍵自動重複。不改畫面或玩法。TypeScript、Vite、sky_test.py Chromium 測試通過，包含模擬失焦、尺寸變化、觸控拖曳、手動與背景暫停、首領通關。尚待 iPhone 實機確認原情境。

## 蒼潮飛行隊 Alpha 0.3
使用者確認 0.2.1 操作順暢，保留 blur 處理與相對拖曳。gh-pages fabdd0a，僅 /preview/sky/。P 升級三階、W 平行或扇形雙僚機 12 秒、＋修復。迴旋可按鈕、第二指點畫布或空白鍵，清除當下紅彈、保護 66 幀、冷卻 600 幀。新增橙色快速機、兩波艦艇與一艘航母、墜落碎片、海島植被。仍是單關預覽。
tsc、Vite、坦克測試、sky_test.py Chromium 模擬成功。驗證僚機偏好、雙指迴旋與主指捕捉、焦點和暫停、P1 到 P3、六波及首領通關。下一步 iPhone 實測迴旋誤觸、火力平衡，後續再做多關與離線。

## 蒼潮飛行隊 Alpha 0.3.1
gh-pages e49b734。Chromium 重現拖曳中用第二指按迴旋未產生 click；改用 pointerdown 即時發動，保留鍵盤及輔助點擊，放大按鈕並顯示旋轉中與冷卻。sky_test.py 已加實際按鈕單指與拖曳雙指測試，兩者均在放開前啟動，冷卻、暫停、通關也通過。待 iPhone 實機複測。

## 蒼潮飛行隊 Alpha 0.3.2
gh-pages bde4c56。預設右手操控，左下角半透明圓形迴旋鍵。大廳和暫停選單可改左手操控，按鈕移至右下，azure.leftPilot 記住偏好。保留拖曳、第二指、空白鍵、冷卻機制。TypeScript、Vite、Chromium 390×844 雙側定位、重載保存、暫停切換、右手拖曳左手迴旋與通關測試成功。待實機確認拇指位置。

## 蒼潮飛行隊 Alpha 0.4 • 2026-12-14
使用者已確認 0.3.2 操作順手。保留慣用手、迴旋、暫停、僚機偏好。gh-pages ec24968 僅更新 /preview/sky/，保留 noindex，未改正式版與坦克預覽。Pages 加 ?v=04 入口與六個檔案逐一比對建置內容相符。
五關各六波與專屬首領。珊瑚海峽／蒼鷹、夕照群礁／赤隼、極光冰灣／白鯨、雨夜軍港／雷鴞、熔岩群島／焰凰。通關保存 azure.campaign 解鎖與各關最佳，可選關重玩。進度限當前裝置與瀏覽環境，不保存關內即時狀態。
npm run build:sky 產生獨立 manifest、圖示與依內容更新的 azure: 快取，首次連線等待「已可離線遊玩」。本次無新增第三方程式或素材，沿用專案繪圖及音效。
本機 tsc --noEmit、Vite、npm test 通過。sky_test.py Chromium 手機模擬 390×844 與 390×750 通過左右手、雙指、冷卻、暫停與焦點。離線重載後加速逐幀模擬 30 波及 5 首領通關，關閉分頁後離線重開讀回分數、解鎖並重玩第二關。未驗證實機或本次 Actions。
下一步以 iPhone Safari 加入主畫面，在主畫面版連線確認就緒後，飛航模式冷啟動並驗證進度及操控，收集後兩關難度回饋。

## 蒼潮飛行隊 Alpha 0.5 • 2026-12-14
使用者提供 0.4 第五關全線制霸畫面，7550 分，剩餘 4 機。僅更新 /preview/sky/，gh-pages eb3f851、677a04f。原創 Canvas 像素機體與特效，沿用 shared.ts，無新增第三方素材或依賴。
出擊前選海燕（原火力）、金翼（3、5、7 路）、紫電（三倍單發、逐級加速、P3 雙側支援）。azure.model 保存選擇，暫停不可換機。保留 azure.campaign、azure.best 與操作設定。五種首領翼形與引擎，半血冒煙、命中音、擊破後 52 幀連爆。通關仍以關卡為單位。
tsc、Vite、npm test、sky_test.py 通過。Chromium 手機模擬離線三機各過五關，共 15 場，含雙指、暫停、重新開頁重玩與機型保存。舊版轉新版測試重現 HTTP 快取混用舊 HTML，改為安裝時 reload 取資源並更新快取鍵。以 0.4 建置連線載入，寫入模擬第五關 7550 分與左手偏好，替換為 0.5 建置、更新 SW、斷網重載，驗證新選單、分數、進度、偏好皆通過。
下階段先實測 iPhone Safari 連線重開更新與飛航模式冷啟動、測試不同機型平衡。尚未驗證本次 Actions 或 0.5 實機。

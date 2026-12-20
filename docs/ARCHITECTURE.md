# Magic-Cube 架構說明

## 核心分工

- Vue 3 + Composition API：以宣告式元件替代手動 DOM 建立與重建。
- TypeScript strict：限制模組介面及計時狀態；vue-tsc 會獨立檢查型別，Vite 負責打包，不依賴 TS 型別提供執行期驗證。
- Vue Router Hash：使用 # 路由處理 GitHub Pages 靜態網站重新整理。
- 原生 CSS：Phase 7 拆分設計變數、基礎樣式、版面、共用元件及頁面樣式；維持低依賴，不引入 Tailwind CSS 或 shadcn-vue。

## 計時及打亂

Timer 類別只持有 idle/inspecting/running/stopped 與毫秒數，依賴單調時鐘 performance.now()。Vue composable 使用 requestAnimationFrame 更新文字，停止時重新取樣，元件卸載後取消畫面更新。長按 Space 不重複觸發；其他互動元件保留原生鍵盤行為。計時中離開頁面先確認，拒絕後維持計時。停止時計入本次開始時的場次並保存當次打亂，成功或失敗均可繼續練習，觀察模式預設關閉，開啟後依序進入 inspecting、running、stopped；滿 15 秒判 +2，滿 17 秒判 DNF，使用者仍可還原或取消練習。判定在真正開始還原時取樣，觀察與還原分開儲存，不把觀察算入時間。僅為練習模擬，不宣稱完整符合比賽流程。

打亂為休閒練習用隨機轉動序列（可選 10/20/25/30 步），禁止相鄰同面與三個同軸轉動。此演算法不等同 WCA random-state scrambling。

## 公式資料

既有原始公式遷移至 TypeScript 型別陣列；圖片原樣移至 public/images。以類別與 id 作為案例識別。搜尋區分大小寫的轉動語意，並處理不同撇號及小寫寬層轉法。依空白分隔的記號數（含整顆換面）進行篩選與排序。只測試資料讀取、數量和圖片路徑，不驗證公式解法。

## 情境圖與未來動畫擴充

目前 FormulaCard 與 TrainingView 共用 CaseImage，以靜態圖片顯示案例；公式資料與呈現分離，category + id 作為穩定識別及收藏依據。依作者決定，本輪延後動畫，不引入 cubing.js / Three.js，也不建立暫時無使用者的抽象介面。若未來需要，新增獨立播放器元件，於使用者開啟時才載入；直接接收既有案例資料，額外的起始狀態或動畫呈現資訊使用可選且獨立的資料結構。保留現有靜態圖與降級路徑，不改動 119 筆公式、圖片或收藏主鍵。

## 本地資料

採用原生 IndexedDB，不額外引入 Dexie 或 Pinia。設定仍以 localStorage 儲存 theme、practice-session、inspection-enabled、scramble-length。

| Store     | 主鍵 | 資料                                                                                         |
| --------- | ---- | -------------------------------------------------------------------------------------------- |
| sessions  | id   | 場次名稱、建立時間；預設場次 ID 為 default                                                   |
| solves    | id   | sessionId、durationMs、penalty、inspectionMs、scramble、createdAt；索引 sessionId、createdAt |
| learning  | key  | category:caseId、reviewCount、streak、lastRating、lastReviewedAt、dueAt；索引 dueAt          |
| favorites | key  | category:caseId 複合識別、createdAt                                                          |

- `src/db/practiceDb.ts` 管理版本（v3）及交易；v1 升級使用 cursor 補上 penalty: none、inspectionMs: null，v3 新增 learning store 及 dueAt 索引，其他資料原樣保留，成功以 transaction complete 為準，未來遷移只能修改 upgrade transaction，不清空既有資料。
- `usePractice` 使用 Vue provide/inject、shallowRef 快照及序列化操作，分頁重新聚焦時更新。資料庫失敗仍可計時，未提交成績放在記憶體待儲存清單，重試保留相同 ID。
- `services/backup.ts` 驗證外部 JSON 格式版本、欄位、主鍵唯一及成績關聯。合併匯入在單一交易內完成，同 ID 保留本機資料，不覆寫也不清空。新版匯出 v3、支援 v1/v2 舊備份升級；備份資料不包含本地偏好。
- `services/statistics.ts` 負責有效成績、PB、平均、近期及最佳 Ao5/Ao12；+2 只改計算值，保留原始時間，DNF 可作一個最差值，兩筆以上 DNF 則平均為 DNF。手動判定只更新 penalty 欄位。練習規則參考 WCA A4d、9f8–9f9，不模擬多重罰時、DNS 或完整競賽程序。
- 列表每次顯示 20 筆，可載入更多；目前資料量預期較小，因此採完整本機快照，必要時再評估索引分頁與增量統計。

## 自評訓練及複習

- TrainingView 與原有公式庫共享靜態情境圖片元件，頁面按需載入。訓練答案以條件渲染隱藏；隨機模式有多個候選時避免立即重複，同 ID 的 F2L/OLL/PLL 以分類區分。
- services/learning.ts 為純邏輯：指定或隨機選題、收藏/待複習/未練習篩選、分類學習統計與固定間隔排程。連續熟練間隔 1/3/7/14/30/60/90 天；不熟悉 10 分鐘、有點熟悉 1 天，二者均重置 streak。此為自評練習，非公式驗證或標準化記憶模型。
- 每案例聚合進度、不保存完整逐次歷史。DB 在單一 readwrite transaction 取得最新 progress 再更新，防止跨分頁評分遺失；完成交易後才更新 Vue 快照。儲存失敗顯示錯誤並允許再評，不先顯示成功；同一題成功評分後不能重複點擊，除非重新開始下一次練習。
- 以瀏覽器時間戳排程，開啟頁面或聚焦時重新檢查，每 15 秒更新待複習數量；不發送背景通知、不使用伺服器。備份相同 key 合併時保留本機進度。

## 教學、離線與載入效能

- GuideView 提供 Cross、F2L、OLL、PLL 的概念、目標與練習入口。原轉法面板與學習指南共享既有轉法說明資料，補充觀看方向、中間層及整顆換面概念。不增加自動解算、公式驗證或 3D。
- 指定頁面、轉法面板、備份驗證按需載入，與原有圖片 lazy loading 搭配。一般首頁不下載訓練、指南、全部圖片、備份或 Service Worker。原始圖片保持不變。
- Vite 在建置完成後掃描最終 dist 內容，scripts/offline-build.ts 自動產生 sw.js，使用版本雜湊、完整資源清單及每個檔案 SHA-256；下載期間若版本不一致或被導向登入頁，安裝失敗而非宣稱就緒。
- 使用者手動開啟後才註冊 Service Worker，分批下載本機靜態資源。快取鍵含 scope 與版本，僅攔截已知同來源靜態檔案及範圍內的首頁導覽。不攔截外部請求，不快取 IndexedDB 資料或備份內容。
- 新版完整安裝後等待舊分頁離開再啟用，不使用 skipWaiting，也不強制重新整理；啟用時只清除同 scope 的舊版快取。狀態檢查藉由 MessageChannel 確認清單是否完整；清除下載不清除本地資料庫。使用者可重新下載修復遭驅逐的離線檔案。
- 不引入 PWA 套件、不新增 App 安裝提示；需 HTTPS（或 localhost），開發伺服器不啟用。瀏覽器可能回收快取，外部連結仍需要網路。GitHub Pages 子路徑以相對資源與 scope 支援。

## UI/UX 與設計系統

- `assets/styles/main.css` 集中引用 tokens、base、layout、components、pages 五組樣式；新增頁面優先使用共用色彩、字級、間距、邊框與元件樣式。淺色為預設，保留已保存的 theme 偏好，深色使用相同版面及完整主題色。
- 桌面使用頂部主導覽，窄視窗使用手機底部導覽；公式分類維持獨立 Hash 路由，內頁使用 F2L 藍色、OLL 黃色、PLL 紅色與文字共同識別。分類進度由本機 learning 資料計算，不使用示範數字。
- HomeView 使用計時工作台與次要統計，專注模式只調整呈現，不重建計時狀態。HistoryView 及 HomeView 共用 SolveTrend。services/trend.ts 產生最近 24 筆場次成績的時間序列（+2 納入有效時間，DNF 為斷點）；原生 Canvas 依資料、尺寸與主題更新，提供可展開的文字資料，不引入圖表依賴。
- 公式庫、公式訓練、學習指南及練習紀錄沿用同一套卡片及表單樣式；CaseImage 保持靜態與原始圖檔，未實作 3D。
- 原生 dialog 提供轉法說明、Esc 關閉與焦點管理；保留 Space 計時語意，對話框及表單控制不觸發計時。布局與互動測試覆蓋 320、768、1440 像素及兩種色彩主題。

## 測試與部署

Vitest 測試時間計算、狀態、休閒打亂限制、搜尋及資料遷移；Playwright 驗證真實 Chromium 操作、路由、圖片、手機版、鍵盤和提示。CI 執行格式、lint、測試與正式建置。GitHub Pages workflow 只允許手動從 main 發布，避免直接改動既有線上網站。

## 後續素材授權整理

素材改用來源明確的教學圖片，保留 119 組既有案例、公式、圖片路徑、靜態 CaseImage 及按需載入機制。轉換與授權細節參閱 [ASSETS.md](../ASSETS.md)，不影響歷史發布紀錄。

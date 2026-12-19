# Magic-Cube 架構說明

## 核心分工

- Vue 3 + Composition API：以宣告式元件替代手動 DOM 建立與重建。
- TypeScript strict：限制模組介面及計時狀態；vue-tsc 會獨立檢查型別，Vite 負責打包，不依賴 TS 型別提供執行期驗證。
- Vue Router Hash：使用 # 路由處理 GitHub Pages 靜態網站重新整理。
- 原生 CSS：保留原本介面，僅修補影響使用的問題。Tailwind CSS 或 shadcn-vue 後續視 UI 改版需求導入。

## 計時及打亂

Timer 類別只持有 idle/running/stopped 與毫秒數，依賴單調時鐘 performance.now()。Vue composable 使用 requestAnimationFrame 更新文字，停止時重新取樣，元件卸載後取消畫面更新。長按 Space 不重複觸發；其他互動元件保留原生鍵盤行為。計時中離開頁面先確認，拒絕後維持計時。停止時計入本次開始時的場次並保存當次打亂，成功或失敗均可繼續練習，競賽模式尚未實作。

打亂為休閒練習用隨機轉動序列，禁止相鄰同面與三個同軸轉動。此演算法不等同 WCA random-state scrambling。

## 公式資料

既有原始公式遷移至 TypeScript 型別陣列；圖片原樣移至 public/images。以類別與 id 作為案例識別。搜尋區分大小寫的轉動語意，並處理不同撇號及小寫寬層轉法。只測試資料讀取、數量和圖片路徑，不驗證公式解法。

## 本地資料

Phase 2 採用原生 IndexedDB，不額外引入 Dexie 或 Pinia。設定仍以 localStorage 儲存 theme 與 practice-session。

| Store     | 主鍵 | 資料                                                                  |
| --------- | ---- | --------------------------------------------------------------------- |
| sessions  | id   | 場次名稱、建立時間；預設場次 ID 為 default                            |
| solves    | id   | sessionId、durationMs、scramble、createdAt；索引 sessionId、createdAt |
| favorites | key  | category:caseId 複合識別、createdAt                                   |

- `src/db/practiceDb.ts` 管理版本（v1）及交易，成功以 transaction complete 為準，未來遷移只能修改 upgrade transaction，不清空既有資料。
- `usePractice` 使用 Vue provide/inject、shallowRef 快照及序列化操作，分頁重新聚焦時更新。資料庫失敗仍可計時，未提交成績放在記憶體待儲存清單，重試保留相同 ID。
- `services/backup.ts` 驗證外部 JSON 格式版本、欄位、主鍵唯一及成績關聯。合併匯入在單一交易內完成，同 ID 保留本機資料，不覆寫也不清空。備份資料不包含主題與目前場次偏好。
- `services/statistics.ts` 負責 PB 及近期 Ao5/Ao12，目前所有成績為普通有效成績，尚未提供 Inspection、+2 或 DNF。
- 列表每次顯示 20 筆，可載入更多；目前資料量預期較小，因此採完整本機快照，必要時再評估索引分頁與增量統計。

## 測試與部署

Vitest 測試時間計算、狀態、休閒打亂限制、搜尋及資料遷移；Playwright 驗證真實 Chromium 操作、路由、圖片、手機版、鍵盤和提示。CI 執行格式、lint、測試與正式建置。GitHub Pages workflow 只允許手動從 main 發布，避免直接改動既有線上網站。

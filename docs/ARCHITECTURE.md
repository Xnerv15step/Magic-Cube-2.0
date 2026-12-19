# Phase 1 架構說明

## 核心分工

- Vue 3 + Composition API：以宣告式元件替代手動 DOM 建立與重建。
- TypeScript strict：限制模組介面及計時狀態；vue-tsc 會獨立檢查型別，Vite 負責打包，不依賴 TS 型別提供執行期驗證。
- Vue Router Hash：使用 # 路由處理 GitHub Pages 靜態網站重新整理。
- 原生 CSS：保留原本介面，僅修補影響使用的問題。Tailwind CSS 或 shadcn-vue 後續視 UI 改版需求導入。

## 計時及打亂

Timer 類別只持有 idle/running/stopped 與毫秒數，依賴單調時鐘 performance.now()。Vue composable 使用 requestAnimationFrame 更新文字，停止時重新取樣，元件卸載後取消畫面更新。長按 Space 不重複觸發；其他互動元件保留原生鍵盤行為。計時中離開頁面先確認，拒絕後維持計時。歷史紀錄及競賽模式未在此階段實作。

打亂為休閒練習用隨機轉動序列，禁止相鄰同面與三個同軸轉動。此演算法不等同 WCA random-state scrambling。

## 公式資料

既有原始公式遷移至 TypeScript 型別陣列；圖片原樣移至 public/images。以類別與 id 作為案例識別。搜尋區分大小寫的轉動語意，並處理不同撇號及小寫寬層轉法。只測試資料讀取、數量和圖片路徑，不驗證公式解法。

## 本地資料

Phase 1 僅保留原 localStorage 的 theme 鍵並安全處理讀寫失敗。進入收藏、學習進度、成績等功能時建立 IndexedDB（優先評估 Dexie）、資料版本、交易與 JSON 匯入/匯出。尚無持久化計時紀錄，不引入後端。

## 測試與部署

Vitest 測試時間計算、狀態、休閒打亂限制、搜尋及資料遷移；Playwright 驗證真實 Chromium 操作、路由、圖片、手機版、鍵盤和提示。CI 執行格式、lint、測試與正式建置。GitHub Pages workflow 只允許手動從 main 發布，避免直接改動既有線上網站。

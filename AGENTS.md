# Magic-Cube 開發規範

- 目前採 Vue 3 Composition API、TypeScript strict、Vite；保持依賴精簡，不為尚未實作的功能預先安裝套件。
- Phase 7 已完成全站 UI/UX：維持淺色預設與完整深色模式，採用原生 CSS、共用設計變數與響應式版面；不引入 Tailwind CSS 或 shadcn-vue。功能與核心邏輯仍優先，未來新增頁面沿用既有設計系統。
- 原始 F2L、OLL、PLL 共 119 組公式由專案作者提供。情境圖採「一小時學盲解」授權素材，記錄於 ASSETS.md；不得擅自修改公式或更換素材。經作者同意的圖片調整須維持同一案例 ID、公式、情境、素材授權與來源清單。
- 程式、檔案及型別命名使用英文；重要業務邏輯、設計理由、限制、特殊情況及開發文件採繁體中文。不逐行翻譯程式碼，不堆疊無意義註解。
- 純邏輯放在 services/utils，Vue 元件負責渲染與互動。跨頁狀態有實際需求時才評估 Pinia。
- 非營利、本地優先，不要求帳號或後端；設定用 localStorage，練習紀錄、場次、收藏與進度使用原生 IndexedDB，提供資料備份、匯入與版本遷移。
- 3D 轉動動畫是後續選擇性擴充，Phase 4 已延後，不列為 3.0 正式發布條件。保留有授權來源的靜態圖片；評估 cubing.js/Three.js，公式動畫須按需載入，避免每張卡片建立 WebGL。
- 離線支援使用原生 Service Worker、Cache Storage 與建置產物清單；僅使用者手動下載，不快取非靜態資料、不清除 IndexedDB 或其他網站快取，不強制重載正在練習的頁面。
- 將新依賴的用途、版本及風險寫入文件，提交 lockfile；測試等工具不進入正式瀏覽器程式。
- 修改後執行 npm run lint、npm run format:check、npm test、npm run build 及適用的 E2E 測試。失敗須修復或清楚記錄，不得宣稱未跑過的測試已通過。
- 使用獨立分支及 PR，不直接修改 main 或變更 GitHub Pages 設定。正式發布前確認 Pages 設定及路徑。
- Git Commit 採英文類型前綴與繁體中文說明（例如 `feat: 新增公式動畫`）；PR、版本更新及維護文件以繁體中文撰寫。
- 專案自行開發之程式碼採 PolyForm Noncommercial；第三方素材與套件保留原作者授權，不可混用或宣稱原創。

# 魔方 CFOP 公式練習網站

Magic-Cube 是一個免費、無須註冊的 CFOP 公式查詢與魔術方塊練習工具。此分支是 3.0 的第三階段開發版本，尚未正式發布。

## 功能

- F2L（41 組）、OLL（57 組）、PLL（21 組）共 119 組公式及原始情境圖片。
- 依案例編號（如 F01、OLL-21、T-Perm）或轉動記號片段即時搜尋，區分 R 和 r 並支援等價寬層記號。
- 點擊公式及打亂文字複製，遇到瀏覽器權限問題顯示失敗提示。
- 可選 10、20、25、30 步的休閒練習打亂（預設 20 步）（避免同面重複與同軸冗餘），並非正式競賽的均勻隨機狀態打亂。
- 首頁計時器：按空白鍵或計時按鈕開始／停止，計時中不允許更換打亂，離開前提示確認；完成時間可透過提示複製。
- 可選 15 秒觀察模式；滿 15 秒判定 +2，滿 17 秒判定 DNF，仍可繼續還原。歷史成績可手動修正判定，原始時間不受影響。
- IndexedDB 本地資料庫：每次停止自動儲存成績及當次打亂，支援練習場次建立、改名、PB、近期及最佳 Ao5 / Ao12、有效成績平均、DNF 次數、刪除紀錄。
- 公式收藏及各分類的收藏、記號數篩選和排序；版本化 JSON 備份與合併匯入（保留同 ID 的本機資料）。
- 淺色／深色模式、偏好記憶、轉動代號說明、基本手機版相容性。
- 公式分類頁可透過網址分享及重新整理。

## 練習模式說明

本工具以日常練習為主，觀察罰時及 Ao5 規則參考 [WCA Regulations](https://www.worldcubeassociation.org/regulations.html) A4d、9f8–9f9；Ao12 沿用去掉一個最好及最差值的方式。成績以百分秒截斷，平均以百分秒四捨五入。DNF 計入嘗試次數但不列入 PB 與有效成績平均。本工具未模擬完整正式競賽流程、累加多重罰時、DNS、長時間成績精度規則或 random-state 打亂；手動更改判定是練習用途。公式記號數計入 x/y/z 換面與半轉記號，不是正式 HTM。

## 開發與執行

需要 Node.js 22.13+ 的 22.x 版本或 Node.js 24+（亦支援 20.19+ 的 20.x 版本）及 npm。

```bash
git clone https://github.com/Xnerv15step/Magic-Cube-2.0.git
cd Magic-Cube-2.0
# 若查看開發中的 3.0，切換至該 PR 的開發分支
npm ci
npm run dev
```

Vite 顯示本地網址後，即可用瀏覽器開啟。不需要後端、資料庫伺服器或帳號。

```bash
npm run typecheck   # Vue 與 TypeScript 型別檢查
npm run lint        # 程式碼檢查
npm run format:check
npm test            # 單元測試
npm run build      # 建置正式網站至 dist/
npm run preview    # 預覽正式建置
npx playwright install chromium
npm run test:e2e    # Chromium 瀏覽器測試
```

## 架構

```text
public/images/      原始 F2L、OLL、PLL 情境圖
src/
  assets/styles/    基本樣式、主題與響應式處理
  components/       公式卡片、轉動代號等共用元件
  views/            首頁、公式庫與練習紀錄
  db/               IndexedDB 版本、資料交易與儲存操作
  composables/      Vue 互動及生命週期
  services/         計時、打亂、搜尋、統計與備份驗證
  data/             原始公式資料
  types/            共用 TypeScript 型別
  utils/            剪貼簿與設定儲存
  router/           Hash 路由
tests/              單元測試與瀏覽器測試
.github/workflows/  CI 與手動 Pages 發布
```

- [開發規範](AGENTS.md)
- [技術架構](docs/ARCHITECTURE.md)
- [開發路線圖](ROADMAP.md)
- [更新紀錄](CHANGELOG.md)

## 本地資料使用注意事項

IndexedDB 依據網站來源與瀏覽器設定檔隔離，不需要伺服器或登入。開發預覽站、正式網站與本機開發網站的資料彼此獨立。清除網站資料、使用無痕模式或更換裝置可能造成資料遺失；請定期透過練習紀錄頁匯出 JSON。資料庫 v2 自動升級 v1，保留所有舊成績並補上正常判定及空白觀察時間。新版匯出 JSON v2，仍可讀取 v1 備份。若舊版分頁尚開啟，請重新整理。備份包含全部場次、成績與收藏，不含主題及其他偏好；匯入上限 20 MB 且每種類型最多 50,000 筆。匯入只新增未存在的 ID，既有資料不覆寫；尚未儲存的計時會保留於當前頁面的待儲存清單，關閉前請先重試。

## 部署

目前正式版本維持不動。開發分支測試完成、合併後，若要使用 GitHub Actions 靜態發布，需先確認 GitHub Pages 的來源設定為 GitHub Actions，再於 main 手動執行 Deploy GitHub Pages workflow。不可將未建置的 Vue 原始碼直接當成正式網站部署。

## 授權與素材

原版 README 標示 MIT License，但尚未有正式 LICENSE 檔；待作者確認後補齊。原始公式與圖片內容維持原樣，第三方素材來源及再散布權利待作者補充，並非由本次遷移重新授權。

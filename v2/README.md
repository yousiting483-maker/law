# 法律闖關 V2

城市地圖式的法律生活遊戲「小安的夏末」。純前端靜態網站，不需要編譯、不需要安裝套件。以電腦橫式畫面為主。

## 檔案結構

```
index.html            遊戲主畫面：城市地圖、四角介面、案件視窗、事件對話、標題畫面
css/styles.css        基礎樣式與案件畫面（配色、字體、動畫在最上面的 :root）
css/docs.css          擬真證據文件、律師桌面與資料夾
css/map.css           城市地圖、地點名牌、月曆、帳本、資訊面板
css/story.css         標題畫面、事件對話、地圖選擇模式、案件視窗、尾聲
js/story.js           進入點＋故事主線：時間軸、事件對話、存檔、結算
js/map.js             地圖控制器：地點資料、拖曳縮放、選擇模式、翻頁
js/ambient.js         地圖環境動畫：車流、雲影、噴水池、飛鳥
js/npc.js             人物肖像（房東、店長、學姊……）
js/engine.js          案件引擎：蒐證、諮詢、候診、資料夾、拼圖、結局、案情卡
js/docs.js            擬真證據文件（LINE、打卡單、網銀……）
js/character.js       蒐證房間裡的角色（SVG）
js/util.js            小工具
js/scenes/            案件劇本（deposit 押金、wage 欠薪；index.js 註冊）
assets/map/city.webp  城市地圖插畫
assets/wage/bg.webp   飲料店員工休息室插畫
art-samples/          生圖樣張與提示詞（不會被遊戲載入）
故事規劃.md           主線事件鏈與四個案件的設計
```

## 主線怎麼改

- 時間軸在 `js/story.js` 最上面的 `TL`：每一步有日子、地點、人物、對話、選項。
- 選項的 `fx` 會設定旗標（例如 `repaired`、`ot`），案件劇本用動作上的 `need:"旗標"` 決定那個蒐證動作會不會出現，`judge` 也可以讀旗標。
- 地點座標在 `js/map.js` 的 `LOCS`（地圖圖片寬高的百分比）。
- 進度存在瀏覽器的 localStorage（`lawgame-v2-save`），標題畫面可以「繼續」或「重新開始」。

## 本機預覽

用了 ES modules，**不能直接雙擊 index.html 開啟**，要用本機伺服器：

```powershell
npx http-server@14.1.1 . -p 5174 -c-1
```

然後打開 http://localhost:5174

## 部署

整個資料夾直接丟上任何靜態網站服務即可：Vercel、Netlify、Cloudflare Pages、GitHub Pages。不需要設定 build 指令，輸出目錄就是這個資料夾。

## 新增場景

1. 複製 `js/scenes/wage.js` 成新檔，改掉劇情資料（蒐證點、證據、律師問題、要件、路線、結局、案情卡）。
2. 在 `js/scenes/index.js` 匯入並註冊，`on` 設成 `1`。
3. 想要專屬機制，可以用 `events`（到某個分鐘觸發事件）和動作上的 `until`（過了某個分鐘就失效）。

## 外部資源

字體來自 Google Fonts，圖示來自 Phosphor Icons（unpkg CDN），需要網路。

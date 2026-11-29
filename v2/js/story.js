// 故事主線「小安的夏末」：時間軸、事件對話、存檔、案件與地圖之間的切換、尾聲結算
import { $, $$, esc, IC, SMALL_CLAIM_FEE } from "./util.js";
import { createMap, LOCS, dateOf } from "./map.js";
import { startCase, caseItems } from "./engine.js";
import { NPC, cameo } from "./npc.js";
import { mini, docHtml } from "./docs.js";

const SAVE = "lawgame-v2-save";
const START_MONEY = 8000, TOTAL = 46;
const FLAG_KEYS = ["repaired", "angry", "ot", "notice", "saved", "diag", "nosign", "signed", "scammed", "escrow", "call165", "fee", "hacker", "legacyNoCrash"];
const OLD_EVENTS = ["prologue", "intrude", "overtime", "quit", "payday", "wage", "deposit", "finale"];
const CASE_NAME = { wage: "欠薪案", deposit: "押金案", crash: "車禍案", shop: "網購案" };

/* ===== 時間軸 =====
   kind：talk 對話事件｜phone 手機通知（自動跳出）｜case 完整案件｜scene 只蒐證的現場｜scam 網購倒數小遊戲
         report 派出所報案｜mediate 車禍調解會｜finale 尾聲
   when：這一步要不要出現（例如沒被騙就不用去報案）
   選項：fx 設定旗標、ledger 記一筆錢 [[說明, 金額]]、item 拿到一份證據 */
const TL = [
  { id: "prologue", day: 1, loc: "uni", npc: "senior", kind: "talk", tod: "day", todLabel: "白天・開學第一天", title: "學姊的法律筆記本", teaser: "法律服務社在擺攤，學姊招手要你過去。", goal: "去大學找學姊",
    lines: [
      { who: "nar", t: "開學第一天，法律服務社的攤位前，一個學姊朝你招手。" },
      { who: "npc", t: "學弟，你在外面租房子、晚上還在打工對吧？這本法律筆記本送你。" },
      { who: "npc", t: "記住一件事：遇到麻煩，先留證據，再找人問。把資料整理好再去，免費諮詢 15 分鐘就夠用。" },
      { who: "npc", t: "地圖上墨綠色名牌的地方，都是可以求助的：區公所、勞工局、法院、律師事務所。" }],
    choices: [{ t: "收下筆記本，謝謝學姊", r: [{ who: "npc", t: "有事就來大學找我。祝你這學期順順利利！" }],
      teach: { h: "先留證據，再找人問", t: "對話紀錄、照片、收據都是證據。用文字溝通，會比口頭講更有保障。" } }] },

  { id: "intrude", day: 3, loc: "home", npc: "landlord", kind: "talk", tod: "dusk", todLabel: "傍晚・下課後", title: "誰進了我的房間？", teaser: "下課回家，房間好像有人進來過。", goal: "下課了，回家看看",
    montage: ["開學第一週，課排得很滿。"],
    lines: [
      { who: "nar", t: "下課回到租屋處，你發現書桌上的東西被移動過，垃圾桶也被清空了。" },
      { who: "nar", t: "桌上壓著一張紙條：「幫你換了燈泡。林」" },
      { who: "me", t: "房東沒說一聲就進來了？" },
      { who: "nar", t: "你走進浴室，發現牆角又在滲水，壁癌比上個月更大片了。" }],
    q: "你要怎麼做？",
    choices: [
      { t: "拍下房間現況，用 LINE 請房東以後先通知，順便報修浴室漏水", fx: { repaired: 1 },
        r: [{ who: "me", t: "（傳 LINE）房東您好，今天回家發現您進了房間，以後進房前請先通知我。另外浴室牆壁一直滲水，附上照片，麻煩找人來修。" },
            { who: "npc", t: "好啦，下次會先講。漏水我再找人看看。" }],
        teach: { h: "房東不能隨便進房", t: "租約期間，房間由房客使用。房東未經同意進入，可能構成侵入住居（刑法第 306 條）。用文字把事實和要求寫清楚，紀錄就會留下來。" },
        item: { c: "deposit", k: "lineS", cap: "這段 LINE 對話會一直留在你的手機裡" } },
      { t: "直接打電話罵房東", fx: { angry: 1 },
        r: [{ who: "me", t: "（電話）你憑什麼隨便進我房間！" },
            { who: "npc", t: "房子是我的，我進去看看不行嗎？你講話客氣一點！" },
            { who: "nar", t: "電話被掛斷了。氣消了以後你才想到：剛剛什麼都沒留下，浴室漏水也忘了講。" }],
        teach: { h: "吵架不會留下紀錄", t: "口頭爭執很難當證據，還會讓之後的協商更困難。比較好的做法是冷靜下來，用文字寫清楚事實和要求。" } },
      { t: "算了，不想跟房東吵", fx: {},
        r: [{ who: "nar", t: "你把紙條丟進垃圾桶，告訴自己沒什麼大不了。浴室的漏水，也就這樣擱著了。" }],
        teach: { h: "沉默也有代價", t: "沒有通知房東修繕，之後壁癌變嚴重，房東可能說是你弄壞的。發現問題就用文字通知，是保護自己最簡單的方法。" } }] },

  { id: "overtime", day: 5, loc: "tea", npc: "boss", kind: "talk", tod: "night", todLabel: "夜晚・22:00 打烊", title: "打烊後的盤點", teaser: "店長說今天打烊後要盤點。", goal: "晚上去茶語時光上班",
    lines: [
      { who: "nar", t: "晚上十點，茶語時光打烊了。你正準備打卡下班。" },
      { who: "npc", t: "大家先別走，今天要盤點，大概弄到十一點半。" },
      { who: "npc", t: "不算錢喔，大家都這樣，幫忙一下。" },
      { who: "nar", t: "同事阿哲看了你一眼，聳聳肩。" }],
    q: "你要怎麼做？",
    choices: [
      { t: "留下來，但先記下時間，並在群組問「盤點算加班嗎？」", fx: { ot: 1 },
        r: [{ who: "me", t: "（在排班群組）盤點算加班嗎？" },
            { who: "npc", t: "不算啦，大家都這樣，幫忙一下。" },
            { who: "nar", t: "你 22:02 先打卡，留到 23:32 才離開，並把群組訊息截圖。阿哲拿出先前的盤點紀錄，和你逐筆核對：連同今晚，8 月已累計約 6 小時。你也把這份明細存下來。" }],
        teach: { h: "盤點也是工作時間", t: "雇主要求留下來做的事，都算工作時間，要照時薪給工資。一天工作超過 8 小時（勞基法第 30 條），超過的部分才是加班，要另外加給（第 24 條）。記下時間、留下訊息，之後才有辦法主張。打卡紀錄不一定等於實際工時，被要求打卡後留下來，要另外留下時間證據。" },
        item: { c: "wage", k: "ot", cap: "已存進證據：8/21 無薪盤點的群組紀錄" } },
      { t: "說明自己有事，準時下班", fx: {},
        r: [{ who: "me", t: "店長，我今天有事，先走了。" }, { who: "npc", t: "……好啦，隨便你。" },
            { who: "nar", t: "店長臉色不太好看，但你準時打卡下班了。" }],
        teach: { h: "可以拒絕不給錢的加班", t: "延長工時要雇主和勞工都同意，而且一定要給加班費。拒絕時最好也留下文字紀錄，避免之後被說是曠職。" } },
      { t: "默默留下來做完", fx: {},
        r: [{ who: "nar", t: "你一路盤點到快十二點，回家時腿都痠了。這一個半小時，沒有留下任何紀錄。" }],
        teach: { h: "沒有紀錄，就很難要回來", t: "盤點也是工作時間，應該給工資。可是沒有留下時間、沒有訊息，之後想主張就很困難。" } }] },

  /* ---- 車禍線 ---- */
  { id: "accident", day: 12, loc: "cross", npc: "driver", kind: "scene", c: "crash", tod: "dusk", todLabel: "傍晚・上班途中", title: "上班途中的擦撞", teaser: "騎車去打工的路上，一台左轉的轎車擦撞了你。", goal: "十字路口：趁現場還在，把證據留下來",
    montage: ["一個星期過去了。", "傍晚，你騎車趕去打工……"] },

  { id: "hospital", day: 12, loc: "hosp", npc: "doctor", kind: "talk", tod: "night", todLabel: "夜晚・急診", title: "急診室", teaser: "手肘還在流血，先去醫院處理傷口。", goal: "去醫院處理傷口",
    montage: ["同一天晚上。"],
    lines: [
      { who: "nar", t: "手肘的傷口還在流血，你自己到急診報到。" },
      { who: "npc", t: "擦傷要清創，手腕是扭傷。這兩天先別騎車，也別搬重物。" },
      { who: "npc", t: "需要開診斷證明書嗎？要另外付 100 元。" }],
    q: "你要怎麼做？",
    choices: [
      { t: "開診斷證明書，醫藥費收據也留好", fx: { diag: 1 }, ledger: [["急診醫藥費與診斷證明", -800]],
        r: [{ who: "npc", t: "好，我寫：右肘擦傷、右腕扭傷，建議休養兩天。" }],
        teach: { h: "診斷證明是求償的關鍵", t: "受傷的部位、程度、要休養幾天，都要靠診斷證明書證明，醫藥費收據也要留著。車禍受害人的醫療費，可以向對方的強制汽車責任保險請求，不管誰對誰錯都會先賠。" },
        item: { c: "crash", k: "diag", cap: "已存進證據：診斷證明書與醫藥費收據" } },
      { t: "擦完藥就走，不想多花錢", fx: {}, ledger: [["急診醫藥費", -700]],
        r: [{ who: "nar", t: "你拿了藥就離開了。手腕還是很痛。" }],
        teach: { h: "沒有診斷證明，很難主張受傷", t: "之後要對方賠醫藥費、薪資損失，都需要診斷證明書。事後補開也可以，但越晚越難證明是這次車禍造成的。" } }] },

  { id: "adjuster", day: 13, loc: null, npc: "adjuster", kind: "phone", tod: "day", todLabel: "白天・中午", title: "保險公司來電", goal: "接起陌生來電",
    when: s => !s.acc.includes("waiver"),
    lines: [
      { who: "nar", t: "隔天中午，一通陌生電話打來。" },
      { who: "npc", t: "小安先生您好，我是張先生投保那家保險公司的周專員，昨天的事真的很抱歉。" },
      { who: "npc", t: "我們可以先給您 3,000 元，您只要在和解書上簽名，今天就匯給您。" }],
    q: "修車估價要 6,000，你還請了兩天假。你要怎麼回？",
    choices: [
      { t: "先不簽，問清楚強制險的醫療給付怎麼申請，其他等調解再談", fx: { nosign: 1 },
        r: [{ who: "me", t: "我先不簽。請問強制險的醫療費要怎麼申請？其他損失我想等調解再談。" }, { who: "npc", t: "……好的，申請文件我寄給您。" }],
        teach: { h: "理賠人員是保險公司的人", t: "理賠專員代表保險公司，目標是用最少的錢結案。和解書一簽，通常就不能再要其他損失。強制險的醫療給付是受害人的權利，不需要先和解就能申請。" } },
      { t: "簽了，先拿 3,000 元再說", fx: { signed: 1 }, ledger: [["和保險公司和解", 3000]],
        r: [{ who: "me", t: "好吧，3,000 也好，先簽了。" }, { who: "npc", t: "謝謝您的配合，款項今天下午匯出。" }],
        teach: { h: "簽了和解書，就很難再要", t: "和解書通常寫著「拋棄其他請求」。之後才發現修車要 6,000、還請了兩天假，也很難再向對方要。簽之前，先把自己的損失算清楚。" } }] },

  /* ---- 網購線 ---- */
  { id: "buypart", day: 15, loc: null, npc: "phone", kind: "phone", tod: "night", todLabel: "夜晚・在家", title: "便宜的二手車殼", goal: "幫機車找零件",
    lines: [
      { who: "nar", t: "機車行估價：車殼加後照鏡，要 6,000 元。" },
      { who: "nar", t: "你在 FB 社團看到有人在賣二手車殼，一組只要 2,500。" }],
    docs: [{ c: "shop", k: "post" }],
    q: "賣家說：「轉帳比較快，賣場的第三方支付要等很久。」你要怎麼付款？",
    choices: [
      { t: "照賣家說的，直接轉帳 2,500", fx: { scammed: 1 }, ledger: [["網購車殼（私下轉帳）", -2500]],
        r: [{ who: "nar", t: "你轉了 2,500 元過去。賣家回：「收到，週三寄出。」" }],
        teach: { h: "私下轉帳最難追回", t: "錢一轉出去，就只能靠對方誠信。網路交易盡量用平台的第三方支付：賣家出貨、你確認收到，錢才會撥給賣家。" } },
      { t: "堅持用賣場的第三方支付", fx: { escrow: 1 }, ledger: [["網購車殼（第三方支付）", -2500]],
        r: [{ who: "me", t: "我想用賣場的第三方支付，比較有保障。" }, { who: "nar", t: "賣家猶豫了一下，還是開了賣場連結。你用第三方支付付了 2,500 元。" }],
        teach: { h: "第三方支付保護買家", t: "錢會先放在平台，等你確認收到貨才撥給賣家。對方不出貨，平台會退款給你。" } }] },

  { id: "scam", day: 18, loc: null, npc: "scammer", kind: "scam", tod: "day", todLabel: "白天", title: "賣家已讀不回", goal: "賣家帳號快被刪了，趕快存證據",
    montage: ["三天過去了，車殼一直沒寄來。"] },

  { id: "police", day: 18, loc: "police", npc: "officer", kind: "report", tod: "dusk", todLabel: "傍晚", title: "到派出所報案", teaser: "帶著存下來的證據，去派出所報案。", goal: "帶著證據去派出所報案",
    when: s => s.flags.scammed, montage: ["同一天傍晚。"] },

  /* ---- 打工線 ---- */
  { id: "quit", day: 20, loc: "tea", npc: "boss", kind: "talk", tod: "day", todLabel: "白天・下午", title: "我要離職", teaser: "你決定 9/27 是最後一班，要先跟店長說。", goal: "去茶語時光告訴店長要離職",
    montage: ["你抽到學校宿舍的床位，決定月底搬出去，打工也做到 9/27。"],
    lines: [
      { who: "nar", t: "下午的茶語時光沒什麼客人，店長在櫃台後面算帳。" },
      { who: "me", t: "（做到 9/27 的話，今天就要先講。）" }],
    q: "你要怎麼告訴店長？",
    choices: [
      { t: "當面講完，再用 LINE 傳一次「我做到 9/27」", fx: { notice: 1 },
        r: [{ who: "me", t: "店長，我做到 9/27 最後一班喔，等一下也傳 LINE 跟您說一聲。" }, { who: "npc", t: "好啦知道了。" }],
        teach: { h: "離職要預告，也要留紀錄", t: "不定期契約的勞工離職要提前預告：做滿三個月、未滿一年，要提前 10 天（勞基法第 15、16 條）。用文字講，之後就不怕被說「臨時說要走」。" },
        item: { c: "wage", k: "notice", cap: "已存進證據：9/5 離職預告訊息" } },
      { t: "當面講一聲就好", fx: {},
        r: [{ who: "me", t: "店長，我做到 9/27 最後一班喔。" }, { who: "npc", t: "嗯。" },
            { who: "nar", t: "店長頭也沒抬。這段對話，沒有留下任何紀錄。" }],
        teach: { h: "口頭講，之後很難證明", t: "離職要提前預告（勞基法第 15、16 條）。口頭說過，萬一店長之後否認，你就很難證明自己有提早講。" } }] },

  { id: "payday", day: 27, loc: null, npc: "phone", kind: "phone", tod: "day", todLabel: "白天", title: "薪水沒入帳", goal: "查看手機通知",
    montage: ["9/10 是發薪日……"],
    lines: [
      { who: "nar", t: "9/10 發薪日，8 月的薪水沒有入帳。你傳 LINE 問店長，隔了兩天才收到回覆。" }],
    docs: [{ c: "wage", k: "paylog" }, { c: "wage", k: "deduct" }],
    q: "你盯著螢幕看了很久。18,400 元，是你一整個月的生活費。",
    choices: [
      { t: "先把這則訊息截圖存起來", fx: { saved: 1 },
        r: [{ who: "nar", t: "你把對話截圖，備份到雲端。手還在發抖，但至少證據留住了。" }],
        teach: { h: "雇主不能直接扣薪抵賠償", t: "工資應該全額直接給付（勞基法第 22 條），雇主不得預扣工資當作違約金或賠償（第 26 條）。就算店長認為你害店裡缺人，也要另外主張，不能直接扣薪。" },
        item: { c: "wage", k: "deduct", cap: "已存進證據：店長「薪水當賠償」訊息" } },
      { t: "氣到不想看，直接關掉手機", fx: {},
        r: [{ who: "nar", t: "你把手機丟到床上。對話還在，只是你不想再看到它。" }],
        teach: { h: "雇主不能直接扣薪抵賠償", t: "工資應該全額直接給付（勞基法第 22 條），雇主不得預扣工資當作違約金或賠償（第 26 條）。這則訊息是重要證據，記得存下來。" } }] },

  { id: "mediate", day: 37, loc: "office", npc: "mediator", kind: "mediate", tod: "day", todLabel: "白天・上午", title: "車禍調解會", teaser: "區公所調解委員會通知你，今天上午調解車禍的事。", goal: "去區公所參加車禍調解",
    when: s => !s.flags.legacyNoCrash,
    montage: ["車禍之後，過了快一個月。", "區公所調解委員會的通知寄來了。"] },

  { id: "wage", day: 42, loc: "tea", npc: "boss", kind: "case", c: "wage", tod: "night", todLabel: "夜晚・最後一班", title: "最後一班", teaser: "今天是你在茶語時光的最後一班。22:00 打烊後，店長會收回員工證。", goal: "最後一班：下班前把證據蒐集好",
    montage: ["日子一天一天過去。", "今天，是你在茶語時光的最後一班。"] },

  { id: "deposit", day: 45, loc: "home", npc: "landlord", kind: "case", c: "deposit", tod: "dusk", todLabel: "傍晚・17:10", title: "退租日", teaser: "房東傳 LINE：「壁癌要重新油漆，押金全扣。」18:00 他會來收鑰匙。", goal: "退租日：18:00 前把證據蒐集好",
    montage: ["退租日到了。"] },

  { id: "finale", day: 46, loc: null, kind: "finale", tod: "day", todLabel: "十月的第一天", title: "小安的夏末", goal: "九月結束了",
    montage: ["九月結束了。"] }
];

/* ===== 存檔 ===== */
const fresh = () => ({ step: 0, day: 1, money: START_MONEY, flags: {}, results: {}, acc: [], sinv: [], ledger: [] });
let ST = fresh();
const skipStep = s => { while (TL[s.step] && ((TL[s.step].when && !TL[s.step].when(s)) || (TL[s.step].kind === "case" && s.results[TL[s.step].c]))) s.step++; };
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE));
    if (!s) return null;
    const legacy = !s.eventId && !Array.isArray(s.ledger) && !Array.isArray(s.acc);
    const eventId = s.eventId ?? (legacy ? OLD_EVENTS[s.step] : TL[s.step]?.id);
    const step = TL.findIndex(ev => ev.id === eventId);
    if (step < 0) return null;
    const r = fresh();
    r.step = step;
    if (legacy && s.step >= 3) r.flags.legacyNoCrash = 1;
    for (const k of FLAG_KEYS) if (s.flags?.[k] === 1 || s.flags?.[k] === true) r.flags[k] = 1;
    const crashItems = caseItems("crash"), shopItems = caseItems("shop");
    if (Array.isArray(s.acc)) r.acc = s.acc.filter(k => typeof k === "string" && Object.hasOwn(crashItems,k));
    if (Array.isArray(s.sinv)) r.sinv = s.sinv.filter(k => typeof k === "string" && Object.hasOwn(shopItems,k));
    if (eventId === "scam" && Number.isSafeInteger(s.scamDeadline)) r.scamDeadline = s.scamDeadline;
    if (s.results && typeof s.results === "object")
      for (const [c, x] of Object.entries(s.results))
        if (Object.hasOwn(CASE_NAME,c) && x && typeof x.k === "string" && typeof x.name === "string" && Number.isSafeInteger(x.net))
          r.results[c] = { k: x.k, name: x.name, net: x.net, route: typeof x.route === "string" ? x.route : "", good: x.good ?? GOOD_K.includes(x.k) };
    if (Array.isArray(s.ledger)) r.ledger = s.ledger.filter(e => Array.isArray(e) && typeof e[0] === "string" && Number.isSafeInteger(e[1]));
    else for (const [c, x] of Object.entries(r.results)) r.ledger.push([`${CASE_NAME[c]}｜${x.name}`, x.net]);
    r.money = START_MONEY + r.ledger.reduce((a, e) => a + e[1], 0);
    if (legacy) {
      for (const c of ["wage", "deposit"]) {
        const i = TL.findIndex(ev => ev.id === c);
        if (r.step > i && !r.results[c]) r.step = i;
      }
    }
    skipStep(r);
    if (!TL[r.step]) return null;
    r.day = TL[r.step].day;
    return r;
  } catch { return null; }
}
const save = () => { try { localStorage.setItem(SAVE, JSON.stringify({...ST, eventId: TL[ST.step].id})); } catch (e) { } };
const clearSave = () => { try { localStorage.removeItem(SAVE); } catch (e) { } };
function addMoney(label, amt) { if (!amt) return; ST.money += amt; ST.ledger.push([label, amt]); map.money(ST.money); }

/* ===== 地圖 ===== */
const map = createMap({ onEvent: loc => { const ev = TL[ST.step]; if (ev && ev.loc === loc) runStep(ev); } });
const mapUI = $("#map-ui");

function enterStep() {
  const ev = TL[ST.step];
  mapUI.inert = !ev.loc;
  map.setState({ day: ST.day, total: TOTAL, money: ST.money, goal: ev.goal, tod: ev.tod, todLabel: ev.todLabel, events: ev.loc ? { [ev.loc]: { npc: ev.npc, t: ev.title, p: ev.teaser } } : {} });
  if (!ev.loc) setTimeout(() => runStep(ev), 500);
}
async function advance(delay = 0) {
  mapUI.inert = true;
  ST.step++; skipStep(ST);
  const ev = TL[ST.step];
  ST.day = ev.day;
  save();
  if (delay) await new Promise(resolve => setTimeout(resolve, delay));
  await map.dayCut(ev.day, ev.montage || []);
  enterStep();
}
function runStep(ev) {
  mapUI.inert = true;
  if (ev.kind === "talk" || ev.kind === "phone") return talk(ev);
  if (ev.kind === "case") return runCase(ev);
  if (ev.kind === "scene") return runScene(ev);
  if (ev.kind === "scam") return ST.flags.escrow ? talk(escrowRefund(ev)) : scamGame(ev);
  if (ev.kind === "report") return talk(policeReport(ev));
  if (ev.kind === "mediate") return talk(mediation(ev));
  if (ev.kind === "finale") return finale();
}

/* ===== 對話事件 ===== */
const sceneEl = $("#scene");
function vignette(loc, w, h) {
  const l = LOCS.find(x => x.k === loc), s = .9, W = 1672, H = 941;
  if (!l) return "";
  return `background-image:url(assets/map/city.webp);background-size:${W * s}px ${H * s}px;background-position:${w / 2 - l.x / 100 * W * s}px ${h / 2 - (l.y / 100 * H + 60) * s}px`;
}
function lineHtml(ev, L) {
  if (L.html) return L.html;
  if (L.who === "nar") return `<p class="nar">${esc(L.t)}</p>`;
  const id = L.who === "me" ? "me" : ev.npc;
  return `<div class="say ${L.who === "me" ? "me" : ""}">${cameo(id)}<div><b>${esc(NPC[id].n)}</b><p>${esc(L.t)}</p></div></div>`;
}
const docCard = (it, cap) => `<button class="gain" data-zoom="${it.c}:${it.k}">${mini(caseItems(it.c)[it.k], 120)}<span><small>EVIDENCE · 證據</small><b>${esc(caseItems(it.c)[it.k].t)}</b>${cap ? `<em>${esc(cap)}</em>` : ""}</span></button>`;
const dateTag = ev => { const d = dateOf(ST.day), place = ev.loc ? LOCS.find(x => x.k === ev.loc).n : "手機"; return `DAY ${String(ST.day).padStart(2, "0")} · ${d.getMonth() + 1}/${d.getDate()}（${"日一二三四五六"[d.getDay()]}）· ${esc(place)}`; };
function openScene(html) { sceneEl.innerHTML = html; sceneEl.classList.add("show"); sceneEl.inert = false; }
function closeScene() { sceneEl.inert = true; sceneEl.classList.remove("show"); }

function talk(ev) {
  openScene(`<div class="sc-card paper" role="dialog" aria-modal="true" aria-label="${esc(ev.title)}">
    <div class="sc-vig ${ev.loc ? "" : "phone"}" style="${ev.loc ? vignette(ev.loc, 640, 200) : ""}"><span>${dateTag(ev)}</span></div>
    <div class="sc-body"><h2>${esc(ev.title)}</h2><div class="sc-log" id="sclog"></div><div class="sc-act" id="scact"></div></div></div>`);
  const log = $("#sclog"), act = $("#scact");
  let i = 0;
  const add = html => { log.insertAdjacentHTML("beforeend", html); const last = log.lastElementChild; last.classList.add("in"); last.scrollIntoView({ block: "nearest", behavior: "smooth" }); };
  const next = () => {
    if (i < ev.lines.length) { add(lineHtml(ev, ev.lines[i++])); if (i === 1 && ev.docs) add(`<div class="docs">${ev.docs.map(x => docCard(x)).join("")}</div>`); act.innerHTML = `<button class="cta" id="cont"><span>繼續</span>${IC("caret-right")}</button>`; $("#cont").onclick = next; $("#cont").focus({ preventScroll: true }); return; }
    if (ev.q) add(`<p class="q">${esc(ev.q)}</p>`);
    act.innerHTML = `<div class="choices">${ev.choices.map((c, j) => `<button class="choice" data-j="${j}"><span class="ct"><b>${esc(c.t)}</b>${c.sub ? `<span>${esc(c.sub)}</span>` : ""}</span>${IC("arrow-right")}</button>`).join("")}</div>`;
    $$("#scact .choice").forEach(b => b.onclick = () => choose(ev.choices[+b.dataset.j]));
  };
  const choose = c => {
    act.innerHTML = "";
    if (ev.choices.length > 1) add(`<div class="picked">${IC("check")}${esc(c.t)}</div>`);
    let k = 0;
    const step = () => {
      if (k < c.r.length) { add(lineHtml(ev, c.r[k++])); setTimeout(step, 700); return; }
      if (c.teach) add(`<div class="teach"><small>LAW NOTE · 法律小教室</small><b>${esc(c.teach.h)}</b><p>${esc(c.teach.t)}</p></div>`);
      if (c.item) add(`<div class="docs">${docCard(c.item, c.item.cap)}</div>`);
      if (c.ledger && c.ledger.length) add(`<div class="cash">${c.ledger.map(([t, a]) => `<span>${esc(t)}</span><b class="${a < 0 ? "neg" : ""}">${a < 0 ? "−" : "+"}${Math.abs(a).toLocaleString()}</b>`).join("")}</div>`);
      act.innerHTML = `<button class="cta" id="done"><span>完成</span>${IC("check")}</button>`;
      $("#done").onclick = () => {
        Object.assign(ST.flags, c.fx || {});
        if (c.result) ST.results[c.result.c] = c.result.v;
        (c.ledger || []).forEach(([t, a]) => addMoney(t, a));
        closeScene(); advance();
      };
      $("#done").focus({ preventScroll: true });
    };
    step();
  };
  log.onclick = e => { const z = e.target.closest("[data-zoom]"); if (z) zoomDoc(z.dataset.zoom); };
  next();
}
function zoomDoc(ref) {
  const [c, k] = ref.split(":"), it = caseItems(c)[k];
  const dlg = document.createElement("dialog"); dlg.className = "sheet";
  dlg.innerHTML = `<div><div class="grab"></div><p class="eyebrow">Evidence · 證據</p><h2>${esc(it.t)}</h2><div class="docview">${docHtml(it)}</div><button class="btn ghost" style="width:100%;margin-top:8px">關閉</button></div>`;
  document.body.appendChild(dlg); dlg.showModal();
  dlg.onclose = () => dlg.remove(); dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
  dlg.querySelector("button").onclick = () => dlg.close();
}
// 證據清單：✓ 有、— 沒有
const checklist = rows => `<ul class="check">${rows.map(([t, ok, note]) => `<li class="${ok ? "ok" : ""}"><i>${ok ? "✓" : "—"}</i><span>${esc(t)}${note ? `<small>${esc(note)}</small>` : ""}</span></li>`).join("")}</ul>`;
const evRow = (c, keys) => keys.filter(k => k).map(k => docCard({ c, k })).join("");

/* ===== 完整案件：在地圖上方打開案件視窗 ===== */
const caseEl = $("#casewin");
const showCase = () => { mapUI.inert = true; caseEl.classList.add("show"); caseEl.inert = false; };
const hideCase = () => { caseEl.classList.remove("show"); caseEl.inert = true; };
const GOOD_K = ["full", "med", "report"];
function runCase(ev) {
  const f = ST.flags, inv = [];
  if (ev.c === "wage") { if (f.ot) inv.push("ot"); if (f.notice) inv.push("notice"); if (f.saved) inv.push("deduct"); }
  if (ev.c === "deposit" && f.repaired) inv.push("lineS");
  const scroller = caseEl.querySelector(".case-scroll");
  showCase(); scroller.scrollTop = 0;
  startCase(ev.c, {
    flags: f, inv, scroller,
    // 之前找過律師（不算跑遍免費管道），第二次就不用再進候診室
    skipWait: ["wage", "deposit"].some(c => ST.results[c] && ST.results[c].route !== "abuse"),
    pickChannel: (S, choose) => {
      hideCase();
      mapUI.inert = false;
      map.pick({ eyebrow: "Counsel · 找人諮詢", title: "要去哪裡問？", sub: "走到亮起來的地方。免費資源時間有限，準備好再去。",
        options: S.chans.filter(c => c.loc).map(c => ({ loc: c.loc, k: c.k, t: c.t, d: `${c.tag}・${c.d}` })),
        extra: [{ k: "abuse", t: "每個免費管道都跑一遍" }] })
        .then(k => { showCase(); choose(k); });
    },
    pickRoute: (S, choose) => {
      hideCase();
      mapUI.inert = false;
      map.pick({ eyebrow: "Decision · 最終抉擇", title: "你要怎麼做？", sub: "走去對的地方，就是你的決定。",
        options: S.routes.filter(r => r.loc).map(r => ({ loc: r.loc, k: r.k, t: r.t, d: r.d })),
        no: "這件事不在這裡處理。" })
        .then(k => { showCase(); choose(k); });
    },
    onEnd: r => {
      hideCase();
      ST.results[ev.c] = { ...r, good: GOOD_K.includes(r.k) };
      addMoney(`${CASE_NAME[ev.c]}｜${r.name}`, r.net);
      advance(900);
    }
  });
}

/* ===== 車禍現場：只蒐證，結束後回地圖 ===== */
function runScene(ev) {
  const scroller = caseEl.querySelector(".case-scroll");
  showCase(); scroller.scrollTop = 0;
  startCase(ev.c, {
    flags: ST.flags, inv: [], scroller, roomOnly: true,
    onRoomEnd: inv => {
      hideCase();
      ST.acc = inv;
      if (inv.includes("waiver")) addMoney("車禍現場收下的和解金", 2000);
      advance(600);
    }
  });
}

/* ===== 網購：第三方支付的平台退款 ===== */
function escrowRefund(ev) {
  return { ...ev, lines: [
      { who: "nar", t: "三天過去了，賣家一直沒有出貨。" },
      { who: "nar", t: "平台通知：「賣家未在期限內出貨，訂單已自動取消，2,500 元已退回您的帳戶。」" }],
    choices: [{ t: "還好當初堅持用第三方支付", ledger: [["平台退款（賣家未出貨）", 2500]],
      result: { c: "shop", v: { k: "refund", name: "平台全額退款", net: 2500, route: "escrow", good: true } },
      r: [{ who: "nar", t: "你在社團看到，好幾個私下轉帳的人都被同一個帳號騙了。" }],
      teach: { h: "第三方支付保護了你", t: "錢先放在平台，賣家沒出貨，平台就會退款。網路交易最安全的做法，就是不要私下轉帳。" } }] };
}

/* ===== 網購：60 秒倒數，帳號被刪之前搶存證據 ===== */
const SCAM_ACTS = [
  { k: "sellerId", t: "截圖賣家帳號頁（ID 與網址）", s: 8, acct: 1 },
  { k: "post", t: "截圖商品貼文", s: 6, acct: 1 },
  { k: "chatlog", t: "匯出完整聊天紀錄", s: 10 },
  { k: "transfer", t: "存下轉帳紀錄（含對方帳號）", s: 5 },
  { k: "demand", t: "傳訊息正式催告：限期出貨，否則解約退款", s: 6 },
  { k: "victims", t: "在社團找其他受害者", s: 12 },
  { k: "call165", t: "打 165 反詐騙專線", s: 8, flag: 1 },
  { k: "doxx", t: "肉搜賣家，公開他的本名和住址", s: 8, acct: 1, trap: 1 }];
function scamGame(ev) {
  let gone = false, timer = null, ended = false;
  const got = new Set(ST.sinv), items = caseItems("shop");
  const done = a => a.flag ? !!ST.flags[a.k] : got.has(a.k);
  if (ST.scamDeadline == null) {
    const spent = SCAM_ACTS.filter(done).reduce((n, a) => n + a.s, 0);
    const remaining = ST.flags.fee || ST.flags.hacker ? 0 : Math.max(0, 60 - spent);
    ST.scamDeadline = Date.now() + remaining * 1000;
    save();
  }
  const secondsLeft = () => Math.max(0, Math.ceil((ST.scamDeadline - Date.now()) / 1000));
  openScene(`<div class="sc-card paper scam" role="dialog" aria-modal="true" aria-label="${esc(ev.title)}">
    <div class="sc-body">
      <span class="eyebrow-s">${dateTag(ev)}</span><h2>${esc(ev.title)}</h2>
      <p class="nar">說好週三寄出的車殼一直沒來，訊息已讀不回。社團有人留言：「阿凱改名了，帳號可能快被刪了！」</p>
      <div class="countdown"><span>帳號刪除倒數</span><b id="sct">60 秒</b><i><em id="scb"></em></i></div>
      <div class="scam-grid">
        <div class="phone-mock"><div class="phone-screen">${docHtml(items.chatlog)}<div class="dead" id="dead"><b>此帳號已無法使用</b><span>賣家的個人頁面和貼文都不見了</span></div></div></div>
        <div><div class="sacts" id="sacts"></div><p class="mute" id="smsg">每個動作都要花幾秒，倒數還在走。</p></div>
      </div>
      <div class="sgot" id="sgot"></div>
      <div class="sc-act"><button class="cta" id="send"><span>先到這裡，去派出所報案</span>${IC("arrow-right")}</button></div>
    </div></div>`);
  const tick = () => {
    const left = secondsLeft();
    $("#sct").textContent = `${left} 秒`; $("#scb").style.transform = `scaleX(${left / 60})`;
    if (!left && !gone) {
      gone = true; clearInterval(timer);
      $("#dead").classList.add("show"); say("帳號被刪除了。沒存到的賣家資料，再也找不到。", 1); render();
    } else if (!gone) {
      for (const a of SCAM_ACTS.filter(a => a.acct && !done(a) && a.s > left)) {
        const b = $(`#sacts [data-k="${a.k}"]`);
        b.disabled = true; b.querySelector("small").textContent = "刪除前來不及完成";
      }
    }
  };
  const renderGot = () => { $("#sgot").innerHTML = got.size ? `<small>已存下的證據</small><div class="docs">${[...got].map(k => docCard({ c: "shop", k })).join("")}</div>` : ""; };
  const render = () => {
    const extra = gone ? [{ k: "fee", t: "新帳號私訊：「抱歉帳號被盜，再匯 1,000 運費就馬上出貨。」照做", s: 0, flag: 1, trap: 1 },
      { k: "hacker", t: "找網路上的「追款專家」幫忙（先付 3,000 手續費）", s: 0, flag: 1, trap: 1 }] : [];
    $("#sacts").innerHTML = [...SCAM_ACTS, ...extra].map(a => {
      const off = done(a) || (gone && a.acct);
      return `<button class="sact ${a.trap ? "trap" : ""}" data-k="${a.k}" ${off ? "disabled" : ""}><span>${esc(a.t)}</span><small>${done(a) ? "已完成 ✓" : gone && a.acct ? "帳號已刪除" : a.s ? `${a.s} 秒` : "—"}</small></button>`;
    }).join("");
    $$("#sacts .sact").forEach(b => b.onclick = () => run([...SCAM_ACTS, ...extra].find(a => a.k === b.dataset.k)));
  };
  const say = (t, w) => { const m = $("#smsg"); m.textContent = t; m.className = "mute" + (w ? " warn" : ""); };
  const run = a => {
    if (ended || done(a)) return;
    if (a.acct && secondsLeft() < a.s) { tick(); return; }
    if (a.k === "fee") { ST.flags.fee = 1; addMoney("再匯「運費」給詐騙帳號", -1000); save(); say("你又匯了 1,000……對方馬上封鎖了你。這是二次詐騙。", 1); render(); return; }
    if (a.k === "hacker") { ST.flags.hacker = 1; addMoney("付給「追款專家」的手續費", -3000); save(); say("付了 3,000 手續費之後，「專家」也消失了。代追款幾乎都是詐騙。", 1); render(); return; }
    ST.scamDeadline -= a.s * 1000;
    if (a.flag) ST.flags[a.k] = 1; else got.add(a.k);
    ST.sinv = [...got];
    save();
    say(a.k === "doxx" ? "貼文一下子就被轉了很多次……公開別人的個資，可能違反個人資料保護法。" :
      a.k === "call165" ? "165 專員幫你登記，提醒你盡快帶證據到派出所報案。" : `已存下：${items[a.k].t}`, a.trap);
    renderGot(); render(); tick();
  };
  const end = () => { if (ended) return; ended = true; clearInterval(timer); delete ST.scamDeadline; closeScene(); advance(); };
  $("#send").onclick = end;
  $("#sgot").onclick = e => { const z = e.target.closest("[data-zoom]"); if (z) zoomDoc(z.dataset.zoom); };
  render(); renderGot(); tick();
  if (!gone) timer = setInterval(tick, 250);
}

/* ===== 派出所報案：依帶來的證據決定能追回多少 ===== */
function policeReport(ev) {
  const g = new Set(ST.sinv), f = ST.flags;
  const who = g.has("sellerId"), acct = g.has("transfer"), talkProof = g.has("chatlog") || g.has("post"), more = g.has("victims") || f.call165;
  let res;
  if (acct && (who || talkProof) && more) res = { k: "found", name: "警方查到人，全額追回", net: 2500, good: true, say: "對方的帳戶已經被列為警示帳戶，加上其他受害者的資料，我們很快就查到人了。他同意把 2,500 元還你。" };
  else if (acct && (who || talkProof)) res = { k: "part", name: "帳戶列警示，追回一部分", net: 1200, good: false, say: "帳戶已經列為警示，但裡面的錢被領走了大半，只追回 1,200 元。" };
  else res = { k: "none", name: "線索不足，錢追不回來", net: 0, good: false, say: acct ? "你帶了轉帳紀錄，還需要賣家帳號或交易內容才能把這筆款項和賣家連起來。案子先登記。" : "還缺轉帳紀錄，我們沒辦法從這筆款項追查收款帳戶。案子先登記，有新線索可以補上。" };
  const ledger = res.net ? [["派出所追回的網購款", res.net]] : [];
  if (g.has("doxx")) ledger.push(["公開賣家個資的和解金", -1500]);
  return { ...ev, lines: [
      { who: "npc", t: "請坐。網路購物被騙對吧？我需要幾樣東西。" },
      { html: checklist([["賣家是誰：帳號 ID 或網址", who], ["匯款帳號：轉帳紀錄", acct, "有帳號才能列警示、往下追"], ["交易內容：對話或貼文", talkProof], ["其他受害者或 165 紀錄", more]]) },
      { html: `<div class="docs">${evRow("shop", [...g])}</div>` },
      { who: "npc", t: res.say },
      ...(g.has("doxx") ? [{ who: "npc", t: "另外，你在社團公開了他的住址，他也報案說你違反個資法。這部分要另外處理。" }] : [])],
    choices: [{ t: "完成報案", ledger, result: { c: "shop", v: { k: res.k, name: res.name, net: res.net, route: "police", good: res.good && !g.has("doxx") } },
      r: [{ who: "nar", t: f.fee || f.hacker ? "走出派出所，你想起後來匯出去的那幾筆錢。那些，大概也要不回來了。" : "走出派出所，天已經快黑了。" }],
      teach: { h: "網購詐騙可以直接報案", t: "詐欺是公訴罪，可以直接到派出所報案，也可以先打 165 反詐騙專線。帶上賣家帳號、匯款帳號和對話紀錄，警方才能追查，並把對方帳戶列為警示帳戶。被騙之後的「補運費」「代追款」，幾乎都是第二層詐騙。" } }] };
}

/* ===== 車禍調解會：依現場證據與之前的選擇決定結果 ===== */
function mediation(ev) {
  const a = new Set(ST.acc), f = ST.flags;
  const base = { who: "npc", t: "張先生、小安，我們今天來談 8/28 路口擦撞的事。" };
  const teach = { h: "調解與過失相抵", t: "車禍可以免費向區公所調解委員會申請調解，調解成立後送法院核定，就跟判決一樣有效。如果自己也有過失（例如超速），賠償會依比例扣掉，這叫過失相抵（民法第 217 條）。" };
  if (f.signed) return { ...ev, lines: [base, { who: "npc", t: "不過，保險公司說你在 8/29 已經簽了和解書，收了 3,000 元。和解書寫著拋棄其他請求。" }, { who: "nar", t: "你想起修車的 6,000 元和請假的兩天。" }],
    choices: [{ t: "只能接受了", result: { c: "crash", v: { k: "settled", name: "早早簽了和解書", net: 3000, route: "signed", good: false } }, r: [{ who: "npc", t: "下次簽任何文件之前，先把自己的損失算清楚。" }], teach }] };
  if (a.has("waiver")) {
    const med = f.diag ? 800 : 0;
    return { ...ev, lines: [base, { who: "npc", t: "對方拿出你在現場簽的和解書：收 2,000 元，不再追究。" }, { who: "npc", t: med ? "醫療費的部分，你還是可以向強制險申請，這是受害人的權利。" : "你沒有診斷證明，強制險的醫療給付也很難申請。" }],
      choices: [{ t: "接受", ledger: med ? [["強制險醫療給付", med]] : [], result: { c: "crash", v: { k: "waived", name: "現場簽了不追究", net: 2000 + med, route: "waiver", good: false } }, r: [{ who: "nar", t: "兩千塊，連修車都不夠。" }], teach }] };
  }
  const fault = ["dashcam", "positions", "scrape", "witness", "police"].filter(k => a.has(k));
  const ratio = a.has("dashcam") && fault.length >= 2 ? .7 : fault.length ? .6 : .5;
  const repair = a.has("damage") ? 6000 : 3000, body = f.diag ? 800 + 1600 : 0, damages = repair + body;
  let offer = Math.round(damages * ratio / 100) * 100; if (a.has("fight")) offer = Math.round(offer * .6 / 100) * 100;
  const strong = ratio >= .7 && f.diag && a.has("damage");
  const courtAward = strong ? Math.round(damages * .7 / 100) * 100 : 0;
  const lines = [base,
    { html: checklist([["對方有過失", fault.length > 0, fault.length ? fault.map(k => caseItems("crash")[k].t).join("、") : "沒有證據，只能各說各話"],
      ["你受傷了", !!f.diag, f.diag ? "診斷證明：休養兩天" : "沒有診斷證明"],
      ["損失金額", a.has("damage"), a.has("damage") ? "車損照片＋估價單 6,000 元" : "沒拍車損，只能估一半"]]) },
    { html: `<div class="docs">${evRow("crash", [...a].filter(k => !caseItems("crash")[k].trap).concat(f.diag ? ["diag"] : []))}</div>` },
    { who: "npc", t: ratio >= .7 ? "行車紀錄器看得出對方沒打方向燈，但也拍到你超速。我建議對方負七成責任。" : ratio >= .6 ? "證據顯示對方有過失，但不太完整。我建議對方負六成責任。" : "雙方各說各話，沒有其他證據，我只能建議各負一半。" },
    ...(a.has("fight") ? [{ who: "npc", t: "另外，對方說你在現場推了他，他也有提出告訴。兩件事一起和解的話，金額要打折。" }] : []),
    { who: "npc", t: `你的損失總共 ${damages.toLocaleString()} 元，對方願意賠 ${offer.toLocaleString()} 元。你接受嗎？` }];
  return { ...ev, lines, q: "要接受調解，還是不接受、改提小額訴訟？",
    choices: [
      { t: `接受調解，拿 ${offer.toLocaleString()} 元`, ledger: [["車禍調解賠償", offer]],
        result: { c: "crash", v: { k: "med", name: `調解成立（對方負 ${ratio * 10} 成）`, net: offer, route: "office", good: ratio >= .7 && offer >= 5000 } },
        r: [{ who: "npc", t: "好，調解書會送法院核定。核定之後就跟判決一樣有效。" }], teach },
      { t: "不接受，改提小額訴訟", sub: `第一審裁判費 ${SMALL_CLAIM_FEE.toLocaleString()} 元`,
        ledger: [...(strong ? [["小額訴訟判決賠償", courtAward]] : []), ["小額訴訟裁判費", -SMALL_CLAIM_FEE]],
        result: { c: "crash", v: { k: strong ? "court" : "courtlose", name: strong ? "判決對方賠七成" : "證據不足，敗訴", net: courtAward - SMALL_CLAIM_FEE, route: "court", good: strong } },
        r: [{ who: "nar", t: strong ? "兩個月後，法院判對方賠償七成。扣掉裁判費，跟調解差不多，只是多等了兩個月。" : "法院認為你的證據不足以證明損失和對方過失，判決敗訴。" }], teach }] };
}

/* ===== 尾聲 ===== */
function titleOf() {
  const R = Object.values(ST.results), ks = R.map(r => r.k), F = ST.flags;
  if (ks.some(k => k === "counter" || k === "theft") || ST.acc.includes("fight") || ST.sinv.includes("doxx")) return ["衝動的小安", "生氣很正常，可是情緒發洩會讓你失去籌碼。下次先把證據存好，再把怒氣交給程序。"];
  if (F.fee || F.hacker) return ["被騙兩次的人", "被騙之後最容易再被騙。補運費、代追款都是常見的第二層詐騙，記得直接找警察和 165。"];
  if (["wage","deposit"].every(c => ST.results[c]?.k === "quit")) return ["沉默的房客", "很多人都在這一步選擇放棄。其實調解是免費的，帶著證據去，常常比你想的更有機會。"];
  if (ks.includes("abuse")) return ["跑遍免費諮詢的人", "免費資源很珍貴。帶著整理好的資料去一次，比沒準備跑五次更有用。"];
  if (R.length >= (F.legacyNoCrash ? 2 : 4) && R.every(r => r.good)) return ["證據達人", "你在出事之前就開始留紀錄，這是最難、也最有用的一步。學姊為你驕傲。"];
  return ["還在學習的大二生", "有些地方差一點。回頭看看前幾天的選擇，早一點留下文字紀錄，結果會很不一樣。"];
}
function finale() {
  const [title, word] = titleOf(), F = ST.flags, A = ST.acc;
  const rows = ST.ledger.map(([t, a]) => `<span>${esc(t)}</span><span class="${a < 0 ? "neg" : ""}">${a < 0 ? "−" : "+"}${Math.abs(a).toLocaleString()}</span>`).join("");
  const habits = [["Day 3", "用 LINE 要求房東事先通知，並報修漏水", F.repaired], ["Day 5", "記下無薪盤點的時間與訊息", F.ot],
    ["Day 12", "車禍現場報警，並保存行車紀錄器", A.includes("police") && A.includes("dashcam")], ["Day 13", "沒有急著簽保險公司的和解書", F.nosign],
    ["Day 15", "網購用第三方支付", F.escrow], ["Day 20", "用文字預告離職", F.notice], ["Day 27", "把扣薪訊息截圖存證", F.saved]];
  openScene(`<div class="sc-card paper finale" role="dialog" aria-modal="true" aria-label="尾聲">
    <div class="sc-body">
      <span class="eyebrow-s">Epilogue · 尾聲</span><h2>小安的夏末</h2>
      <div class="badge"><small>你的稱號</small><b>${esc(title)}</b></div>
      <div class="say">${cameo("senior")}<div><b>學姊</b><p>${esc(word)}</p></div></div>
      <h3>案件結局</h3>
      <ul class="habits">${Object.entries(CASE_NAME).filter(([c]) => ST.results[c]).map(([c, n]) => `<li class="${ST.results[c].good ? "ok" : ""}"><i>${ST.results[c].good ? "✓" : "—"}</i><small>${n}</small>${esc(ST.results[c].name)}</li>`).join("")}</ul>
      <h3>存款明細</h3>
      <div class="ledger-t"><span>開學時的存款</span><span>${START_MONEY.toLocaleString()}</span>${rows}<span class="tot">九月底的存款</span><span class="tot">NT$ ${ST.money.toLocaleString()}</span></div>
      <h3>你的好習慣</h3>
      <ul class="habits">${habits.map(([d, t, ok]) => `<li class="${ok ? "ok" : ""}"><i>${ok ? "✓" : "—"}</i><small>${d}</small>${esc(t)}</li>`).join("")}</ul>
      <div class="row2"><button class="cta" id="again"><span>重新開始</span>${IC("arrow-counter-clockwise")}</button></div>
    </div></div>`);
  $("#again").onclick = () => { clearSave(); location.reload(); };
}

/* ===== 標題畫面 ===== */
function title() {
  const s = load();
  $("#title").innerHTML = `<div class="tt-card paper">
    <span class="eyebrow-s">NextWave AI 法創黑客松</span>
    <h1>法律闖關</h1><p class="tt-sub">小安的夏末</p>
    <p class="tt-lead">大二生小安在學校附近租房子、晚上在飲料店打工、騎機車通勤。<br>接下來的 45 天，生活裡的小事會不會變成大麻煩，取決於你現在的每個選擇。</p>
    <div class="tt-btns">
      ${s && s.step > 0 ? `<button class="cta" id="tt-cont"><span>繼續・DAY ${String(s.day).padStart(2, "0")}</span>${IC("arrow-right")}</button><button class="ghost-btn" id="tt-new">重新開始</button>`
        : `<button class="cta" id="tt-new"><span>開始遊戲</span>${IC("arrow-right")}</button>`}
    </div>
    <p class="tt-alt"><a href="https://claude.ai/artifact/UWo4vG2vcFZoqXMyfSxcaJ" target="_blank" rel="noopener">不想玩遊戲？直接整理我的案件 →</a><br><small>建議先玩遊戲，會更知道要準備哪些證據。</small></p>
    <p class="tt-foot">約 15 分鐘・電腦與手機都能玩・示範用的虛構案例，不構成法律意見</p></div>`;
  const begin = () => { const el = $("#title"); el.inert = true; el.classList.add("gone"); setTimeout(() => el.remove(), 700); map.money(ST.money); enterStep(); };
  $("#tt-new").onclick = () => { clearSave(); ST = fresh(); save(); begin(); };
  const c = $("#tt-cont"); if (c) c.onclick = () => { ST = s; begin(); };
}

hideCase();
title();

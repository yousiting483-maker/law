// 城市地圖：滿版地圖、拖曳縮放、環境動畫、地點名牌、資訊面板，以及給故事主線用的「選擇模式」
import { $, $$, esc, IC } from "./util.js";
import { AV } from "./character.js";
import { NPC, cameo } from "./npc.js";

// x、y：名牌「指到建築的那一點」，以地圖圖片寬高的百分比表示
export const LOCS = [
  { k: "home",   n: "小安的租屋處", kind: "life", x: 9.6,  y: 41, d: "你住的地方。學校附近的老公寓套房，月租 12,000，押金 24,000。", does: ["房東偶爾會傳 LINE 來", "退租時要點交房子"] },
  { k: "store",  n: "便利商店",     kind: "life", x: 31.5, y: 45, d: "網購取貨、繳費、影印證據都在這裡。", does: ["超商取貨", "影印、列印資料"] },
  { k: "cross",  n: "十字路口",     kind: "life", x: 45,   y: 57, d: "每天騎車上班都會經過的大路口，車很多。", does: ["通勤必經之路"] },
  { k: "park",   n: "中央公園",     kind: "life", x: 63.4, y: 49, d: "下課後散步的地方。", does: ["休息一下"] },
  { k: "tea",    n: "茶語時光",     kind: "life", x: 19.5, y: 72, d: "你打工的飲料店，時薪 200，晚班到 22:00。", does: ["上班、打卡", "店長和同事阿哲都在這裡"] },
  { k: "uni",    n: "大學",         kind: "life", x: 77,   y: 75, d: "你念的大學。法律服務社的學姊常在社辦。", does: ["找學姊問法律問題", "法律服務社：免費初步諮詢"] },
  { k: "hosp",   n: "醫院",         kind: "help", x: 12.9, y: 22, d: "受傷就醫的地方。", does: ["就醫", "開立診斷證明書（車禍理賠要用）"] },
  { k: "police", n: "派出所",       kind: "help", x: 33.2, y: 21, d: "報案、處理交通事故。", does: ["詐騙報案", "申請交通事故現場圖、初判表"] },
  { k: "court",  n: "地方法院",     kind: "help", x: 60.7, y: 16, d: "打官司的地方。小額訴訟、勞動調解都在這裡。", does: ["小額訴訟（10 萬元以下）", "勞動調解", "支付命令"] },
  { k: "law",    n: "律師事務所",   kind: "help", x: 85,   y: 27, d: "付費法律諮詢，時間比較充裕，可以談得比較深入。", does: ["付費諮詢 NT$2,000／30 分鐘", "委任律師"] },
  { k: "labor",  n: "勞工局",       kind: "help", x: 89.5, y: 36, d: "勞資糾紛的主管機關。", does: ["勞資爭議調解（免費）", "檢舉雇主違法", "免費勞工法律諮詢"] },
  { k: "office", n: "區公所",       kind: "help", x: 39.8, y: 76, d: "最常用的免費法律資源。", does: ["免費法律諮詢（要排隊、有時間限制）", "調解委員會：租屋、車禍、消費糾紛"] }
];

const W = 1672, H = 941;
const MAP_SRC = new URL("../assets/map/city.webp", import.meta.url).href;
const MONTH = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const wk = d => "日一二三四五六"[d.getDay()];
export const dateOf = n => new Date(2026, 7, 16 + n);
const no = i => String(i + 1).padStart(2, "0");

export function createMap({ onEvent }) {
  const vp = $("#viewport"), stage = $("#stage");
  let st = { day: 1, total: 46, money: 8000, goal: "", events: {} }, sel = null, picking = null, z = 1, tx = 0, ty = 0;

  /* ---- 名牌 ---- */
  function renderLocs() {
    $("#locs").innerHTML = LOCS.map((l, i) => {
      const ev = !picking && st.events[l.k], opt = picking && picking.options.some(o => o.loc === l.k);
      return `<button class="loc ${l.kind} ${sel === l.k ? "on" : ""} ${picking ? (opt ? "pick" : "dim") : ""}" data-k="${l.k}" style="left:${l.x}%;top:${l.y}%" aria-label="${esc(l.n)}${ev ? "，有事件" : ""}${opt ? "，可以選擇" : ""}">
        ${ev ? `<span class="npc">${cameo(ev.npc)}<span class="alert"></span></span>` : ""}
        <span class="plate"><span class="no">${no(i)}</span><span class="nm">${esc(l.n)}</span></span>
        <span class="leader"></span><span class="mark"></span></button>`;
    }).join("");
    $$(".loc").forEach(b => b.onclick = e => { if (moved) return; e.stopPropagation(); openPanel(b.dataset.k); });
  }

  /* ---- 資訊面板 ---- */
  function vignette(l) {
    const s = .9, bw = 358, bh = 184, cx = l.x / 100 * W, cy = l.y / 100 * H + 60;
    return `background-image:url(${MAP_SRC});background-size:${W * s}px ${H * s}px;background-position:${bw / 2 - cx * s}px ${bh / 2 - cy * s}px`;
  }
  function openPanel(k) {
    sel = k; renderLocs();
    const i = LOCS.findIndex(x => x.k === k), l = LOCS[i];
    const ev = !picking && st.events[k], opts = picking ? picking.options.filter(o => o.loc === k) : [];
    let body;
    if (picking) {
      body = opts.length
        ? `<div class="choices">${opts.map(o => `<button class="choice" data-c="${o.k}"><span class="ct"><b>${esc(o.t)}</b><span>${esc(o.d || "")}</span></span>${IC("arrow-right")}</button>`).join("")}</div>`
        : `<p class="note-s">${esc(picking.no || "這裡幫不上這件事，試試亮起來的地點。")}</p>`;
    } else if (ev) {
      body = `<div class="event"><div class="who">${cameo(ev.npc)}<div><small>DAY ${String(st.day).padStart(2, "0")} · 今天</small><b>${esc(NPC[ev.npc].n)}</b></div></div><h3>${esc(ev.t)}</h3><p>${esc(ev.p)}</p></div>
        <div class="grow"></div><button class="cta" id="pgo"><span>前往處理</span>${IC("arrow-right")}</button>`;
    } else {
      body = `<p class="note-s">今天這裡沒有特別的事。</p>`;
    }
    $("#panel").innerHTML = `<div class="vig" style="${vignette(l)}"><span class="no">No.${no(i)}</span></div>
      <button class="x" id="pclose" aria-label="關閉">${IC("x")}</button>
      <div class="pbody">
        <span class="eyebrow-s">${l.kind === "help" ? "求助地點 · Help" : "生活地點 · Daily life"}</span>
        <h2>${esc(l.n)}</h2><p class="desc">${esc(l.d)}</p>
        <ul class="does">${l.does.map(t => `<li>${esc(t)}</li>`).join("")}</ul>
        ${body}
      </div>`;
    $("#panel").classList.add("open");
    $("#panel").inert = false;
    $("#pclose").onclick = closePanel;
    const go = $("#pgo"); if (go) go.onclick = () => { closePanel(); onEvent(k); };
    $$("#panel .choice").forEach(b => b.onclick = () => finishPick(b.dataset.c));
    (go || $("#panel .choice") || $("#pclose")).focus({ preventScroll: true });
  }
  function closePanel() {
    if (!sel) return;
    const previous = sel;
    sel = null; $("#panel").inert = true; $("#panel").classList.remove("open"); renderLocs();
    $(`.loc[data-k="${previous}"]`).focus({ preventScroll: true });
  }

  /* ---- 選擇模式：選諮詢管道、選最後路線 ---- */
  function pick(opts) {
    return new Promise(res => {
      picking = { ...opts, res };
      $("#pickbar").innerHTML = `<span class="eyebrow-s">${esc(opts.eyebrow || "Choose · 選擇")}</span><b>${esc(opts.title)}</b><span class="sub">${esc(opts.sub || "")}</span>
        ${(opts.extra || []).map(x => `<button class="extra" data-c="${x.k}">${esc(x.t)}</button>`).join("")}`;
      $("#pickbar").classList.add("show");
      $("#pickbar").inert = false;
      $$("#pickbar .extra").forEach(b => b.onclick = () => finishPick(b.dataset.c));
      closePanel(); renderLocs();
    });
  }
  function finishPick(k) {
    const p = picking; if (!p) return;
    picking = null; $("#pickbar").inert = true; $("#pickbar").classList.remove("show"); closePanel(); renderLocs(); p.res(k);
  }

  /* ---- 介面四角 ---- */
  function hud() {
    const d = dateOf(st.day);
    $("#calm").textContent = MONTH[d.getMonth()];
    $("#cald").textContent = d.getDate();
    $("#calw").textContent = `星期${wk(d)}`;
    $("#calday").textContent = `DAY ${String(st.day).padStart(2, "0")} / ${st.total}`;
    $("#trip").style.transform = `scaleX(${st.day / st.total})`;
    $("#tripdot").style.left = `${st.day / st.total * 100}%`;
    $("#money").textContent = st.money.toLocaleString();
    $("#goal").textContent = st.goal;
  }
  // 天色：day 白天、dusk 傍晚、night 夜晚；有事件的地點會被一圈暖光照亮
  const TOD = { day: ["sun", "白天"], dusk: ["sun-horizon", "傍晚"], night: ["moon-stars", "夜晚"] };
  function sky() {
    const t = TOD[st.tod] ? st.tod : "day", ev = Object.keys(st.events)[0], l = ev && LOCS.find(x => x.k === ev);
    $("#tod").dataset.t = t; $("#mapimg").dataset.t = t;
    if (l) { $("#tod").style.setProperty("--gx", l.x + "%"); $("#tod").style.setProperty("--gy", (l.y + 6) + "%"); }
    $("#todi").className = "ph ph-" + TOD[t][0]; $("#todl").textContent = st.todLabel || TOD[t][1];
  }
  // 把某個地點移到畫面中央（手機畫面小，事件地點常在畫面外）
  function focusLoc(k) {
    const l = LOCS.find(x => x.k === k); if (!l) return;
    const [bw, bh] = baseSize(), w = bw * z, h = bh * z;
    tx = innerWidth / 2 - l.x / 100 * w; ty = innerHeight * .55 - l.y / 100 * h; apply();
  }
  function setState(next) {
    const before = Object.keys(st.events)[0];
    st = { ...st, ...next }; hud(); sky(); renderLocs();
    const ev = Object.keys(st.events)[0];
    if (ev && ev !== before) focusLoc(ev);
  }
  let dt;
  function money(to) {
    const delta = to - st.money; st.money = to; hud();
    if (!delta) return;
    const e = $("#delta"); e.textContent = (delta > 0 ? "+" : "−") + Math.abs(delta).toLocaleString();
    e.className = "delta show " + (delta > 0 ? "up" : "down"); clearTimeout(dt); dt = setTimeout(() => e.className = "delta", 2600);
  }

  /* ---- 撕頁月曆：跳到下一個日子 ---- */
  function dayCut(to, lines = []) {
    return new Promise(res => {
      const c = $("#daycut"), d = dateOf(to);
      c.innerHTML = `<div class="page paper"><small>DAY ${String(to).padStart(2, "0")}</small><b>${d.getDate()}</b><span>${d.getMonth() + 1} 月・星期${wk(d)}</span>
        ${lines.length ? `<div class="lines">${lines.map(t => `<p>${esc(t)}</p>`).join("")}</div>` : ""}</div>`;
      c.classList.add("show");
      setTimeout(() => { c.classList.remove("show"); setTimeout(res, 400); }, lines.length ? 2600 : 1300);
    });
  }

  /* ---- 拖曳與縮放：地圖至少蓋滿整個視窗 ---- */
  function baseSize() { const vw = innerWidth, vh = innerHeight; return vw / vh > W / H ? [vw, vw * H / W] : [vh * W / H, vh]; }
  function apply() {
    const [bw, bh] = baseSize(), w = bw * z, h = bh * z;
    tx = Math.min(0, Math.max(innerWidth - w, tx)); ty = Math.min(0, Math.max(innerHeight - h, ty));
    stage.style.width = w + "px"; stage.style.height = h + "px";
    stage.style.transform = `translate(${tx}px,${ty}px)`;
  }
  function center() { const [bw, bh] = baseSize(); tx = (innerWidth - bw * z) / 2; ty = (innerHeight - bh * z) / 2; apply(); }
  // 拖曳：滑鼠與手指都用 pointer 事件；兩指時改成縮放（手機的 pinch）
  let drag = null, moved = false, pinch = null;
  const pts = new Map();
  const clampZoom = value => Math.min(2.2, Math.max(1, value));
  const zoomAt = (nz, cx, cy) => { nz = clampZoom(nz); const k = nz / z; tx = cx - (cx - tx) * k; ty = cy - (cy - ty) * k; z = nz; apply(); };
  vp.addEventListener("pointerdown", e => {
    if ((e.pointerType === "mouse" && e.button !== 0) || pts.size >= 2) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      pinch = { d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), z,
        x: ((a.x + b.x) / 2 - tx) / z, y: ((a.y + b.y) / 2 - ty) / z };
      drag = null; moved = true; return;
    }
    drag = { x: e.clientX, y: e.clientY, tx, ty }; moved = false;
  });
  addEventListener("pointermove", e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch) {
      const [a, b] = [...pts.values()];
      z = clampZoom(pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d);
      tx = (a.x + b.x) / 2 - pinch.x * z; ty = (a.y + b.y) / 2 - pinch.y * z;
      apply(); return;
    }
    if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!moved && Math.hypot(dx, dy) > 6) { moved = true; vp.classList.add("drag"); }
    if (moved) { tx = drag.tx + dx; ty = drag.ty + dy; apply(); }
  });
  const up = e => {
    if (!pts.delete(e.pointerId)) return;
    pinch = null;
    const remaining = pts.values().next().value;
    drag = remaining ? { ...remaining, tx, ty } : null;
    if (!remaining) { vp.classList.remove("drag"); setTimeout(() => { if (!pts.size) moved = false; }, 0); }
  };
  addEventListener("pointerup", up); addEventListener("pointercancel", up);
  vp.addEventListener("wheel", e => {
    e.preventDefault();
    zoomAt(z * (e.deltaY < 0 ? 1.1 : 1 / 1.1), e.clientX, e.clientY);
  }, { passive: false });
  addEventListener("resize", apply);
  vp.addEventListener("click", e => { if (!moved && !e.target.closest(".loc")) closePanel(); });
  addEventListener("keydown", e => { if (e.key === "Escape") closePanel(); });

  const img = $("#mapimg");
  img.onload = () => stage.classList.add("ready");
  img.src = MAP_SRC;
  $("#meav").innerHTML = AV.C;
  // 手機直式畫面：先把地圖放大一點，讓名牌不會擠在一起
  if (innerWidth < 720) z = 1.25;
  hud(); renderLocs(); center();

  return { setState, pick, money, dayCut, closePanel, focus: k => openPanel(k) };
}

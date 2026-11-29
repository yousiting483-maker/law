// 擬真證據文件：把每份證據畫成看得出是什麼東西的小文件（LINE 對話、打卡單、網銀明細……）
// 所有文件的原始寬度都是 240px，縮圖時用 --s 等比縮小
import { esc, IC } from "./util.js";

const R = {
  chat: d => `<div class="doc d-chat">
    <div class="dc-top">${IC("caret-left")}<span>${esc(d.title)}</span><small>${esc(d.sub || "")}</small></div>
    <div class="dc-body">${d.msgs.map(m => m.day ? `<div class="dc-day">${esc(m.day)}</div>` :
      `<div class="dc-m ${m.me ? "me" : ""}">${m.me ? "" : `<i class="dc-av">${esc(m.who[0])}</i>`}<div class="dc-c">${m.me ? "" : `<b>${esc(m.who)}</b>`}${m.photo ? `<span class="dc-ph">${IC("image")}</span>` : `<p>${esc(m.t)}</p>`}</div><time>${m.me ? "已讀<br>" : ""}${esc(m.time)}</time></div>`).join("")}</div>
    ${d.crop ? `<span class="dc-crop">截圖</span>` : ""}</div>`,

  punch: d => `<div class="doc d-punch"><div class="dp-h"><b>${esc(d.title)}</b><span>${esc(d.who)}</span></div>
    <table><thead><tr><th>日期</th><th>上班</th><th>下班</th><th>時數</th></tr></thead><tbody>${d.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>
    <div class="dp-f"><span>合計</span><b>${esc(d.total)}</b></div></div>`,

  bank: d => `<div class="doc d-bank"><div class="db-h">${IC("bank")}<div><b>${esc(d.title)}</b><span>${esc(d.acct)}</span></div></div>
    ${d.rows.map(r => `<div class="db-r ${r[3] || ""}"><span>${esc(r[0])}</span><span>${esc(r[1])}</span><b>${esc(r[2])}</b></div>`).join("")}</div>`,

  sheet: d => `<div class="doc d-sheet"><b class="ds-t">${esc(d.title)}</b>
    <div class="ds-g">${d.cols.map(c => `<i>${esc(c)}</i>`).join("")}${d.cells.map(c => `<span class="${c === d.me ? "me" : ""}">${esc(c)}</span>`).join("")}</div></div>`,

  quote: d => `<div class="doc d-quote"><span class="dq-m">“</span><p>${esc(d.quote)}</p><div class="dq-f">${IC("user-circle")}<div><b>${esc(d.who)}</b><span>${esc(d.meta || "")}</span></div></div></div>`,

  post: d => `<div class="doc d-post"><div class="dpo-h"><span class="dpo-site" style="background:${d.color}">${esc(d.site)}</span><small>${esc(d.board || "")}</small></div>
    <b>${esc(d.title)}</b><p>${esc(d.body)}</p><div class="dpo-s">${IC("heart")} ${esc(d.likes)}　${IC("chat-circle")} ${esc(d.comments)}</div></div>`,

  contract: d => `<div class="doc d-contract"><b class="dct-t">${esc(d.title)}</b>${d.lines.map(l => `<p>${esc(l)}</p>`).join("")}
    <div class="dct-s"><span>${esc(d.sign)}</span><i class="dct-seal">${esc(d.seal)}</i></div></div>`,

  photo: d => `<div class="doc d-photo"><div class="dph-img ${d.grid ? "grid" : ""}" style="--tone:${d.tone || "#8E9A97"}">${d.grid ? [0, 1, 2, 3].map(i => `<span style="--tone:${d.grid[i]}">${IC(d.icon || "image")}</span>`).join("") : IC(d.icon || "image")}${d.rec ? `<em class="dph-rec">● REC</em>` : ""}${d.stamp ? `<em class="dph-time">${esc(d.stamp)}</em>` : ""}</div><p>${esc(d.caption)}</p></div>`,

  note: (d, it) => `<div class="doc d-quote"><p>${esc(it.t)}</p></div>`
};

export const docHtml = it => { const d = it.doc || { type: "note" }; return (R[d.type] || R.note)(d, it); };
// 縮圖：w 是顯示寬度（px）
export const mini = (it, w) => `<span class="mini" style="--w:${w}px;--s:${w / 240}">${docHtml(it)}</span>`;

// 遊戲引擎：流程、畫面、計時。劇情內容都在 scenes/ 裡
import { $, $$, esc, IC, hm } from "./util.js";
import { POSE, AV } from "./character.js";
import { SC, ORDER } from "./scenes/index.js";
import { docHtml, mini } from "./docs.js";

const FEE=2000,CMAX=30;
const STEPS=["序章","蒐證","管道","候診","諮詢","拼圖","抉擇","結局"];
const PH_STEP={intro:0,room:1,bell:1,channel:2,abuseScene:2,wait:3,consult:4,puzzle:5,route:6,end:7};

let S=null,G=null,tick=null,CD;
// 故事模式：由地圖主線呼叫 startCase()，OPT 帶入前面事件留下的旗標、證據，以及回到地圖的掛鉤
let OPT=null;
const flag=k=>!!(OPT&&OPT.flags&&OPT.flags[k]);
const vis=a=>!OPT||!a.need||flag(a.need);
const acts=s=>s.acts.filter(vis);
const scrollTop=()=>{const el=OPT&&OPT.scroller;(el||window).scrollTo({top:0,behavior:"smooth"})};
const store={
 get:id=>{try{
  const saved=JSON.parse(localStorage.getItem(SC[id].store)||"[]");
  return Array.isArray(saved)?Object.keys(SC[id].ends).filter(k=>saved.includes(k)):[];
 }catch(e){return[]}},
 add:(id,k)=>{const g=store.get(id);if(!g.includes(k)){g.push(k);try{localStorage.setItem(SC[id].store,JSON.stringify(g))}catch(e){}}}};
function reset(){clearInterval(tick);if(G)clearTimeout(G.mt);G={pick:null,pk:null,askMin:0,otn:0,chan:null,slots:null,psel:null,pmsg:null,F:0,cut:0,fact:0,wleft:null,wto:0,me:null,lock:0,ph:"intro",used:0,inv:new Set(),done:new Set(),fired:new Set(),log:[],cq:0,cmin:0,ans:null,route:null,fresh:null,seen:0,folder:null,fsel:null,sortErr:0,fmsg:null}}
const has=k=>G.inv.has(k);
const hasAny=k=>k.split("|").some(has);
const clock=()=>hm(S.start+G.used);
const fee=()=>!G.chan||G.chan.free?0:FEE+Math.max(0,G.cmin-CMAX)*100;
const gone=a=>a.until!=null&&G.used>=a.until&&!G.done.has(a.k);
const missesDeadline=a=>a.until!=null&&G.used+a.m>a.until;
const avail=a=>!G.done.has(a.k)&&!missesDeadline(a)&&G.used+a.m<=S.limit;

function hud(){
 const h=$("#hud");
 if(G.ph==="room"){const p=Math.min(1,G.used/S.limit);
  h.innerHTML=`<div class="lab">${esc(S.hudLab)}<br>現在時間</div><b class="clk">${clock()}</b><div class="bar"><i class="${p>.7?'hot':''}" style="transform:scaleX(${p})"></i>${(S.marks||[]).map(m=>`<span class="tk ${G.used>=m.at?'past':''}" style="left:${m.at/S.limit*100}%" title="${esc(m.t)}"></span>`).join("")}</div><div class="lab r">剩餘<br><b>${S.limit-G.used} 分</b></div>`}
 else if(G.ph==="consult"&&G.chan){const L=G.chan.lim,p=Math.min(1,G.cmin/L);
  h.innerHTML=`<div class="lab">諮詢已用<br><b>${G.cmin} / ${L} 分</b></div><div class="bar"><i class="${p>.7?'hot':''}" style="transform:scaleX(${p})"></i></div><b class="clk sm">${G.chan.free?'免費':'NT$'+fee().toLocaleString()}</b>`}
 else h.innerHTML=`<div class="brand">${IC("scales")}<span>法律闖關</span></div><span class="meta">${G.pick?esc(S.title):'NextWave AI 法創黑客松'}</span>`;
}
function stepsHtml(){const i=PH_STEP[G.ph]??0;return `<nav class="steps" aria-label="遊戲進度"><ol>${STEPS.map((s,j)=>`<li class="${j<i?'done':j===i?'on':''}" ${j===i?'aria-current="step"':''}><span>${s}</span></li>`).join("")}</ol></nav>`}
function show(h,keep){
 $("#main").innerHTML=(G.pick?stepsHtml():"")+h;
 if(keep)$$("#main .card,#main .scene,#main .verdict,#main .sc,#main .stmt").forEach(c=>c.style.animation="none");
 else scrollTop();
}
function dock(btns){$("#dock").innerHTML=btns.map((b,i)=>`<button class="btn ${b.g?'ghost':''}" data-i="${i}" ${b.dis?'disabled':''}>${esc(b.t)}</button>`).join("");$("#dock").querySelectorAll("button").forEach(e=>e.onclick=btns[+e.dataset.i].f)}
function invHtml(){const k=[...G.inv];return `<div class="inv">${k.length?k.map(x=>`<button class="ev ${S.items[x].trap?'trap':''} ${G.fresh===x?'new':''}" data-doc="${x}" aria-label="查看：${esc(S.items[x].t)}">${mini(S.items[x],88)}<span>${esc(S.items[x].t)}</span></button>`).join(""):'<div class="ev empty">背包還是空的</div>'}</div>`}
function collHtml(){const got=store.get(S.id),E=Object.entries(S.ends);return `<section class="card"><div class="sec-h"><h3>結局收集</h3><span class="mute">${got.length} / ${E.length}</span></div><div class="coll">${E.map(([k,v])=>`<div class="${got.includes(k)?'got':''}">${got.includes(k)?esc(v.n):'？'}</div>`).join("")}</div></section>`}

function intro(){
 if(!G.pick){
  show(`<section class="card hero"><p class="eyebrow">Case files · 選擇事件</p><h1>法律闖關<br>遇到麻煩怎麼辦？</h1><p class="lead">每個事件都是一場限時蒐證冒險。破關後，你會拿到一張可以直接交給律師的案情卡。</p></section>
  <div class="scenes">${ORDER.map(id=>{const c=SC[id],n=c.on?Object.keys(c.ends).length:0,g=c.on?store.get(id).length:0;
   return `<button class="sc ${c.on?'':'lock'}" data-id="${id}" ${c.on?'':'aria-disabled="true"'}><span class="ic">${IC(c.on?c.icon:'lock-simple')}</span><div><b>${esc(c.title)}</b><span>${esc(c.sub)}</span></div><em>${c.on?`結局 ${g} / ${n}`:'即將推出'}</em></button>`}).join("")}</div>`);
  $$(".sc").forEach(b=>b.onclick=()=>{const c=SC[b.dataset.id];if(c.on){S=c;G.pick=c.id;draw()}});
  dock([{t:"選一個事件開始",dis:1,f:()=>{}}]);return}
 const carried=OPT&&G.inv.size?`<section class="card"><div class="sec-h"><h3>你之前留下的證據</h3><span class="mute">${G.inv.size} 件</span></div><p class="mute">前幾天的選擇，讓你一開始就有這些證據。</p>${invHtml()}</section>`:"";
 show(`<section class="card"><p class="eyebrow">Prologue · 序章</p><h1>${esc(S.intro.h)}</h1>
 <dl class="facts">${S.intro.facts.map(([a,b])=>`<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl>
 <div class="prose">${S.intro.html()}</div></section>${carried}${OPT?"":collHtml()}`);
 dock(OPT?[{t:S.enter,f:()=>{G.ph="room";draw()}}]:[{t:"返回",g:1,f:()=>{G.pick=null;draw()}},{t:S.enter,f:()=>{G.ph="room";draw()}}]);
}

/* ---- 蒐證房間 ---- */
// 場景可以是程式畫的 SVG（art），也可以是插畫背景（bg）。插畫場景設 noMe，不放程式畫的角色
function roomSvg(){const [w,h]=S.view||[360,250];
 return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(S.artLabel)}">${S.bg?`<image href="${S.bg}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/>`:''}${S.art?S.art():''}${S.noMe?'':'<g id="me"><g id="meflip"><g id="mepose"></g></g></g>'}<g id="spots"></g></svg>`}
const spotDone=s=>acts(s).every(a=>!avail(a));
function spotsHtml(){return S.spots.map(s=>{const d=spotDone(s),mk=d?(acts(s).some(a=>G.done.has(a.k))?'✓':'×'):'+',w=s.n.length*11+14;
 return `<g class="hs ${d?'done':''}" tabindex="0" role="button" data-k="${s.k}" aria-label="${esc(s.n)}${d?'（沒有可執行動作）':''}">
 <circle class="hit" cx="${s.x}" cy="${s.y}" r="18"/><circle class="ring" cx="${s.x}" cy="${s.y}" r="10"/><circle class="dot" cx="${s.x}" cy="${s.y}" r="8.5"/><text class="q" x="${s.x}" y="${s.y+4}">${mk}</text>
 <rect class="pill" x="${s.x-w/2}" y="${s.y+13}" width="${w}" height="18" rx="9"/><text class="lb" x="${s.x}" y="${s.y+25.5}">${esc(s.n)}</text></g>`}).join("")}
function ping(k){const s=S.spots.find(x=>x.k===k),g=$("#spots");if(s&&g)g.insertAdjacentHTML("beforeend",`<circle class="ping" cx="${s.x}" cy="${s.y}" r="10"/>`)}
function meSet(x,y,pose,flip){G.me={x,y,pose};const m=$("#me");if(!m)return;m.style.transform=`translate(${x}px,${y}px)`;$("#meflip").setAttribute("transform",flip?"scale(-1.35,1.35)":"scale(1.35)");$("#mepose").innerHTML=POSE[pose]()}
function moveTo(k,pose){
 const [x,y]=S.pos[k],o=G.me;clearTimeout(G.mt);
 if(o.pose==="lie"||Math.hypot(x-o.x,y-o.y)<4){meSet(x,y,pose);return}
 meSet(x,y,"walk",x<o.x);
 G.mt=setTimeout(()=>meSet(x,y,pose),720);
}
function bindSpots(){
 $("#spots").innerHTML=spotsHtml();
 $$(".hs").forEach(g=>{const o=()=>{if(G.tut&&!G.lock)openSpot(g.dataset.k)};g.onclick=o;g.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();o()}}});
}
function room(){
 if(!G.me)G.me={x:S.startPos[0],y:S.startPos[1],pose:"idle"};
 show(`<div class="scene">${roomSvg()}<div class="toast" id="toast"></div>${G.tut?'':`<div class="coach"><div><p class="eyebrow light">How to play</p><h2>${S.coach.h}</h2><p>${S.coach.p}</p><button class="btn" id="go">我知道了，開始蒐證</button></div></div>`}</div>
 <p class="mute" style="margin-top:12px">${S.roomHint}</p>
 <section class="card"><div class="sec-h"><h3>證據背包</h3><span class="mute" id="invn">${G.inv.size} 件</span></div><div id="invbox">${invHtml()}</div></section>`);
 bindSpots();meSet(G.me.x,G.me.y,G.me.pose);
 const go=$("#go");if(go)go.onclick=()=>{G.tut=1;room()};
 dock([{t:S.early,g:1,f:()=>{if(!G.lock)ring("你決定提早結束蒐證。")}}]);
}
function toast(t,w,ms){const e=$("#toast");if(!e)return;e.textContent=t;e.className="toast"+(w?" w":"");clearTimeout(G.tt);G.tt=setTimeout(()=>{e.textContent=""},ms||3800)}
function showSheet(label,html){
 const host=$("#sheet");
 host.innerHTML=`<dialog class="sheet" aria-label="${esc(label)}"><div>${html}</div></dialog>`;
 const dialog=host.firstElementChild;
 dialog.onclose=()=>dialog.remove();
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
 dialog.showModal();
 return dialog;
}
function openSpot(k){
 const s=S.spots.find(x=>x.k===k),left=S.limit-G.used;
 const dialog=showSheet(s.n,`<div class="grab"></div><h2>${esc(s.n)}</h2><p class="mute">選一個動作，按下就會執行並扣掉時間。</p>
 <div class="opts">${acts(s).map(a=>{const d=G.done.has(a.k),gn=gone(a),no=a.m>left||missesDeadline(a),st=d?'已完成 ✓':gn?(a.goneTxt||'已失效'):no?(missesDeadline(a)?'截止前來不及完成':'時間不夠'):'執行';
  return `<button class="opt act ${gn?'gone':''}" data-k="${a.k}" ${d||gn||no?'disabled':''}><span>${esc(a.t)}<span class="sub">花費 ${a.m} 分鐘${a.until!=null&&!d&&!gn?`・${hm(S.start+a.until)} 前有效`:''}</span></span><span class="go">${st}</span></button>`}).join("")}</div>
 <button class="btn ghost" id="close" style="width:100%;margin-top:16px">離開</button>`);
 $("#close").onclick=()=>dialog.close();
 $("#sheet").querySelectorAll(".opt").forEach(b=>b.onclick=()=>{
  const a=acts(s).find(x=>x.k===b.dataset.k),it=S.items[a.k];
  dialog.close();
  G.used+=a.m;G.done.add(a.k);G.fresh=null;if(it){G.inv.add(a.k);G.fresh=a.k}
  const evs=(S.events||[]).filter(e=>!G.fired.has(e.at)&&G.used>=e.at);evs.forEach(e=>G.fired.add(e.at));
  hud();bindSpots();$("#invbox").innerHTML=invHtml();$("#invn").textContent=G.inv.size+" 件";
  moveTo(k,S.pose[a.k]||"idle");ping(k);
  toast(a.r+(evs.length?"\n\n"+evs.map(e=>e.t).join("\n"):""),evs.length||(it?it.trap:!a.info),evs.length?5600:3800);
  if(G.used>=S.limit||!S.spots.some(sp=>acts(sp).some(avail))){G.lock=1;setTimeout(()=>{G.lock=0;ring(a.r)},evs.length?4200:2600)}
 });
 const f=$("#sheet .opt:not([disabled])")||$("#close");if(f)f.focus({preventScroll:true});
}
function ring(last){
 G.ph="bell";hud();
 show(`<section class="card"><p class="eyebrow">${clock()} · ${esc(S.bell.tag)}</p><h2>${esc(S.bell.h)}</h2>
 ${last?`<p class="mute">${esc(last)}</p>`:''}
 <p>${esc(S.bell.p)}</p>
 <div class="sec-h" style="margin-top:24px"><h3>你帶走的證據</h3><span class="mute">${G.inv.size} 件</span></div>${invHtml()}</section>`);
 // 只蒐證的案件（車禍現場）：蒐證完就把背包交回主線
 if(OPT&&OPT.roomOnly){dock([{t:"回到地圖",f:()=>{const o=OPT;OPT=null;o.onRoomEnd([...G.inv])}}]);return}
 dock([{t:OPT?"到地圖上找人諮詢":"找人諮詢",f:goChannel}]);
}
// 故事模式：回到地圖，讓玩家自己走去區公所、勞工局或律師事務所
function goChannel(){
 if(OPT&&OPT.pickChannel){OPT.pickChannel(S,chooseChan);return}
 G.ph="channel";draw();
}
function chooseChan(k){
 G.chan=S.chans.find(c=>c.k===k);
 if(G.chan.k==="abuse"){abuse();return}
 if(OPT&&OPT.skipWait){G.ph="consult";G.cq=0;G.chat=[];G.seen=0;G.asked=-1;G.ans=null;G.cmin=0;G.pk=null;G.askMin=0;G.cend=0;G.fact=4}
 else{G.ph="wait";G.wi=0;G.fact=0;G.wl=null}
 draw();
}

/* ---- 諮詢管道 ---- */
function channel(){
 show(`<section class="card chan"><p class="eyebrow">Counsel · 選擇管道</p><h2>要去哪裡問？</h2>
 <p class="mute">台灣有不少免費法律資源，但時間有限，準備好再去才問得到重點。</p>
 <div class="opts">${S.chans.map(c=>`<button class="opt" data-k="${c.k}"><span><b>${esc(c.t)}</b><span class="sub">${esc(c.d)}</span></span><small>${esc(c.tag)}</small></button>`).join("")}</div></section>`);
 $$(".opt").forEach(b=>b.onclick=()=>chooseChan(b.dataset.k));
 dock([{t:"選一個管道",dis:1,f:()=>{}}]);
}
function abuse(){
 G.ph="abuseScene";hud();
 show(`<section class="card"><p class="eyebrow">One month later · 一個月後</p><h2>你問遍了所有免費管道</h2>
 ${S.abuseDays.map(d=>`<div class="fb w"><b>${d[0]}</b>　${esc(d[1])}</div>`).join("")}
 <p style="margin-top:16px">每次都從頭講，每次只聽到一般性建議。一個月過去，你還是不知道下一步該做什麼。</p>
 <p class="mute">免費資源是大家共用的。每多占一個名額，就有另一個真正需要的人排不到。</p></section>`);
 dock([{t:"看結局",f:()=>{G.route="abuse";G.ph="end";draw()}}]);
}

/* ---- 候診室 ---- */
function waitRoom(keep){
 clearInterval(tick);
 const ST=S.stmts,i=G.wi,doneAll=i>=ST.length||G.wto;
 show(`<section class="card"><p class="eyebrow">Waiting room · 等待叫號</p><h2>事實，還是情緒？</h2>
 <p class="mute">叫號前，把腦中閃過的話分類。律師需要的是「事實」，分對了，等一下說話會更有條理。</p>
 ${doneAll?`<div class="stmt"><div><div class="big">${G.fact} / ${ST.length}</div><p>${G.fact>=4?'很好，你已經懂得用事實說話。':'沒關係，等一下說話時注意「時間、人、做了什麼」。'}</p></div></div>`:
 `<div class="timer"><i id="tb"></i></div><div class="stmt" id="stmt">「${esc(ST[i].t)}」</div>
 <div class="twob"><button class="bigbtn f" data-v="1">${IC("check-circle")}事實</button><button class="bigbtn e" data-v="0">${IC("fire")}情緒</button></div>
 <p class="mute" style="text-align:center;margin-top:12px">${i+1} / ${ST.length}</p>`}
 ${G.wl?`<div class="fb ${G.wl.ok?'':'w'}">${esc(G.wl.t)}</div>`:''}</section>`,keep);
 if(doneAll){dock([{t:"叮咚，輪到你了",f:()=>{G.ph="consult";G.cq=0;G.chat=[];G.seen=0;G.asked=-1;G.ans=null;G.cmin=0;G.pk=null;G.askMin=0;G.cend=0;scrollTop();draw()}}]);return}
 dock([{t:"點上面的按鈕分類",dis:1,f:()=>{}}]);
 if(G.wleft==null)G.wleft=30;
 const tb=$("#tb");
 tick=setInterval(()=>{G.wleft-=.1;if(tb)tb.style.transform=`scaleX(${Math.max(0,G.wleft/30)})`;if(G.wleft<=0){clearInterval(tick);G.wto=1;G.wl={ok:0,t:"時間到，櫃台叫你的號碼了。"};waitRoom(1)}},100);
 $$(".bigbtn").forEach(b=>b.onclick=()=>{
  const v=+b.dataset.v,s=ST[i],ok=v===s.f;if(ok)G.fact++;
  G.wl={ok,t:ok?(s.f?"✓ 對，這是可以查證的事實。":"✓ 對，這是情緒，說出來會讓律師花時間安撫你。"):(s.f?"✗ 這其實是事實：有時間、有具體行為。":"✗ 這是情緒或評價，不是可以證明的事實。")};
  G.wi++;waitRoom(1)});
}

/* ---- 律師諮詢 ---- */
// 資料夾：玩家親手把證據放進分頁，只有放進去的，律師才能直接看
const tabAccepts=f=>f.items.flatMap(([k])=>k.split("|")).concat(f.also||[]);
const inFolder=k=>!!G.folder&&Object.values(G.folder).some(a=>a.includes(k));
const covered=key=>S.covered(key,inFolder,k=>k.split("|").some(inFolder));
const missingFolders=()=>S.fold.filter(f=>!covered(f.q)).map(f=>f.t);
function whereToGet(keys){for(const k of keys.split("|"))for(const s of S.spots){const a=acts(s).find(x=>x.k===k);if(a)return `「${s.n}」→ ${a.t}`}return ""}
function openDoc(k){
 const it=S.items[k];if(!it)return;
 const dialog=showSheet(it.t,`<div class="grab"></div><p class="eyebrow">${it.trap?'Risky · 有風險的東西':'Evidence · 證據'}</p><h2>${esc(it.t)}</h2>
 <div class="docview">${docHtml(it)}</div>${S.whynot[k]?`<p class="mute">${esc(S.whynot[k])}。</p>`:''}
 <button class="btn ghost" id="dclose" style="width:100%;margin-top:8px">關閉</button>`);
 $("#dclose").onclick=()=>dialog.close();
 $("#dclose").focus({preventScroll:true});
}
function Qs(){const L=S.qs(has);if(!G.pk)L.forEach(q=>q.o.forEach(o=>{if(o.c){o.m+=3;o.f+="（沒先整理好，現場翻手機找檔案多花 3 分鐘）"}}));return L}
function packet(keep){
 if(!G.folder){G.folder={};S.fold.forEach(f=>G.folder[f.q]=[]);G.fsel=null;G.sortErr=0;G.fmsg=null}
 const placed=Object.values(G.folder).flat(),loose=[...G.inv].filter(k=>!placed.includes(k)),n=placed.length;
 show(`<section class="card chatcard"><div class="chead">${AV.L}<div><b>${esc(G.chan.who)}</b><span>${G.chan.free?'免費法律諮詢・限 '+G.chan.lim+' 分鐘':'付費法律諮詢'}</span></div><span class="live">諮詢中</span></div>
 <div class="chat" style="height:auto"><div class="msg L">${AV.L}<div><div class="nm">${esc(G.chan.who)}</div><div class="bub">請坐。有帶資料來嗎？先整理好給我看，我可以少問很多問題。</div></div></div></div>
 <div class="desk"><p class="lead-s"><b>點一份桌上的證據，再點要放的分頁。</b>放進資料夾的，律師翻一翻就懂，不用一題一題問。${G.chan.free?`免費諮詢只有 ${G.chan.lim} 分鐘。`:''}</p>
 <div class="folder" id="folder">${S.fold.map(f=>{const got=G.folder[f.q],need=f.items.filter(([k])=>!k.split("|").some(x=>got.includes(x)));
  return `<div class="pocket ${G.fsel?'tgt':''}" data-q="${f.q}" role="button" tabindex="0" aria-label="放進「${esc(f.t)}」"><h4>${esc(f.t)}<small>${got.length} 份</small></h4><div class="pk-row">${got.map(k=>`<button class="pdoc" data-out="${k}" title="拿回桌上">${mini(S.items[k],72)}<span class="t">${esc(S.items[k].t)}</span></button>`).join("")}${need.map(([k,nm])=>`<button class="pmiss" data-miss="${k}">缺：${esc(nm)}</button>`).join("")}</div></div>`}).join("")}</div>
 <div class="loose">${loose.length?loose.map(k=>`<div class="lc ${S.items[k].trap?'trap':''} ${G.fsel===k?'sel':''}"><button class="pick" data-k="${k}" aria-pressed="${G.fsel===k}">${mini(S.items[k],88)}${esc(S.items[k].t)}</button><button class="zoom" data-doc="${k}">${IC("magnifying-glass-plus")}查看</button></div>`).join(""):`<p class="empty-d">${G.inv.size?'證據都放進資料夾了。':'你這次什麼證據都沒帶。'}</p>`}</div>
 </div></section>${G.fmsg?`<div class="ptoast ${G.fmsg.ok?'':'w'}" role="status">${esc(G.fmsg.t)}</div>`:''}`,keep);
 $$(".lc .pick").forEach(b=>b.onclick=()=>{G.fsel=G.fsel===b.dataset.k?null:b.dataset.k;G.fmsg=null;packet(1)});
 $$(".pdoc").forEach(b=>b.onclick=e=>{e.stopPropagation();const k=b.dataset.out;Object.values(G.folder).forEach(a=>{const i=a.indexOf(k);if(i>=0)a.splice(i,1)});G.fmsg=null;packet(1)});
 $$(".pmiss").forEach(b=>b.onclick=e=>{e.stopPropagation();const k=b.dataset.miss;
  const location=whereToGet(k);
  G.fmsg={ok:0,t:hasAny(k)?"這份就在桌上：先點它，再點這個分頁。":location?`這次沒帶到。蒐證時可以在${location}。`:"先前的事件裡沒有留下這份紀錄。"};packet(1)});
 $$(".pocket").forEach(p=>{const go=()=>{
   if(!G.fsel){G.fmsg={ok:0,t:"先在下方點一份證據，再點要放的分頁。"};packet(1);return}
   const k=G.fsel,f=S.fold.find(x=>x.q===p.dataset.q),it=S.items[k];
   if(it.trap){G.fmsg={ok:0,t:"這份不適合給律師看，放進資料夾只會對你不利。"};G.fsel=null}
   else if(tabAccepts(f).includes(k)){G.folder[f.q].push(k);G.fmsg={ok:1,t:`✓ 放進「${f.t}」。`};G.fsel=null}
   else{G.sortErr++;G.fmsg={ok:0,t:`✗ 這份不屬於「${f.t}」。放錯的話，律師要花時間幫你重新整理（+1 分鐘）。`}}
   packet(1);
   if(!G.fmsg.ok){const s=document.querySelector(`.pocket[data-q="${f.q}"]`);if(s)s.classList.add("shake")}};
  p.onclick=go;p.onkeydown=e=>{if(e.target===p&&(e.key==="Enter"||e.key===" ")){e.preventDefault();go()}}});
 clearTimeout(G.ftt);if(G.fmsg)G.ftt=setTimeout(()=>{const t=$(".ptoast");if(t)t.remove();G.fmsg=null},2600);
 dock([{t:"直接用講的",g:1,f:()=>handoff(false)},{t:n?`遞上資料夾（${n} 份）`:"資料夾是空的",dis:!n,f:()=>handoff(true)}]);
}
function handoff(pk){
 const go=()=>{
  G.pk=pk;G.chat=[{who:"L",t:"請坐。有帶資料來嗎？",nm:1}];G.seen=1;G.fmsg=null;clearTimeout(G.ftt);
  if(pk){const placed=Object.values(G.folder).flat();const sortMinutes=G.chan.free?Math.min(G.sortErr,G.chan.lim-2):G.sortErr;G.cmin+=2+sortMinutes;
   G.chat.push({who:"C",t:"（遞上資料夾）"+S.fold.filter(f=>G.folder[f.q].length).map(f=>f.t).join("、"),ev:1,nm:1,docs:placed.slice(0,4)},{who:"L",t:"好，我先快速看一下。"},{who:"note",t:"+2 分鐘｜律師翻閱你整理好的資料"});
   if(G.sortErr)G.chat.push({who:"note",t:`+${sortMinutes} 分鐘｜剛才放錯 ${G.sortErr} 次，律師重新整理了一下`,w:1})}
  else{G.folder=null;G.chat.push({who:"C",t:"沒有耶，我直接講好了。",nm:1},{who:"note",t:"律師只能一題一題問，證據也要邊講邊找",w:1})}
  hud();if(G.chan.free&&G.cmin>=G.chan.lim)endFreeConsult(Qs().length);else consult()};
 if(pk){$(".desk").inert=true;const f=$("#folder");if(f)f.classList.add("away");dock([{t:"律師翻閱資料中…",dis:1,f:()=>{}}]);setTimeout(go,650)}else go();
}
function chatHtml(){const out=G.chat.map((m,i)=>{const nw=i>=G.seen?' nw':'';
 return m.who==="note"?`<div class="note ${m.w?'w':''}${nw}">${esc(m.t)}</div>`:
 m.who==="typing"?`<div class="msg L${nw}">${AV.L}<div><div class="bub typing"><i></i><i></i><i></i></div></div></div>`:
 `<div class="msg ${m.who}${nw}">${AV[m.who]}<div>${m.nm?`<div class="nm">${m.who==="L"?esc(G.chan.who):"小安（你）"}</div>`:''}<div class="bub">${m.ev?`<span class="evc">${IC("file-text")}出示證據</span>`:''}${m.k&&S.items[m.k]?`<button class="bdoc" data-doc="${m.k}" aria-label="放大查看">${mini(S.items[m.k],160)}</button>`:''}${m.docs?`<span class="bdocs">${m.docs.map(k=>`<button class="bdoc" data-doc="${k}" aria-label="放大查看">${mini(S.items[k],56)}</button>`).join("")}</span>`:''}${esc(m.t)}</div></div></div>`}).join("");
 G.seen=G.chat.filter(m=>m.who!=="typing").length;return out}
function endFreeConsult(unfinished){
 G.cut=1;G.cend=1;
 G.chat.push({who:"L",t:"今天的諮詢時間到了，我們先停在這裡。"});
 const missing=missingFolders();
 G.chat.push({who:"note",t:`已用完免費諮詢的 ${G.chan.lim} 分鐘，還有 ${unfinished} 題沒談完。${missing.length?'下次可以先整理「'+missing.join('」「')+'」。':''}`,w:1});
 hud();consult();dock([{t:"離開諮詢",f:()=>{G.ph="puzzle";draw()}}]);
}
let tleft=20;
// 新問題出現時，把回答選項捲到底部按鈕列上方，避免被蓋住或要自己找
function revealReply(){
 const r=$(".reply");if(!r)return;
 const sc=OPT&&OPT.scroller,dockH=($("#dock")?.getBoundingClientRect().height||0)+32;
 const over=r.getBoundingClientRect().bottom-(innerHeight-dockH);
 if(over>0)(sc||window).scrollBy({top:over,behavior:"smooth"});
}
function consult(){
 clearInterval(tick);
 if(G.pk==null){packet();return}
 const L=Qs();
 while(!G.cend&&G.asked!==G.cq&&G.pk&&L[G.cq].key&&covered(L[G.cq].key)){const c=S.covtxt[L[G.cq].key];G.chat.push({who:"L",t:c[0]},{who:"note",t:"+0 分鐘｜"+c[1]});G.log.push(1);G.cq++}
 const Q=L[G.cq],multi=Q.o.some(o=>o.c);
 if(!G.cend&&G.asked!==G.cq){G.chat.push({who:"L",t:Q.q});G.asked=G.cq;G.ans=null}
 const wait=!G.cend&&G.ans==null;
 show(`<section class="card chatcard"><div class="chead">${AV.L}<div><b>${esc(G.chan.who)}</b><span>${G.chan.free?'免費法律諮詢':'付費法律諮詢'}・${G.cend?'諮詢結束':`第 ${Math.min(G.cq+1,L.length)} / ${L.length} 題`}</span></div><span class="live">${G.cend?'已結束':'諮詢中'}</span></div>
 <div class="chat">${chatHtml()}</div>
 ${wait?`<div class="reply"><div class="rl">你要怎麼回答？<span id="tsec">20 秒</span></div><div class="timer"><i id="tb"></i></div>
 ${multi?'<p class="mute" style="margin:12px 0 0">可以勾選多張證據卡一起出示，每張都會花一點諮詢時間。</p>':''}
 <div class="opts">${Q.o.map((o,j)=>`<button class="opt ${o.c?'card-opt':''}" data-j="${j}" aria-pressed="false"><span>${o.c?'<i class="box"></i>':''}${esc(o.t)}${G.cq===0&&o.g&&G.fact>=4?'<em class="pr">候診室練習過</em>':''}</span></button>`).join("")}</div></div>`:''}</section>`,1);
 {const c=$(".chat");if(c)c.scrollTop=c.scrollHeight}
 const finish=js=>{
  clearInterval(tick);G.ans=js;
  const needed=js===-1?5:js.reduce((sum,j)=>sum+Q.o[j].m,0),remaining=G.chan.lim-G.cmin;
  if(G.chan.free&&needed>remaining){
   G.cmin+=remaining;if(Q.key)G.askMin+=remaining;
   G.chat.push({who:"note",t:`剩下的 ${remaining} 分鐘用在這題，還沒談完就到了叫號時間。`,w:1});
   endFreeConsult(L.length-G.cq);return
  }
  if(js===-1){G.chat.push({who:"C",t:"呃……（愣住）"});G.cmin+=5;if(Q.key)G.askMin+=5;G.log.push(0)}
  else{js.forEach(j=>{const o=Q.o[j];G.cmin+=o.m;if(Q.key)G.askMin+=o.m;G.chat.push(o.c?{who:"C",t:o.t.replace(/^出示：/,""),ev:1,k:o.k,nm:G.cq===0}:{who:"C",t:o.t.replace(/^「|」$/g,""),nm:G.cq===0})});G.log.push(js.some(j=>Q.o[j].g)?1:0)}
  hud();G.chat.push({who:"typing"});consult();
  setTimeout(()=>{
   G.chat.pop();const ok=js!==-1&&js.some(j=>Q.o[j].g);
   G.chat.push({who:"L",t:js===-1?"……你還好嗎？我們慢慢來。":ok?S.good[G.cq]:S.bad[G.cq]});
   if(js===-1)G.chat.push({who:"note",t:"你愣住了，律師等了 5 分鐘。",w:1});
   else js.forEach(j=>G.chat.push({who:"note",t:`+${Q.o[j].m} 分鐘｜${Q.o[j].f}`,w:!Q.o[j].g}));
   if(G.chan.free&&G.cmin>=G.chan.lim&&G.cq<L.length-1){endFreeConsult(L.length-1-G.cq);return}
   if(!G.chan.free&&G.cmin>CMAX&&!G.otn){G.otn=1;G.chat.push({who:"note",t:`已超過 30 分鐘，開始加收費用。原因：${G.pk?'':'沒有先遞交資料夾；'}律師花了 ${G.askMin} 分鐘追問證據。`,w:1})}
   if(G.cq<L.length-1){consult();setTimeout(()=>{G.chat.push({who:"typing"});consult();setTimeout(()=>{G.chat.pop();G.cq++;consult()},800)},900)}
   else{
    G.chat.push({who:"typing"});consult();
    const steps=[
     ()=>{G.chat.pop();G.chat.push({who:"L",t:S.wrap[0]})},
     ()=>{G.chat.push({who:"L",t:S.wrap[1]})},
     ()=>{G.chat.push({who:"C",t:"好，謝謝律師！"})},
     ()=>{G.cend=1;G.chat.push({who:"note",t:`諮詢小結：共 ${G.cmin} 分鐘｜${G.pk?'有先遞資料夾 ✓':'沒有先遞資料夾'}${G.chan.free&&G.cmin<G.chan.lim?`｜提早 ${G.chan.lim-G.cmin} 分鐘結束，把時間留給下一位`:''}`,w:!G.pk})}];
    let n=0;const nx=()=>{steps[n++]();consult();if(n<steps.length)setTimeout(nx,n===1?900:1000);else dock([{t:"看律師的白板（要件拼圖）",f:()=>{G.ph="puzzle";draw()}}])};
    setTimeout(nx,700);
   }
  },900);
 };
 if(wait)revealReply();
 if(wait){
  tleft=20;const tb=$("#tb"),ts=$("#tsec"),sel=new Set();
  tick=setInterval(()=>{tleft-=.1;if(tb)tb.style.transform=`scaleX(${Math.max(0,tleft/20)})`;if(ts)ts.textContent=Math.ceil(Math.max(0,tleft))+" 秒";if(tleft<=0){clearInterval(tick);finish(sel.size?[...sel]:-1)}},100);
  const upd=()=>dock([{t:sel.size?`出示 ${sel.size} 張證據`:(multi?"勾選證據或直接回答":"點一個回答"),dis:!sel.size,f:()=>finish([...sel])}]);
  $$(".reply .opt").forEach(b=>b.onclick=()=>{const j=+b.dataset.j;
   if(!Q.o[j].c){finish([j]);return}
   sel.has(j)?sel.delete(j):sel.add(j);b.classList.toggle("on",sel.has(j));b.setAttribute("aria-pressed",sel.has(j));upd()});
  upd();
 }else if(!G.cend)dock([{t:"律師正在回覆…",dis:1,f:()=>{}}]);
}

/* ---- 要件拼圖 ---- */
function puzzle(keep){
 if(!G.slots)G.slots=S.req.map(()=>[]);
 const tray=[...G.inv].filter(k=>!G.slots.some(slot=>slot.includes(k))||
  S.req.some((r,i)=>r.ok.includes(k)&&!G.slots[i].includes(k)));
 const F=G.slots.filter(x=>x.length).length;
 show(`<section class="card"><p class="eyebrow">Elements · 要件拼圖</p><h2>把證據放進對應的格子</h2>
 <p class="mute">律師在白板上寫下：這 ${S.req.length} 件事都要有證據撐住（民事上稱為「請求權要件」）。<b>先點一張證據卡，再點要放的格子。</b>同一份證據可以支持不同要件。</p>
 ${S.req.map((r,i)=>`<button class="slot ${G.slots[i].length?'ok':''} ${G.psel?'tgt':''}" data-i="${i}"><span class="n">ELEMENT 0${i+1}</span><b>${esc(r.t)}</b><small>${esc(r.law)}</small>
  ${G.slots[i].length?G.slots[i].map(k=>`<span class="chip2">${esc(S.items[k].t)}</span>`).join(""):'<small class="no">尚無證據</small>'}</button>`).join("")}
 <div class="sec-h" style="margin-top:24px"><h3>你的證據卡</h3><span class="mute">${tray.length} 張</span></div>
 <div class="tray">${tray.length?tray.map(k=>`<button class="tcard ${S.items[k].trap?'trap':''} ${G.psel===k?'sel':''}" data-k="${k}" aria-pressed="${G.psel===k}">${mini(S.items[k],48)}${esc(S.items[k].t)}</button>`).join(""):`<p class="mute">${G.inv.size?'證據卡都放完了。':'這次沒有帶回證據，可以直接完成拼圖。'}</p>`}</div>
 </section>${G.pmsg?`<div class="ptoast ${G.pmsg.ok?'':'w'}" role="status">${esc(G.pmsg.t)}</div>`:''}`,keep);
 $$(".tcard").forEach(b=>b.onclick=()=>{G.psel=G.psel===b.dataset.k?null:b.dataset.k;G.pmsg=null;puzzle(1)});
 $$(".slot").forEach(b=>b.onclick=()=>{
  const i=+b.dataset.i;
  if(!G.psel){G.pmsg={ok:0,t:"先在下方點一張證據卡，再點這一格。"};puzzle(1);return}
  const k=G.psel,r=S.req[i];
  if(G.slots[i].includes(k)){G.pmsg={ok:0,t:"這一格已經有這份證據，可以選其他格。"}}
  else if(r.ok.includes(k)){G.slots[i].push(k);G.pmsg={ok:1,t:`✓ 放對了。${S.whynot[k]}。`};G.psel=null}
  else G.pmsg={ok:0,t:`✗ 放不進「${r.t}」：${S.whynot[k]}，不是證明這件事。`};
  puzzle(1);
  if(!G.pmsg.ok){const s=document.querySelector(`.slot[data-i="${i}"]`);if(s)s.classList.add("shake")}
 });
 clearTimeout(G.ptt);if(G.pmsg)G.ptt=setTimeout(()=>{const t=$(".ptoast");if(t)t.remove();G.pmsg=null},2600);
 dock([{t:`完成拼圖（${F} / ${S.req.length} 格有證據）`,f:()=>{G.F=F;G.ph="route";draw()}}]);
}

/* ---- 最終抉擇與結局 ---- */
function route(){
 const N=S.req.length;
 show(`<section class="card"><p class="eyebrow">Decision · 最終抉擇</p><h2>律師說明完選項，你要怎麼做？</h2>
 <p class="mute">諮詢花了 ${G.cmin} 分鐘${G.chan.free?'（免費）':`，費用 NT$${fee().toLocaleString()}`}。要件拼圖完成 <b>${G.F} / ${N}</b> 格${G.F===N?'，主張很完整':G.F>=N-1?'，還算站得住':'，證據有缺口'}。</p>
 ${OPT&&OPT.pickRoute?`<div class="fb n">律師把幾條路寫在紙上給你：${S.routes.map(r=>`<b>${esc(r.t)}</b>`).join("、")}。<br>回到地圖，走去對的地方，就是你的決定。</div>`:
 `<div class="opts">${S.routes.map(r=>`<button class="opt" data-k="${r.k}"><span>${esc(r.t)}</span><small>${esc(r.d)}</small></button>`).join("")}</div>`}</section>`);
 const pick=k=>{G.route=k;G.ph="end";draw()};
 if(OPT&&OPT.pickRoute){dock([{t:"到地圖上做決定",f:()=>OPT.pickRoute(S,pick)}]);return}
 $$(".opt").forEach(b=>b.onclick=()=>pick(b.dataset.k));
 dock([{t:"選擇一條路",dis:1,f:()=>{}}]);
}
function why(k){
 const miss=S.missing(has,OPT?.flags);
 if(G.slots)S.req.forEach((r,i)=>{if(!G.slots[i].length)miss.unshift(`「${r.t}」這一格沒有證據`)});
 if(G.cut)miss.push(`免費諮詢的 ${G.chan.lim} 分鐘已用完。${S.cutTip}。`);
 return{txt:S.endTxt[k],tips:S.tips(k,miss)};
}
function end(){
 const J=S.judge(G.F||0,G.route,has,flag),W=why(J.k),e=S.ends[J.k],keys=Object.keys(S.ends);
 store.add(S.id,J.k);
 const cf=fee(),ct=S.court(G.route),court=ct?ct[1]:0,net=J.back-cf-court;
 const good=[...G.inv].filter(k=>!S.items[k].trap);
 show(`<section class="verdict"><div class="seal">結局<br>${esc(e.s)}</div><p class="eyebrow">Ending ${keys.indexOf(J.k)+1} / ${keys.length}</p>
 <h2>${esc(e.n)}</h2><p>${esc(W.txt[0])}</p>${J.note?`<p class="fb">${esc(J.note)}</p>`:""}<p class="mute">${esc(W.txt[1])}</p>
 <div class="money"><span>${esc(S.money)}</span><span>+${J.back.toLocaleString()}</span>
 ${G.chan&&G.chan.k!=="abuse"?`<span>${G.chan.free?'免費諮詢':'律師諮詢費'}（${G.cmin} 分）</span><span>${cf?'-':''}${cf.toLocaleString()}</span>`:''}
 ${ct?`<span>${esc(ct[0])}</span><span>${court?'-':''}${court.toLocaleString()}</span>`:''}<span class="tot">最後結算</span><span class="tot">${net<0?'-':'+'}${Math.abs(net).toLocaleString()} 元</span></div>
 ${W.tips.length?`<h3>如果當初……</h3><ul class="tips">${W.tips.map(t=>`<li>${esc(t)}</li>`).join("")}</ul>`:''}</section>
 <section class="card file" id="cardbox"></section>
 ${OPT?"":collHtml()}
 ${OPT?"":`<button class="btn ghost" id="home" style="width:100%;margin-top:16px">回到事件選單</button>`}`);
 if(!OPT)$("#home").onclick=()=>{reset();draw()};
 cardInit(good);
 const result={k:J.k,name:e.n,seal:e.s,back:J.back,net,route:G.route};
 const last=OPT?{t:"回到地圖",f:()=>{const o=OPT;OPT=null;clearInterval(tick);o.onEnd(result)}}:{t:"再玩一次",f:()=>{const id=S.id;reset();G.pick=id;draw()}};
 dock([{t:"複製案情卡",g:1,f:async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(cardText());b.textContent="已複製 ✓"}catch(x){const dialog=showSheet("手動複製案情卡",`<h2>手動複製案情卡</h2><div class="fld"><textarea aria-label="案情卡全文" rows="8" readonly></textarea></div><button class="btn ghost">關閉</button>`);
  const field=dialog.querySelector("textarea");field.value=cardText();field.focus();field.select();dialog.querySelector("button").onclick=()=>dialog.close()}}},last]);
}

/* ---- 案情卡 ---- */
function cardInit(good){
 CD=Object.assign(S.card(OPT?.flags),{ev:good.map(k=>({k,t:S.items[k].t,on:true}))});
 cardDraw();
}
function cardRequirements(){
 return S.req.map((r,i)=>[r.t,CD.ev.filter(e=>e.on&&e.t&&G.slots?.[i].includes(e.k)).map(e=>e.t)]);
}
function requirementsHtml(){
 return cardRequirements().map(([title,names])=>`<li class="${names.length?'':'no'}"><b>${esc(title)}</b>：${names.length?esc(names.join("、")):'尚無證據'}</li>`).join("");
}
const fld=(id,lab,inner)=>`<div class="fld"><label for="${id}">${lab}</label>${inner}</div>`;
function cardDraw(){
 const c=$("#cardbox");if(!c)return;
 c.innerHTML=`<p class="eyebrow">Reward · 破關獎勵</p><h2>你的案情卡</h2>
 <div class="fb n" style="margin-bottom:8px">遊戲已經幫你填好範例，<b>每一格都可以改成你自己的情況</b>，改完按下方「複製案情卡」傳給律師。</div>
 ${fld("cd-type","案件類型",`<input id="cd-type" value="${esc(CD.type)}">`)}
 ${fld("cd-story","事件經過（寫事實：時間、人、做了什麼）",`<textarea id="cd-story" rows="5">${esc(CD.story)}</textarea>`)}
 <div class="fld"><label>時間軸</label>${CD.tl.map((r,i)=>`<div class="row"><input class="d" data-i="${i}" data-f="0" value="${esc(r[0])}" aria-label="日期"><input data-i="${i}" data-f="1" value="${esc(r[1])}" aria-label="事件"><button class="x" data-del="tl" data-i="${i}" aria-label="刪除這筆">×</button></div>`).join("")}
  <button class="add" id="add-tl">＋ 新增一筆</button></div>
 <div class="fld"><label>要件對照（來自要件拼圖）</label><ul class="reql">${requirementsHtml()}</ul></div>
 <div class="fld"><label>證據清單（取消勾選代表不放進去）</label>${CD.ev.map((e,i)=>`<div class="row ck"><input type="checkbox" aria-label="納入第 ${i+1} 份證據" data-ev="${i}" ${e.on?'checked':''}><input class="evt" data-evt="${i}" value="${esc(e.t)}" aria-label="證據名稱"><button class="x" data-del="ev" data-i="${i}" aria-label="刪除這項證據">×</button></div>`).join("")}
  <button class="add" id="add-ev">＋ 新增證據</button></div>
 <div class="two">${fld("cd-want","想拿回（元）",`<input id="cd-want" type="number" inputmode="numeric" value="${CD.want}">`)}${fld("cd-min","最低可接受（元）",`<input id="cd-min" type="number" inputmode="numeric" value="${CD.min}">`)}</div>
 ${fld("cd-ask","想問律師的問題",`<textarea id="cd-ask" rows="3">${esc(CD.ask)}</textarea>`)}
 <div class="fld"><a class="btn ghost" href="https://claude.ai/artifact/UWo4vG2vcFZoqXMyfSxcaJ" target="_blank" rel="noopener" style="display:flex;align-items:center;justify-content:center;text-decoration:none">用我的真實案件試試 →</a>
 <p class="mute" style="margin-top:8px">把你自己的事，整理成律師看得懂的簡報（需登入 Claude 帳號才能使用 AI）。</p>
 <p class="mute" style="margin-top:6px">沒有 Claude 帳號，或打不開？<a href="https://partyrock.aws/u/mmmeello/6mzOSAjFzwwQ/" target="_blank" rel="noopener">改用備用版（用 Google 帳號登入）</a></p></div>`;
 const sync=()=>{CD.type=$("#cd-type").value;CD.story=$("#cd-story").value;CD.want=$("#cd-want").value;CD.min=$("#cd-min").value;CD.ask=$("#cd-ask").value;
  c.querySelectorAll("[data-f]").forEach(e=>CD.tl[+e.dataset.i][+e.dataset.f]=e.value);
  c.querySelectorAll("[data-ev]").forEach(e=>CD.ev[+e.dataset.ev].on=e.checked);
  c.querySelectorAll("[data-evt]").forEach(e=>CD.ev[+e.dataset.evt].t=e.value)};
 c.oninput=e=>{sync();if(e.target.matches("[data-ev],[data-evt]"))c.querySelector(".reql").innerHTML=requirementsHtml()};c.onchange=c.oninput;
 c.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>{sync();CD[b.dataset.del].splice(+b.dataset.i,1);cardDraw()});
 $("#add-tl").onclick=()=>{sync();CD.tl.push(["",""]);cardDraw();const l=c.querySelectorAll(".d");l[l.length-1].focus()};
 $("#add-ev").onclick=()=>{sync();CD.ev.push({t:"",on:true});cardDraw();const l=c.querySelectorAll(".evt");l[l.length-1].focus()};
}
function cardText(){
 const n=v=>v!==""&&Number.isFinite(Number(v))?Number(v).toLocaleString()+" 元":"（未填）";
 return `【案情卡】${CD.type}\n\n■ 事件經過\n${CD.story}\n\n■ 時間軸\n${CD.tl.filter(r=>r[0]||r[1]).map(r=>`・${r[0]} ${r[1]}`).join("\n")}\n\n■ 要件對照\n${cardRequirements().map(r=>`・${r[0]}：${r[1].join("、")||"尚無證據"}`).join("\n")}\n\n■ 證據\n${CD.ev.filter(e=>e.on&&e.t).map(e=>`・${e.t}`).join("\n")||"（無）"}\n\n■ 訴求\n希望拿回 ${n(CD.want)}，最低可接受 ${n(CD.min)}\n\n■ 想問律師\n${CD.ask}`;
}

function draw(){hud();({intro,room,channel,wait:waitRoom,consult,puzzle,route,end})[G.ph]()}

let docsBound=false;
function bindDocs(){
 // 任何帶 data-doc 的元素（背包、對話裡的文件、桌上的「查看」）點了都會放大文件
 if(docsBound)return;docsBound=true;
 document.addEventListener("click",e=>{const b=e.target.closest("[data-doc]");if(b&&S&&G&&G.pick){e.preventDefault();openDoc(b.dataset.doc)}});
}
export function start(){bindDocs();reset();draw()}

// 故事模式入口：opts = { flags, inv:[先帶進來的證據], skipWait, scroller, pickChannel(S, choose), pickRoute(S, choose), onEnd(result) }
export function startCase(id,opts){
 bindDocs();reset();OPT=opts;S=SC[id];G.pick=id;
 (opts.inv||[]).forEach(k=>{if(S.items[k]){G.inv.add(k);G.done.add(k)}});
 draw();
}
export function caseItems(id){return SC[id].items}

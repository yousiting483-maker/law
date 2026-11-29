// 共用小工具
export const SMALL_CLAIM_FEE = 1500;
export const $=s=>document.querySelector(s),$$=s=>document.querySelectorAll(s);
export const esc=t=>String(t).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export const IC=n=>`<i class="ph ph-${n}" aria-hidden="true"></i>`;
export const hm=t=>`${Math.floor(t/60)}:${String(t%60).padStart(2,"0")}`;

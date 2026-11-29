// 角色與頭像（SVG）
export const PAL={sk:"#f2c9a0",hair:"#2b2420",sh:"#2f5f8a",pt:"#2c3a44"};
export function body(arms,p=PAL){return `<rect class="lg1" x="-7" y="-17" width="6" height="17" rx="2" fill="${p.pt}"/><rect class="lg2" x="1" y="-17" width="6" height="17" rx="2" fill="${p.pt}"/>
<rect x="-10" y="-38" width="20" height="23" rx="6" fill="${p.sh}"/>${arms}
<circle cy="-47" r="10" fill="${p.sk}"/><path d="M-10.5 -47a10.5 10.5 0 0 1 21 0q-6 -5 -10.5 -2q-4.5 -3 -10.5 2z" fill="${p.hair}"/>
<circle cx="-3.5" cy="-45.5" r="1.3" fill="#222"/><circle cx="3.5" cy="-45.5" r="1.3" fill="#222"/>`}
export const armsOf=p=>`<rect x="-14.5" y="-36" width="5" height="17" rx="2.5" fill="${p.sh}"/><rect x="9.5" y="-36" width="5" height="17" rx="2.5" fill="${p.sh}"/>`;
export const ARMS=armsOf(PAL);
export const PHONE=`<rect x="-14.5" y="-36" width="5" height="17" rx="2.5" fill="${PAL.sh}"/><rect x="9" y="-40" width="5" height="12" rx="2.5" fill="${PAL.sh}" transform="rotate(-35 11 -34)"/><rect x="9" y="-56" width="8" height="12" rx="1.5" fill="#1d2421"/><rect class="glow" x="10" y="-55" width="6" height="9" fill="#7fd6c4"/>`;
export const POSE={
 idle:()=>body(ARMS),
 walk:()=>`<g class="walk">${body(ARMS)}</g>`,
 phone:()=>body(PHONE),
 angry:()=>body(PHONE)+`<text class="fx" x="-22" y="-62" font-size="12" font-weight="700" fill="#B23A2E">#@!</text>`,
 photo:()=>body(`<rect x="-14" y="-38" width="5" height="12" rx="2.5" fill="${PAL.sh}"/><rect x="9" y="-38" width="5" height="12" rx="2.5" fill="${PAL.sh}"/>`)
  +`<rect x="-10" y="-52" width="20" height="13" rx="2.5" fill="#1d2421"/><circle cy="-45.5" r="4" fill="#9fd3e6"/><rect x="4" y="-55" width="4" height="3" fill="#1d2421"/><circle class="flash" cx="0" cy="-46" r="18" fill="#fff"/>`,
 search:()=>body(ARMS)+`<rect x="-9" y="-33" width="18" height="13" fill="#fff" stroke="#8a8a8a"/><path d="M-6 -29h12M-6 -25h9" stroke="#8a8a8a"/><text class="fx" x="0" y="-62" font-size="14" font-weight="700" text-anchor="middle" fill="#B23A2E">!</text>`,
 eat:()=>body(ARMS)+`<path d="M-10 -30 h20 a10 8 0 0 1 -20 0z" fill="#fff" stroke="#B23A2E" stroke-width="1.5"/><path class="steam" d="M-3 -33 q-3 -4 0 -8 q3 -4 0 -8M4 -33 q-3 -4 0 -8" stroke="#aaa" stroke-width="1.5" fill="none"/>`,
 talk:()=>body(ARMS)+`<g class="fx"><rect x="10" y="-78" width="32" height="18" rx="9" fill="#fff" stroke="#1d2421"/><text x="26" y="-65" font-size="13" text-anchor="middle" fill="#1d2421">…</text></g>`,
 lie:()=>`<g transform="rotate(-90)">${body(`<rect x="-14.5" y="-36" width="5" height="17" rx="2.5" fill="${PAL.sh}"/><rect x="9" y="-44" width="5" height="12" rx="2.5" fill="${PAL.sh}"/><rect x="9" y="-56" width="8" height="12" rx="1.5" fill="#1d2421"/>`)}</g><text class="zzz" x="-58" y="-18">Z z z</text>`
};
export const ZHE={sk:"#e9bf96",hair:"#1f1a17",sh:"#6F8763",pt:"#3a3430"};
export const zhe=(x,y)=>`<g transform="translate(${x} ${y}) scale(1.25)">${body(armsOf(ZHE),ZHE)}<rect x="-8" y="-35" width="16" height="21" rx="3" fill="#F3EEE2"/><path d="M-6 -35 q6 -5 12 0" fill="none" stroke="#F3EEE2" stroke-width="1.6"/><circle cx="0" cy="-27" r="2.4" fill="#123B35"/></g>`;
export const AV={
 L:`<svg class="av" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="#123B35"/><path d="M6 40c1-9 7-12 14-12s13 3 14 12z" fill="#26313a"/><path d="M16 28l4 6 4-6z" fill="#fff"/><path d="M19.2 30h1.6l.8 6h-3.2z" fill="#B23A2E"/><circle cx="20" cy="18" r="8" fill="#f2c9a0"/><path d="M12 17a8 8 0 0 1 16 0q-3-4-8-3.5q-5-.5-8 3.5z" fill="#9aa3a8"/><circle cx="16.8" cy="18.5" r="2.4" fill="none" stroke="#1d2421" stroke-width="1.1"/><circle cx="23.2" cy="18.5" r="2.4" fill="none" stroke="#1d2421" stroke-width="1.1"/><path d="M19.2 18.5h1.6" stroke="#1d2421" stroke-width="1.1"/></svg>`,
 C:`<svg class="av" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="#E3ECE7"/><path d="M7 40c1-9 6-12 13-12s12 3 13 12z" fill="#2f5f8a"/><circle cx="20" cy="18" r="8.5" fill="#f2c9a0"/><path d="M11.5 18a8.5 8.5 0 0 1 17 0q-5-4-8.5-1.6q-3.5-2.4-8.5 1.6z" fill="#2b2420"/><circle cx="17" cy="19.5" r="1.1" fill="#222"/><circle cx="23" cy="19.5" r="1.1" fill="#222"/></svg>`};

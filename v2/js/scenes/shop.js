// 場景四：網購付款沒收到貨（消費糾紛）。玩法是 story.js 裡的手機倒數小遊戲，這裡只放證據資料。
export const shop={
 id:"shop",on:0,title:"網購付款沒收到貨",sub:"消費糾紛・詐騙與退款",icon:"package",store:"shop-ends",
 items:{
  sellerId:{t:"賣家帳號頁（含 ID 與網址）",i:"user-circle",doc:{type:"post",site:"Facebook",color:"#1877F2",board:"個人檔案",title:"阿凱 Kai・facebook.com/kai.parts.0912",body:"二手機車零件，誠信交易，歡迎私訊。",likes:"—",comments:"—"}},
  post:{t:"商品貼文截圖",i:"image",doc:{type:"post",site:"Facebook 社團",color:"#1877F2",board:"二手機車零件交流",title:"出 白色車殼一組 2,500",body:"九成新，轉帳後 3 天內出貨，私訊。",likes:"12",comments:"8"}},
  chatlog:{t:"和賣家的完整對話",i:"chat-circle-text",doc:{type:"chat",title:"阿凱 Kai",sub:"Messenger 匯出",
   msgs:[{day:"2026/08/31（一）"},{me:1,t:"請問車殼還在嗎？",time:"20:02"},{who:"阿凱",t:"在，轉帳比較快，3 天內出貨",time:"20:05"},{me:1,t:"已轉 2,500 元，帳號末五碼 33821",time:"20:20"},{who:"阿凱",t:"收到，週三寄出",time:"20:31"},{day:"2026/09/03（四）"},{me:1,t:"請問寄出了嗎？",time:"12:10"}]}},
  transfer:{t:"轉帳紀錄（含對方帳號）",i:"money",doc:{type:"bank",title:"活期存款 交易明細",acct:"帳號 ****-3821",
   rows:[["2026/08/31","轉出 812-****-77310 林＊凱","-2,500","out"]]}},
  demand:{t:"正式催告訊息",i:"chat-circle-text",doc:{type:"chat",title:"阿凱 Kai",sub:"2026/09/03",
   msgs:[{me:1,t:"請於 9/10 前出貨，否則依法解除契約，請退還 2,500 元。",time:"21:15"}]}},
  victims:{t:"其他受害者的留言",i:"users",doc:{type:"quote",quote:"我也被同一個帳號騙了 1,800！帳號是 812 開頭那個，我已經報案了。",who:"社團網友 Mia",meta:"願意提供對話紀錄"}},
  doxx:{t:"公開賣家住址的貼文",i:"warning",trap:1,doc:{type:"post",site:"Facebook 社團",color:"#B23A2E",board:"剛剛",title:"肉搜！騙子阿凱的本名和住址在這",body:"大家去他家堵他……",likes:"86",comments:"40"}}
 },
 ends:{}
};

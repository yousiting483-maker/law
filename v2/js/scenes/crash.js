// 場景三：上班途中的擦撞（交通事故）。主線只用到「現場蒐證」這一段，後續的醫院、理賠、調解在 story.js
// 專屬機制：現場會改變。第 15 分鐘下大雨、刮痕消失；第 20 分鐘拖吊車到、車輛位置消失。
export const crash={
 id:"crash",on:0,title:"機車擦撞誰賠？",sub:"交通事故・現場蒐證與和解",icon:"motorcycle",store:"crash-ends",
 start:17*60+40,limit:30,hudLab:"拖吊車 18:00 到",enter:"開始處理現場",artLabel:"車禍現場：十字路口",startPos:[180,200],
 intro:{h:"上班途中的擦撞",facts:[["地點","十字路口"],["倒數","30 分鐘"],["對方","轎車駕駛"]],html:()=>`<p>你騎車趕去打工，經過十字路口時，一台轎車突然左轉，<b>擦撞了你的機車</b>。你摔在地上，手肘擦傷、手腕很痛。</p>
 <p>轎車駕駛下車第一句話是：「<b>你騎那麼快，是你撞我的吧？</b>」</p>
 <p>天色越來越暗，雲層很厚。<b>18:00</b> 拖吊車就會到，現場很快就會改變。</p>`},
 coach:{h:"趁現場還在，把證據留下來",p:"每個動作都會花時間。<br>注意：17:55 會下大雨，18:00 拖吊車會把車移走。"},
 roomHint:"點標記處理現場。頂端計時條上的紅線，是下雨和拖吊的時間。",
 early:"處理到這裡，先離開現場",
 bell:{tag:"離開現場",h:"準備去醫院",p:"你清點手邊留下的資料。手肘還在流血，該去醫院處理傷口了。"},
 marks:[{at:15,t:"17:55 下大雨"},{at:20,t:"18:00 拖吊車到"}],
 events:[{at:15,t:"17:55 下起大雨，地上的刮痕和碎片被雨水沖散了。"},{at:20,t:"18:00 拖吊車到了，兩台車被移走，現場位置再也拍不到。"}],
 items:{
  police:{t:"報警紀錄（員警到場處理）",i:"siren",doc:{type:"quote",quote:"員警到場拍照、畫現場圖並做筆錄。7 天後可以申請現場圖，30 天後可以申請初步分析研判表。",who:"派出所 員警",meta:"交通事故已登記"}},
  positions:{t:"兩車相對位置照片",i:"camera",doc:{type:"photo",grid:["#6E7884","#8A9098","#5E6A74","#7C8590"],icon:"car",stamp:"2026/08/28 17:46",caption:"轎車停在左轉途中，機車倒在直行車道"}},
  scrape:{t:"地面刮痕與碎片照片",i:"camera",doc:{type:"photo",tone:"#5E6670",icon:"path",stamp:"2026/08/28 17:49",caption:"刮痕從直行車道延伸到路口中央"}},
  dashcam:{t:"行車紀錄器畫面",i:"video-camera",doc:{type:"photo",tone:"#2F3A44",icon:"video-camera",rec:1,stamp:"17:41:08",caption:"對方沒打方向燈就左轉；畫面也顯示你的時速 58（速限 50）"}},
  plate:{t:"對方車牌、駕照與聯絡方式",i:"identification-card",doc:{type:"photo",tone:"#8A7F6E",icon:"identification-card",stamp:"2026/08/28 17:47",caption:"對方姓名、電話、車牌與保險公司"}},
  witness:{t:"路人吳小姐的證詞",i:"users",doc:{type:"quote",quote:"那台車沒打方向燈就轉過來了，我在路口看得很清楚。",who:"路人 吳小姐",meta:"願意作證・已留電話"}},
  injury:{t:"傷口照片",i:"first-aid",doc:{type:"photo",tone:"#B98A78",icon:"first-aid",stamp:"2026/08/28 17:52",caption:"右手肘擦傷、手腕紅腫"}},
  damage:{t:"機車車損照片",i:"motorcycle",doc:{type:"photo",tone:"#9AA3A8",icon:"motorcycle",stamp:"2026/08/28 17:50",caption:"右側車殼破裂、後照鏡斷裂"}},
  diag:{t:"診斷證明書與醫藥費收據",i:"first-aid",doc:{type:"contract",title:"診斷證明書",lines:["病名：右肘擦傷、右腕扭傷。","醫囑：宜休養二日，門診追蹤。","醫療費用：新臺幣柒佰元（另附收據）。"],sign:"急診部 李醫師",seal:"醫"}},
  waiver:{t:"現場簽下的「不追究」和解書",i:"warning",trap:1,doc:{type:"contract",title:"和解書",lines:["甲方當場賠償乙方新臺幣貳仟元整。","乙方同意拋棄其餘一切請求，日後不再追究。"],sign:"甲方 張＊華　乙方 小安",seal:"張"}},
  fight:{t:"跟對方推擠的影片",i:"warning",trap:1,doc:{type:"post",site:"路人拍的影片",color:"#B23A2E",board:"剛剛",title:"機車騎士推了駕駛一把",body:"雙方在路口大聲爭吵……",likes:"—",comments:"—"}}},
 spots:[
  {k:"phone",n:"手機",x:95,y:205,acts:[
   {k:"police",t:"打 110 報警",m:3,r:"員警 10 分鐘後到場，會拍照、畫現場圖、做筆錄。"},
   {k:"injury",t:"拍下自己的傷口",m:3,r:"手肘擦傷、手腕紅腫，都拍下來了。"}]},
  {k:"scooter",n:"機車",x:150,y:160,acts:[
   {k:"dashcam",t:"取出行車紀錄器記憶卡",m:5,r:"畫面拍到對方沒打方向燈就左轉……也拍到你的時速是 58，比速限快了一點。"},
   {k:"damage",t:"拍下機車車損",m:5,r:"右側車殼破裂、後照鏡斷了。"}]},
  {k:"ground",n:"地面刮痕",x:176,y:200,acts:[{k:"scrape",t:"拍下刮痕和碎片位置",m:5,until:15,goneTxt:"已被雨水沖掉",r:"刮痕從直行車道一路延伸到路口中央。"}]},
  {k:"cars",n:"兩台車",x:226,y:124,acts:[{k:"positions",t:"拍下兩台車的相對位置",m:8,until:20,goneTxt:"車已被拖走",r:"轎車停在左轉途中，你的機車倒在直行車道上，位置很清楚。"}]},
  {k:"driver",n:"對方駕駛",x:280,y:100,acts:[
   {k:"plate",t:"交換聯絡資料，拍下車牌和駕照",m:5,r:"拿到對方姓名、電話、車牌，還有他的保險公司。"},
   {k:"waiver",t:"收下他給的 2,000 元，簽「不追究」",m:3,r:"他塞給你兩千塊，要你在紙上簽名。拿到錢了……但你剛剛簽的是什麼？"},
   {k:"fight",t:"跟他大吵，推了他一把",m:3,r:"你氣到推了他一把。旁邊的人拿起手機開始錄影。"}]},
  {k:"witness",n:"路人",x:78,y:112,acts:[{k:"witness",t:"請路人留下聯絡方式",m:8,r:"吳小姐說：「那台車沒打方向燈就轉過來了，我可以作證。」"}]},
  {k:"store",n:"便利商店",x:54,y:70,acts:[{k:"cctv",t:"問店員有沒有拍到",m:5,info:1,r:"店員說監視器有拍到路口，但要由警察來調閱，畫面通常只保存幾天。"}]}],
 pos:{phone:[150,220],scooter:[180,220],ground:[205,220],cars:[250,220],driver:[290,220],witness:[110,220],store:[60,220]},
 pose:{},
 bg:"assets/crash/bg.webp",view:[360,240],noMe:1,
 ends:{}
};

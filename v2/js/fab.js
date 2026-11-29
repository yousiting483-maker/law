(function(){
  var fab=document.getElementById("fab"),card=document.getElementById("fabcard"),close=document.getElementById("fabclose");
  if(!fab||!card)return;
  function set(open){card.hidden=!open;fab.setAttribute("aria-expanded",String(open))}
  fab.addEventListener("click",function(){set(card.hidden)});
  close.addEventListener("click",function(){set(false);fab.focus()});
  document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!card.hidden){set(false);fab.focus()}});
})();

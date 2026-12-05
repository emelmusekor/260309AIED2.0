// 산출물 목록. 자료는 assets/data/outputs.js (window.OUTPUTS)에 있다.
(function(){
  var list=document.getElementById('outlist'); if(!list||!window.OUTPUTS) return;
  var root=document.body.getAttribute('data-root')||'./';
  var limit=parseInt(list.getAttribute('data-limit')||'0',10);
  var items=window.OUTPUTS.slice();
  var TYPES=["보고서","단행본","워크북","논문","학술대회","기고"];
  var state={type:"",theme:""};
  function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
  function href(h){return /^https?:/.test(h)?h:root+h;}
  function row(o){
    var by=[o.authors,o.venue].filter(Boolean).join(" · ");
    var links=(o.links||[]).map(function(l){var ext=/^https?:/.test(l.h);
      return '<a class="go" href="'+esc(href(l.h))+'"'+(ext?' target="_blank" rel="noopener"':'')+'>'+esc(l.t)+'</a>';}).join("");
    return '<li class="out"><span class="type">'+esc(o.type)+'</span><span class="yr">'+esc(o.year)+'</span><div><h3>'+esc(o.title)+'</h3>'+
      (by?'<p class="by">'+esc(by)+'</p>':'')+((o.summary&&!limit)?'<p class="sum">'+esc(o.summary)+'</p>':'')+'</div><div class="gos">'+links+'</div></li>';
  }
  function draw(){
    var shown=items.filter(function(o){return (!state.type||o.type===state.type)&&(!state.theme||(o.theme||[]).indexOf(state.theme)>=0);});
    if(limit) shown=shown.filter(function(o){return o.featured;}).slice(0,limit);
    list.innerHTML=shown.length?shown.map(row).join(""):'<li class="empty">해당하는 산출물이 없습니다.</li>';
  }
  function bar(el,names,key,allLabel,count){
    if(!el) return;
    var html='<button type="button" data-v="" aria-pressed="true">'+allLabel+(count?' <i>'+items.length+'</i>':'')+'</button>';
    names.forEach(function(n){var c=items.filter(function(o){return key==='type'?o.type===n:(o.theme||[]).indexOf(n)>=0;}).length;
      if(c) html+='<button type="button" data-v="'+esc(n)+'" aria-pressed="false">'+esc(n)+(count?' <i>'+c+'</i>':'')+'</button>';});
    el.innerHTML=html;
    el.addEventListener('click',function(ev){var b=ev.target.closest('button'); if(!b) return;
      state[key]=b.getAttribute('data-v');
      Array.prototype.forEach.call(el.querySelectorAll('button'),function(x){x.setAttribute('aria-pressed',x===b?'true':'false');});
      draw();});
  }
  bar(document.getElementById('tabs'),TYPES,'type','전체',true);
  var themes=[]; items.forEach(function(o){(o.theme||[]).forEach(function(t){if(themes.indexOf(t)<0) themes.push(t);});});
  var ORDER=["모형·프레임워크","협력","이해","가치·윤리","AI사고력","리터러시","교사·교육과정","수업 적용"];
  themes.sort(function(a,b){var i=ORDER.indexOf(a),j=ORDER.indexOf(b);return (i<0?99:i)-(j<0?99:j);});
  bar(document.getElementById('themes'),themes,'theme','모든 주제',false);
  draw();
})();

// 산출물. 자료는 assets/data/outputs.js (window.OUTPUTS)에 있고, 단계(tier)에 따라 모양이 다르다.
// 1 대표 산출물: 표지가 있는 큰 카드 / 2 모형과 협력 연구: 작은 카드 / 3 그 밖의 연구: 목록
(function(){
  if(!window.OUTPUTS) return;
  var root=document.body.getAttribute('data-root')||'./';
  var all=window.OUTPUTS;
  function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
  function href(h){return /^https?:/.test(h)?h:root+h;}
  function link(l,cls){var ext=/^https?:/.test(l.h);
    return '<a class="'+cls+'" href="'+esc(href(l.h))+'"'+(ext?' target="_blank" rel="noopener"':'')+'>'+esc(l.t)+'</a>';}
  function links(o){return (o.links||[]).map(function(l){return link(l,'go');}).join("");}
  function by(o){return [o.authors,o.venue].filter(Boolean).join(" · ");}

  function big(o){
    var first=(o.links||[])[0], ext=first&&/^https?:/.test(first.h);
    var cover=o.img?'<img src="'+esc(root+o.img)+'" alt="" loading="lazy">':'<span class="paper"><b>'+esc(o.venue||o.type).replace(/ (\d)/,'<br>$1')+'</b></span>';
    return '<li class="card big"><a class="cover" '+(first?'href="'+esc(href(first.h))+'"'+(ext?' target="_blank" rel="noopener"':''):'')+' aria-label="'+esc(o.title)+'">'+cover+'</a>'+
      '<div class="body"><p class="meta"><b>'+esc(o.type)+'</b>'+esc(o.year)+'</p><h3>'+esc(o.title)+'</h3><p class="by">'+esc(o.img?by(o):o.authors)+'</p><div class="gos">'+links(o)+'</div></div></li>';
  }
  function mid(o){
    return '<li class="card mid"><p class="meta"><b>'+esc(o.type)+'</b>'+esc(o.year||"")+'</p><h3>'+esc(o.title)+'</h3>'+(o.desc?'<p class="desc">'+esc(o.desc)+'</p>':'<p class="by">'+esc(by(o))+'</p>')+'<div class="gos">'+links(o)+'</div></li>';
  }
  function small(o){
    return '<li class="card sm"><p class="meta"><b>'+esc(o.type)+'</b>'+esc(o.year)+'</p><h3>'+esc(o.title)+'</h3><p class="by">'+esc(by(o))+'</p><div class="gos">'+links(o)+'</div></li>';
  }
  function tier(n){return all.filter(function(o){return o.tier===n;});}

  var feat=document.getElementById('feat'); if(feat) feat.innerHTML=tier(1).map(big).join("");
  var midEl=document.getElementById('mid');
  if(midEl&&tier(2).length){midEl.innerHTML=tier(2).map(mid).join(""); var sec=document.getElementById('org-sec'); if(sec) sec.hidden=false;}

  var list=document.getElementById('outlist'); if(!list) return;
  var items=tier(3), state={type:"",theme:""}, STEP=12, shownN=STEP, more=document.getElementById('more');
  var TYPES=["논문","단행본","보고서","학술대회","기고"];
  var THEMES=["협력","이해","가치·윤리","AI사고력","리터러시","모형·프레임워크","교사·교육과정","수업 적용","컴퓨팅 사고·SW 교육"];
  function draw(){
    var hit=items.filter(function(o){return (!state.type||o.type===state.type)&&(!state.theme||(o.theme||[]).indexOf(state.theme)>=0);});
    list.innerHTML=hit.length?hit.slice(0,shownN).map(small).join(""):'<li class="empty">해당하는 연구가 없습니다.</li>';
    if(more) more.hidden=hit.length<=shownN;
  }
  function bar(el,names,key,allLabel){
    if(!el) return;
    var html='<button type="button" data-v="" aria-pressed="true">'+allLabel+' <i>'+items.length+'</i></button>';
    names.forEach(function(n){var c=items.filter(function(o){return key==='type'?o.type===n:(o.theme||[]).indexOf(n)>=0;}).length;
      if(c) html+='<button type="button" data-v="'+esc(n)+'" aria-pressed="false">'+esc(n)+' <i>'+c+'</i></button>';});
    el.innerHTML=html;
    el.addEventListener('click',function(ev){var b=ev.target.closest('button'); if(!b) return;
      state[key]=b.getAttribute('data-v'); shownN=STEP;
      Array.prototype.forEach.call(el.querySelectorAll('button'),function(x){x.setAttribute('aria-pressed',x===b?'true':'false');});
      draw();});
  }
  var themes=THEMES.slice(); items.forEach(function(o){(o.theme||[]).forEach(function(t){if(themes.indexOf(t)<0) themes.push(t);});});
  bar(document.getElementById('themes'),themes,'theme','모든 주제');
  bar(document.getElementById('tabs'),TYPES,'type','모든 유형');
  if(more) more.addEventListener('click',function(){shownN+=STEP*2; draw();});
  draw();
})();

(function(){
  'use strict';
  var R='../';
  var q=new URLSearchParams(location.search);
  var key=q.get('b');
  var BK=window.BOOKS||{};
  if(!key||!Object.prototype.hasOwnProperty.call(BK,key)){location.replace(R+'outputs/');return;}
  var B=BK[key], N=B.pages, en=B.lang==='en';
  var T=en?{toc:'Contents',prev:'Previous',next:'Next',one:'1 page',two:'2 pages',big:'Fullscreen',small:'Close',pdf:'Download PDF',pageNo:'Page number',alt:'Page '}
          :{toc:'차례',prev:'이전',next:'다음',one:'한 쪽',two:'두 쪽',big:'크게 보기',small:'닫기',pdf:'PDF 받기',pageNo:'쪽 번호',alt:'쪽 '};
  function $(id){return document.getElementById(id);}
  var shell=$('shell'),stage=$('stage'),stageIn=$('stageIn'),pagesEl=$('pages'),toc=$('toc'),
      pgIn=$('pgIn'),pgTot=$('pgTot'),prevB=$('prev'),nextB=$('next'),modeB=$('mode'),bigB=$('big'),tocB=$('tocBtn');

  document.body.classList.add('reading');
  document.documentElement.lang=en?'en':'ko';
  document.title=B.title+' · AI교육 2.0';
  $('rt').textContent=B.title; $('rt').title=B.title;
  tocB.textContent=T.toc; toc.setAttribute('aria-label',T.toc);
  prevB.textContent=T.prev; nextB.textContent=T.next;
  bigB.textContent=T.big; $('pdf').textContent=T.pdf; $('pdf').href=R+B.pdf;
  $('pdf').setAttribute('download',B.title+'.pdf');
  pgIn.setAttribute('aria-label',T.pageNo); pgTot.textContent='/ '+N;

  var wideMQ=window.matchMedia('(min-width:981px)');
  var two=false, fitW=false, cur=1, big=false;
  if(B.spread) modeB.hidden=true;

  function clamp(p){p=parseInt(p,10);if(isNaN(p))return null;return Math.max(1,Math.min(N,p));}
  function src(p){return R+B.dir+'pages/page-'+('00'+p).slice(-3)+'.webp';}
  function twoOn(){return two&&wideMQ.matches&&!B.spread;}
  // 두 쪽 보기: 표지는 혼자, 그다음부터 짝수 쪽이 왼쪽
  function lead(p){return (twoOn()&&p>1&&p%2===1)?p-1:p;}
  function step(){return twoOn()?2:1;}

  // 차례
  var tocLinks=[],tocChs=[];
  (function build(){
    var h='';
    B.toc.forEach(function(c,ci){
      h+='<section class="ch" data-ci="'+ci+'"><a class="chh" href="?b='+key+'&p='+c[1]+'" data-p="'+c[1]+'">'+esc(c[0])+'</a><ul>';
      c[2].forEach(function(it){
        h+='<li><a href="?b='+key+'&p='+it[1]+'" data-p="'+it[1]+'"><span>'+esc(it[0])+'</span><i>'+it[1]+'</i></a></li>';
      });
      h+='</ul></section>';
    });
    toc.innerHTML=h;
    tocChs=[].slice.call(toc.querySelectorAll('.ch'));
    tocLinks=[].slice.call(toc.querySelectorAll('li a'));
  })();
  function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
  toc.addEventListener('click',function(e){
    var a=e.target.closest('a[data-p]'); if(!a)return;
    e.preventDefault(); go(+a.getAttribute('data-p'));
    if(!wideMQ.matches) setDrawer(false);
  });
  function markToc(p){
    var ci=-1,li=-1,k;
    B.toc.forEach(function(c,i){if(c[1]<=p)ci=i;});
    tocChs.forEach(function(el,i){el.classList.toggle('cur',i===ci);});
    var best=null;
    for(k=0;k<tocLinks.length;k++){
      var pp=+tocLinks[k].getAttribute('data-p');
      if(pp<=p) best=k;
    }
    tocLinks.forEach(function(a,i){ if(i===best&&ci>=0) a.setAttribute('aria-current','true'); else a.removeAttribute('aria-current'); });
    if(best!=null&&ci>=0){
      var a=tocLinks[best],tr=toc.getBoundingClientRect(),ar=a.getBoundingClientRect();
      if(ar.top<tr.top+40||ar.bottom>tr.bottom-40) toc.scrollTop+=ar.top-tr.top-tr.height/3;
    }
  }

  // 쪽 그림
  var imgs={};
  function preload(p){
    if(p<1||p>N||imgs[p])return;
    var im=new Image(); im.decoding='async'; im.src=src(p); imgs[p]=im;
  }
  function mk(p){
    var b=document.createElement('button'); b.type='button'; b.className='pg';
    b.setAttribute('aria-label',(en?'Fit to width':'너비에 맞추기')); b.title=en?'Click to change fit':'눌러서 맞춤 바꾸기';
    var im=document.createElement('img'); im.alt=B.title+(en?' ':' ')+(en?T.alt+p:p+T.alt);
    im.src=src(p); im.draggable=false;
    b.appendChild(im); return b;
  }
  function render(){
    var l=lead(cur); cur=l;
    var n=twoOn()&&l>1&&l<N;
    pagesEl.textContent='';
    pagesEl.classList.toggle('two',n);
    pagesEl.appendChild(mk(l));
    if(n) pagesEl.appendChild(mk(l+1));
    stageIn.scrollTop=0; stageIn.scrollLeft=0;
    pgIn.value=l; pgIn.setAttribute('aria-label',T.pageNo);
    prevB.disabled=l<=1; nextB.disabled=(l+(n?1:0))>=N;
    markToc(l);
    var s=n?2:1; preload(l+s); preload(l+s+(n?1:0)); if(l>1)preload(l-1);
    try{history.replaceState(null,'','?b='+key+'&p='+l);}catch(_){}
  }
  function go(p){
    var c=clamp(p); if(c==null){pgIn.value=cur;return;}
    cur=c; render();
  }
  function move(d){
    var t=twoOn();
    if(d>0) cur=Math.min(N,cur+(cur===1||!t?1:2));
    else cur=Math.max(1,cur-(t&&cur>2?2:1));
    render();
  }

  function setFit(w){
    fitW=w; stage.classList.toggle('fitw',w); stageIn.scrollTop=0;
  }
  pagesEl.addEventListener('click',function(e){
    if(e.target.closest('.pg')) setFit(!fitW);
  });
  function setMode(v){
    two=v; modeB.setAttribute('aria-pressed',v); modeB.textContent=v?T.one:T.two; render();
  }
  modeB.textContent=T.two;
  modeB.addEventListener('click',function(){setMode(!two);});
  wideMQ.addEventListener?wideMQ.addEventListener('change',render):wideMQ.addListener(render);

  prevB.addEventListener('click',function(){move(-1);});
  nextB.addEventListener('click',function(){move(1);});
  $('pgForm').addEventListener('submit',function(e){e.preventDefault();go(pgIn.value);pgIn.blur();});
  pgIn.addEventListener('focus',function(){pgIn.select();});
  pgIn.addEventListener('blur',function(){go(pgIn.value);});

  // 차례 서랍
  function setDrawer(v){
    shell.classList.toggle('drawer',v); tocB.setAttribute('aria-expanded',v);
  }
  tocB.addEventListener('click',function(){setDrawer(!shell.classList.contains('drawer'));});
  $('scrim').addEventListener('click',function(){setDrawer(false);});

  // 크게 보기
  function setBig(v){
    big=v; shell.classList.toggle('big',v); bigB.setAttribute('aria-pressed',v); bigB.textContent=v?T.small:T.big;
    if(v){ if(shell.requestFullscreen&&!document.fullscreenElement) shell.requestFullscreen().catch(function(){}); }
    else if(document.fullscreenElement&&document.exitFullscreen){ document.exitFullscreen().catch(function(){}); }
    fit();
  }
  bigB.addEventListener('click',function(){setBig(!big);});
  document.addEventListener('fullscreenchange',function(){ if(!document.fullscreenElement&&big) setBig(false); else fit(); });

  // 키
  document.addEventListener('keydown',function(e){
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    var t=e.target; if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'))return;
    var k=e.key;
    if(k==='Escape'){ if(shell.classList.contains('drawer')){setDrawer(false);e.preventDefault();} else if(big){setBig(false);e.preventDefault();} return; }
    if(k==='ArrowRight'||k==='PageDown'){e.preventDefault();move(1);}
    else if(k==='ArrowLeft'||k==='PageUp'){e.preventDefault();move(-1);}
    else if(k==='Home'){e.preventDefault();go(1);}
    else if(k==='End'){e.preventDefault();go(N);}
  });

  // 밀기
  var sx=0,sy=0,st=0,multi=false;
  stage.addEventListener('touchstart',function(e){
    multi=e.touches.length>1; if(multi)return;
    sx=e.touches[0].clientX; sy=e.touches[0].clientY; st=Date.now();
  },{passive:true});
  stage.addEventListener('touchmove',function(e){
    if(multi||e.touches.length!==1||!e.cancelable)return;
    var dx=e.touches[0].clientX-sx, dy=e.touches[0].clientY-sy;
    if(Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)*1.6&&stageIn.scrollWidth<=stageIn.clientWidth+4) e.preventDefault();
  },{passive:false});
  stage.addEventListener('touchend',function(e){
    if(multi||!e.changedTouches.length)return;
    var dx=e.changedTouches[0].clientX-sx, dy=e.changedTouches[0].clientY-sy;
    if(Date.now()-st>700||Math.abs(dx)<60||Math.abs(dx)<Math.abs(dy)*1.6)return;
    // 확대 상태에서 옆으로 더 갈 수 있으면 넘기지 않는다
    if(stageIn.scrollWidth>stageIn.clientWidth+4)return;
    move(dx<0?1:-1);
  },{passive:true});

  // 높이
  function fit(){stage.style.setProperty('--sh',stage.clientHeight+'px');}
  window.addEventListener('resize',fit);
  if(window.ResizeObserver) new ResizeObserver(fit).observe(stage);

  fit();
  var p0=clamp(q.get('p'))||1;
  cur=p0; render();
})();

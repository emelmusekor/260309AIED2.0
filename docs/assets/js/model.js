// 모형도: 누르거나 올리면 그 요소의 뜻을 보여 준다. 뜻은 보고서의 용어 정의를 옮긴 것이다.
(function(){
  var model=document.getElementById('model'); if(!model) return;
  var D={
    base:["①","AI기본교육","AI시대를 살아가는 모든 시민이 갖추어야 할 기초 역량을 기르는 교육입니다. AI에 대한 이해, 협력, 가치의 세 영역을 아우릅니다.","#1f8fd3"],
    know:["②","AI이해교육","AI는 무엇이며 어떻게 작동하는지를 이해하고, 알고리즘, 데이터, 인공지능 시스템의 원리를 비판적으로 분석하는 능력을 기르는 교육입니다.","#e4634a"],
    co:["③","AI협력교육","AI를 협력의 파트너로 인식하고, 인간과 AI가 함께 문제를 해결하며 과제를 수행하는 능력을 기르는 교육입니다.","#d28f0a"],
    value:["④","AI가치교육","AI기술이 사회에 미치는 영향과 인간 중심 가치의 중요성을 이해하고, 공존과 책임, 윤리와 공동체 의식을 바탕으로 행동하는 역량을 기르는 교육입니다.","#0f9a6c"],
    digi:["⑤","디지터시 Digitacy","ICT, SW, 데이터, AI를 기반으로 디지털 환경에 비판적으로 적응하고, 문제를 창의적으로 해결하는 역량입니다.",""],
    think:["⑥","AI사고력 AI Thinking","AI의 판단과 학습 방식까지 고려하는 고차 사고입니다. 문제를 인식하고 AI적 관점에서 재구성하며, 인간-AI 협력에 기반한 해결 방안을 탐색합니다.",""],
    meta:["⑦","메타협력주의","인간과 AI의 지속적이고 상호 진화적인 협력 학습을 핵심으로 하는 학습이론입니다. 학습자는 메타인지적 성찰을 통해 AI와의 관계 속에서 사고를 조정하고 지식을 함께 구성합니다.",""],
    sym:["⑧","공진주의","인간과 AI가 서로 감응하며 함께 진화해 가는 관계를 강조합니다. AGI 시대를 대비한 학습이론으로 제안되었습니다.",""]
  };
  var cx=320,cy=215,R=152,r=60,NS="http://www.w3.org/2000/svg";
  function pt(a,rad){return [cx+rad*Math.cos(a*Math.PI/180),cy+rad*Math.sin(a*Math.PI/180)];}
  function arc(a1,a2){var p1=pt(a1,R),p2=pt(a2,R),p3=pt(a2,r),p4=pt(a1,r);
    return "M"+p1[0]+" "+p1[1]+"A"+R+" "+R+" 0 0 1 "+p2[0]+" "+p2[1]+"L"+p3[0]+" "+p3[1]+"A"+r+" "+r+" 0 0 0 "+p4[0]+" "+p4[1]+"Z";}
  var g=document.getElementById('segs');
  [["co",150,270,"#efa51b"],["value",270,390,"#17ad7c"],["know",30,150,"#f2755c"]].forEach(function(s){
    var p=document.createElementNS(NS,"path");
    p.setAttribute("d",arc(s[1],s[2]));p.setAttribute("fill",s[3]);p.setAttribute("stroke","#fff");p.setAttribute("stroke-width","5");
    p.setAttribute("class","seg");p.setAttribute("data-k",s[0]);g.appendChild(p);});
  var no=document.getElementById('def-no'),t=document.getElementById('def-t'),p=document.getElementById('def-p');
  function pick(k,user){var d=D[k]; if(!d) return;
    no.textContent=d[0]; no.style.color=d[3]||''; t.textContent=d[1]; p.textContent=d[2];
    Array.prototype.forEach.call(model.querySelectorAll('.sel'),function(e){e.classList.remove('sel');});
    Array.prototype.forEach.call(model.querySelectorAll('[data-k="'+k+'"]'),function(e){e.classList.add('sel');});
    model.classList.toggle('has-sel',!!user&&k!=='digi'&&k!=='think');}
  Array.prototype.forEach.call(model.querySelectorAll('[data-k]'),function(e){
    var k=e.getAttribute('data-k');
    if(!e.hasAttribute('tabindex')&&!(e.tagName.toLowerCase()==='text'&&(k==='meta'||k==='sym'))){e.setAttribute('tabindex','0');}
    e.setAttribute('role','button'); e.setAttribute('aria-label',D[k][1]);
    e.addEventListener('click',function(){pick(k,true);});
    e.addEventListener('mouseenter',function(){pick(k,true);});
    e.addEventListener('focus',function(){pick(k,true);});
    e.addEventListener('keydown',function(ev){if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();pick(k,true);}});
  });
  pick('base',false);
})();

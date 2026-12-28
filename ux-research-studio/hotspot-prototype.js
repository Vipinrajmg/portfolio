(() => {
  const root=document.getElementById('studio-hotspot-prototype');
  if(!root)return;
  const path='../assets/research-evidence/';
  const native={width:3448,height:2010,chrome:true};
  const realNav=[
    ,
    [40,658,400,88,'Research Boards','boards'],[40,760,400,88,'Templates','templates'],
    
  ];
  const templateNav=[,[40,594,400,88,'Research Boards','boards']];
  const points={
    templates:{width:2960,height:1700,title:'Research templates',tab:'Templates',file:'uxrs-qa-templates.png',fixture:true,instruction:'Browse the template catalogue, then choose Research Boards in the sidebar. Earlier native QA render with illustrative data.',primary:templateNav},
    boards:{width:3120,height:1920,title:'Research Boards · User flow',tab:'Research Boards',file:'uxrs-qa-workspace.png',fixture:true,instruction:'Inspect the editable board layout. Select Evidence Graph or Empathy Map in the workspace toolbar, or use the controls above.',primary:[[1153,12,206,80,'Evidence Graph','graph'],[1788,12,190,80,'Empathy Map','empathy'],[44,764,470,90,'Templates','templates']]},
    graph:{width:2120,height:1400,title:'Evidence Graph',tab:'Evidence Graph',file:'uxrs-qa-graph.png',fixture:true,instruction:'See how the illustrative source notes link to a finding and hypotheses. Use the workspace controls above to navigate.',primary:[]},
    empathy:{width:3120,height:1920,title:'Empathy Map',tab:'Empathy Map',file:'uxrs-qa-empathy.png',fixture:true,instruction:'See how illustrative evidence is organised into empathy-map groups. Use the workspace toolbar or the controls above.',primary:[[450,10,140,80,'User flow board','boards'],[590,10,195,80,'Evidence Graph','graph']]},
  };
  const topOrder=['templates','boards'];
  const order=['templates','boards','graph','empathy'];
  const next={templates:'boards',boards:'graph',graph:'empathy',empathy:'templates'};
  const workspace=['boards','graph','empathy'];
  let current='templates',history=[];
  const percent=(n,d)=>(n/d*100).toFixed(4)+'%';
  function button(h,s){const [x,y,w,ht,label,to]=h;return '<button type="button" class="rh-spot" data-rh-to="'+to+'" style="left:'+percent(x,s.width)+';top:'+percent(y,s.height)+';width:'+percent(w,s.width)+';height:'+percent(ht,s.height)+'" aria-label="'+label+'" title="'+label+'"></button>';}
  function segment(id,active,label){return '<button type="button" class="rh-segment" data-rh-to="'+id+'" '+(active?'aria-current="step"':'')+'>'+ (label||points[id].tab)+'</button>';}
  function render(focus=false){
    const s=points[current];
    const visible='<div class="rh-stage'+(s.chrome?' research-native-image':'')+'" style="aspect-ratio:'+s.width+'/'+s.height+'"><img src="'+path+s.file+'" alt="'+(s.fixture?'Earlier illustrative native QA example: ':'Actual UX Research Studio screen: ')+s.title+'" draggable="false">'+s.primary.map(h=>button(h,s)).join('')+(s.chrome?realNav.filter(h=>h[5]!==current).map(h=>button(h,s)).join(''):'')+(s.chrome&&current!=='dashboard'?button([516,76,80,78,'Go back','back'],s):'')+'</div>';
    const active=workspace.includes(current)?'boards':current;
    root.innerHTML='<header class="rh-top"><div><strong>UX Research Studio</strong><span>Interactive screenshot walkthrough</span></div><span class="rh-label">'+(s.fixture?'Earlier QA · illustrative data':'Fictional QA example')+'</span></header><nav class="rh-tabs" aria-label="Prototype screens">'+topOrder.map(id=>segment(id,id===active)).join('')+'</nav>'+(workspace.includes(current)?'<nav class="rh-workspace-tabs" aria-label="Illustrative workspace examples">'+workspace.map(id=>segment(id,id===current,id==='boards'?'User flow':null)).join('')+'</nav>':'')+'<div class="rh-guide" tabindex="-1"><div><p class="eyebrow">Screen '+(order.indexOf(current)+1)+' of '+order.length+'</p><h3>'+s.title+'</h3><p>'+s.instruction+'</p></div></div>'+visible+'<div class="rh-footer"><button type="button" class="rh-btn" data-rh-back '+(!history.length?'disabled':'')+'>← Back</button><span role="status" aria-live="polite">'+(order.indexOf(current)+1)+' / '+order.length+'</span><div class="rh-footer-actions"><button type="button" class="rh-btn" data-rh-reset>Reset</button><button type="button" class="rh-action" data-rh-to="'+next[current]+'">'+(current==='empathy'?'Start over ↻':'Next →')+'</button></div></div>';
    if(focus)root.querySelector('.rh-guide').focus({preventScroll:true});
  }
  function navigate(to){if(to==='back'){current=history.pop()||'templates';render(true);return;}if(points[to]&&to!==current){history.push(current);current=to;render(true);}}
  root.addEventListener('click',ev=>{
    const el=ev.target.closest('button');
    if(!el||!root.contains(el)||el.disabled)return;
    if(el.hasAttribute('data-rh-reset')||(current==='empathy'&&el.classList.contains('rh-action'))){current='templates';history=[];render(true);}
    else if(el.hasAttribute('data-rh-back'))navigate('back');
    else if(el.dataset.rhTo)navigate(el.dataset.rhTo);
  });
  render();
})();

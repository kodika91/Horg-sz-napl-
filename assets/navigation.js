(()=>{
  if(window.L)L.Icon.Default.imagePath='assets/';
  const menu=document.querySelector('#lake-menu');
  const groups=[
   ['Horgászat',[['new-session','circle-plus','Új túra'],['@rods','clock-play','Botjaim'],['map','map','Térkép'],['locations','map-pin','Helyszínek']]],
   ['Felszerelés',[['gear','backpack','Horgászláda'],['baits','ripple','Csalik'],['@setup','adjustments','Összeállítások'],['@inventory','archive','Készlet']]],
   ['Tervezés és napló',[['@plan','calendar','Túraterv'],['fish','fish','Halfajok'],['@care','fish-hook','Halvédelem'],['@insight','chart-line','Mit javasol a naplóm?'],['@cost','notebook','Költségek'],['extra-six','sparkles','Extrák és túrajelentés']]],
   ['Rendszer',[['github-sync','cloud-upload','Mentés és visszaállítás'],['export','download','Adatkezelés'],['@trash','trash','Kuka'],['settings','settings','Beállítások']]]
  ];
  menu.querySelector('section').innerHTML=groups.map(([heading,items])=>'<h3>'+heading+'</h3>'+items.map(([id,icon,label])=>
    '<button '+(id.startsWith('@')?'data-sea="'+id.slice(1):'data-go="'+id)+'"><i class="ti ti-'+icon+'"></i>'+label+'<i class="ti ti-chevron-right"></i></button>').join('')).join('');
  const motion=document.querySelector('#lake-motion'),meteo=document.querySelector('#lake-meteo');
  motion.checked=localStorage.getItem('lake-motion')==='off';
  meteo.checked=localStorage.getItem('lake-meteo')!=='off';
  const applyMotion=()=>document.body.classList.toggle('lake-still',motion.checked);
  applyMotion();
  motion.onchange=()=>{applyMotion();localStorage.setItem('lake-motion',motion.checked?'off':'on')};
  meteo.onchange=()=>localStorage.setItem('lake-meteo',meteo.checked?'on':'off');
  document.querySelectorAll('#lake-loc-filter button').forEach(button=>button.onclick=()=>{
    document.querySelector('#lake-loc-filter .active').classList.remove('active');
    button.classList.add('active');renderLocations();
  });
  const trip=document.querySelector('#page-new-session');
  trip.querySelectorAll('.card').forEach((card,index)=>{
    const label=card.querySelector('.section-label');
    if(!label||index<2||index===7)return;
    const group=document.createElement('details');
    group.className='trip-options';
    const title=document.createElement('summary');
    title.textContent=index===4?'Etetési stratégia':label.textContent;
    label.remove();
    card.before(group);
    group.append(title,card);
  });
  const basics=trip.querySelector('.card');
  const more=document.createElement('details');
  more.className='trip-options';
  more.innerHTML='<summary>További adatok</summary>';
  for(const key of ['endtime','watertype','target']){
    const field=trip.querySelector('#ns-'+key);
    more.append(field.closest(key==='endtime'?'.form-group':'.form-row'));
  }
  basics.append(more);
  const start=trip.querySelector('[onclick="saveSession(true)"]');
  if(start){
    start.textContent='Túra indítása';
    start.className='btn-primary';
    const end=trip.querySelector('[onclick="saveSession(false)"]');
    end.textContent='Mentés lezárt túraként';
    end.className='btn-secondary';
    const quick=document.createElement('button');
    quick.className='btn-primary trip-start';
    quick.textContent='Túra indítása';
    quick.onclick=()=>start.click();
    trip.querySelector('#method-chips').closest('.card').after(quick);
  }
  window.lakeFilters=function(root,selector,title){
    const panel=root.querySelector(selector);
    if(!panel||!matchMedia('(max-width:900px)').matches)return;
    const group=document.createElement('details');
    group.className='lake-filters';
    group.open=root.dataset.filtersOpen==='yes';
    const summary=document.createElement('summary');
    summary.textContent=title;
    panel.before(group);
    group.append(summary,panel);
    group.ontoggle=()=>{if(group.isConnected)root.dataset.filtersOpen=group.open?'yes':'no'};
  };
  window.lakeSearch=function(field,render){
    const pos=field.selectionStart;
    const id=field.id;
    render();
    const next=document.getElementById(id);
    if(next){
      next.focus({preventScroll:true});
      if(pos!=null)next.setSelectionRange(pos,pos);
    }
  };
  function highlight(){
    let id=document.querySelector('.page.active')?.id.slice(5);
    if(id==='session-detail'||id==='stats')id='sessions';
    if(!['home','sessions','spotfinder','stats'].includes(id))id='more';
    document.querySelectorAll('#lake-tabs button').forEach(button=>{
      if(button.dataset.go===id)button.setAttribute('aria-current','page');
      else button.removeAttribute('aria-current');
    });
  }
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-go]');
    if(!button)return;
    const id=button.dataset.go;
    if(id==='more'){menu.showModal();menu.scrollTop=0;return}
    if(menu.open)menu.close();
    if(id==='close')return;
    if(id==='extra-six')window.kpExtraSix.show();
    else showPage(id);
    window.scrollTo(0,0);
    highlight();
  });
  menu.addEventListener('click',e=>{if(e.target===menu)menu.close()});
  const watch=new MutationObserver(highlight);
  document.querySelectorAll('.page').forEach(el=>watch.observe(el,{attributes:true,attributeFilter:['class']}));
  highlight();
})();

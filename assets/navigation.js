(()=>{
  const menu=document.querySelector('#lake-menu');
  const pages=[
    ['new-session','circle-plus','Új túra'],['map','map','Térkép'],
    ['locations','map-pin','Helyszínek'],['gear','backpack','Felszerelés'],
    ['baits','ripple','Csalik'],['fish','fish','Halfajok'],
    ['extra-six','sparkles','Extrák'],['export','download','Adatkezelés'],
    ['github-sync','cloud-upload','GitHub-mentés'],['settings','settings','Beállítások']
  ];
  menu.querySelector('section').innerHTML=pages.map(([id,icon,label])=>
    '<button data-go="'+id+'"><i class="ti ti-'+icon+'"></i>'+label+'</button>').join('');
  function highlight(){
    let id=document.querySelector('.page.active')?.id.slice(5);
    if(id==='session-detail')id='sessions';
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
    if(id==='more'){menu.showModal();return}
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

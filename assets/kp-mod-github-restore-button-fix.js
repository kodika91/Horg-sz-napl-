// A beállítások saját gombjai először elmentik a beírt adatokat.
// Csak a régi letöltési hivatkozásokat irányítsuk át.
(function(){
  if(window.KP_GH_RESTORE_BTN_FIX_V1)return;
  window.KP_GH_RESTORE_BTN_FIX_V1=true;
  document.addEventListener('click',event=>{
    const button=event.target.closest('button,a,[role="button"]');
    if(!button || button.id==='kp-ss-merge')return;
    if(!/latest backup letöltése githubról/i.test(button.textContent))return;
    event.preventDefault();
    event.stopImmediatePropagation();
    window.githubRestoreLatestFromRepo();
  },true);
})();

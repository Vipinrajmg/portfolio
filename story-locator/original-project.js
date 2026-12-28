(() => {
  const buttons=[...document.querySelectorAll(".locator-expand")],dialog=document.querySelector("#locator-fullscreen"),close=document.querySelector("#locator-close"),frame=document.querySelector("#locator-expanded-frame"),title=document.querySelector("#locator-fullscreen-title"),external=document.querySelector("#locator-expanded-external");
  if(!buttons.length||!dialog||!close||!frame||!title||!external)return;
  let trigger=null;
  buttons.forEach(button=>button.addEventListener("click",()=>{
    trigger=button;
    title.textContent=button.dataset.viewTitle;
    external.href=button.dataset.viewUrl;
    frame.title="Expanded "+button.dataset.viewTitle+" on Behance";
    if(frame.getAttribute("src")!==button.dataset.viewSrc)frame.src=button.dataset.viewSrc;
    dialog.showModal();
    close.focus();
  }));
  close.addEventListener("click",()=>dialog.close());
  dialog.addEventListener("close",()=>trigger?.focus({preventScroll:true}));
})();

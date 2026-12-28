(() => {
  const panel = document.getElementById("cine-screen-walkthrough");
  if (!panel) return;
  // All entries are real, existing native QA captures.
  const tours = {
    studio: [
      { title: "Home", src: "media/physical-iphone15-home-last-repair.png", description: "Start a film project or return to The Last Repair, the six-scene, fifteen-shot fictional test film.", alt: "Actual CineDove Studio Home on iPhone 15 Pro Max with The Last Repair project", source: "Actual iPhone 15 Pro Max capture" },
      { title: "Project overview", src: "media/physical-iphone15-project-last-repair.png", description: "Open The Last Repair to access its storyboard, screenplay, characters, production details, team, references and export options.", alt: "The Last Repair project overview on iPhone 15 Pro Max with six scenes, fifteen shots and two characters", source: "Actual iPhone 15 Pro Max capture" },
      { title: "Screenplay", src: "media/physical-iphone15-screenplay-last-repair.png", description: "Review the fictional six-scene screenplay and its story overview, with title and revision controls in the native editor.", alt: "The Last Repair screenplay editor on iPhone 15 Pro Max, showing its six-scene story overview", source: "Actual iPhone 15 Pro Max capture" },
      { title: "Storyboard", src: "media/physical-iphone15-storyboard-last-repair.png", description: "Review saved shot references alongside framing, lens and duration details; the existing interface also exposes image editing, importing and AR options.", alt: "The Last Repair storyboard on iPhone 15 Pro Max with two saved illustrated shot references and shot controls", source: "Actual iPhone 15 Pro Max capture" },
      { title: "Characters", src: "media/physical-iphone15-characters-last-repair.png", description: "Review the two fictional leads, Nessa and Eoin, and their scene appearances in the Characters and Cast workspace.", alt: "The Last Repair character and cast screen showing two fictional main characters and scene cast breakdown", source: "Actual iPhone 15 Pro Max capture" }
    ],
    setup: [
      { title: "Project details", src: "media/native-project-details.png", description: "Choose the project format and aspect ratio; optional production choices stay separate.", alt: "Native Project Details screen with Short Film and 16:9 selected" },
      { title: "Story and script", src: "media/native-script.png", description: "Enter the fictional screenplay directly or select the file import option.", alt: "Native Story and Script entry showing fictional scenes and file import" },
      { title: "Scene breakdown", src: "media/native-breakdown.png", description: "Review editable scenes and see which shot planning is still missing.", alt: "Native scene breakdown showing two scenes and missing shots" }
    ],
    outputs: [
      { title: "Export selection", src: "media/native-export-selection.png", description: "Choose which documents should be prepared. Unsaved content is marked clearly.", alt: "Native Export Documents screen with toggles and unsaved statuses" },
      { title: "PDF preview", src: "media/native-pdf-preview.png", description: "Inspect the prepared documents before saving individually or as a ZIP.", alt: "Native PDF document review and save options" }
    ],
    crew: [
      { title: "Production access", src: "media/crew-access.png", description: "Review an invitation, nearby joining options and saved shared references in a fictional fixture.", alt: "Native Crew Production access screen with fictional offline fixture and join options" },
      { title: "My Work", src: "media/crew-work.png", description: "See assigned open items, verification count and saved references in the fictional checklist.", alt: "Native Crew My Work screen showing fictional open checklist and saved references" },
      { title: "Art conversation", src: "media/crew-art-chat.png", description: "Review fictional messages and the offline sending restriction. This screen does not imply live conferencing.", alt: "Native Crew Art chat with fictional test messages and offline sending lock" }
    ]
  };
  // Normalized coordinates on the real captured screen only. Uncaptured or
  // destructive app controls are intentionally not simulated.
  const hot = {
    studio: [
      [
        [4,39.6,45,8.0,"New Project","setup",0],
        [9.5,55.7,80.8,32.0,"Open The Last Repair","studio",1]
      ],
      [
        [4.5,6.1,10.5,5.1,"Back to Home","studio",0],
        [3.6,47.9,92.6,6.3,"Continue Storyboard","studio",3],
        [3.6,55.6,29.3,14.4,"Script","studio",2],
        [35.3,55.6,29.3,14.4,"Storyboard","studio",3],
        [67,55.6,29.3,14.4,"Characters","studio",4]
      ],
      [[4.5,6.1,10.5,5.1,"Back to project overview","studio",1]],
      [[4.5,6.1,10.5,5.1,"Back to project overview","studio",1]],
      [[3.8,13.2,31,5.7,"Script","studio",2],[35.3,13.2,31,5.7,"Storyboard","studio",3]]
    ],
    setup: [
      [[4.7,5.3,10.8,5.1,"Return to Home","studio",0]],
      [[4.7,5.3,10.8,5.1,"Back to project details","setup",0],[4.4,92.4,70,6.9,"Continue to captured scene breakdown","setup",2]],
      []
    ],
    outputs: [
      [[4,88.3,92,7.2,"Preview documents","outputs",1]],
      [[4,9,18.3,5.1,"Done, return to document selection","outputs",0]]
    ],
    crew: [
      [[4.7,5.3,17.9,5.1,"Done, return to My Work","crew",1]],
      [[70,5.4,11.8,5.1,"Production access information","crew",0]],
      []
    ]
  };
  let flow = "studio", index = 0;
  const screen = panel.querySelector("#cine-prototype-screen");
  const original = panel.querySelector("#cine-prototype-original");
  const source = panel.querySelector("#cine-prototype-source");
  const hotspotLayer = panel.querySelector("#cine-screen-hotspots");
  const title = panel.querySelector("#cine-prototype-current-title");
  const description = panel.querySelector("#cine-prototype-current-description");
  const counter = panel.querySelector("#cine-prototype-counter");
  const steps = panel.querySelector("#cine-prototype-steps");
  const back = panel.querySelector("#cine-prototype-back");
  const next = panel.querySelector("#cine-prototype-next");
  const reset = panel.querySelector("#cine-prototype-reset");
  const flowButtons = [...panel.querySelectorAll("[data-cine-flow]")];
  const format = (n) => String(n).padStart(2, "0");
  function rebuildSteps() {
    steps.replaceChildren();
    tours[flow].forEach((item, i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = item.title;
      button.dataset.cineStep = String(i);
      button.addEventListener("click", () => { index = i; render(); });
      steps.append(button);
    });
  }
  function layoutHotspots() {
    const r=screen.getBoundingClientRect(), parent=hotspotLayer.parentElement.getBoundingClientRect();
    hotspotLayer.style.left=(r.left-parent.left)+"px";
    hotspotLayer.style.top=(r.top-parent.top)+"px";
    hotspotLayer.style.width=r.width+"px";
    hotspotLayer.style.height=r.height+"px";
  }
  function jump(targetFlow,targetIndex) {
    if(flow!==targetFlow){flow=targetFlow;index=targetIndex;rebuildSteps();}
    else index=targetIndex;
    render();
  }
  function renderHotspots(){
    hotspotLayer.replaceChildren();
    for(const [x,y,w,h,label,targetFlow,targetIndex] of hot[flow][index]){
      const button=document.createElement("button");
      button.type="button";button.className="cine-screen-hotspot";
      button.setAttribute("aria-label",label);button.title=label;
      button.dataset.targetFlow=targetFlow;button.dataset.targetIndex=String(targetIndex);
      Object.assign(button.style,{left:x+"%",top:y+"%",width:w+"%",height:h+"%"});
      button.addEventListener("click",()=>{jump(targetFlow,targetIndex);panel.querySelector("#cine-prototype-current-title").focus({preventScroll:true});});
      button.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();button.click();}});
      hotspotLayer.append(button);
    }
    requestAnimationFrame(layoutHotspots);
  }
  function render() {
    const current = tours[flow][index];
    screen.src = current.src;
    screen.alt = current.alt;
    original.href = current.src;
    original.setAttribute("aria-label", "View original " + current.title + " screenshot");
    source.textContent = (current.source || "Actual native simulator capture") + " · Tap a supported control or select the remaining screen to inspect the original image.";
    title.textContent = current.title;
    description.textContent = current.description;
    counter.textContent = format(index + 1) + " / " + format(tours[flow].length);
    steps.querySelectorAll("[data-cine-step]").forEach((button) => {
      if (Number(button.dataset.cineStep) === index) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    });
    flowButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.cineFlow === flow)));
    back.disabled = index === 0;
    next.disabled = index === tours[flow].length - 1;
    reset.disabled = index === 0;
    renderHotspots();
  }
  flowButtons.forEach((button) => button.addEventListener("click", () => {
    flow = button.dataset.cineFlow;
    index = 0;
    rebuildSteps();
    render();
  }));
  back.addEventListener("click", () => { if (index > 0) { index--; render(); } });
  next.addEventListener("click", () => { if (index < tours[flow].length - 1) { index++; render(); } });
  reset.addEventListener("click", () => { index = 0; render(); });
  title.setAttribute("tabindex","-1");
  screen.addEventListener("load",layoutHotspots);
  if(window.ResizeObserver)new ResizeObserver(layoutHotspots).observe(screen);
  window.addEventListener("resize",layoutHotspots);
  rebuildSteps();
  render();
})();
const documents = [
  { id: 'benchmarking', title: 'Competitive benchmarking', pages: [1, 6] },
  { id: 'survey', title: 'Online survey', pages: [1, 7] },
  { id: 'notes', title: 'Note taking', pages: [] },
  { id: 'usability', title: 'Usability test', pages: [] },
  { id: 'affinity', title: 'Affinity diagram', pages: [3] },
  { id: 'journey', title: 'Customer journey map', pages: [1, 2] },
  { id: 'flow', title: 'User flow', pages: [7, 15] },
  { id: 'sketches', title: 'Interaction sketches', pages: [4, 6, 7, 10] },
  { id: 'prototype', title: 'Prototype', pages: [6] },
  { id: 'annotations', title: 'Design annotations', pages: [1, 2] },
];

const reader = document.querySelector('.document-reader');
const menu = reader.querySelector('.document-menu');
const documentSelect = document.querySelector('#document-select');
const title = document.querySelector('#document-title');
const viewport = document.querySelector('.reader-viewport');
const image = document.querySelector('#document-page');
const error = document.querySelector('.reader-error');
const withheld = document.createElement('p');
withheld.className = 'public-doc-withheld';
withheld.setAttribute('role','note');
withheld.style.cssText = 'padding:clamp(2rem,8vw,5rem);max-width:38ch;margin:auto;text-align:center;line-height:1.55';
withheld.textContent = 'Participant source material withheld; live demo available on request.';
withheld.hidden = true;
viewport.append(withheld);
const pageCount = document.querySelector('#page-count');
const previous = document.querySelector('#previous-page');
const next = document.querySelector('#next-page');
const zoomOut = document.querySelector('#zoom-out');
const zoomIn = document.querySelector('#zoom-in');
const zoomReset = document.querySelector('#zoom-reset');

let activeDocument = documents[0];
let page = 1;
let zoom = 100;

const documentGroups = [
  { title: 'Research', start: 0, end: 4 },
  { title: 'Synthesis', start: 4, end: 6 },
  { title: 'Design', start: 6, end: documents.length },
];

const links = documentGroups.flatMap(({ title, start, end }) => {
  const group = document.createElement('div');
  const heading = document.createElement('h3');
  const list = document.createElement('ol');
  const options = document.createElement('optgroup');
  heading.textContent = title;
  list.start = start + 1;
  options.label = title;
  group.append(heading, list);
  menu.append(group);
  documentSelect.append(options);

  return documents.slice(start, end).map((entry, index) => {
    const item = document.createElement('li');
    const link = document.createElement('a');
    const number = document.createElement('span');
    number.textContent = String(start + index + 1).padStart(2, '0');
    number.setAttribute('aria-hidden', 'true');
    link.href = '#' + entry.id;
    link.append(number, entry.title);
    item.append(link);
    list.append(item);
    options.append(new Option(number.textContent + ' · ' + entry.title, entry.id));
    return link;
  });
});


function setZoom(value) {
  zoom = value;
  image.style.setProperty('--page-zoom', zoom + '%');
  viewport.classList.toggle('is-zoomed', zoom > 100);
  document.querySelector('.page-navigation p').textContent = zoom > 100 ? 'Scroll to explore the zoomed page' : 'Swipe left or right on the page';
  zoomReset.textContent = zoom + '%';
  zoomOut.disabled = !activeDocument.pages.length || zoom === 100;
  zoomIn.disabled = !activeDocument.pages.length || zoom === 300;
  zoomReset.disabled = !activeDocument.pages.length;
}

function showPage() {
  error.hidden = true;
  const noPages = !activeDocument.pages.length;
  withheld.hidden = !noPages;
  image.hidden = noPages;
  if (noPages) {
    image.removeAttribute('src');
    image.alt = '';
    pageCount.textContent = 'Source material withheld';
    document.querySelector('.page-navigation p').textContent = 'Participant privacy protected';
    previous.disabled = next.disabled = zoomOut.disabled = zoomIn.disabled = zoomReset.disabled = true;
    return;
  }
  const actualPage = activeDocument.pages[page - 1];
  const aggregateOnly = activeDocument.id === 'survey' && actualPage === 7;
  image.alt = activeDocument.title + ', original page ' + actualPage + (aggregateOnly ? ' (aggregate chart excerpt)' : '');
  image.src = 'documents/' + activeDocument.id + '/' + actualPage + (aggregateOnly ? '.png' : '.webp');
  pageCount.textContent = 'Preview ' + page + ' of ' + activeDocument.pages.length + ' · Original page ' + actualPage + (aggregateOnly ? ' · Aggregate excerpt' : '');
  previous.disabled = page === 1;
  next.disabled = page === activeDocument.pages.length;
  viewport.scrollTop = 0;
  viewport.scrollLeft = 0;
}

function selectFromLocation() {
  const requestedDocument = documents.find((entry) => '#' + entry.id === location.hash);
  activeDocument = requestedDocument ?? documents[0];
  page = 1;
  title.textContent = activeDocument.title;
  documentSelect.value = activeDocument.id;
  links.forEach((link, index) => {
    if (documents[index] === activeDocument) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
  setZoom(100);
  showPage();
  if (requestedDocument) requestAnimationFrame(() => reader.closest("section")?.scrollIntoView({ block: "start" }));
}

image.addEventListener('error', () => {
  if (!activeDocument.pages.length) return;
  image.hidden = true;
  error.hidden = false;
});
document.querySelector('#retry-page').addEventListener('click', showPage);
let pageTurn;
function turnPage(direction) {
  const target = page + direction;
  if (target < 1 || target > activeDocument.pages.length) return;

  pageTurn?.cancel();
  page = target;
  showPage();
  if (motionPreference.matches) return;

  const destination = image.src;
  image.decode().then(() => {
    if (image.src !== destination || motionPreference.matches) return;
    pageTurn = image.animate([
      { transform: 'translateX(' + direction * 22 + 'px)', opacity: .65, boxShadow: '-6px 0 10px #243d3240' },
      { transform: 'translateX(0)', opacity: 1 },
    ], { duration: 175, easing: 'ease-out' });
  }).catch(() => { /* The reader handles image load errors. */ });
}

previous.addEventListener('click', () => turnPage(-1));
next.addEventListener('click', () => turnPage(1));
documentSelect.addEventListener('change', () => { location.hash = documentSelect.value; });

viewport.addEventListener('keydown', (event) => {
  if (zoom !== 100 || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  turnPage(event.key === 'ArrowRight' ? 1 : -1);
});

let touchStart;
viewport.addEventListener('pointerdown', (event) => {
  if (zoom !== 100 || event.pointerType !== 'touch' || !event.isPrimary) return;
  touchStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
  viewport.setPointerCapture(event.pointerId);
});
viewport.addEventListener('pointerup', (event) => {
  if (touchStart?.id !== event.pointerId) return;
  const dx = event.clientX - touchStart.x;
  const dy = event.clientY - touchStart.y;
  touchStart = null;
  if (zoom === 100 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) turnPage(dx < 0 ? 1 : -1);
});
viewport.addEventListener('pointercancel', () => { touchStart = null; });

let wheelTime = 0;
let wheelDistance = 0;
let wheelTurned = false;
viewport.addEventListener('wheel', (event) => {
  if (zoom !== 100 || event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY) * 1.35) return;
  if (event.cancelable) event.preventDefault();
  if (event.timeStamp - wheelTime > 175) {
    wheelDistance = 0;
    wheelTurned = false;
  }
  wheelTime = event.timeStamp;
  if (wheelTurned) return;
  const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewport.clientWidth : 1;
  wheelDistance += event.deltaX * scale;
  if (Math.abs(wheelDistance) >= 42) {
    turnPage(wheelDistance > 0 ? 1 : -1);
    wheelTurned = true;
  }
}, { passive: false });

zoomOut.addEventListener('click', () => setZoom(zoom - 25));
zoomIn.addEventListener('click', () => setZoom(zoom + 25));
zoomReset.addEventListener('click', () => setZoom(100));
window.addEventListener('hashchange', selectFromLocation);
reader.hidden = false;
selectFromLocation();

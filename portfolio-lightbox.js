/* Shared in-page viewer for the portfolio's local full-size image links. */
(() => {
  'use strict';
  if (!('HTMLDialogElement' in window) || !('showModal' in HTMLDialogElement.prototype) || document.querySelector('.portfolio-lightbox')) return;
  const gallerySelector = [
    '[data-lightbox-group]', '.credential-preview-grid', '.evidence-gallery',
    '.studio-gallery', '.forma-screen-grid', '.research-artefact-grid',
    '.voyastay-sketch-grid', '.voyastay-screen-grid', '.voyastay-board-gallery',
    '.cine-hero-art', '.cine-flow', '.cine-export-screens', '.cine-document-grid'
  ].join(',');
  const imageExt = /\.(?:avif|gif|jpe?g|png|svg|webp)$/i;

  function imageURL(anchor) {
    if (!(anchor instanceof HTMLAnchorElement) || anchor.hasAttribute('download') ||
        anchor.hasAttribute('data-lightbox-ignore')) return null;
    try {
      const url = new URL(anchor.getAttribute('href'), location.href);
      if (!['https:', 'http:', 'file:'].includes(url.protocol) || url.origin !== location.origin ||
          !imageExt.test(url.pathname)) return null;
      // Preserve direct image links as a fallback. Only local image targets qualify;
      // PDF/document links, external prototypes and explicit downloads are never intercepted.
      return url;
    } catch { return null; }
  }

  function describe(anchor, url) {
    const figure = anchor.closest('figure');
    const caption = figure?.querySelector('figcaption');
    const preview = anchor.querySelector('img') ?? figure?.querySelector('img');
    const alt = preview?.getAttribute('alt')?.trim() || '';
    const fallback = decodeURIComponent(url.pathname.split('/').pop() || 'Image').replace(/\.[^.]+$/, '').replace(/[-_]/g, ' ');
    const title = caption?.querySelector('strong,h3,h4')?.textContent?.trim() ||
      caption?.textContent?.trim() || alt || anchor.getAttribute('aria-label')?.trim() ||
      anchor.textContent.trim() || fallback;
    return { url: url.href, title, alt: alt || title };
  }

  function groupFor(anchor, url) {
    const group = anchor.closest(gallerySelector) || anchor.closest('figure') || anchor;
    const anchors = group === anchor ? [anchor] : [...group.querySelectorAll('a[href]')];
    const records = new Map();
    for (const candidate of anchors) {
      const target = imageURL(candidate);
      if (!target || (!candidate.getClientRects().length && candidate !== anchor)) continue;
      if (!records.has(target.href)) records.set(target.href, describe(candidate, target));
    }
    // A thumbnail link and its matching caption link represent one image.
    if (!records.has(url.href)) records.set(url.href, describe(anchor, url));
    return { items: [...records.values()], index: [...records.keys()].indexOf(url.href) };
  }

  const modal = document.createElement('dialog');
  modal.className = 'portfolio-lightbox';
  modal.setAttribute('aria-labelledby', 'portfolio-lightbox-title');
  modal.setAttribute('aria-describedby', 'portfolio-lightbox-instructions');
  modal.innerHTML = `
    <div class="portfolio-lightbox-shell">
      <header class="portfolio-lightbox-header">
        <div class="portfolio-lightbox-heading" aria-live="polite" aria-atomic="true">
          <span id="portfolio-lightbox-count" class="portfolio-lightbox-count"></span>
          <h2 id="portfolio-lightbox-title">Image viewer</h2>
        </div>
        <button type="button" class="portfolio-lightbox-button portfolio-lightbox-close" data-lightbox-close aria-label="Close image viewer"><span aria-hidden="true">×</span> Close</button>
      </header>
      <div class="portfolio-lightbox-viewport" tabindex="0" role="region" aria-label="Full-size image area">
        <div class="portfolio-lightbox-image-container">
          <img class="portfolio-lightbox-image" alt="" draggable="false">
          <p class="portfolio-lightbox-error" role="status" hidden>Image could not be loaded.</p>
        </div>
      </div>
      <footer class="portfolio-lightbox-footer">
        <div class="portfolio-lightbox-nav" role="group" aria-label="Image navigation">
          <button type="button" class="portfolio-lightbox-button" data-lightbox-prev aria-label="Previous image"><span aria-hidden="true">←</span> Previous</button>
          <button type="button" class="portfolio-lightbox-button" data-lightbox-next aria-label="Next image">Next <span aria-hidden="true">→</span></button>
        </div>
        <div class="portfolio-lightbox-zoom-controls" role="group" aria-label="Image zoom">
          <button type="button" class="portfolio-lightbox-button portfolio-lightbox-scale" data-lightbox-zoom-out aria-label="Zoom out">−</button>
          <output class="portfolio-lightbox-zoom-level" aria-live="polite" aria-label="Zoom level">100%</output>
          <button type="button" class="portfolio-lightbox-button portfolio-lightbox-scale" data-lightbox-zoom-in aria-label="Zoom in">+</button>
          <button type="button" class="portfolio-lightbox-button" data-lightbox-fit aria-label="Fit image to view">Fit</button>
          <button type="button" class="portfolio-lightbox-button portfolio-lightbox-zoom" data-lightbox-zoom aria-pressed="false" aria-label="View actual size at 100 percent">Actual size</button>
        </div>
        <span id="portfolio-lightbox-instructions" class="portfolio-lightbox-instructions">Use arrow keys to browse. Escape closes the viewer.</span>
      </footer>
    </div>`;
  document.body.append(modal);
  const title = modal.querySelector('#portfolio-lightbox-title');
  const count = modal.querySelector('#portfolio-lightbox-count');
  const instructions = modal.querySelector('#portfolio-lightbox-instructions');
  const closeButton = modal.querySelector('[data-lightbox-close]');
  const previous = modal.querySelector('[data-lightbox-prev]');
  const next = modal.querySelector('[data-lightbox-next]');
  const navigation = modal.querySelector('.portfolio-lightbox-nav');
  const zoom = modal.querySelector('[data-lightbox-zoom]');
  const zoomIn = modal.querySelector('[data-lightbox-zoom-in]');
  const zoomOut = modal.querySelector('[data-lightbox-zoom-out]');
  const fit = modal.querySelector('[data-lightbox-fit]');
  const zoomLevel = modal.querySelector('.portfolio-lightbox-zoom-level');
  const viewport = modal.querySelector('.portfolio-lightbox-viewport');
  const image = modal.querySelector('.portfolio-lightbox-image');
  const error = modal.querySelector('.portfolio-lightbox-error');
  let activeItems = [];
  let activeIndex = 0;
  let opener = null;
  let mode = 'fit';
  let scale = 1;
  let ready = false;
  let drag = null;
  const MAX_ZOOM = 4;
  const ZOOM_STEP = 1.25;

  function fitScale() {
    if (!image.naturalWidth || !image.naturalHeight) return 1;
    const style = getComputedStyle(viewport);
    const width = Math.max(1, viewport.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight));
    const height = Math.max(1, viewport.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom));
    return Math.min(1, width / image.naturalWidth, height / image.naturalHeight);
  }

  function minimumScale() {
    return Math.min(0.1, fitScale());
  }

  function canPan() {
    return ready && (viewport.scrollWidth > viewport.clientWidth + 1 ||
      viewport.scrollHeight > viewport.clientHeight + 1);
  }

  function stopDrag() {
    if (drag && viewport.hasPointerCapture?.(drag.id)) {
      try { viewport.releasePointerCapture(drag.id); } catch { /* release may already have occurred */ }
    }
    drag = null;
    viewport.classList.remove('is-dragging');
  }

  function updateControls() {
    const actual = ready && mode === 'manual' && Math.abs(scale - 1) < 0.001;
    const pannable = canPan();
    viewport.classList.toggle('is-actual-size', actual);
    viewport.classList.toggle('is-pannable', pannable);
    viewport.setAttribute('aria-label', pannable ?
      'Magnified image area. Drag or scroll to inspect details.' : 'Full-size image area');
    zoom.setAttribute('aria-pressed', String(actual));
    zoom.setAttribute('aria-label', actual ? 'Fit image to view' : 'View actual size at 100 percent');
    zoom.textContent = actual ? 'Fit to view' : 'Actual size';
    zoomLevel.textContent = ready ? Math.round(scale * 100) + '%' : '—';
    fit.disabled = zoom.disabled = !ready;
    zoomIn.disabled = !ready || scale >= MAX_ZOOM - 0.001;
    zoomOut.disabled = !ready || scale <= minimumScale() + 0.001;
    instructions.textContent = pannable ?
      'Drag or scroll to pan. Escape closes the viewer.' : activeItems.length > 1 ?
        'Use arrow keys to browse. Escape closes the viewer.' : 'Escape closes the viewer.';
    if (!pannable) stopDrag();
  }

  function applyScale(value, nextMode, preserveCentre = true) {
    if (!ready) return;
    stopDrag();
    const vr = viewport.getBoundingClientRect();
    const before = image.getBoundingClientRect();
    const anchorX = vr.left + viewport.clientLeft + viewport.clientWidth / 2;
    const anchorY = vr.top + viewport.clientTop + viewport.clientHeight / 2;
    const x = before.width ? Math.max(0, Math.min(1, (anchorX - before.left) / before.width)) : 0.5;
    const y = before.height ? Math.max(0, Math.min(1, (anchorY - before.top) / before.height)) : 0.5;
    mode = nextMode;
    scale = nextMode === 'fit' ? fitScale() : Math.max(minimumScale(), Math.min(MAX_ZOOM, value));
    // Use real scaled dimensions, not a CSS transform, so the complete enlarged
    // image remains reachable by native scrollbars, trackpads and touch panning.
    image.style.width = (image.naturalWidth * scale) + 'px';
    image.style.height = (image.naturalHeight * scale) + 'px';
    if (preserveCentre && mode !== 'fit') {
      const after = image.getBoundingClientRect();
      viewport.scrollLeft += after.left + x * after.width - anchorX;
      viewport.scrollTop += after.top + y * after.height - anchorY;
    } else {
      viewport.scrollLeft = viewport.scrollTop = 0;
    }
    updateControls();
  }

  function changeZoom(direction) {
    if (!ready) return;
    const target = direction > 0 ? scale * ZOOM_STEP : scale / ZOOM_STEP;
    applyScale(target, 'manual');
  }

  function resetZoomGeometry() {
    ready = false;
    mode = 'fit';
    scale = 1;
    stopDrag();
    image.style.removeProperty('width');
    image.style.removeProperty('height');
    viewport.scrollLeft = viewport.scrollTop = 0;
    updateControls();
  }

  function imageLoaded() {
    if (!modal.open || !image.complete || !image.naturalWidth ||
        image.currentSrc !== activeItems[activeIndex]?.url) return;
    if (ready) return;
    ready = true;
    image.hidden = false;
    applyScale(1, 'fit', false);
  }

  function showImage(index) {
    const item = activeItems[index];
    if (!item) return;
    activeIndex = index;
    resetZoomGeometry();
    error.hidden = true;
    image.hidden = true;
    title.textContent = item.title;
    count.textContent = 'Image ' + (index + 1) + ' of ' + activeItems.length;
    image.alt = item.alt;
    image.src = item.url;
    navigation.hidden = activeItems.length < 2;
    previous.disabled = next.disabled = activeItems.length < 2;
    // Cached images may already be available; otherwise the load event sizes them.
    imageLoaded();
  }

  function changeImage(by) {
    if (activeItems.length > 1) showImage((activeIndex + by + activeItems.length) % activeItems.length);
  }

  function finalizeClose() {
    document.documentElement.classList.remove('portfolio-lightbox-visible');
    image.removeAttribute('src');
    error.hidden = true;
    activeItems = [];
    resetZoomGeometry();
    const previousOpener = opener;
    opener = null;
    if (previousOpener && previousOpener.isConnected) previousOpener.focus({ preventScroll: true });
  }
  function close() {
    if (!modal.open) return;
    modal.close();
    // The native close event is queued. Release our scroll lock and restore
    // focus now, so a quickly reopened viewer cannot be cleared by a stale event.
    finalizeClose();
  }

  function open(anchor, url) {
    if (modal.open) return false;
    const selection = groupFor(anchor, url);
    if (!selection.items.length || selection.index < 0) return false;
    activeItems = selection.items;
    opener = anchor;
    try {
      modal.showModal();
    } catch {
      activeItems = [];
      opener = null;
      return false;
    }
    document.documentElement.classList.add('portfolio-lightbox-visible');
    showImage(selection.index);
    closeButton.focus({ preventScroll: true });
    return true;
  }

  function enhanceLinks() {
    for (const anchor of document.querySelectorAll('a[href]')) {
      if (!imageURL(anchor)) continue;
      anchor.dataset.portfolioLightbox = '';
      anchor.setAttribute('aria-haspopup', 'dialog');
      const label = anchor.getAttribute('aria-label');
      if (label && /(?:in|on) a new tab/i.test(label)) {
        anchor.setAttribute('aria-label', label.replace(/(?:in|on) a new tab/ig, 'in the image viewer'));
      }
    }
  }

  document.addEventListener('click', event => {
    // Preserve normal link behavior for command/control-click, shift-click,
    // middle-click, already-handled events and any other non-primary action.
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.altKey || event.shiftKey) return;
    const target = event.target instanceof Element ? event.target.closest('a[href]') : null;
    const url = target && imageURL(target);
    if (url && open(target, url)) event.preventDefault();
  });

  closeButton.addEventListener('click', close);
  previous.addEventListener('click', () => changeImage(-1));
  next.addEventListener('click', () => changeImage(1));
  zoom.addEventListener('click', () => {
    if (mode === 'manual' && Math.abs(scale - 1) < 0.001) applyScale(1, 'fit', false);
    else applyScale(1, 'manual');
  });
  zoomIn.addEventListener('click', () => changeZoom(1));
  zoomOut.addEventListener('click', () => changeZoom(-1));
  fit.addEventListener('click', () => applyScale(1, 'fit', false));
  image.addEventListener('load', imageLoaded);
  image.addEventListener('error', () => {
    if (!modal.open || !image.getAttribute('src')) return;
    resetZoomGeometry();
    image.hidden = true;
    error.hidden = false;
  });
  // Desktop pointer drag pans the real scroll area. Touch keeps native swipe
  // scrolling and pinch gestures; scrollbar interaction is not intercepted.
  viewport.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || event.pointerType === 'touch' ||
        event.target === viewport || !canPan()) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY,
      left: viewport.scrollLeft, top: viewport.scrollTop };
    viewport.focus({ preventScroll: true });
    viewport.setPointerCapture(event.pointerId);
    viewport.classList.add('is-dragging');
    event.preventDefault();
  });
  viewport.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    viewport.scrollLeft = drag.left - (event.clientX - drag.x);
    viewport.scrollTop = drag.top - (event.clientY - drag.y);
    event.preventDefault();
  });
  viewport.addEventListener('pointerup', stopDrag);
  viewport.addEventListener('pointercancel', stopDrag);
  viewport.addEventListener('lostpointercapture', () => {
    drag = null;
    viewport.classList.remove('is-dragging');
  });
  function accommodateResize() {
    if (!modal.open || !ready) return;
    if (mode === 'fit') applyScale(1, 'fit', false);
    else updateControls();
  }
  window.addEventListener('resize', accommodateResize, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(accommodateResize).observe(viewport);
  modal.addEventListener('cancel', event => {
    event.preventDefault();
    close();
  });
  modal.addEventListener('click', event => {
    // Native dialog backdrop clicks target the dialog itself, not its shell.
    if (event.target === modal) close();
  });
  modal.addEventListener('keydown', event => {
    const active = document.activeElement;
    if (event.key === 'Tab') {
      const items = [...modal.querySelectorAll('button:not([disabled]), [tabindex="0"]')]
        .filter(el => !el.closest('[hidden]') && el.getClientRects().length);
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    } else if (!event.ctrlKey && !event.metaKey && !event.altKey && ['+', '=', '-', '_', '0'].includes(event.key)) {
      if (!ready) return;
      event.preventDefault();
      if (event.key === '0') applyScale(1, 'fit', false);
      else changeZoom(event.key === '+' || event.key === '=' ? 1 : -1);
    } else if (activeItems.length > 1 && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      if (active === viewport && canPan()) return;
      event.preventDefault();
      changeImage(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  modal.addEventListener('close', () => {
    // Also clean up if the native dialog is closed externally. Ignore an old
    // queued event after a subsequent open.
    if (!modal.open && opener) finalizeClose();
  });
  enhanceLinks();
})();

/* Progressive enhancement: navigation, gallery filters and image viewer. */
(() => {
  'use strict';
  document.documentElement.classList.add('js');

  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#site-navigation');
  const closeMenu = () => {
    nav.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.textContent = 'Menu';
  };
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Close' : 'Menu';
  });
  nav.addEventListener('click', event => {
    if (event.target.closest('a')) closeMenu();
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('.site-header')) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('is-open')) {
      closeMenu();
      toggle.focus();
    }
  });
  window.matchMedia('(min-width: 801px)').addEventListener('change', closeMenu);

  const year = document.querySelector('#year');
  year.textContent = String(new Date().getFullYear());

  // All cards exist in HTML, so the portfolio also works without JavaScript.
  const cards = [...document.querySelectorAll('.project-card')];
  const filters = [...document.querySelectorAll('.filter')];
  const count = document.querySelector('#gallery-count');
  const showMore = document.querySelector('#show-more');
  let activeFilter = 'all';
  let expanded = false;
  document.querySelector('.work-toolbar').hidden = false;
  showMore.hidden = false;

  function updateGallery() {
    const matching = cards.filter(card => activeFilter === 'all' || card.dataset.category === activeFilter);
    const visible = activeFilter === 'all' && !expanded ? matching.slice(0, 6) : matching;
    cards.forEach(card => { card.hidden = !visible.includes(card); });
    count.textContent = `${visible.length} of ${matching.length} project collections`;
    showMore.hidden = activeFilter !== 'all';
    showMore.textContent = expanded ? 'Show fewer projects' : `View all ${cards.length} projects`;
    showMore.setAttribute('aria-expanded', String(expanded));
  }
  filters.forEach(button => button.addEventListener('click', () => {
    activeFilter = button.dataset.filter;
    filters.forEach(filter => filter.setAttribute('aria-pressed', String(filter === button)));
    updateGallery();
  }));
  showMore.addEventListener('click', () => {
    expanded = !expanded;
    updateGallery();
    if (!expanded) document.querySelector('#work').scrollIntoView({ block: 'start' });
  });
  updateGallery();

  // Native dialog provides focus containment and Escape-to-close behavior.
  const dialog = document.querySelector('#project-dialog');
  const viewer = document.querySelector('#viewer-image');
  const viewerTitle = document.querySelector('#viewer-title');
  const viewerCaption = document.querySelector('#viewer-caption');
  const viewerCount = document.querySelector('#viewer-count');
  const previous = document.querySelector('#viewer-previous');
  const next = document.querySelector('#viewer-next');
  const original = document.querySelector('#viewer-original');
  const zoom = document.querySelector('#viewer-zoom');
  let images = [];
  let current = 0;
  let title = '';
  let opener = null;

  const imagePath = name => `assets/images/${encodeURIComponent(name)}`;
  function resetZoom() {
    viewer.classList.remove('is-zoomed');
    zoom.textContent = 'Zoom in';
    zoom.setAttribute('aria-pressed', 'false');
    document.querySelector('.lightbox-body').scrollTo(0, 0);
  }
  function renderImage() {
    resetZoom();
    viewer.src = imagePath(images[current]);
    viewer.alt = `${title} — original portfolio page ${current + 1} of ${images.length}`;
    original.href = viewer.src;
    viewerCount.textContent = `${current + 1} / ${images.length}`;
    previous.disabled = current === 0;
    next.disabled = current === images.length - 1;
  }
  function openProject(source, trigger) {
    if (typeof dialog.showModal !== 'function') return false;
    try { images = JSON.parse(source.dataset.images); } catch { return false; }
    if (!Array.isArray(images) || !images.length) return false;
    title = source.dataset.title;
    viewerTitle.textContent = title;
    viewerCaption.textContent = source.dataset.caption || 'Original portfolio artwork';
    current = 0;
    opener = trigger;
    renderImage();
    dialog.showModal();
    document.body.classList.add('modal-open');
    document.querySelector('#viewer-close').focus();
    return true;
  }
  document.querySelectorAll('[data-gallery]').forEach(link => link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const source = link.dataset.project ? document.getElementById(link.dataset.project) : link;
    if (source && openProject(source, link)) event.preventDefault();
  }));
  document.querySelector('#viewer-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    document.body.classList.remove('modal-open');
    resetZoom();
    if (opener && opener.isConnected) opener.focus({ preventScroll: true });
  });
  dialog.addEventListener('click', event => {
    const rect = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
  });
  previous.addEventListener('click', () => { if (current > 0) { current--; renderImage(); } });
  next.addEventListener('click', () => { if (current < images.length - 1) { current++; renderImage(); } });
  dialog.addEventListener('keydown', event => {
    if (viewer.classList.contains('is-zoomed')) return;
    if (event.key === 'ArrowLeft') { event.preventDefault(); if (current > 0) { current--; renderImage(); } }
    if (event.key === 'ArrowRight') { event.preventDefault(); if (current < images.length - 1) { current++; renderImage(); } }
  });
  zoom.addEventListener('click', () => {
    const zoomed = viewer.classList.toggle('is-zoomed');
    zoom.setAttribute('aria-pressed', String(zoomed));
    zoom.textContent = zoomed ? 'Fit to screen' : 'Zoom in';
  });

  // Older links to the original portfolio still open the relevant archive panel.
  function revealHashTarget() {
    if (!window.location.hash) return;
    let id;
    try { id = decodeURIComponent(window.location.hash.slice(1)); } catch { return; }
    const target = document.getElementById(id);
    if (!target) return;
    let ancestor = target.parentElement;
    let expandedArchive = false;
    while (ancestor) {
      if (ancestor.tagName === 'DETAILS' && !ancestor.open) {
        ancestor.open = true;
        expandedArchive = true;
      }
      ancestor = ancestor.parentElement;
    }
    if (expandedArchive) requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
  }
  window.addEventListener('hashchange', revealHashTarget);
  revealHashTarget();

  if ('IntersectionObserver' in window) {
    const links = [...nav.querySelectorAll('a[href^="#"]')];
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        links.forEach(link => {
          if (link.hash === `#${entry.target.id}`) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      }
    }, { rootMargin: '-15% 0px -65% 0px', threshold: 0 });
    document.querySelectorAll('main > section[id]').forEach(section => observer.observe(section));
  }
})();

/* Progressive enhancement only. Core content and native details work without JS. */
(() => {
  'use strict';

  const film = document.getElementById('concept-preview-video');
  const replay = document.querySelector('.concept-preview-player .replay');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Manage playback here so returning to Home respects a viewer's pause.
  film.autoplay = false;
  let visible = false;
  let resume = !motion.matches;
  let automaticPause = false;

  function playFilm() {
    film.play().catch(error => {
      if (error.name !== 'AbortError') resume = false;
    });
  }

  function syncFilm() {
    if ((visible || document.fullscreenElement === film) && !document.hidden) {
      if (resume && film.paused) playFilm();
    } else if (!film.paused) {
      automaticPause = true;
      film.pause();
    }
  }

  film.addEventListener('pause', () => {
    if (!automaticPause) resume = false;
    automaticPause = false;
  });
  film.addEventListener('play', () => { resume = true; });
  replay.hidden = false;
  replay.addEventListener('click', () => {
    film.currentTime = 0;
    playFilm();
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= 0.15;
    syncFilm();
  }, { threshold: 0.15 }).observe(film);
  document.addEventListener('visibilitychange', syncFilm);
  document.addEventListener('fullscreenchange', syncFilm);
  motion.addEventListener('change', () => {
    if (motion.matches) {
      resume = false;
      film.pause();
    }
  });

  const tabList = document.querySelector('[data-character-tabs]');
  const tabs = Array.from(tabList.querySelectorAll('[data-character]'));
  const panels = tabs.map(tab => document.getElementById(`panel-${tab.dataset.character}`));

  function selectCharacter(index, moveFocus = false) {
    tabs.forEach((tab, tabIndex) => {
      const selected = index === tabIndex;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[tabIndex].hidden = !selected;
    });
    if (moveFocus) tabs[index].focus();
  }

  tabList.setAttribute('role', 'tablist');
  tabs.forEach((tab, index) => {
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panels[index].id);
    panels[index].setAttribute('role', 'tabpanel');
    panels[index].setAttribute('aria-labelledby', tab.id);
    panels[index].tabIndex = 0;
    tab.addEventListener('click', () => selectCharacter(index));
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      else return;
      event.preventDefault();
      selectCharacter(next, true);
    });
  });
  selectCharacter(0);
  tabList.hidden = false;

  const formControls = document.querySelector('[data-form-controls]');
  const formButtons = Array.from(formControls.querySelectorAll('[data-form]'));
  function selectForm(form) {
    formButtons.forEach(button => {
      const selected = button.dataset.form === form;
      button.setAttribute('aria-pressed', String(selected));
      document.getElementById(`tomato-${button.dataset.form}-study`).hidden = !selected;
      // Link the displayed original study to its explanation; this is not gameplay.
      document.getElementById(`ability-${button.dataset.form}`).open = selected;
    });
  }
  formButtons.forEach(button => button.addEventListener('click', () => selectForm(button.dataset.form)));
  selectForm('green');
  formControls.hidden = false;

  const sectionLinks = Array.from(document.querySelectorAll('[data-section-link]'));
  function updateNavigation() {
    const active = sectionLinks.reduce((current, link) => {
      const section = document.getElementById(link.dataset.sectionLink);
      return section.getBoundingClientRect().top <= window.innerHeight * 0.35 ? section.id : current;
    }, 'home');
    sectionLinks.forEach(link => {
      if (link.dataset.sectionLink === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', updateNavigation, { passive: true });
  window.addEventListener('resize', updateNavigation);
  updateNavigation();

  // Native details remain readable and operable without JavaScript.
  const cooperationCards = Array.from(document.querySelectorAll('.cooperation-card'));
  cooperationCards.forEach(card => card.addEventListener('toggle', () => {
    if (card.open) cooperationCards.forEach(other => { if (other !== card) other.open = false; });
  }));

  const hotspots = Array.from(document.querySelectorAll('.map-hotspot'));
  const mapPanels = Array.from(document.querySelectorAll('.map-info'));
  function selectLocation(button, announce = true) {
    hotspots.forEach(point => point.setAttribute('aria-pressed', String(point === button)));
    mapPanels.forEach(panel => { panel.hidden = panel.id !== button.getAttribute('aria-controls'); });
    if (announce) document.getElementById('map-status').textContent = `Selected ${button.getAttribute('aria-label')}. Read the location explanation beside the map.`;
  }
  hotspots.forEach(button => button.addEventListener('click', () => selectLocation(button)));
  selectLocation(hotspots[0], false);
  document.querySelector('.hotspot-layer').hidden = false;
  let mapView = 'annotated';
  const mapControls = document.querySelector('[data-map-controls]');
  const mapButtons = Array.from(mapControls.querySelectorAll('button'));
  function selectMap(view) {
    mapView = view;
    mapButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mapView === view)));
    document.getElementById('map-annotated-view').hidden = view !== 'annotated';
    document.getElementById('map-original-view').hidden = view !== 'original';
  }
  mapButtons.forEach(button => button.addEventListener('click', () => selectMap(button.dataset.mapView)));
  selectMap('annotated');
  mapControls.hidden = false;

  // Native dialog supplies focus containment and Escape; source links remain normal links without JS.
  const dialog = document.getElementById('map-dialog');
  const dialogImage = dialog.querySelector('img');
  const dialogScroll = dialog.querySelector('.dialog-scroll');
  const zoomButton = dialog.querySelector('[data-art-zoom]');
  let previousFocus;
  function openArtwork(src, title) {
    previousFocus = document.activeElement;
    document.getElementById('art-dialog-title').textContent = title;
    dialogImage.src = src;
    dialogImage.alt = title;
    dialogScroll.classList.remove('is-zoomed');
    zoomButton.setAttribute('aria-pressed', 'false');
    zoomButton.textContent = 'Actual size';
    dialog.showModal();
    dialogScroll.scrollTop = dialogScroll.scrollLeft = 0;
  }
  if (typeof dialog.showModal === 'function') {
    const enlargeMap = document.querySelector('[data-enlarge-map]');
    enlargeMap.hidden = false;
    enlargeMap.addEventListener('click', () => {
      const figure = document.getElementById(`map-${mapView}-view`);
      openArtwork(figure.querySelector('img').src, `Level 1 — ${mapView} map`);
    });
    document.querySelectorAll('[data-artwork]').forEach(link => link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      openArtwork(link.href, link.dataset.artwork);
    }));
  }
  dialog.querySelector('[data-art-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => previousFocus?.focus());
  zoomButton.addEventListener('click', () => {
    const zoomed = dialogScroll.classList.toggle('is-zoomed');
    zoomButton.setAttribute('aria-pressed', String(zoomed));
    zoomButton.textContent = zoomed ? 'Fit image' : 'Actual size';
  });
  document.documentElement.dataset.enhanced = 'true';
})();

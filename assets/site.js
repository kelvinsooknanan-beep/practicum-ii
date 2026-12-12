'use strict';

const catalog = window.portfolioAssets;
const supplement = window.portfolioSupplement;
const pages = [...document.querySelectorAll('[data-page]')];
const navigation = [...document.querySelectorAll('.nav a')];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const progress = document.querySelector('.reading-progress');
const mainHeader = document.getElementById('site-header');
const main = document.getElementById('main');
const photoViewer = document.getElementById('kit-photo-viewer');
const photoLinks = [...document.querySelectorAll('.kit-photo a')];
let activePage;
let expandedStage;
let revealObserver;
let navigationRequest;
let photoIndex = 0;

const lessons = [
  {name:'Safe Online Behaviour', description:'Use pictured situations to explain safe choices before applying the same reasoning in CyberTown.'},
  {name:'Online Dangers', description:'Examine messages for signs of cyberbullying, phishing or scams, then choose a safe response.'},
  {name:'Plagiarism and Giving Credit', description:'Decide when permission and credit are needed, then use the clues in Credit Detective.'},
  {name:'Rights and Responsibilities', description:'Explain which right a choice protects and practise responding safely in Knock Knock.'},
];

const escapeHTML = value => String(value).replace(/[&<>"']/g, match => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[match]));
const byLesson = (items, lesson) => items.filter(item => item.lesson === lesson);
const fileList = (records, openFirst = false) => `<div class="document-list">${records.map((doc, i) => documentViewer(doc, openFirst && !i)).join('')}</div>`;

function mediaPlayer(record) {
  const {title, video, poster, captions, supporting, watch} = record;
  return `<figure class="media-card"><figcaption>${escapeHTML(title)}</figcaption>
    <video src="${video}" controls playsinline preload="none" data-poster="${poster}" aria-label="${escapeHTML(title)}" ${supporting ? 'muted' : ''}>
      ${captions ? `<track src="${captions}" kind="captions" srclang="en" label="English">` : ''}
      <a href="${video}">Open video file</a>
    </video>
    <p class="player-error" hidden>Playback could not start. <a href="${video}">Open the video file</a>.</p>
    ${watch ? `<div class="recording-links"><a class="original-link" href="https://www.youtube.com/watch?v=${watch}" target="_blank" rel="noopener noreferrer">Watch the full lesson on YouTube ↗</a>
      ${location.protocol !== 'file:' ? `<details class="external-recording"><summary>Play the full online recording here</summary><div data-youtube="${watch}" data-title="${escapeHTML(title)}"></div></details>` : ''}</div>` : ''}
  </figure>`;
}

function documentViewer(doc, open) {
  const title = escapeHTML(doc.title);
  const unit = doc.type === 'PowerPoint' ? 'Slide' : 'Page';
  return `<details class="file-viewer" data-path="${doc.path}" data-total="${doc.pages}" data-unit="${unit}" data-title="${title}" ${open ? 'open' : ''}>
    <summary>${title} <span class="file-kind">${doc.type}</span></summary>
    <div class="reader" role="region" tabindex="-1" aria-label="${title} preview">
      <div class="viewer-tools">
        <button class="action-button" type="button" data-step="-1" disabled>← Previous</button>
        <span class="count" role="status">${unit} 1 of ${doc.pages}</span>
        <button class="action-button" type="button" data-step="1" ${doc.pages === 1 ? 'disabled' : ''}>Next →</button>
        <button class="action-button" type="button" data-expand>Full screen</button>
      </div>
      <div class="preview-image"><img decoding="async" alt="${title} · ${unit} 1" ${open ? `loading="lazy" src="${doc.path}/1.webp"` : ''} style="aspect-ratio:${doc.ratio}"></div>
      <div class="reader-meta"><a class="original-link" href="${doc.path}/preview.pdf" target="_blank" rel="noopener">Open PDF ↗</a>
      ${doc.original ? `<a class="original-link" href="${doc.path}/${doc.original}" download="${escapeHTML(doc.download)}">Download ${doc.type === 'PowerPoint' ? 'PowerPoint' : 'original'}</a>` : ''}</div>
    </div>
  </details>`;
}

function gameCard(game) {
  return `<article class="game-card" data-game="${game.id}">
    <header><div><h5>${escapeHTML(game.title)}</h5><p>${escapeHTML(game.desc)}</p><p class="game-edition">${escapeHTML(game.edition)}</p></div>
      <button type="button" class="action-button primary" data-play aria-label="Play ${escapeHTML(game.title)}" aria-expanded="false">Play</button>
    </header>
    <div class="game-stage" hidden>
      <div class="viewer-tools"><button class="action-button" type="button" data-expand>Full screen</button>
        <button class="action-button" type="button" data-close-game>Close game</button>
        <a class="original-link" href="${game.src}" target="_blank" rel="noopener">Open game in new tab ↗</a>
      </div>
    </div>
  </article>`;
}

function renderMaterials() {
  const documents = [...catalog.documents, ...supplement.documents];
  const games = [...catalog.games, ...supplement.games];
  document.getElementById('lesson-resources').innerHTML = lessons.map((lesson, i) => {
    const number = i + 1;
    const files = byLesson(documents, number);
    const clips = byLesson(catalog.videos, number).filter(video => video.supporting);
    return `<article class="resource-lesson l${number}" id="lesson-${number}">
      <header class="resource-head"><p class="lesson-label">Lesson ${number}</p><h3>${lesson.name}</h3><p>${lesson.description}</p></header>
      <nav class="resource-jump" aria-label="Lesson ${number} sections"><a href="#film-${number}">Videos</a><a href="#games-${number}">Games</a><a href="#slides-${number}">Slides</a><a href="#handouts-${number}">Handouts</a></nav>
      <div class="resource-block" id="film-${number}"><h4>Making the materials</h4>${byLesson(catalog.videos, number).filter(video => !video.supporting).map(mediaPlayer).join('')}
        <details class="clip-list"><summary>Construction footage (${clips.length} clips)</summary><div class="clips-grid">${clips.map(mediaPlayer).join('')}</div></details>
      </div>
      <div class="resource-block" id="games-${number}"><h4>Play the games</h4><div class="game-list">${byLesson(games, number).map(gameCard).join('')}</div></div>
      <div class="resource-block" id="slides-${number}"><h4>PowerPoint presentations</h4>${fileList(files.filter(doc => doc.type === 'PowerPoint'), true)}</div>
      <div class="resource-block" id="handouts-${number}"><h4>Handouts, lesson plans and printables</h4>${fileList(files.filter(doc => doc.type !== 'PowerPoint'))}</div>
    </article>`;
  }).join('');
  document.getElementById('classquest-media').innerHTML = `<div class="resource-block"><div class="game-list">${byLesson(games, 0).map(gameCard).join('')}</div></div>
    <div class="resource-block">${byLesson(catalog.videos, 0).map(mediaPlayer).join('')}</div>`;
  document.getElementById('classroom-media').innerHTML = supplement.classroom.map(mediaPlayer).join('');
  document.getElementById('montage-media').innerHTML = mediaPlayer(supplement.montage);
  document.getElementById('report-media').innerHTML = fileList(byLesson(documents, 0));
}

function setPage(viewer, n, motion = true) {
  const {total, title, unit, path} = viewer.dataset;
  const last = Number(total);
  const current = Number(viewer.dataset.page || 1);
  const next = Math.max(1, Math.min(last, n));
  const image = viewer.querySelector('img');
  if (next === current && image.hasAttribute('src')) return;
  const focusedStep = document.activeElement?.closest('[data-step]');
  viewer.dataset.page = next;
  image.src = `${path}/${next}.webp`;
  image.alt = `${title} · ${unit} ${next}`;
  viewer.querySelector('.count').textContent = `${unit} ${next} of ${last}`;
  viewer.querySelector('[data-step="-1"]').disabled = next === 1;
  viewer.querySelector('[data-step="1"]').disabled = next === last;
  if (viewer.contains(focusedStep) && focusedStep.disabled) {
    viewer.querySelector('.reader').focus({preventScroll:true});
  }
  if (motion) {
    image.style.setProperty('--preview-direction', next < current ? '-14px' : '14px');
    image.classList.remove('changing-page');
    void image.offsetWidth;
    image.classList.add('changing-page');
  }
}

function openGame(card) {
  const game = [...catalog.games, ...supplement.games].find(item => item.id === card.dataset.game);
  if (!game) return;
  pauseVideos(activePage);
  const stage = card.querySelector('.game-stage');
  if (!stage.hidden) {
    stage.querySelector('iframe').focus({preventScroll:true});
    return;
  }
  const play = card.querySelector('[data-play]');
  const frame = document.createElement('iframe');
  frame.title = game.title;
  frame.src = game.src;
  frame.setAttribute('allow', 'autoplay; fullscreen; gamepad');
  frame.setAttribute('allowfullscreen', '');
  frame.addEventListener('load', () => {
    if (document.activeElement === play) frame.focus({preventScroll:true});
  }, {once: true});
  stage.append(frame);
  stage.hidden = false;
  play.setAttribute('aria-expanded', 'true');
  stage.scrollIntoView({block:'nearest', behavior:reducedMotion.matches ? 'instant' : 'smooth'});
}

function stopGame(stage, returnFocus) {
  const card = stage.closest('.game-card');
  if (stage.matches(':fullscreen') || stage === expandedStage) exitFullScreen(stage);
  stage.querySelector('iframe')?.remove();
  stage.hidden = true;
  const play = card.querySelector('[data-play]');
  play.setAttribute('aria-expanded','false');
  if (returnFocus) play.focus({preventScroll:true});
}

async function setFullScreen(button) {
  const stage = button.closest('.reader, .game-stage');
  if (document.fullscreenElement === stage || expandedStage === stage) {
    exitFullScreen(stage);
    return;
  }
  if (document.fullscreenEnabled && stage.requestFullscreen) {
    try {
      await stage.requestFullscreen();
      return;
    } catch (error) {
      // Embedded browsers can decline native full screen. Use the full viewport.
    }
  }
  stage.classList.add('full-window');
  expandedStage = stage;
  button.textContent = 'Exit full screen';
  button.focus({preventScroll:true});
}

function exitFullScreen(stage) {
  if (document.fullscreenElement === stage) document.exitFullscreen().catch(() => {});
  if (expandedStage === stage) {
    stage.classList.remove('full-window');
    expandedStage = undefined;
    stage.querySelector('[data-expand]').textContent = 'Full screen';
  }
}

document.addEventListener('fullscreenchange', () => {
  for (const button of document.querySelectorAll('[data-expand]')) {
    const stage = button.closest('.reader, .game-stage');
    button.textContent = document.fullscreenElement === stage || expandedStage === stage ? 'Exit full screen' : 'Full screen';
  }
});

document.addEventListener('focusin', event => {
  if (expandedStage && !expandedStage.contains(event.target)) {
    expandedStage.querySelector('[data-expand]').focus({preventScroll:true});
  }
});

function stopMedia(page, keep = null) {
  if (!page) return;
  pauseVideos(page, keep);
  for (const game of page.querySelectorAll('.game-stage:not([hidden])')) if (!keep?.contains(game)) stopGame(game, false);
  for (const details of page.querySelectorAll('.external-recording[open]')) if (!keep?.contains(details)) details.open = false;
  if (expandedStage && page.contains(expandedStage) && !keep?.contains(expandedStage)) exitFullScreen(expandedStage);
}

function showPhoto(index) {
  photoIndex = (index + photoLinks.length) % photoLinks.length;
  const link = photoLinks[photoIndex];
  const thumbnail = link.querySelector('img');
  const caption = link.parentElement.querySelector('figcaption').textContent;
  const image = photoViewer.querySelector('.kit-viewer-image');
  image.src = link.href;
  image.alt = thumbnail.alt;
  photoViewer.querySelector('h2').textContent = caption;
  photoViewer.querySelector('.photo-count').textContent = `${photoIndex + 1} / ${photoLinks.length}`;
  photoViewer.querySelector('.original-link').href = link.href;
}

if (photoViewer?.showModal) {
  for (const [index, link] of photoLinks.entries()) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      showPhoto(index);
      photoViewer.showModal();
    });
  }
  photoViewer.addEventListener('click', event => {
    if (event.target === photoViewer || event.target.closest('[data-photo-close]')) photoViewer.close();
    const step = event.target.closest('[data-photo-step]');
    if (step) showPhoto(photoIndex + Number(step.dataset.photoStep));
  });
  photoViewer.addEventListener('keydown', event => {
    const step = {ArrowLeft: -1, ArrowRight: 1}[event.key];
    if (!step) return;
    event.preventDefault();
    showPhoto(photoIndex + step);
  });
}

function pauseVideos(region, keep = null) {
  for (const video of region.querySelectorAll('video')) {
    if (!video.paused && !keep?.contains(video)) video.pause();
  }
}

function loadPosters(region) {
  for (const video of region.querySelectorAll('video[data-poster]:not([poster])')) {
    if (!video.closest('.clip-list:not([open])')) video.poster = video.dataset.poster;
  }
}

function setReadingProgress() {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.transform = `scaleX(${scrollable > 0 ? Math.max(0, Math.min(1, scrollY / scrollable)) : 0})`;
}

function updateHeaderLayout() {
  document.documentElement.style.setProperty('--header-height', `${mainHeader.offsetHeight}px`);
  setReadingProgress();
}

function revealOnScroll(page) {
  revealObserver?.disconnect();
  for (const el of document.querySelectorAll('.will-reveal, .has-revealed')) el.classList.remove('will-reveal','has-revealed');
  if (reducedMotion.matches || !('IntersectionObserver' in window)) return;
  const elements = [...page.querySelectorAll('.topic, .resource-lesson, .resource-block, .chapter-card, .lesson-overview .map-link, .kit-photo')];
  revealObserver = new IntersectionObserver(entries => {
    entries.forEach(({target, isIntersecting}) => {
      if (!isIntersecting) return;
      revealObserver.unobserve(target);
      target.classList.remove('will-reveal');
      target.classList.add('has-revealed');
    });
  }, { threshold:0, rootMargin:'0px 0px -30px 0px' });
  for (const el of elements) {
    el.classList.add('will-reveal');
    revealObserver.observe(el);
  }
}

function showPage() {
  const id = location.hash.slice(1) || 'home';
  const skip = id === 'main';
  const target = (skip ? activePage : document.getElementById(id)) || pages[0];
  const view = target.closest('[data-page]') || pages[0];
  const changed = view !== activePage;
  if (changed) {
    const direction = activePage && pages.indexOf(view) < pages.indexOf(activePage) ? -1 : 1;
    if (photoViewer?.open) photoViewer.close();
    stopMedia(activePage);
    view.style.setProperty('--page-direction', direction);
    view.classList.toggle('is-entering', target === view);
    for (const page of pages) page.hidden = page !== view;
    activePage = view;
    loadPosters(view);
    revealOnScroll(view);
  } else if (target.matches('.resource-lesson')) {
    stopMedia(view, target);
  }
  for (const link of navigation) {
    if (link.hash === '#' + view.id) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  const title = view.querySelector('h1');
  document.title = view.id === 'home' ? 'Practicum II e‑Portfolio | Kelvin Sooknanan' : `${title.textContent} | Practicum II`;
  if (skip) {
    main.focus();
  } else if (target === view) {
    if (location.hash) {
      title.tabIndex = -1;
      title.focus({preventScroll:true});
    }
    window.scrollTo({top:0, behavior:'instant'});
  } else {
    target.tabIndex = -1;
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start', behavior:!changed && navigationRequest === id && !reducedMotion.matches ? 'smooth' : 'instant'});
  }
  navigationRequest = undefined;
  requestAnimationFrame(setReadingProgress);
}

if (catalog && supplement) renderMaterials();
updateHeaderLayout();
showPage();
window.addEventListener('hashchange', showPage);
window.addEventListener('scroll', setReadingProgress, {passive:true});
reducedMotion.addEventListener('change', () => revealOnScroll(activePage));
if ('ResizeObserver' in window) {
  new ResizeObserver(updateHeaderLayout).observe(mainHeader);
  new ResizeObserver(setReadingProgress).observe(main);
}

for (const video of document.querySelectorAll('video')) {
  const message = video.parentElement.querySelector('.player-error');
  video.addEventListener('play', () => pauseVideos(main, video));
  video.addEventListener('error', () => { message.hidden = false; });
  video.addEventListener('loadeddata', () => { message.hidden = true; });
}

document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (link && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey) {
    event.preventDefault();
    const id = link.hash.slice(1);
    if (id === 'main') {
      main.focus();
      return;
    }
    navigationRequest = id;
    if (location.hash !== link.hash) {
      try {
        history.pushState(null, '', link.hash);
      } catch {
        location.hash = link.hash;
        return;
      }
    }
    showPage();
    return;
  }
  const button = event.target.closest('button');
  if (!button) return;
  if (button.hasAttribute('data-play')) openGame(button.closest('.game-card'));
  if (button.hasAttribute('data-close-game')) stopGame(button.closest('.game-stage'), true);
  if (button.hasAttribute('data-expand')) setFullScreen(button);
  if (button.hasAttribute('data-step')) {
    const viewer = button.closest('.file-viewer');
    setPage(viewer, Number(viewer.dataset.page || 1) + Number(button.dataset.step));
  }
});

document.addEventListener('toggle', event => {
  const el = event.target;
  if (el.matches('.file-viewer[open]')) setPage(el, Number(el.dataset.page || 1), false);
  if (el.matches('.clip-list[open]')) loadPosters(el);
  if (el.matches('.clip-list:not([open])')) pauseVideos(el);
  if (el.matches('.external-recording')) {
    const host = el.querySelector('[data-youtube]');
    host.replaceChildren();
    if (el.open) {
      const frame = document.createElement('iframe');
      frame.src = `https://www.youtube-nocookie.com/embed/${host.dataset.youtube}?controls=1&playsinline=1&rel=0`;
      frame.title = host.dataset.title;
      frame.allowFullscreen = true;
      frame.allow = 'encrypted-media; picture-in-picture; fullscreen';
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      host.append(frame);
    }
  }
}, true);

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && expandedStage) exitFullScreen(expandedStage);
  const viewer = event.target.closest?.('.file-viewer[open]');
  if (!viewer) return;
  const current = Number(viewer.dataset.page || 1);
  const next = {ArrowLeft:current - 1, ArrowRight:current + 1, Home:1, End:Number(viewer.dataset.total)}[event.key];
  if (next === undefined) return;
  event.preventDefault();
  setPage(viewer, next);
});

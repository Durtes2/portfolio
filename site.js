// Directory URLs use index.html automatically over HTTP, including on GitHub Pages.
if (window.location.protocol === 'file:') {
  document.querySelectorAll('a[href]').forEach(link => {
    const destination = new URL(link.href);
    if (destination.protocol === 'file:' && destination.pathname.endsWith('/')) {
      destination.pathname += 'index.html';
      link.href = destination.href;
    }
  });
}

const imageViewer = document.querySelector('#viewer');

if (imageViewer && typeof imageViewer.showModal === 'function') {
  const fullImage = imageViewer.querySelector('img');
  let opener = null;

  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-expand]');
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) {
      return;
    }

    event.preventDefault();
    opener = link;
    fullImage.src = link.href;
    fullImage.alt = link.querySelector('img')?.alt || '';
    imageViewer.showModal();
  });

  imageViewer.addEventListener('close', () => {
    if (imageViewer.open) return;
    fullImage.removeAttribute('src');
    opener?.focus({ preventScroll: true });
    opener = null;
  });
}

// Local presentation state only: no visitor totals or network requests.
document.querySelectorAll('[data-like]').forEach(button => {
  const key = `portfolio-like:${button.dataset.like}`;
  function readLike() {
    try {
      button.setAttribute('aria-pressed', String(localStorage.getItem(key) === 'true'));
    } catch {}
  }

  window.addEventListener('pageshow', readLike);
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) readLike();
  });
  button.addEventListener('click', () => {
    const pressed = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', String(pressed));
    try { localStorage.setItem(key, String(pressed)); } catch {}
  });
});

const caseContents = document.querySelector('[data-case-contents]');

if (caseContents) {
  const chapters = [...caseContents.querySelectorAll('a[href^="#"]')]
    .map(link => ({ link, section: document.getElementById(link.hash.slice(1)) }))
    .filter(chapter => chapter.section);
  let currentLink = null;
  let scrollFrame = 0;

  function updateCurrentChapter() {
    scrollFrame = 0;
    const viewportHeight = window.innerHeight;
    const readingLine = Math.min(viewportHeight * 0.2, 160);
    let nextLink = null;

    for (const { link, section } of chapters) {
      const { top, bottom } = section.getBoundingClientRect();
      if (top >= viewportHeight) break;
      if (bottom <= 0) continue;

      nextLink = link;
      if (bottom > readingLine) break;
    }

    if (nextLink === currentLink) return;
    currentLink?.removeAttribute('aria-current');
    nextLink?.setAttribute('aria-current', 'location');
    currentLink = nextLink;
  }

  function scheduleChapterUpdate() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(updateCurrentChapter);
  }

  window.addEventListener('scroll', scheduleChapterUpdate, { passive: true });
  window.addEventListener('resize', scheduleChapterUpdate);
  window.addEventListener('pageshow', scheduleChapterUpdate);
  window.addEventListener('hashchange', scheduleChapterUpdate);
  updateCurrentChapter();
}

const catArt = document.querySelector('.case-cat-art');

if (catArt) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let pointer = null;
  let lookFrame = 0;

  function updateLook() {
    lookFrame = 0;
    const { left, top, width, height } = catArt.getBoundingClientRect();
    const x = pointer.x - (left + width * 0.66);
    const y = pointer.y - (top + height * 0.72);
    const distance = Math.max(32, Math.hypot(x, y));
    catArt.style.setProperty('--cat-look-x', `${2.6 * x / distance}px`);
    catArt.style.setProperty('--cat-look-y', `${1.7 * y / distance}px`);
  }

  function resetLook() {
    cancelAnimationFrame(lookFrame);
    lookFrame = 0;
    catArt.style.removeProperty('--cat-look-x');
    catArt.style.removeProperty('--cat-look-y');
  }

  window.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || reducedMotion.matches) return;
    pointer = { x: event.clientX, y: event.clientY };
    if (!lookFrame) lookFrame = requestAnimationFrame(updateLook);
  }, { passive: true });

  window.addEventListener('blur', resetLook);
  document.documentElement.addEventListener('pointerleave', resetLook);
  reducedMotion.addEventListener('change', resetLook);
}

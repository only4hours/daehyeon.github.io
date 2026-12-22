// Navigation is a progressive enhancement; native anchors and project details
// remain available without JavaScript, including when opened as a local file.
const sectionLinks = Array.from(document.querySelectorAll('.section-nav a'));
const sections = sectionLinks.map(link => document.querySelector(link.getAttribute('href'))).filter(Boolean);
let bottomNavigationTarget = null;

function setCurrentSection(id) {
  sectionLinks.forEach(link => {
    if (link.getAttribute('href') === `#${id}`) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

if (sections.length) {
  let framePending = false;
  function updateCurrentSection() {
    framePending = false;
    const atBottom = window.scrollY > 0 &&
      window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    // A short final section may never reach the upper reading area.
    if (atBottom) {
      if (bottomNavigationTarget) bottomNavigationTarget.arrived = true;
      setCurrentSection(bottomNavigationTarget?.id || sections[sections.length - 1].id);
      return;
    }
    if (bottomNavigationTarget?.arrived) bottomNavigationTarget = null;
    const readingLine = Math.min(160, window.innerHeight * .25);
    let current = sections[0];
    sections.forEach(section => {
      if (section.getBoundingClientRect().top <= readingLine) current = section;
    });
    setCurrentSection(current.id);
  }
  function requestSectionUpdate() {
    if (framePending) return;
    framePending = true;
    window.requestAnimationFrame(updateCurrentSection);
  }
  window.addEventListener('scroll', requestSectionUpdate, {passive: true});
  window.addEventListener('resize', requestSectionUpdate);
  window.addEventListener('load', requestSectionUpdate);
  requestSectionUpdate();
}

document.querySelectorAll('a[href^="#"]').forEach(link => link.addEventListener('click', () => {
  const target = document.getElementById(link.getAttribute('href').slice(1));
  const section = target && sections.find(item => item === target || item.contains(target));
  bottomNavigationTarget = null;
  if (section && target) {
    const id = section.id;
    const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    const destination = target.getBoundingClientRect().top + window.scrollY - padding - margin;
    const maximum = document.documentElement.scrollHeight - window.innerHeight;
    // Preserve the selected link when two anchors share the same bottom stop.
    if (destination >= maximum - 2) {
      bottomNavigationTarget = {id, arrived: window.scrollY >= maximum - 2};
    }
    setCurrentSection(id);
  }
}));

// Keep both images readable without JavaScript; enhance each pair independently.
document.querySelectorAll('[data-resolution-comparison]').forEach(comparison => {
  const stage = comparison.querySelector('[data-comparison-stage]');
  const range = comparison.querySelector('input[type="range"]');
  const controls = comparison.querySelector('.comparison-controls');
  const output = comparison.querySelector('output');
  const instruction = comparison.querySelector('[data-comparison-instruction]');
  if (!stage || !range || !controls || !output) return;

  function updateComparison() {
    const before = Math.min(100, Math.max(0, Number(range.value)));
    comparison.style.setProperty('--split', `${before}%`);
    output.value = `${before} / ${100 - before}`;
    range.setAttribute('aria-valuetext', `원본 ${before}%, 개선 ${100 - before}%`);
  }

  function updateFromPointer(event) {
    const bounds = stage.getBoundingClientRect();
    if (!bounds.width) return;
    range.value = String(Math.round(Math.min(1, Math.max(0,
      (event.clientX - bounds.left) / bounds.width
    )) * 100));
    updateComparison();
  }

  comparison.classList.add('is-interactive');
  controls.hidden = false;
  if (instruction) {
    instruction.textContent = '이미지를 좌우로 드래그하거나 아래 슬라이더를 움직여 비교하세요. 방향키로도 조절할 수 있습니다.';
  }
  range.addEventListener('input', updateComparison);
  updateComparison();

  // pan-y allows normal vertical page scrolling on touch screens.
  let activePointer = null;
  stage.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || activePointer !== null) return;
    activePointer = event.pointerId;
    stage.setPointerCapture(event.pointerId);
    range.focus({preventScroll: true});
    updateFromPointer(event);
  });
  stage.addEventListener('pointermove', event => {
    if (event.pointerId === activePointer) updateFromPointer(event);
  });
  stage.addEventListener('pointerup', event => {
    if (event.pointerId !== activePointer) return;
    updateFromPointer(event);
    activePointer = null;
    if (stage.hasPointerCapture(event.pointerId)) {
      stage.releasePointerCapture(event.pointerId);
    }
    range.dispatchEvent(new Event('change', {bubbles: true}));
  });
  const cancelDrag = event => {
    if (event.pointerId === activePointer) activePointer = null;
  };
  stage.addEventListener('pointercancel', cancelDrag);
  stage.addEventListener('lostpointercapture', cancelDrag);
});

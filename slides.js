export function initSlides(){
/* ================== Destaques do mês: 3 segundos ================== */
(function(){
  const root = document.getElementById('destaqueSlideshow');
  if (!root) return;

  const slides = Array.from(root.querySelectorAll('.destaque-slide'));
  const dotsWrap = document.getElementById('destaqueDots');
  const progress = document.getElementById('destaqueProgress');
  const btnPrev = document.getElementById('destaquePrev');
  const btnNext = document.getElementById('destaqueNext');
  const DURATION = 5000;
  let index = 0;
  let timer = null;
  let touchStartX = null;

  slides.forEach((slide, i) => {
    slide.setAttribute('aria-hidden', i === 0 ? 'false' : 'true');
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'destaque-dot' + (i === 0 ? ' active' : '');
    dot.setAttribute('aria-label', `Exibir destaque ${i + 1} de ${slides.length}`);
    dot.addEventListener('click', () => goTo(i, true));
    dotsWrap.appendChild(dot);
  });

  const dots = Array.from(dotsWrap.children);

  function animateProgress(){
    progress.classList.remove('running');
    void progress.offsetWidth;
    progress.classList.add('running');
  }

  function setActive(i){
    slides.forEach((slide, k) => {
      const active = k === i;
      slide.classList.toggle('active', active);
      slide.setAttribute('aria-hidden', active ? 'false' : 'true');
    });
    dots.forEach((dot, k) => {
      const active = k === i;
      dot.classList.toggle('active', active);
      dot.setAttribute('aria-current', active ? 'true' : 'false');
    });
    animateProgress();
  }

  function next(){ index = (index + 1) % slides.length; setActive(index); }
  function prev(){ index = (index - 1 + slides.length) % slides.length; setActive(index); }
  function stop(){ if (timer) clearInterval(timer); timer = null; progress.classList.remove('running'); }
  function start(){ stop(); animateProgress(); timer = setInterval(next, DURATION); }
  function restart(){ start(); }
  function goTo(i, reset){ index = (i + slides.length) % slides.length; setActive(index); if (reset) restart(); }

  btnNext.addEventListener('click', () => { next(); restart(); });
  btnPrev.addEventListener('click', () => { prev(); restart(); });
  root.addEventListener('mouseenter', stop);
  root.addEventListener('mouseleave', start);
  root.addEventListener('focusin', stop);
  root.addEventListener('focusout', start);
  root.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') { event.preventDefault(); next(); restart(); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); prev(); restart(); }
  });
  root.addEventListener('touchstart', event => { touchStartX = event.changedTouches[0].clientX; }, {passive:true});
  root.addEventListener('touchend', event => {
    if (touchStartX === null) return;
    const delta = event.changedTouches[0].clientX - touchStartX;
    if (Math.abs(delta) > 45) delta < 0 ? next() : prev();
    touchStartX = null;
    restart();
  }, {passive:true});
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());

  start();
})();

/* ================== Galeria de fotos ================== */
(function(){
  const slideshow = document.getElementById('slideshow');
  if (!slideshow) return;
  const slides = Array.from(slideshow.querySelectorAll('.slide'));
  const dotsWrap = document.getElementById('dots');
  const btnPrev = document.getElementById('prev');
  const btnNext = document.getElementById('next');
  let index = 0, timer = null, DURATION = 5000;

  slides.forEach(slide => {
    const img = slide.querySelector('img');
    if (img && img.src) slide.style.setProperty('--bg-img', `url("${img.src}")`);
  });

  slides.forEach((_, i) => {
    const d = document.createElement('span');
    d.className = 'dot' + (i === 0 ? ' active' : '');
    d.addEventListener('click', () => goTo(i, true));
    dotsWrap.appendChild(d);
  });
  const dots = Array.from(dotsWrap.children);

  function setActive(i) {
    slides.forEach((s,k)=>s.classList.toggle('active',k===i));
    dots.forEach((d,k)=>d.classList.toggle('active',k===i));
  }
  function next(){ index=(index+1)%slides.length; setActive(index); }
  function prev(){ index=(index-1+slides.length)%slides.length; setActive(index); }
  function goTo(i,reset){ index=(i+slides.length)%slides.length; setActive(index); if(reset) restart(); }
  function start(){ stop(); timer=setInterval(next,DURATION); }
  function stop(){ if(timer) clearInterval(timer); }
  function restart(){ stop(); start(); }

  btnNext.addEventListener('click',()=>{ next(); restart(); });
  btnPrev.addEventListener('click',()=>{ prev(); restart(); });
  slideshow.addEventListener('mouseenter',stop);
  slideshow.addEventListener('mouseleave',start);
  document.addEventListener('visibilitychange',()=>{ document.hidden?stop():start(); });

  start();
})();

}

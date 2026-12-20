import { project56 } from "./site.js";

/* Каждый элемент появляется один раз. Вёрстка остаётся видимой без JavaScript. */
(() => {
  'use strict';
  const {motion, all} = project56;
  if (motion.matches || !('IntersectionObserver' in window) || !Element.prototype.animate) return;

  const active = new Set();
  const ease = 'cubic-bezier(.22,.74,.15,1)';
  function rise(element, distance, opacity, duration, delay=0) {
    const animation=element.animate([
      {opacity, transform:'translateY('+distance+'px)'},
      {opacity:1, transform:'translateY(0)'}
    ], {duration,delay,easing:ease,fill:'backwards'});
    active.add(animation);
    animation.onfinish=animation.oncancel=()=>active.delete(animation);
  }

  function appear(el) {
    if (el.matches('.lead')) {
      // На узком экране строки переносятся свободно и образуют один абзац.
      if (!el.lastElementChild || getComputedStyle(el.lastElementChild).display==='inline') rise(el,7,.38,650);
      else all('span',el).forEach((line,i)=>rise(line,7,.32,630,i*72));
    } else if (el.matches('figcaption')) {
      rise(el,5,.25,540);
    } else {
      rise(el,15,.36,900);
    }
  }

  const observer=new IntersectionObserver(entries=>{
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      // При быстром переходе к разделу уже видимый контент остаётся на месте.
      if (!motion.matches && entry.boundingClientRect.top >= innerHeight) appear(entry.target);
    }
  },{rootMargin:'0px 0px 90px'});
  all('.chronicle h2, .chronicle .lead, .chronicle figcaption, #calltitle')
    .forEach(el=>observer.observe(el));

  motion.addEventListener('change',()=>{
    if (!motion.matches) return;
    observer.disconnect();
    for(const animation of active) animation.cancel();
  });
})();

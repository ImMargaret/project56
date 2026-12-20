import { contact56 } from "./assets/js/contact.js";

/* Проект 56 · Общий код обеих страниц. Обычные скрипты работают и через file://. */
export const project56 = (() => {
  'use strict';
  document.addEventListener('keydown',e=>{
    if(e.key==='Tab'||e.key.startsWith('Arrow'))document.documentElement.setAttribute('data-keys','');
  },true);
  document.addEventListener('pointerdown',()=>document.documentElement.removeAttribute('data-keys'),true);
  const one = (selector, root=document) => root.querySelector(selector);
  const all = (selector, root=document) => Array.from(root.querySelectorAll(selector));
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 760px)');
  const resource=(dir,id)=>'./media/'+dir+'/'+String(id).padStart(2,'0')+'.webp';
  const thumb=id=>resource('orbit',id);
  const photo=id=>resource('full',id);
  const head=one('#head');
  const home=document.body.dataset.page==='home';
  const pages={history:'./history.html', gallery:'./gallery.html', location:'./location.html', events:'./afisha.html', booking:'./booking.html'};
  const panels=['location','events'];
  function pathFor(key) {
    if(pages[key]) return pages[key];
    if(key==='booking'||key==='form') return '#contact';
    return (home?'':'./index.html')+'#'+key;
  }
  all('a[data-section], a[data-book], a[data-key]').forEach(a=>{
    const key=a.dataset.key || a.dataset.section || 'booking';
    if(a.dataset.key && !pages[key])return;
    a.setAttribute('href',pathFor(key));
    if(a.dataset.key){
      ['role','aria-pressed','tabindex'].forEach(attr=>a.removeAttribute(attr));
    }
  });
  const primary=e=>e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey;
  function clearHash(){
    try { history.replaceState(null,'',location.href.split('#')[0]) } catch (_) {}
  }

  let previousY=window.scrollY;
  const hero=one('.hero');
  window.addEventListener('scroll',()=>{
    const sy=Math.max(0,window.scrollY);
    const threshold=(hero?hero.offsetHeight:innerHeight)*.55;
    if(Math.abs(sy-previousY)>3||sy<90){
      head.classList.toggle('hidden',sy>threshold && sy>previousY);
      previousY=sy;
    }
  },{passive:true});
  all('a[href="#top"]').forEach(a=>a.addEventListener('click',e=>{
    if(!primary(e))return;
    e.preventDefault();
    head.classList.remove('hidden');
    window.scrollTo({top:0,behavior:motion.matches?'instant':'smooth'});
    one('.head-links a').focus({preventScroll:true});
    if(location.hash)clearHash();
  }));

  const {toForm}=contact56;

  all('a[data-book]').forEach(a=>a.addEventListener('click',e=>{
    if(!primary(e) || a.getAttribute('href')!=='#contact')return;
    e.preventDefault();
    if(location.hash!=='#contact'){
      try {history.pushState(null,'','#contact')} catch (_) {location.hash='contact'}
    }
    toForm(false);
  }));

  all('dialog').forEach(d=>{
    one('.close',d).addEventListener('click',()=>d.close());
    d.addEventListener('click',e=>{if(e.target===d)d.close()});

    d.addEventListener('keydown',e=>{
      if(e.key==='Escape'){e.preventDefault();d.close()}
    });
  });
  return {one,all,motion,narrow,thumb,photo,toForm,panels,pages,primary,clearHash};
})();

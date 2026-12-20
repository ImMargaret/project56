/* Проект 56 · Общий код обеих страниц. Используется на Главной и в Истории. */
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
  // Укажите новый HTML-файл в pages, когда раздел получит свою страницу.
  // До этого кнопки в фотоменю только выбирают композицию.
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

  // Учебный сценарий: только локальная проверка. Никаких запросов к серверу.
  const form=one('#request'),mail=one('#email'),tel=one('#phone'),agree=one('#consent'),notice=one('#notice');
  function toForm(hasAddress){
    const target=hasAddress?tel:mail;
    target.focus({preventScroll:true});
    const area=one('#contact'),bounds=form.getBoundingClientRect();
    const pos=window.scrollY+Math.max(area.getBoundingClientRect().top-head.offsetHeight-12,bounds.bottom-innerHeight+110);
    window.scrollTo({top:pos,behavior:motion.matches?'instant':'smooth'});
  }
  function clean(){
    notice.textContent='';notice.classList.remove('ok');
    [mail,tel,agree].forEach(field=>field.removeAttribute('aria-invalid'));
  }
  function error(field,msg){
    field.setAttribute('aria-invalid','true');notice.textContent=msg;field.focus();
  }
  form.addEventListener('input',clean);
  form.addEventListener('submit',e=>{
    e.preventDefault();clean();mail.value=mail.value.trim();
    if(!mail.validity.valid||!/^.+@[^@\s]+\.[^@\s]+$/.test(mail.value))
      return error(mail,'Укажите почту в формате name@example.ru.');
    const phone=tel.value.trim(),digits=phone.replace(/\D/g,'');
    if(!/^\+?[\d\s()–-]+$/.test(phone)||digits.length<10||digits.length>15||(/^\+7/.test(phone)&&digits.length!==11))
      return error(tel,'Проверьте номер телефона. Например, +7 999 123-45-67.');
    if(!agree.checked)return error(agree,'Подтвердите согласие на обработку данных.');
    notice.classList.add('ok');
    notice.textContent='Демоверсия. Данные не отправлены и не сохранены.';
    notice.scrollIntoView({block:'nearest',behavior:motion.matches?'instant':'smooth'});
  });
  one('#quick').addEventListener('submit',e=>{
    e.preventDefault();clean();mail.value=one('#quickmail').value.trim();toForm(true);
  });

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

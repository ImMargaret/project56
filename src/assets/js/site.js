(() => {
  'use strict';
  document.addEventListener('keydown',e=>{
    if(e.key==='Tab'||e.key.startsWith('Arrow'))document.documentElement.setAttribute('data-keys','');
  },true);
  document.addEventListener('pointerdown',()=>document.documentElement.removeAttribute('data-keys'),true);
  const head=document.getElementById('head');
  const one = (selector, root=document) => root.querySelector(selector);
  const all = (selector, root=document) => Array.from(root.querySelectorAll(selector));
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const photo=id=>'media/full/'+String(id).padStart(2,'0')+'.webp';
  const labels={5:'Библиотека',31:'Окно в кирпичной нише',3:'Гости у сцены'};
  const details=one('#details');
  const info={
    history:{title:'Дом купца Башкирова',image:5,copy:'Дом на Большой Печёрской принадлежал нижегородскому купцу Матвею Емельяновичу Башкирову. Прежде это был доходный дом.\n\nСегодня в его залах проходят спектакли, выставки и камерные встречи. О прошлом дома напоминают открытая кирпичная кладка, своды и высокие окна.',action:'Рассмотреть интерьеры',href:'gallery.html'},
    location:{title:'Как добраться',image:31,copy:'Нижний Новгород,\nул. Большая Печёрская, 56.\n\nДом купца Башкирова расположен у Сенной площади.',action:'Открыть на карте',href:'https://yandex.ru/maps/47/nizhny-novgorod/?pt=44.035613,56.322609,pm2rdm&z=17&l=map'},
    events:{title:'Афиша',image:3,copy:'Камерные спектакли, встречи, мастер-классы и ярмарки в доме на Большой Печёрской.\n\nДаты ближайших событий и регистрация — на странице «Проекта 56» в Timepad.',action:'Афиша на Timepad',href:'https://dom-56-event.timepad.ru/'}
  };
  function showInfo(key){
    const data=info[key];if(!data)return;
    const a=one('#info-link');
    one('#more-events').hidden=key!=='events';
    one('#info-head').textContent=data.title;one('#info-copy').textContent=data.copy;
    one('#info-photo').src=photo(data.image);one('#info-photo').alt=labels[data.image];
    a.href=data.href;a.textContent=data.action;a.target=data.href.startsWith('https:')?'_blank':'_self';
    a.rel='noopener noreferrer';
    details.showModal();
  }
  all('dialog:not(#viewer):not(#directions):not(#reservation)').forEach(d=>{
    one('.close',d).addEventListener('click',()=>d.close());
    d.addEventListener('click',e=>{if(e.target===d)d.close()});

  });
  function enter(key){
    if(key==='booking'||key==='form')toForm(false);
    else showInfo(key);
  }
  all('[data-section]').forEach(a=>a.addEventListener('click',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();enter(a.dataset.section)}));
  all('[data-book]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();toForm(false)}));
  // Общее поведение шапки. На обратный жест реагируем с первых пикселей.
  const topSection=one('.hero, .stage');
  let lastY=window.scrollY;
  let headerLimit=0;
  function sizeHeader(){
    headerLimit=(topSection?.offsetHeight || innerHeight)*.55;
  }
  sizeHeader();
  window.addEventListener('resize',sizeHeader,{passive:true});
  window.addEventListener('scroll',()=>{
    const y=Math.max(0,window.scrollY);
    if(Math.abs(y-lastY)>3 || y<90){
      head.classList.toggle('hidden',y>headerLimit && y>lastY);
      lastY=y;
    }
  },{passive:true});

  // Один плавный возврат на обеих страницах. Жест сразу передаёт управление посетителю.
  const root=document.documentElement;
  let returning=0;
  function cancelReturn(){
    if(!returning)return;
    cancelAnimationFrame(returning);
    returning=0;
    delete root.dataset.topReturn;
  }
  for(const type of ['pointerdown','touchstart','wheel','keydown'])
    window.addEventListener(type,cancelReturn,{capture:true,passive:true});
  all('a[href="#top"]').forEach(a=>a.addEventListener('click',e=>{
    e.preventDefault();
    cancelReturn();
    head.classList.remove('hidden');
    const from=scrollY;
    const finish=()=>{
      cancelReturn();
      window.scrollTo({top:0,behavior:'instant'});
      window.dispatchEvent(new Event('galleryarrived'));
      const top=one('#top');
      top.setAttribute('tabindex','-1');
      top.focus({preventScroll:true});
      top.addEventListener('blur',()=>top.removeAttribute('tabindex'),{once:true});
      if(location.hash)try{history.replaceState(null,'',location.href.split('#')[0])}catch(_){}
    };
    if(motion.matches || from<2){finish();return}
    root.dataset.topReturn='';
    window.dispatchEvent(new Event('galleryreturn'));
    const started=performance.now();
    const duration=Math.min(1550,850+Math.sqrt(from)*6);
    function rise(t){
      const p=Math.min(1,Math.max(0,(t-started)/duration));
      if(p===1){finish();return}
      const pos=(1-p)**3*(1+3*p);
      window.scrollTo({top:from*pos,behavior:'instant'});
      returning=requestAnimationFrame(rise);
    }
    returning=requestAnimationFrame(rise);
  }));

  // Учебный сценарий: только локальная проверка. Никаких запросов к серверу.
  const form=one('#request'),mail=one('#email'),tel=one('#phone'),agree=one('#consent'),notice=one('#notice');
  if (!form) return;
  function toForm(hasAddress){
    const target=hasAddress?tel:mail;
    const sheet=one('#request-sheet');
    if(sheet){
      if(!sheet.open)sheet.showModal();
      target.focus({preventScroll:true});
      return;
    }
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
    notice.textContent='Заявка заполнена. Это демоверсия, данные никуда не отправлены.';
    notice.scrollIntoView({block:'nearest',behavior:motion.matches?'instant':'smooth'});
  });
  one('#quick').addEventListener('submit',e=>{
    e.preventDefault();clean();mail.value=one('#quickmail').value.trim();toForm(true);
  });
})();

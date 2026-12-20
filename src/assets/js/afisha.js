import "./site.js";

/* Проект 56. Карточки архива по убыванию даты. Фото из галереи — иллюстрации. */
(() => {
  'use strict';
  const events = [
    {id:'acts',name:'Evening Acts',date:'2026-12-12',kind:'Перформанс',image:'29',
     alt:'Танцующие гости в свете прожекторов',
     copy:'Вечер вольных высказываний танцевального сообщества «В ÓБА!». Каждый участник сам выбирал форму выступления — от короткого пластического этюда до эксперимента с движением.',
     link:'https://culturenn.ru/events/4772-evening-acts-vecher-volnykh-vyskazyvaniy/',label:'О вечере'},
    {id:'danko',name:'Non Con Form',date:'2026-11-11',hour:'18:30',kind:'Концерт',age:'6+',image:'35',
     alt:'Зрители перед сценой в кирпичном зале',
     copy:'Барокко и авангард в аранжировках ДАНКО-квартета. Музыканты менялись местами прямо во время выступления, а пьесы звучали одна за другой, без пауз на аплодисменты.',
     link:'https://nnovgorod.qtickets.events/260016-solnyy-kontsert-danko-kvarteta-non-con-form',label:'Программа'},
    {id:'sad',name:'Сад Химер',date:'2026-10-31',hour:'18:30–19:45',kind:'Спектакль',age:'16+',image:'02',grid:'14',
     alt:'Гостья в золотистой маске у красной портьеры',
     copy:'Готический спектакль Анастасии Голубевой о хищном Цветке Познания. Под звуки григорианских хоралов автор читала свои стихи, вдохновлённые французскими символистами.',
     link:'https://kaverafisha.ru/nizhny-novgorod/events/sad-himer-321265',label:'О спектакле'},
    {id:'autumn',name:'Осеннее вдохновение',date:'2026-10-18',hour:'12:00–16:00',kind:'Фестиваль',image:'34',
     alt:'Участница маркета у стола с плетёными корзинами',
     copy:'Живая музыка и маркет нижегородских брендов. На втором этаже гости делали украшения и собирали букеты. Сборы фестиваля предназначались для фонда «НОНЦ».',
     link:'https://morepost.ru/nizhny-novgorod/event/osennee-vdokhnovenie-41432',label:'Программа'},
    {id:'possible',name:'?ВОЗМОЖНО!',date:'2026-07-16',hour:'18:30',kind:'Перформанс',image:'50',
     alt:'Открытая площадка для танца под драпировками',
     copy:'Танцевальный эксперимент Полины Зыряновой. Движение сменялось полной неподвижностью, а голос становился частью хореографии.'},
    {id:'day',name:'Седьмой день',date:'2026-06-28',hour:'19:00',kind:'Пластический театр',image:'03',
     alt:'Зрители в зале в ожидании начала спектакля',
     copy:'В последнюю неделю июня в доме выступил театр танца. В спектакле «Седьмой день» историю рассказывают через движение, жест и паузы.'},
    {id:'daughters',name:'Дочери',date:'2026-04-30',kind:'Спектакль',image:'22',
     alt:'Две девушки обнимаются в зале',
     copy:'В последний день апреля в доме купца Башкирова показали «Дочерей». На сцене — три девушки в белых платьях, у одной в руках микрофон.'},
    {id:'vivaldi',name:'Вечный свет божественности',date:'2026-04-08',hour:'19:00',kind:'Концерт',age:'16+',image:'vivaldi',
     alt:'Гости на вечере в кирпичном зале с библиотекой',
     copy:'Ксения Кулькова и струнный ансамбль исполнили три духовных произведения Антонио Вивальди — Stabat Mater, Nisi Dominus и Filiae maestae Jerusalem.',
     link:'https://www.kommersant.ru/doc/8570411',label:'Программа'},
    {id:'nomerz',name:'Время собирать камни',date:'2025-08-17',range:'17–30 августа 2025',short:'17–30.08.2025',kind:'Выставка',image:'51',
     alt:'Работы на кирпичной стене с белой драпировкой',
     copy:'Персональная выставка нижегородского уличного художника Никиты Номерза. В центре экспозиции — одноимённая инсталляция. К выставке вышла книга «Части целого», собравшая работы за одиннадцать лет.',
     link:'https://pravda-nn.ru/interview/hudozhnik-nikita-nomerz-rasskazal-o-svoej-vystavke-vremya-sobirat-kamni/',label:'Интервью'}
  ];
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const art = id => 'assets/art/playbill/'+id+'.svg';
  const photo = (num, size='full') => 'media/'+(num==='vivaldi'?'full':size)+'/'+num+'.webp';
  const padded = num => String(num).padStart(2,'0');
  const short = e => e.short || e.date.split('-').reverse().join('.');
  const time = e => (e.range || new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(e.date)).replace(/\s*г\.$/,''))
                      + (e.hour ? ' · '+e.hour : '');
  const arrow = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 20 20 4M4 4h16v16"/></svg>';
  const labels = e => '<span>'+e.kind+'</span>'+(e.age?'<span>'+e.age+'</span>':'');
  const url = (link,title) => '<a class="under" href="'+link+'" rel="noopener noreferrer" target="_blank">'+title+arrow+'</a>';
  const program = $('#program');
  const viewer = $('#viewer');
  const sheet = $('.event-sheet');
  const strip = viewer.querySelector('.thumbs');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const ease = 'cubic-bezier(.22,.74,.15,1)';
  function rise(el,amount=14,duration=630){
    if (!motion.matches && el.animate) el.animate([{opacity:.18,transform:'translateY('+amount+'px)'},{opacity:1,transform:'none'}],{duration,easing:ease});
  }
  function card(e){
    const n=e.grid||e.image;
    return '<a class="entry" href="#'+e.id+'" data-open="'+e.id+'" aria-label="'+e.name+', '+time(e)+', '+e.kind+'">'+
      '<span class="picture"><img src="'+photo(n)+'" loading="lazy" decoding="async" alt="'+e.alt+'"></span>'+
      '<span class="event-caption"><span class="card-name">'+e.name+'</span>'+
      '<span class="tags"><time datetime="'+e.date+'">'+short(e)+'</time><span>'+e.kind+'</span></span></span></a>';
  }
  program.innerHTML=events.map(card).join('');
  let shown=-1, opener=null, fromPage=false;
  const buttons=all('.switch button');
  for(const b of buttons) b.addEventListener('click',()=>{
    if(program.dataset.layout===b.dataset.layout)return;
    for(const tb of buttons)tb.setAttribute('aria-pressed',String(tb===b));
    const pos=$('.arc-header').getBoundingClientRect().top;
    program.dataset.layout=b.dataset.layout;
    const dy=$('.arc-header').getBoundingClientRect().top-pos;
    if(dy)scrollBy({top:dy,behavior:'instant'});
    rise(program,10,480);
  });
  const targets=all('.arc-header, .entry .event-caption');
  if('IntersectionObserver' in window && !motion.matches){
    const observer=new IntersectionObserver(rows=>{
      for(const row of rows) if(row.isIntersecting){
        observer.unobserve(row.target);
        if(row.boundingClientRect.top>=innerHeight && program.dataset.layout==='grid') rise(row.target,6,480);
      }
    },{rootMargin:'0px 0px 90px'});
    targets.forEach(el=>observer.observe(el));
  }
  $('#view-amount').textContent=padded(events.length);
  const jump=step=>show((shown+step+events.length)%events.length,step);
  const thumbs=events.map((e,i)=>{
    const b=document.createElement('button');
    b.dataset.event=e.id;
    b.type='button'; b.setAttribute('aria-label',e.name);
    b.innerHTML='<img alt="" src="'+photo(e.image,'small')+'">';
    b.addEventListener('click',()=>{if(shown!==i)show(i,i>shown?1:-1)});
    strip.append(b);
    return b;
  });
  function setUrl(hash,push){
    try{
      history[push?'pushState':'replaceState'](push?{event56:true}:history.state,'',location.pathname+location.search+hash);
      return true;
    } catch {return false}
  }
  function show(i,dir=0){
    const e=events[i];if(!e)return;
    const wasOpen=viewer.open;
    shown=i;
    const layout=$('.main-image');
    const img=new Image();
    img.alt=e.alt;img.src=photo(e.image);
    layout.replaceChildren(img);
    $('#view-number').textContent=padded(i+1);
    $('#detail-tags').innerHTML=labels(e);
    $('#event-heading').innerHTML='<img class="event-art" alt="'+e.name+'" src="'+art(e.id)+'">';
    $('#when').dateTime=e.date;$('#when').textContent=time(e);
    $('#description').textContent=e.copy;
    $('#outgoing').innerHTML=(e.link?url(e.link,e.label):url('https://t.me/proekt56nn','Telegram'))+url('https://vk.ru/56proekt','ВКонтакте');
    thumbs.forEach((b,j)=>b.setAttribute('aria-current',String(i===j)));
    if (!wasOpen) viewer.showModal();
    else if(location.hash!=='#'+e.id) setUrl('#'+e.id,false);
    viewer.scrollTop=sheet.scrollTop=$('.event-copy').scrollTop=0;
    $('#view-spoken').textContent=e.name+', '+time(e)+', событие '+(i+1)+' из '+events.length;
    rise(sheet,dir*12,390);
    if(!wasOpen&&!motion.matches && viewer.animate)viewer.animate([{opacity:.1},{opacity:1}],{duration:280,easing:ease});
    if(!motion.matches && img.animate)img.animate([{transform:'scale(1.035)'},{transform:'scale(1)'}],{duration:690,easing:ease});
  }
  function hide(){
    if(!viewer.open)return;
    viewer.close();
    if(opener?.isConnected)opener.focus({preventScroll:true});
    opener=null;fromPage=false;shown=-1;
  }
  function dismiss(){
    const backed=fromPage&&history.state?.event56;
    hide();
    if(backed) history.back();
    else setUrl('',false);
  }
  function readHash(){
    const index=events.findIndex(e=>'#'+e.id===location.hash);
    if(index>=0){
      if(!viewer.open)fromPage=!!history.state?.event56;
      if(index!==shown)show(index);
    }else hide();
  }
  for(const link of all('[data-open]'))link.addEventListener('click',ev=>{
    if(ev.metaKey||ev.ctrlKey||ev.altKey||ev.shiftKey||ev.button!==0)return;
    ev.preventDefault();opener=link;
    fromPage=setUrl(link.hash,true);
    show(events.findIndex(e=>e.id===link.dataset.open));
  });
  for(const b of all('#viewer [data-step]'))b.addEventListener('click',()=>jump(+b.dataset.step));
  $('#dismiss').addEventListener('click',dismiss);
  viewer.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
  viewer.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
    const delta=({ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1})[e.key];
    if(delta){e.preventDefault();jump(delta)}
  });
  let origin=null;
  sheet.addEventListener('touchstart',ev=>{origin=ev.touches.length===1?ev.touches[0]:null},{passive:true});
  sheet.addEventListener('touchcancel',()=>origin=null);
  sheet.addEventListener('touchend',ev=>{
    if(!origin)return;
    const dx=ev.changedTouches[0].clientX-origin.clientX, dy=ev.changedTouches[0].clientY-origin.clientY;
    origin=null;
    if(Math.abs(dx)>50 && Math.abs(dx)>1.65*Math.abs(dy))jump(dx<0?1:-1);
  },{passive:true});
  window.addEventListener('popstate',readHash);
  window.addEventListener('hashchange',readHash);
  readHash();
})();

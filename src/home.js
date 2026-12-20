import { project56 } from "./site.js";

/* Только главная страница. */
(function start56() {
  'use strict';
  const {one,all,motion,narrow,thumb,photo,toForm,panels,pages,primary,clearHash}=project56;
  if(['#history','#gallery','#events','#location','#booking'].includes(location.hash)){
    location.replace(pages[location.hash.slice(1)]);
    return;
  }
  function nearby(node,load,margin=520){
    if(!('IntersectionObserver' in window)){load();return}
    const io=new IntersectionObserver(items=>{
      if(items.some(item=>item.isIntersecting)){io.disconnect();load()}
    },{rootMargin:margin+'px 0px'});
    io.observe(node);
  }
  function loadBelowFold(){
    // На телефоне при первом показе нужны только миниатюры вращающихся снимков.
    const lead=narrow.matches ? 110 : 520;
    all('img[data-photo]').forEach(img=>nearby(img,()=>{
      const id=Number(img.dataset.photo);
      img.decoding='async';
      img.src=img.closest('.notes')?thumb(id):photo(id);
    },lead));
    nearby(previews,()=>{if(!activeKey)preview(rows[0])},720);
  }

  // У каждого кадра свой темп. Загружаем следующий снимок, только когда блок виден.
  const sequences={
    halls:[
      [61,'Зал с двумя кольцевыми светильниками и книжной стеной'],
      [10,'Столы под балками вдоль кирпичных арок'],
      [23,'Солнечный свет на деревянном полу просторного зала'],
      [50,'Танцевальный зал под светлыми драпировками'],
      [59,'Камерный зал с проектором и красным ковром'],
      [18,'Ряды стульев у залитой светом стены']
    ],
    bar:[
      [53,'Игристое разливают по бокалам среди цветов','50% 44%'],
      [40,'Блюда и бокалы на фуршетном столе у книжных полок','50% 55%'],
      [24,'Кирпичные колонны и высокие стулья у барной стойки'],
      [32,'Красные десерты с маленькими белыми цветами'],
      [30,'Гости беседуют у стойки бара'],
      [56,'Фрукты, закуски и цветы на фуршетном столе','50% 60%']
    ]
  };
  function setupReel(frame) {
    const first=one('img',frame);
    const action=frame.getAttribute('aria-label');
    const describe=image=>frame.setAttribute('aria-label',image.alt+'. '+action);
    const slides=[[first.getAttribute('src'),first.alt,getComputedStyle(first).objectPosition],...sequences[frame.dataset.reel]];
    const delay=frame.dataset.reel==='halls'?1450:1300;
    first.style.objectPosition=slides[0][2];
    first.classList.add('current');
    describe(first);
    let index=0, visible=false, over=false, keyboard=false, touched=false;
    let timer, next=null, pending=false;
    function preload(){
      if(next)return;
      const [src,alt,pos]=slides[(index+1)%slides.length];
      next=new Image();
      next.alt=alt;
      next.decoding='async';
      next.style.objectPosition=pos||'50% 50%';
      next.src=typeof src==='number' ? (narrow.matches?'./media/medium/'+src+'.webp':photo(src)) : src;
    }
    function paused(){
      return !visible||document.hidden||motion.matches||over||keyboard||touched;
    }
    function schedule(){
      clearTimeout(timer);
      if(paused()||pending)return;
      preload();
      timer=setTimeout(()=>advance(true),delay);
    }
    async function advance(automatic=false){
      if(pending)return;
      clearTimeout(timer);
      pending=true;
      preload();
      const incoming=next;
      try {
        await incoming.decode();
        if(automatic&&paused()){
          pending=false;
          return;
        }
        const former=frame.querySelector('.current');
        former.setAttribute('aria-hidden','true');
        former.classList.remove('current');
        frame.append(incoming);
        incoming.getBoundingClientRect();
        incoming.classList.add('current');
        describe(incoming);
        setTimeout(()=>former.remove(),motion.matches?0:360);
      } catch (_) { /* Если следующий кадр недоступен, оставляем текущий. */ }
      index=(index+1)%slides.length;
      next=null;
      pending=false;
      schedule();
    }
    frame.addEventListener('pointerenter',event=>{
      if(event.pointerType==='touch')return;
      over=true;
      schedule();
    });
    frame.addEventListener('pointerleave',event=>{
      if(event.pointerType==='touch')return;
      over=false;
      schedule();
    });
    frame.addEventListener('pointerdown',event=>{touched=event.pointerType==='touch';keyboard=false;schedule()});
    frame.addEventListener('pointercancel',()=>{touched=false;over=false;schedule()});
    frame.addEventListener('focus',()=>{keyboard=frame.matches(':focus-visible');schedule()});
    frame.addEventListener('blur',()=>{keyboard=false;touched=false;schedule()});
    frame.addEventListener('click',()=>advance());
    document.addEventListener('pointerdown',event=>{
      if(touched&&!frame.contains(event.target)){touched=false;schedule()}
    });
    document.addEventListener('visibilitychange',schedule);
    motion.addEventListener('change',schedule);
    const watcher=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      if(!visible)touched=false;
      schedule();
    },{threshold:.05});
    watcher.observe(frame);
  }
  all('[data-reel]').forEach(setupReel);


  // Первый экран. Траектории рассчитываются под размер окна. У карточек нет нижней маски.
  const orbit=one('#orbit'), hero=one('.hero'), pause=one('#pause');
  const planes=[[9,30,46,15,2,40,5,54,6,24,29,39,22],[26,27,45,34,28,12,43,37,10,51,25,38,4,36,55,17,13,47]];
  const variations=[1.06,.77,.91,1.22,.84,1.05,.72,1.14,.91,.71,1.21,.93,.8,1.13,.77,1.09,.86,1.18];
  const format=[1.07,1.4,1.21,1.23,1,0.99,1.38,0.83,1.23,1.31,0.91,1.33,1.2,0.9,1.28,1.11,0.99,1.28,1.04,0.89,1.17,1.11,1.22,1.02,1.06,1.1,1.27,1.32,1.2,0.85,0.82,1.22,1,1,1.23,1,0.99,1.28,1.07,1.4,0.83,1,1,1.02,1,1.04,1.23,1.11,1,1,1,1.22,1,1,1.33,0.89,1,1];
  const fragments=[];
  const twoPi=Math.PI*2;
  for(let ring=0;ring<2;ring++){
    planes[ring].forEach((id,index)=>{
      const el=document.createElement('div'), im=new Image();
      el.className='fragment'; im.alt=''; im.draggable=false; im.decoding='async';
      el.appendChild(im);orbit.appendChild(el);
      fragments.push({el,id,ring,index});
    });
  }
  let w=0,h=0,compact=false,cx,cy,phase=0,turn=0,velocity=0;
  let playing=!motion.matches, dragging=false, visible=true, last=0, frame=0;
  let scroll=window.scrollY,progress=0,pan=0,held,prev,velAt=0;
  // Запас вокруг логотипа и подписи рассчитываем после загрузки шрифта и при ресайзе.
  const signature=one('.brand .signature'),claim=one('.claim');
  let keep;
  function geometry(){
    w=hero.clientWidth;h=hero.clientHeight;
    compact=narrow.matches;
    const portrait=h/w>1;
    cx=.5*w;cy=(compact ? .49 : .475)*h;
    const bounds=hero.getBoundingClientRect();
    const mark=signature.getBoundingClientRect(),line=claim.getBoundingClientRect();
    const air=Math.max(9,Math.min(w,h)*.022);
    keep={
      left:cx+bounds.left-Math.min(mark.left,line.left)+air,
      right:Math.max(mark.right,line.right)-bounds.left-cx+air,
      up:cy+bounds.top-Math.min(mark.top,line.top)+air,
      down:Math.max(mark.bottom,line.bottom)-bounds.top-cy+air
    };
    const count=compact ? [9,13] : portrait ? [11,16] : [13,18];
    const base=compact ? Math.min(w*.16,h*.112) : Math.min(.081*w,h*.134);
    fragments.forEach(f=>{
      const {ring:r,index:i,id,el}=f;
      f.on=i<count[r];
      el.classList.toggle('active',f.on);
      if(!f.on)return;
      if(!el.firstChild.hasAttribute('src'))el.firstChild.src=thumb(id);
      f.angle=(i+(r?.42:.13))*twoPi/count[r]+(r?-.18:.32);
      f.rx=w*(compact?(r?.693:.436):portrait?(r?.61:.369):(r?.511:.324));
      f.ry=h*(compact?(r ? .463 : .29):(r?.533:.331));
      f.w=base*(r?1.1:.88)*variations[(i+5*r)%variations.length];
      f.h=f.w*format[id];
      f.drift=(i*17+2*r)%7-3;
      el.style.width=f.w.toFixed(2)+'px'; el.style.height=f.h.toFixed(2)+'px';
    });
    progress=Math.max(0,Math.min(1,scroll/h));
    paint();
  }
  function paint(){
    const t=phase;
    for(const f of fragments){
      if(!f.on)continue;
      const r=f.ring;
      const a=f.angle+turn-t*(r?.034:.046)-pan*.145;
      const x=Math.cos(a),y=Math.sin(a);
      const depth=r?1:.86;
      const stretch=1+f.drift*.009+Math.sin(2*a+.72*r)*.016;
      const dx=x*f.rx*stretch*(1+pan*.035);
      const dy=y*f.ry*stretch-pan*h*(.012+depth*.04)+Math.cos(a*3+f.drift)*h*.009;
      const size=(1+.044*Math.cos(a*2+f.drift))*(1-.09*pan);
      // Скруглённая траектория огибает надпись. Сами снимки остаются прямыми.
      const u=dx/((dx<0?keep.left:keep.right)+f.w*size*.5);
      const v=dy/((dy<0?keep.up:keep.down)+f.h*size*.5);
      const k=(2/(u**8+v**8))**.125-1;
      const expand=1+.5*(k+Math.sqrt(k*k+.001));
      const posX=cx+dx*expand-f.w/2,posY=cy+dy*expand-f.h/2;
      f.el.style.transform='translate3d('+posX.toFixed(2)+'px,'+posY.toFixed(2)+'px,0) scale('+size.toFixed(4)+')';
    }
  }
  function loop(now){
    frame=0;
    if(document.hidden||!visible||document.querySelector('dialog[open]')){last=0;return;}
    const dt=last?Math.min((now-last)/1000,.065):0;
    last=now;
    if(!dragging&&playing) {
      phase+=dt;
      turn+=velocity*dt; velocity*=Math.exp(-4.3*dt);
      pan+=(progress-pan)*(1-Math.exp(-7*dt));
    }
    paint();
    if(playing&&!dragging)frame=requestAnimationFrame(loop);
    else last=0;
  }
  function wake(){
    if(!frame&&visible&&playing&&!document.hidden)frame=requestAnimationFrame(loop);
  }
  function switchMotion(active){
    playing=active;velocity=0;last=0;
    const label=active?'Остановить вращение':'Продолжить вращение';
    pause.setAttribute('aria-pressed',String(!active));
    pause.setAttribute('aria-label',label);pause.title=label;wake();
  }
  function pointerAngle(e){
    const box=hero.getBoundingClientRect();
    return Math.atan2((e.clientY-box.top-cy)/h,(e.clientX-box.left-cx)/w);
  }
  orbit.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0)return;
    held=e.pointerId;dragging=true;velocity=0;prev=pointerAngle(e);
    velAt=e.timeStamp;orbit.setPointerCapture(held);orbit.classList.add('dragging');
  });
  orbit.addEventListener('pointermove',e=>{
    if(!dragging||e.pointerId!==held)return;
    const angle=pointerAngle(e),delta=Math.atan2(Math.sin(angle-prev),Math.cos(angle-prev));
    const step=Math.max(-.14,Math.min(.14,delta));
    turn+=step;prev=angle;
    velocity=.5*velocity+.5*Math.min(2.2,Math.max(-2.2,1000*step/Math.max(9,e.timeStamp-velAt)));
    velAt=e.timeStamp;paint();
  });
  function release(e){
    if(!dragging||e.pointerId!==held)return;
    if(e.timeStamp-velAt>90||e.type==='pointercancel')velocity=0;
    dragging=false;orbit.classList.remove('dragging');last=0;wake();
  }
  ['pointerup','pointercancel','lostpointercapture'].forEach(evt=>orbit.addEventListener(evt,release));
  pause.addEventListener('click',()=>switchMotion(!playing));
  document.addEventListener('visibilitychange',()=>{last=0;wake()});
  new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;last=0;wake();
  },{rootMargin:'22% 0px'}).observe(hero);

  window.addEventListener('scroll',()=>{
    scroll=Math.max(0,window.scrollY);
    progress=Math.max(0,Math.min(1,scroll/h));
  },{passive:true});
  window.addEventListener('resize',()=>{geometry()},{passive:true});
  motion.addEventListener('change',()=>switchMotion(!motion.matches));
  geometry(); switchMotion(playing);
  document.fonts.ready.then(geometry);

  // Для каждого раздела три кадра. Координаты и размеры заданы в процентах.
  // Последнее значение в строке задаёт смещение композиционного центра кадра.
  const layouts={
    gallery: [
      [40,  0,52,24,44,'51% 42%'],
      [9, 26, 4,48,92,'50% 50%'],
      [51, 76, 4,24,47,'45% 28%']
    ],
    booking: [
      [18,  0,11,62,54,'56% 50%'],
      [6, 64,11,36,73,'50% 44%'],
      [39, 25,67.3,37,29,'50% 57%']
    ],
    location: [
      [31,  0, 6,44,74,'55% 60%'],
      [57, 46, 6,30,31,'51% 56%'],
      [25, 46,39.3,54,55,'48% 55%']
    ],
    events: [
      [37,  0, 3,42,76,'48% 36%'],
      [46, 44,39,32,58,'56% 60%'],
      [47, 78,22,22,39,'46% 52%']
    ]
  };
  const previews=one('.triptych'), rows=all('.sections [data-key]');
  const tiles=Array.from({length:3},()=>{
    const tile=document.createElement('div'),fields=[new Image(),new Image()];
    fields.forEach(img=>{img.alt='';tile.appendChild(img)});
    previews.appendChild(tile);
    return {tile,fields,front:1};
  });
  let activeKey='';
  function preview(row) {
    const key=row.dataset.key;
    if(activeKey===key)return;
    const initial=!activeKey;
    activeKey=key;
    rows.forEach(el=>el.classList.toggle('is-preview',el===row));
    layouts[key].forEach(([id,x,y,w,h,center],i)=>{
      const part=tiles[i];
      Object.assign(part.tile.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'});
      const next=part.fields[1-part.front],prev=part.fields[part.front];
      next.style.objectPosition=center;
      next.src=photo(id);
      if(!initial)prev.classList.remove('front');
      next.classList.add('front');
      part.front=1-part.front;
    });
  }
  rows.forEach((row,i)=>{
    row.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')preview(row)});
    row.addEventListener('focus',()=>preview(row));
    row.addEventListener('click',()=>preview(row));
    row.addEventListener('keydown',e=>{
      const n=rows.length;
      const next={ArrowDown:(i+1)%n,ArrowUp:(i+n-1)%n,Home:0,End:n-1}[e.key];
      if(next!==undefined){e.preventDefault();rows[next].focus()}
    });
  });
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',loadBelowFold,{once:true});
  else loadBelowFold();

  const details=one('#details');
  const info={
    location:{title:'Как добраться',alt:'Детали дома',image:31,copy:'Нижний Новгород,\nул. Большая Печёрская, 56.\n\nДом купца Башкирова расположен у Сенной площади.',action:'Открыть на карте',href:'https://yandex.ru/maps/47/nizhny-novgorod/?pt=44.035613,56.322609,pm2rdm&z=17&l=map'},
    events:{title:'Афиша',alt:'Гости у сцены',image:3,copy:'Камерные спектакли, встречи, мастер-классы и ярмарки в доме на Большой Печёрской.\n\nДаты ближайших событий и регистрация — на странице «Проекта 56» в Timepad.',action:'Афиша на Timepad',href:'https://dom-56-event.timepad.ru/'}
  };
  function showInfo(key){
    const data=info[key];if(!data)return;
    const a=one('#info-link');
    one('#more-events').hidden=key!=='events';
    one('#info-head').textContent=data.title;one('#info-copy').textContent=data.copy;
    one('#info-photo').src=photo(data.image);one('#info-photo').alt=data.alt;
    a.href=data.href;a.textContent=data.action;a.target=data.href.startsWith('#')?'_self':'_blank';
    a.rel='noopener noreferrer';
    if(!details.open)details.showModal();
  }
  function enter(key){
    if(key==='booking'||key==='form')toForm(false);
    else showInfo(key);
  }

  // Открываем панель, сохраняя обычные ссылки и историю браузера.
  all('[data-section]').forEach(a=>a.addEventListener('click',e=>{
    const key=a.dataset.section;
    if(!primary(e)||pages[key]||!panels.includes(key))return;
    e.preventDefault();
    enter(key);
  }));
  function handleHash(){
    const key=location.hash.slice(1);
    if(key==='history'||key==='gallery'||key==='booking'){location.replace(pages[key]);return}
    if(details.open && !panels.includes(key))details.close();
    if(!panels.includes(key))return;
    if(pages[key]){location.replace(pages[key]);return}
    enter(key);
  }
  all('dialog').forEach(d=>d.addEventListener('close',()=>{
    const key=location.hash.slice(1);
    if(!one('dialog[open]') && panels.includes(key))clearHash();
    last=0;wake();
  }));
  window.addEventListener('hashchange',handleHash);
  handleHash();
})();

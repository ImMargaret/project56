import "./site.js";
import { collection56 } from "./collection.js";

/* Проект 56. Одна коллекция, две раскладки, общий номер выбранного кадра. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const stage = $('.stage'), section = $('#exhibition'), wall = $('#photos');
  const viewer = $('#viewer'), large = $('#large'), thumbs = $('.thumbs');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const phone = matchMedia('(max-width: 760px)');
  const coarse = matchMedia('(pointer: coarse)');
  const scrollTimeline = CSS.supports('animation-timeline: scroll(root)') && CSS.supports('animation-range: 0px 1px');
  const clamp = (v,a,b) => Math.min(b,Math.max(a,v));
  const wrap = (v,n) => (v % n + n) % n;
  const fmt = v => String(v).padStart(2,'0');
  const asset = (p,size) => 'media/' + size + '/' + p.id + '.webp';
  // По старой ссылке сохраняется второй вариант подписей в крупном просмотре.
  const alternative = new URLSearchParams(location.search).get('variant')==='2';
  if(alternative) $('.head-links [aria-current]').href='gallery.html?variant=2';
  const ease = 'cubic-bezier(.22,.74,.15,1)';
  const parts = ['.modes','.stage>.meter'].map($);
  const pageRefs = ['#number','#amount','#spoken'].map($);
  const modalRefs = ['#view-number','#view-amount','#view-spoken'].map($);
  const titleText=$('#view-name'), titleArt=$('.photo-lettering');
  const returning=()=>document.documentElement.hasAttribute('data-top-return');
  let field = false, index = 0, current = 0, target = 0;
  let W, H, mid, step, limit, cycle, cols, pitch, rowH, offset = 0;
  let start=0, lift=0, nativeEntry=false;
  const trackY = () => window.scrollY-start;
  let raf = 0, last = 0, snapTimer = 0, resizeFrame = 0, voiceTimer = 0, drag;
  let resting = 0;
  let moving = [];
  const items = collection56.map(([id,,title,alt,w,h,medium]) => {
    const button = document.createElement('button'), image = new Image();
    button.type = 'button';
    button.className = 'print';
    button.hidden = true;
    button.tabIndex = -1;
    button.setAttribute('aria-label','Увеличить. '+alt);
    image.width = w;
    image.height = h;
    image.decoding = 'async';
    image.draggable = false;
    image.alt = alt;
    button.append(image);
    wall.append(button);
    const p = {id,title,alt,w,h,medium,ratio:w/h,button,image,level:0};
    button.addEventListener('click',() => openPhoto(items.indexOf(p)));
    return p;
  });
  const size = () => items.length;

  // За пределами видимой области у кнопок нет src. Уже загруженный источник
  // не понижается при переходе на общий план.
  function load(p, priority, nearby=false) {
    const need = p.width * Math.min(2,window.devicePixelRatio || 1);
    let quality = nearby || need <= 346 ? 1 : p.medium && need <= p.medium*1.1 ? 2 : 3;
    if(p.level >= quality) return;
    p.level = quality;
    const source = asset(p,['','small','medium','full'][quality]);
    p.image.fetchPriority = priority;
    p.image.src = source;
  }

  function measure() {
    W = wall.clientWidth;
    H = wall.clientHeight;
    const mobile = phone.matches;
    const header = $('#head').offsetHeight;
    const controls = mobile ? $('.modes').offsetHeight : 0;
    mid = (H+header-controls)/2;
    const visible = H-header-controls;
    if(!field) {
      // Кадры соприкасаются с одной оптической осью. Расстояние между
      // центрами зависит от реальной высоты двух соседних фотографий.
      const gap = clamp(visible*.046,14,mobile ? 32 : 56);
      const maxW = W*(mobile ? .82 : .363);
      const maxH = visible*(mobile ? .56 : .526);
      const weights = [1,.92,.82,.89,1,.74,.98,.87,.77,.96];
      let y=0;
      items.forEach((p,i) => {
        const weight = weights[i%weights.length];
        p.width = Math.min(maxW*weight,maxH*p.ratio*(.65+.35*weight));
        p.height = p.width/p.ratio;
        p.center = y+p.height/2;
        y += p.height+gap;
      });
      cycle = y;
      step = coarse.matches ? clamp(visible*.35,110,254) : clamp(visible*.145,92,136);
      limit = Math.round(step*(size()-1));
    } else {
      // Нерегулярные интервалы и масштабы сохраняются при перемещении плоскости.
      cols = W<610 ? 2 : W<1020 ? 3 : W<1810 ? 4 : 5;
      pitch = W/cols;
      rowH = Math.min(pitch*.94,Math.max(pitch*.75,visible*.45));
      const topInset=header+(mobile ? 16 : $('.modes').offsetHeight+W*.018);
      const shift = [-.085,.048,-.04,.082,.016,-.073,.069,-.034,.086,-.054,.027];
      const scales = [.89,.73,.96,.65,.72,1,.62,.86,1,.7,.91,.78,.67];
      items.forEach((p,i) => {
        const row = Math.floor(i/cols);
        const number = Math.min(cols,size()-row*cols);
        const k = scales[i%scales.length];
        const x = (i%cols+.5+(cols-number)*.5+shift[i%shift.length]*.95+(row%2 ? -.015:.015))*pitch;
        p.x = x;
        p.y = topInset + (row+.5+shift[(3*i+2)%shift.length]*1.76)*rowH;
        p.width = Math.min(pitch*(mobile ? .79 : .76)*k, rowH*.735*k*p.ratio);
        p.height = p.width/p.ratio;
      });
      const lastBottom=Math.max(...items.map(p=>p.y+p.height/2));
      limit=Math.max(0,Math.ceil(lastBottom+Math.max(controls+16,rowH*.13)-H));
    }
    start = section.offsetTop;
    // При входе браузер перемещает всю сцену синхронно с прокруткой.
    // На телефоне панель остаётся у нижнего края, как и раньше.
    nativeEntry=scrollTimeline && !mobile && !field && !reduce.matches;
    stage.classList.toggle('scroll-entry',nativeEntry);
    if(nativeEntry){
      const pin=section.getBoundingClientRect().top+window.scrollY;
      const shift=Math.min(mid-items[0].height/2,pin*.8);
      stage.style.setProperty('--entry-y',-shift+'px');
      stage.style.setProperty('--entry-range',(pin-shift/.8)+'px '+pin+'px');
    }
    section.style.height = (stage.offsetHeight + limit)+'px';
    for(const p of items){
      p.button.style.width = p.width+'px';
      p.button.style.height = p.height+'px';
    }
  }

  function announce(i, modal=false, force=false) {
    const p = items[i];
    const [count,total,spoken] = modal ? modalRefs : pageRefs;
    if(!force && count.dataset.id===p.id)return;
    count.dataset.id = p.id;
    count.textContent = fmt(i+1);
    total.textContent = fmt(size());
    if(modal){
      titleText.textContent=p.title;
      const symbol=document.getElementById('label-'+p.id);
      const isVector=!alternative && symbol && symbol.dataset.label===p.title;
      titleArt.style.display=isVector?'block':'none';
      titleText.classList.toggle('sr',Boolean(isVector));
      if(isVector) {
        const {width,height}=symbol.viewBox.baseVal;
        titleArt.setAttribute('viewBox',symbol.getAttribute('viewBox'));
        const use=titleArt.firstElementChild;
        use.setAttribute('href','#'+symbol.id);
        use.setAttribute('x',symbol.viewBox.baseVal.x);
        use.setAttribute('y',symbol.viewBox.baseVal.y);
        use.setAttribute('width',width);
        use.setAttribute('height',height);
        titleArt.style.setProperty('--units',String(width/100));
      }
    }
    clearTimeout(voiceTimer);
    voiceTimer = setTimeout(() => {
      if(modal===viewer.open) spoken.textContent = (modal?p.title:p.alt)+', '+(i+1)+' из '+size();
    },160);
  }
  function filmCenter(value) {
    const i = Math.floor(value), n = size(), f = value-i;
    const center = k => items[wrap(k,n)].center + Math.floor(k/n)*cycle;
    return center(i)*(1-f)+center(i+1)*f;
  }
  // При переходе через горизонтальный край видны обе части одного кадра.
  function edge(p,x,top,visible) {
    const spill=visible && field && (x<p.width/2 || x>W-p.width/2);
    if(!spill){if(p.copy)p.copy.hidden=true;return}
    if(!p.copy){
      p.copy=p.button.cloneNode(true);
      p.copy.tabIndex=-1;
      p.copy.setAttribute('aria-hidden','true');
      p.copy.addEventListener('click',()=>openPhoto(items.indexOf(p),p.copy));
      wall.append(p.copy);
    }
    const b=p.copy;
    b.hidden=false;
    b.style.width=p.button.style.width;
    b.style.height=p.button.style.height;
    b.style.transform='translate3d('+(x-p.width/2+(x<W/2 ? W:-W))+'px,'+top+'px,0)';
    if(b.firstChild.src!==p.image.src)b.firstChild.src=p.image.src;
  }
  // Пока виден заголовок, кадр начинается сразу под ним и плавно выходит
  // на ось просмотра. На закреплённой части страницы смещение равно нулю.
  function entryLift() {
    return field || nativeEntry ? 0 : Math.max(0, Math.min(mid-items[0].height/2, -trackY()*.8));
  }
  function paint() {
    const nextLift=entryLift();
    if(lift!==nextLift){
      lift=nextLift;
      stage.style.setProperty('--lift',lift+'px');
    }
    const n = size(), pos = field ? current : filmCenter(current);
    const idx = field ? index : wrap(Math.round(current),n);
    if(!field) {
      index = idx;
      announce(idx);
    }
    // Запрашиваем центральный кадр первым, даже при открытии глубокой позиции.
    const passing=returning() || Math.abs(target-current)>1.6;
    const viewportHeight=Math.max(H,window.innerHeight);
    const tail=!field && current>n-2 && current<=n-1 && target>n-2;
    if(!field) load(items[idx], 'high', passing);
    for(let i=0; i<n; i++){
      const p = items[i];
      const x = field ? wrap(p.x+offset,W) : W/2;
      const lap = field ? 0 : Math.round((pos-p.center)/cycle);
      const y = field ? p.y-pos : mid-lift + p.center-pos + lap*cycle;
      const top = y-p.height/2;
      // Начало ленты — кадр 01. Не выводим конец серии между ним и заголовком.
      // При переходе через край стрелками сохраняем круговое движение.
      const beforeFirst=lap<0 && current>=0;
      const repeat=tail && i<3;
      const visible = !beforeFirst && top < viewportHeight+1 && top+p.height > -1 && !(repeat && current===n-1);
      if(i<3) p.button.style.opacity=repeat?String(clamp((n-1-current)*2,0,1)):'';
      const close = field ? top < H+rowH*.54 && top+p.height > -rowH*.54 :
        Math.abs(wrap(i-idx+n/2,n)-n/2) <= 2;
      if(visible || close)load(p, visible ? 'auto' : 'low', !visible || (!field && passing));
      p.button.hidden = !visible;
      if(field || p.copy)edge(p,x,top,visible);
      if(!visible){if(p.button.tabIndex!==-1)p.button.tabIndex=-1;continue}
      p.button.tabIndex = field ? 0 : i===idx ? 0 : -1;
      p.button.style.transform='translate3d('+(x-p.width/2).toFixed(2)+'px,'+top.toFixed(2)+'px,0)';
    }
  }
  function frame(t){
    raf = 0;
    const dt = last ? clamp(t-last,1,60) : 16;
    last = t;
    const delta = target-current;
    if(reduce.matches || returning() || field || Math.abs(delta)>4 || Math.abs(delta)<.001) current = target;
    else current += delta*(1-Math.exp(-dt/63));
    paint();
    if(current!==target) invalidate();
    else last=0;
  }
  function invalidate(){ if(!raf) raf=requestAnimationFrame(frame) }
  function place(y){ window.scrollTo({top:Math.round(y),behavior:'instant'}) }
  function inGallery(){ const y=trackY(); return y>=-1 && y<=limit+1 }
  function align(i,animate=true) {
    clearTimeout(snapTimer);
    if(animate && moving.length)clearMotion();
    const to=wrap(i,size());
    resting=to;
    if(field){
      target=clamp(items[to].y-H/2,0,limit);
      index=to;
    }else{
      target=to;
      if(Math.abs(target-current)>size()/2) current+=Math.sign(target-current)*size();
    }
    place(start + (field ? target : target*step));
    if(!animate || reduce.matches){ current=target; paint() }
    else invalidate();
  }
  function settle() {
    clearTimeout(snapTimer);
    if(returning() || field || !inGallery() || drag || viewer.open)return;
    snapTimer=setTimeout(() => {
      if(returning() || drag || field || !inGallery() || viewer.open)return;
      // Лёгкий шаг колеса доводит ленту до следующего кадра.
      const delta=target-resting;
      const advance=Math.abs(delta)>.215 && Math.abs(delta)<.5;
      align(advance ? resting+Math.sign(delta) : Math.round(target));
    },125);
  }
  // Обычный scroll страницы, без перехвата вертикального колеса или свайпа.
  function onScroll() {
    if(viewer.open)return;
    const y=clamp(trackY(),0,limit);
    if(lift!==entryLift())invalidate();
    const next=field ? y : (y===limit ? size()-1 : y/step);
    if(Math.abs(next-target) < (field ? .6 : .006)) return;
    if(moving.length)clearMotion();
    target=next;
    invalidate();
    settle();
  }
  window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('galleryreturn',()=>{
    clearTimeout(snapTimer);
    clearMotion();
    resting=0;
    if(field)offset=0;
  });
  window.addEventListener('galleryarrived',()=>{
    index=0;
    current=target=resting=offset=0;
    paint();
  });
  function clearMotion(){
    for(const anim of moving)anim.cancel();
    moving=[];
  }
  function animate(node,frames,duration){
    if(reduce.matches || !node.animate)return;
    const anim=node.animate(frames,{duration,easing:ease});
    moving.push(anim);
    anim.onfinish=()=>{moving=moving.filter(a=>a!==anim)};
  }

  // При смене раскладки одни и те же кадры летят из прежних точек в новые.
  // Ширина и высота всегда меняются с одним коэффициентом.
  function change(nextField) {
    if(field===nextField)return;
    clearTimeout(snapTimer);
    if(field && !nextField && (items[index].button.hidden || items[index].y-current<0 || items[index].y-current>H)){
      const distance = p => Math.hypot(wrap(p.x+offset,W)-W/2,p.y-current-H/2);
      index=items.indexOf(items.reduce((a,b)=>distance(a)<distance(b)?a:b));
    }
    const old=new Map();
    for(const node of [...parts,...items.map(p=>p.button)]){
      if(!node.hidden && node.offsetWidth)old.set(node,node.getBoundingClientRect());
    }
    clearMotion();
    field=nextField;
    section.dataset.view=field?'field':'film';
    for(const p of items)if(p.copy)p.copy.hidden=true;
    offset=0;
    for(const b of $$('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===section.dataset.view));
    measure();
    align(index,false);
    if(field) {
      clearTimeout(voiceTimer);
      pageRefs[1].textContent=fmt(size());
      pageRefs[2].textContent='Сетка, '+size()+' фотографий';
    }else{
      announce(index,false,true);
    }
    const bounds=wall.getBoundingClientRect();
    const nodes=[...parts,...items.map(p=>p.button)].filter(el=>!el.hidden && el.offsetWidth);
    const dest=nodes.map(el=>el.getBoundingClientRect());
    nodes.forEach((node,i)=>{
      const a=old.get(node), b=dest[i];
      const isPhoto=node.classList.contains('print');
      if(a){
        let dx=a.left-b.left,dy=a.top-b.top;
        const scale=isPhoto?a.width/b.width:1;
        if(isPhoto) {
          const start='translate3d('+(a.left-bounds.left)+'px,'+(a.top-bounds.top)+'px,0) scale('+scale+')';
          animate(node,[{transform:start},{transform:node.style.transform+' scale(1)'}],660);
        }else {
          dx+=(a.width-b.width)/2;
          dy+=(a.height-b.height)/2;
          animate(node,[{translate:dx+'px '+dy+'px'},{translate:'0px 0px'}],500);
        }
      }else if(!a && isPhoto) {
        const dx=field ? (bounds.left+W/2-b.left-b.width/2)*.86 : 0;
        const dy=field ? (b.top+b.height/2-bounds.top-H/2)*.68 : 28;
        animate(node,[{opacity:0,translate:dx+'px '+dy+'px'},{opacity:1,translate:'0px 0px'}],680);
      }
    });
  }
  for(const b of $$('[data-mode]'))b.addEventListener('click',()=>change(b.dataset.mode==='field'));

  // Мышью можно тянуть ленту вверх и вниз, а в сетке ещё и в стороны.
  let ignoreClick=false;
  wall.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0 || (!field && e.pointerType!=='mouse'))return;
    ignoreClick=false;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,sy:window.scrollY,ox:offset,touch:e.pointerType!=='mouse',started:false};
  });
  wall.addEventListener('pointermove',e=>{
    if(!drag || e.pointerId!==drag.id)return;
    const x=e.clientX-drag.x, y=e.clientY-drag.y;
    if(!drag.started){
      if(Math.hypot(x,y)<6 || (drag.touch && Math.abs(y)>Math.abs(x)))return;
      drag.started=true;
      clearMotion();
      wall.setPointerCapture(e.pointerId);
      wall.classList.add('dragging');
    }
    if(field)offset=drag.ox+x;
    if(!drag.touch)place(drag.sy-y*(field?1:step/Math.max(106,items[index].height*.61)));
    invalidate();
  });
  function drop(e){
    if(!drag || drag.id!==e.pointerId)return;
    const wasDragging=drag.started;
    ignoreClick=wasDragging && e.type==='pointerup';
    drag=null;
    wall.classList.remove('dragging');
    if(wasDragging)settle();
    setTimeout(()=>ignoreClick=false,0);
  }
  ['pointerup','pointercancel','lostpointercapture'].forEach(t=>window.addEventListener(t,drop));
  wall.addEventListener('click',e=>{if(ignoreClick)e.stopPropagation()},true);
  wall.addEventListener('wheel',e=>{
    if(!field || e.ctrlKey || Math.abs(e.deltaX)<Math.abs(e.deltaY) || !e.deltaX)return;
    e.preventDefault();
    offset-=e.deltaX;
    invalidate();
  },{passive:false});

  // Крупный план. Миниатюра и оригинал вписаны в одну и ту же рамку.
  let selected=0, openedFrom=-1, token=0, finger, wheelSum=0, wheelAt=0, wheelFired=false;
  let precache=[];
  const adjacent=()=>[-1,1].map(dir=>items[wrap(selected+dir,size())]);
  const strip=Array.from({length:7},(_,i)=>{
    const b=document.createElement('button'), im=new Image();
    b.type='button';im.alt='';im.draggable=false;im.decoding='async';
    b.append(im);
    b.onclick=()=>{
      const next=Number(b.dataset.item);
      if(next===selected)return;
      show(next,i<3?-1:1);
      strip[3].focus({preventScroll:true});
    };
    thumbs.append(b);
    return b;
  });
  function show(i,dir=0,source=null){
    const task=++token;
    selected=wrap(i,size());
    const p=items[selected];
    announce(selected,true,true);
    strip.forEach((b,k)=>{
      const at=wrap(selected+k-3,size()), near=items[at];
      b.dataset.item=at;
      b.setAttribute('aria-label',fmt(at+1)+'. '+near.alt);
      b.setAttribute('aria-current',String(k===3));
      b.firstChild.src=asset(near,'small');
    });
    const im=new Image();
    im.alt=p.alt;im.decoding='async';im.draggable=false;
    const bounds=large.getBoundingClientRect();
    const w=Math.min(bounds.width,bounds.height*p.ratio);
    im.style.width=w+'px';
    im.style.height=(w/p.ratio)+'px';
    im.src=p.image.currentSrc || asset(p,'small');
    const old=large.firstElementChild;
    for(const node of [...large.children].slice(1))node.remove();
    old?.getAnimations().forEach(a=>a.cancel());
    large.prepend(im);
    if(!reduce.matches) {
      let start={opacity:0,translate:'0 '+(dir*36)+'px'};
      if(source && source.width){
        const dx=source.left+source.width/2-bounds.left-bounds.width/2;
        const dy=source.top+source.height/2-bounds.top-bounds.height/2;
        start={translate:dx+'px '+dy+'px',scale:String(source.width/w),opacity:1};
      }
      im.animate([start,{opacity:1,translate:'0 0',scale:'1'}],{duration:source?495:345,easing:ease});
      if(old){
        const out=old.animate([{opacity:1},{opacity:0,translate:'0 '+(-dir*22)+'px'}],{duration:220,easing:'ease-out'});
        out.onfinish=()=>old.remove();
      }
    }else old?.remove();
    const full=new Image();
    full.fetchPriority='high';
    full.src=asset(p,'full');
    full.decode().then(()=>{
      if(task!==token || !viewer.open)return;
      im.src=full.src;
      precache=adjacent().map(q=>{
        const cached=new Image();
        cached.fetchPriority='low';
        cached.src=asset(q,'full');
        return cached;
      });
    }).catch(()=>{ /* Оставляем видимым превью при обрыве связи. */ });
  }
  function openPhoto(i,origin){
    if(viewer.open || i<0)return;
    openedFrom=i;
    clearTimeout(snapTimer);
    const bounds=(origin || items[i].button).getBoundingClientRect();
    clearMotion();
    viewer.showModal();
    wheelSum=0;wheelFired=false;wheelAt=0;
    show(i,0,bounds);
  }
  function closePhoto(){
    if(!viewer.open)return;
    token++;
    viewer.close();
    const keepIntro=trackY()<0 && selected===openedFrom;
    if(!keepIntro)index=selected;
    const p=items[selected];
    if(!keepIntro && (!field || !(p.y-current>p.height/2 && p.y-current<H-p.height/2)))align(index,false);
    else paint();
    if(field && (wrap(p.x+offset,W)<p.width/2 || wrap(p.x+offset,W)>W-p.width/2)){
      offset=W/2-p.x;
      paint();
    }
    const back=p.button;
    back.focus({preventScroll:true});
    if(!reduce.matches)back.animate([{opacity:.54},{opacity:1}],{duration:330,easing:ease});
    large.replaceChildren();
    precache=[];
  }
  viewer.addEventListener('cancel',e=>{e.preventDefault();closePhoto()});
  $('#dismiss').onclick=closePhoto;
  viewer.addEventListener('click',e=>{
    if(e.target===viewer || large.contains(e.target))closePhoto();
  });
  function move(dir){
    if(viewer.open)show(selected+dir,dir);
    else align(Math.round(target)+dir);
  }
  $$('[data-step]').forEach(b=>b.addEventListener('click',()=>move(Number(b.dataset.step))));
  viewer.addEventListener('wheel',e=>{
    if(e.ctrlKey)return;
    e.preventDefault();
    const time=e.timeStamp, delta=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode?24:1);
    if(time-wheelAt>128 || delta*wheelSum<0){wheelFired=false;wheelSum=0}
    wheelAt=time;
    wheelSum+=delta;
    if(!wheelFired && Math.abs(wheelSum)>34){wheelFired=true;move(Math.sign(wheelSum))}
  },{passive:false});
  viewer.addEventListener('pointerdown',e=>{
    if(e.isPrimary && e.button===0 && !e.target.closest('button'))finger={id:e.pointerId,x:e.clientX,y:e.clientY};
    else finger=null;
  });
  viewer.addEventListener('pointercancel',()=>finger=null);
  let swiped=false;
  viewer.addEventListener('pointerup',e=>{
    if(!finger || e.pointerId!==finger.id)return;
    const dx=finger.x-e.clientX,dy=finger.y-e.clientY;
    finger=null;
    if(Math.max(Math.abs(dx),Math.abs(dy))<32)return;
    swiped=true;
    move(Math.sign(Math.abs(dx)>Math.abs(dy)?dx:dy));
    setTimeout(()=>swiped=false,150);
  });
  viewer.addEventListener('click',e=>{if(swiped && !e.target.closest('button'))e.stopImmediatePropagation()},true);

  // Стрелки перемещают фокус по плоскости или листают ленту.
  document.addEventListener('keydown',e=>{
    if(e.altKey || e.ctrlKey || e.metaKey || e.target.matches('input,textarea') || $('dialog[open]:not(#viewer)'))return;
    if(viewer.open && e.key==='Escape'){e.preventDefault();closePhoto();return}
    if(!viewer.open && !inGallery())return;
    const direction={ArrowDown:1,ArrowRight:1,ArrowLeft:-1,ArrowUp:-1}[e.key];
    if(!direction)return;
    if(!viewer.open && e.target.closest('footer'))return;
    e.preventDefault();
    if(!viewer.open && field) {
      const from=items.findIndex(p=>p.button===document.activeElement);
      const stepBy=e.key==='ArrowDown'||e.key==='ArrowUp'?cols:1;
      const i=from<0 ? items.findIndex(p=>!p.button.hidden) : clamp(from+direction*stepBy,0,size()-1);
      const p=items[i];
      if(!p)return;
      if(p.y-current<p.height/2 || p.y-current>H-p.height/2)align(i,false);
      index=i;
      p.button.focus({preventScroll:true});
    }else{
      const focused=wall.contains(document.activeElement);
      move(direction);
      if(focused && !viewer.open)items[wrap(Math.round(target),size())].button.focus({preventScroll:true});
    }
  });
  $('.skip').addEventListener('click',e=>{
    e.preventDefault();
    const p=items[index];
    if(!inGallery() || p.button.hidden)align(index,false);
    p.button.focus({preventScroll:true});
  });
  let oldWidth=innerWidth;
  const refresh=(event)=>{
    // Сворачивание панели браузера не меняет позицию в ленте.
    if(event?.type==='resize' && coarse.matches && innerWidth===oldWidth && !viewer.open &&
        stage.offsetHeight===H && wall.clientWidth===W){invalidate();return}
    oldWidth=innerWidth;
    cancelAnimationFrame(resizeFrame);
    resizeFrame=requestAnimationFrame(()=>{
      const before=trackY()<0;
      const progress=start ? window.scrollY/start : 0;
      const over=Math.max(0,trackY()-limit);
      const first=trackY()<=0;
      const anchor=field?items.reduce((a,b)=>Math.abs(b.y-current-H/2)<Math.abs(a.y-current-H/2)?b:a):items[index];
      clearMotion();
      offset=0;
      measure();
      if(before){
        place(progress*start);
        current=target=index=resting=0;
        paint();
      }else{
        align(first ? 0 : items.indexOf(anchor),false);
        if(over)place(start+limit+over);
      }
      if(viewer.open)show(selected);
    });
  };
  window.addEventListener('resize',refresh,{passive:true});
  reduce.addEventListener('change',refresh);
  measure();
  current=target=clamp(trackY()/step,0,size()-1);
  resting=Math.round(target);
  paint();
  window.addEventListener('pageshow',onScroll);
})();

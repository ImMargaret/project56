import "./site.js";

/* Проект 56. Координаты в системе мастер-карты из макета Figma, 2400 × 1500. */
(() => {
  'use strict';
  const $ = sel => document.querySelector(sel);
  const atlas = $('#map'), plan = $('#city-plan'), reset = $('#reset-map');
  const dialog = $('#directions'), action = $('#action'), coords = $('#coords');
  const pins = [...atlas.querySelectorAll('.pin')], titles = [...atlas.querySelectorAll('.lettering img')];
  const rivers = [...atlas.querySelectorAll('.water')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const portrait = matchMedia('(max-width:760px) and (orientation:portrait), (max-aspect-ratio:4/5)');
  const story=atlas.parentElement, explore=$('#explore'), routeLink=$('#open-route');
  const routeLayer=$('#route-layer'), paths=[...routeLayer.querySelectorAll('path')];
  // Нумерация исходных иллюстраций и маркеров не зависит от порядка прокрутки.
  const views = [
    {key:'city',    title:'Нижний Новгород'},
    {key:'house',   title:'Дом Башкирова', x:1536.235,y:687.53},
    {key:'kremlin', title:'Нижегородский кремль', x:1138.075,y:673.69, origin:'56.327015,44.005741'},
    {key:'stairs',  title:'Чкаловская лестница',  x:1189.004,y:624.79, origin:'56.331066,44.009457'},
    {key:'fair',    title:'Нижегородская ярмарка',x:677.711,y:747.67, origin:'56.328325,43.961313'}
  ];
  const order=[0,2,3,4,1], house=views[1], address='Большая Печёрская, 56';
  const destination='56.322609,44.035613';
  const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
  let w,h,nav,compact,small,base,camera,frame=0,index=0,boardTop=0,stride=0;
  function target(i){
    const ceiling=nav+(small?30:54), floor=boardTop-(small?8:18);
    const center=(ceiling+floor)/2;
    if(i===1){
      return [house.x,house.y,compact?clamp(w/420,.83,1.7)*1.84:base*2.03,
        compact?-.15:0,w*(compact ? .5 : .66),center];
    }
    // Кадрируем обе точки. В портрете поворачиваем план целиком.
    const start=views[i||4], dx=house.x-start.x,dy=house.y-start.y;
    const inset=compact?Math.max(42,w*.115):w*(i ? .143 : .18);
    const roomX=w-2*inset,roomY=Math.max(36,floor-ceiling-(small?48:78));
    const angle=compact?-Math.min(.94,Math.atan2(roomY,roomX)):0;
    const horizontal=Math.abs(dx*Math.cos(angle)-dy*Math.sin(angle));
    const vertical=Math.abs(dx*Math.sin(angle)+dy*Math.cos(angle));
    const scale=Math.min(roomX/horizontal,roomY/Math.max(vertical,small?60:92));
    return [(start.x+house.x)*.5,(start.y+house.y)*.5,scale,angle,w*.5,center];
  }
  // Геометрия и маркеры используют одну проекцию. SVG рисуется в координатах окна.
  const layer=$('#plan-layer'), flight=$('.flight');
  if(!motion.matches && flight.decode) flight.decode().catch(()=>{});
  function draw(state,travelling=false){
    camera=state;
    const [cx,cy,k,theta,x0,y0]=state;
    const a=k*Math.cos(theta),b=k*Math.sin(theta);
    function project(x,y){
      return [x0+a*(x-cx)-b*(y-cy),y0+b*(x-cx)+a*(y-cy)];
    }
    const [tx,ty]=project(0,0);
    // Во время перелёта двигаем кэш всей карты. В каждой точке показываем исходный SVG.
    const moving=travelling && flight.complete && flight.naturalWidth>0;
    plan.style.visibility=moving?'hidden':'visible';
    flight.style.visibility=moving?'visible':'hidden';
    if(moving) flight.style.transform='matrix('+[a,b,-b,a,tx,ty].join(',')+') translateZ(0)';
    else layer.setAttribute('transform','matrix('+[a,b,-b,a,tx,ty].join(' ')+')');
    routeLayer.setAttribute('transform','matrix('+[a,b,-b,a,tx,ty].join(' ')+')');
    const zoom=clamp(k/(compact ? .64 : 1.04),.62,1.45);
    for(let i=0;i<2;i++){
      const label=rivers[i], [x,y]=i?project(811,793):project(1310,516);
      const angle=i?theta+.08:theta-.148;
      const fs=(i?19:27)*zoom;
      const inFrame=index===0 && x>fs*2 && x<w-fs*2 && y>nav+23 && y<h*.628 &&
        !(x<w*.61 && y>boardTop-12) && !(i&&small&&h<430);
      label.style.opacity=inFrame?'.96':'0';
      label.style.fontSize=fs+'px';
      label.style.transform='translate3d('+x+'px,'+y+'px,0) rotate('+angle+'rad) translate(-50%,-50%)';
    }
    const xy=views.slice(1).map(v=>project(v.x,v.y));
    // Минимальный интервал между двумя соседними точками на маленьком экране.
    const delta=Math.hypot(xy[1][0]-xy[2][0],xy[1][1]-xy[2][1]);
    const gap=Math.max(0,((small?43:53)-delta)/2);
    if(!index&&gap){
      const vx=(xy[1][0]-xy[2][0])/delta,vy=(xy[1][1]-xy[2][1])/delta;
      xy[1][0]+=vx*gap;xy[1][1]+=vy*gap;
      xy[2][0]-=vx*gap;xy[2][1]-=vy*gap;
    }
    pins.forEach((pin,n)=>{
      const [x,y]=xy[n],pad=n?23:34;
      const visible=(!index || !n || index===n+1) && x>pad && x<w-pad &&
        y>nav+Math.min(pad,24) && y<boardTop-10;
      pin.style.transform='translate3d('+x+'px,'+y+'px,0)';
      const vis=visible?'visible':'hidden';
      if(pin.style.visibility!==vis)pin.style.visibility=vis;
    });
  }
  function size(){
    cancelAnimationFrame(frame);frame=0;
    w=atlas.clientWidth;h=atlas.clientHeight;nav=$('#head').offsetHeight;
    compact=portrait.matches;small=!compact&&h<571;
    boardTop=$('.caption').offsetTop;
    base=Math.min(w/1330,h/(small?580:690));
    const newStride=clamp(Math.round(h*.46),210,510);
    const wasOnMap=stride && scrollY<=stride*(order.length-1);
    const moved=stride && newStride!==stride;
    stride=newStride;
    story.style.setProperty('--map-height',h+'px');
    story.style.setProperty('--map-travel',(order.length-1)*stride+'px');
    story.classList.add('routes');
    story.classList.toggle('map-visible',scrollY<=stride*(order.length-1));
    if(wasOnMap && moved)scrollTo({top:order.indexOf(index)*stride,behavior:'instant'});
    draw(target(index));
  }
  function fly(i,instant=false){
    cancelAnimationFrame(frame);
    const from=camera, to=target(i);
    if(instant||motion.matches){draw(to);frame=0;return}
    const dist=Math.hypot(to[0]-from[0],to[1]-from[1]);
    const duration = dist<105 ? 285 : dist>630 ? 440 : 385;
    const lift=dist>300 && from[2]>base*1.35 && to[2]>base*1.35 ? .20 : 0;
    const start=performance.now();
    function paint(now){
      const p=clamp((now-start)/duration,0,1);
      const t=1-(1-p)**3*(1+(dist>300 ? 1.94 : .8)*p);
      if(p===1){draw(to);frame=0;return}
      const pose=from.map((v,j)=>v+(to[j]-v)*t);
      pose[2]*=1-4*lift*t*(1-t);
      draw(pose,true);
      frame=requestAnimationFrame(paint);
    }
    frame=requestAnimationFrame(paint);
  }
  function select(i,instant=false){
    if(i===index&&!instant)return;
    if(!instant)atlas.classList.add('ready');
    const v=views[i], step=order.indexOf(i);
    index=i;
    atlas.dataset.view=v.key;
    atlas.classList.toggle('near',i!==0);
    const active=document.activeElement;
    reset.hidden=i===0;
    explore.hidden=i!==0;
    titles.forEach((el,j)=>el.classList.toggle('on',i===j));
    paths.forEach(path=>path.classList.toggle('visible',!i || path.dataset.route===v.key));
    pins.forEach((pin,j)=>{
      pin.classList.toggle('is-active',j+1===i);
      pin.setAttribute('aria-pressed',String(j+1===i));
      if(!j)pin.setAttribute('aria-label',i===1?'Дом Башкирова. Как добраться':'Дом Башкирова, 56');
    });
    $('#place-name').textContent=v.origin ? v.title+'. Пешком до дома на Большой Печёрской, 56' : v.title;
    $('#number').textContent=String(step+1).padStart(2,'0');
    $('#subtitle').textContent=!i?'Три маршрута к дому № 56':v.origin?'Пешком до Большой Печёрской, 56':address;
    routeLink.hidden=!v.origin;
    action.hidden=!!v.origin;
    if(v.origin){
      routeLink.href='https://yandex.ru/maps/47/nizhny-novgorod/?rtext='+v.origin+'~'+destination+'&rtt=pd';
      routeLink.setAttribute('aria-label','В Яндекс Карты. Пешком от ориентира «'+v.title+'» до дома № 56, в новой вкладке');
    }
    $('#prev').setAttribute('aria-label','Назад. '+views[order[(step+order.length-1)%order.length]].title);
    $('#next').setAttribute('aria-label','Дальше. '+views[order[(step+1)%order.length]].title);
    if(active===action && action.hidden)routeLink.focus({preventScroll:true});
    else if(active===routeLink && routeLink.hidden) action.focus({preventScroll:true});
    else if(active===explore || active===reset || (i && pins.indexOf(active)>0 && pins.indexOf(active)!==i-1)){
      (i?reset:explore).focus({preventScroll:true});
    }
    fly(i,instant);
  }
  // Нативный скролл колеса, трекпада и сенсорного экрана. Стрелки сдвигают
  // страницу на ту же позицию, поэтому при смене способа ввода нет скачка.
  function go(i,instant=false){
    window.scrollTo({top:order.indexOf(i)*stride,behavior:'instant'});
    select(i,instant);
  }
  function advance(dir){
    go(order[(order.indexOf(index)+dir+order.length)%order.length]);
  }
  function sync(){
    if(!stride || dialog.open)return;
    story.classList.toggle('map-visible',scrollY<=stride*(order.length-1));
    const step=clamp(Math.round(scrollY/stride),0,order.length-1);
    select(order[step]);
  }
  window.addEventListener('scroll',sync,{passive:true});
  function directions(){
    if(!dialog.open)dialog.showModal();
  }
  $('.address-text .dismiss').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  let copyNotice;
  coords.onclick=async()=>{
    const label=coords.firstElementChild, value=destination.replace(',',', ');
    try{
      await navigator.clipboard.writeText(value);
      label.textContent='Скопировано';
    }catch(_){
      label.textContent=value;
      const range=document.createRange(),selection=window.getSelection();
      range.selectNodeContents(label);selection.removeAllRanges();selection.addRange(range);
      if(document.execCommand('copy')){label.textContent='Скопировано';selection.removeAllRanges()}
    }
    clearTimeout(copyNotice);copyNotice=setTimeout(()=>{label.textContent=value},1400);
  };
  reset.onclick=()=>go(0);
  explore.onclick=()=>advance(1);
  $('#prev').onclick=()=>advance(-1);
  $('#next').onclick=()=>advance(1);
  action.onclick=directions;
  pins.forEach((pin,j)=>pin.onclick=()=>{
    if(j+1===index){if(!j)directions();else go(0)}
    else go(j+1);
  });
  const footer=$('#footer');
  $('.to-footer').addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    footer.focus({preventScroll:true});
    footer.scrollIntoView({block:'start',behavior:motion.matches?'instant':'smooth'});
  });
  $('.head-links [aria-current]').addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();go(0);
  });
  window.addEventListener('galleryarrived',()=>select(0,true));
  window.addEventListener('keydown',e=>{
    if(dialog.open || scrollY>stride*(order.length-1) || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented)return;
    if(e.key==='Escape'||e.key==='Home')go(0);
    else if(e.key==='ArrowRight'||(e.key==='ArrowDown'&&index!==1))advance(1);
    else if(e.key==='ArrowLeft'||(e.key==='ArrowUp'&&index!==0))advance(-1);
    else return;
    e.preventDefault();
  });
  // Горизонтальные свайпы и перетаскивание. Вертикальная прокрутка телефона остаётся нативной.
  let drag=null;
  atlas.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary||e.target.closest('a,button')){drag=null;return}
    drag=[e.clientX,e.clientY,e.pointerId];
    atlas.setPointerCapture(e.pointerId);
  });
  atlas.addEventListener('pointercancel',()=>{drag=null});
  atlas.addEventListener('pointerup',e=>{
    if(!drag||drag[2]!==e.pointerId)return;
    const dx=e.clientX-drag[0],dy=e.clientY-drag[1];
    drag=null;
    if(Math.abs(dx)>Math.max(26,Math.abs(dy)*1.13)){
      advance(-Math.sign(dx));
    }
  });
  window.addEventListener('resize',size,{passive:true});
  motion.addEventListener('change',size);
  if('ResizeObserver' in window)new ResizeObserver(size).observe(atlas);
  document.fonts.ready.then(size);
  size();
  function fromHash(){
    const hash=location.hash.slice(1);
    const i=views.findIndex(v=>v.key===hash);
    if(hash==='address'){go(1,true);directions()}
    else if(i>=0)go(i,true);
    else select(order[clamp(Math.round(scrollY/stride),0,order.length-1)],true);
  }
  fromHash();
  window.addEventListener('hashchange',fromHash);
})();

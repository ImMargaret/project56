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
  const views = [
    {key:'city',    title:'Нижний Новгород',      sub:'Большая Печёрская, 56',      x:1107,     y:684,    zoom:1},
    {key:'house',   title:'Дом Башкирова',        sub:'Большая Печёрская, 56',      x:1536.235, y:687.53, zoom:2.55},
    {key:'kremlin', title:'Нижегородский кремль', sub:'Исторический центр города',   x:1138.075, y:673.69, zoom:2.02},
    {key:'stairs',  title:'Чкаловская лестница',  sub:'Верхне-Волжская набережная', x:1189.004, y:624.79, zoom:2.47},
    {key:'fair',    title:'Нижегородская ярмарка',sub:'Заречная часть города',      x:677.711,  y:747.67, zoom:1.88}
  ];
  const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
  let w,h,nav,compact,small,base,camera,frame=0,index=0;
  let boardTop=0;
  const target=i=>{
    const v=views[i];
    const focus=i!==0;
    let scale=base*v.zoom;
    let angle=0, ax=focus ? .638 : .511, ay=small ? .404 : .415;
    if(compact){
      ax=focus ? .52 : .51;
      ay=focus ? .36 : .375;
      if(focus){
        scale=clamp(w/420,.83,1.7)*v.zoom*.72;
        angle=-.15;
      }else{
        angle=-clamp(.24+(h/w-1.18)*.68,.22,.93);
        scale=Math.min(w*.372/(431*Math.cos(angle)+9),h*.17/(430*Math.abs(Math.sin(angle))+8),w/680);
      }
    }
    if(!focus&&compact&&h<665)ay=.35;
    if(!focus&&small&&h<365)ay=.39;
    if(i===4&&!compact)ax=.47;
    if(!compact && i===1){
      ax=.693;
      scale=base*2.03;
    }
    if(!compact && i===3){ax=.648;ay=.407}
    return [v.x,v.y,scale,angle,ax*w,ay*h];
  };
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
    const zoom=clamp(k/(compact ? .64 : 1.04),.62,1.45);
    for(let i=0;i<2;i++){
      const label=rivers[i], [x,y]=i?project(811,793):project(1310,516);
      const angle=i?theta+.08:theta-.148;
      const fs=(i?19:27)*zoom;
      const inFrame=x>fs*2 && x<w-fs*2 && y>nav+23 && y<h*.628 &&
        !(x<w*.61 && y>boardTop-12) && !(i&&small&&h<430);
      label.style.opacity=inFrame?'.96':'0';
      label.style.fontSize=fs+'px';
      label.style.transform='translate3d('+x+'px,'+y+'px,0) rotate('+angle+'rad) translate(-50%,-50%)';
    }
    const xy=views.slice(1).map(v=>project(v.x,v.y));
    // Минимальный интервал между двумя соседними точками на маленьком экране.
    const delta=Math.hypot(xy[1][0]-xy[2][0],xy[1][1]-xy[2][1]);
    const gap=Math.max(0,((small?43:53)-delta)/2);
    if(gap){
      const vx=(xy[1][0]-xy[2][0])/delta,vy=(xy[1][1]-xy[2][1])/delta;
      xy[1][0]+=vx*gap;xy[1][1]+=vy*gap;
      xy[2][0]-=vx*gap;xy[2][1]-=vy*gap;
    }
    pins.forEach((pin,n)=>{
      const [x,y]=xy[n],pad=n?23:34;
      const visible=x>pad&&x<w-pad&&y>nav+pad&&y<h*(compact ? .63 : .735)
        && !(index && n+1!==index && x<w*.53 && y>boardTop-30);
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
  function select(n,instant=false){
    const i=(n+views.length)%views.length;
    if(i===index&&!instant)return;
    if(!instant)atlas.classList.add("ready");
    const v=views[i];
    index=i;
    atlas.dataset.view=v.key;
    atlas.classList.toggle('near',i!==0);
    if(!i && document.activeElement===reset)atlas.focus({preventScroll:true});
    reset.hidden=i===0;
    titles.forEach((el,j)=>el.classList.toggle('on',i===j));
    pins.forEach((pin,j)=>{
      pin.classList.toggle('is-active',j+1===i);
      pin.setAttribute('aria-pressed',String(j+1===i));
      if(!j)pin.setAttribute('aria-label',i===1?'Дом Башкирова. Как добраться':'Дом Башкирова, 56');
    });
    $('#place-name').textContent=v.title;
    $('#number').textContent=String(i+1).padStart(2,'0');
    $('#subtitle').textContent=v.sub;
    $('#action-title').textContent=i<2?'Как добраться':'К дому 56';
    if(i<2)action.setAttribute('aria-haspopup','dialog');else action.removeAttribute('aria-haspopup');
    $('#prev').setAttribute('aria-label','Назад. '+views[(i+4)%5].title);
    $('#next').setAttribute('aria-label','Дальше. '+views[(i+1)%5].title);
    fly(i,instant);
  }
  function directions(){
    if(!dialog.open)dialog.showModal();
  }
  $('.address-text .dismiss').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  let copyNotice;
  coords.onclick=async()=>{
    const label=coords.firstElementChild, value='56.322609, 44.035613';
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
  reset.onclick=()=>select(0);
  $('#prev').onclick=()=>select(index-1);
  $('#next').onclick=()=>select(index+1);
  action.onclick=()=>index<2?directions():select(1);
  pins.forEach((pin,j)=>pin.onclick=()=>{
    if(j+1===index){if(!j)directions();else select(0)}
    else select(j+1);
  });
  const footer=$('#footer');
  $('.to-footer').addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    footer.focus({preventScroll:true});
    footer.scrollIntoView({block:'start',behavior:motion.matches?'instant':'smooth'});
  });
  const here=()=>window.scrollY<3&&!document.querySelector('dialog[open]');
  const back=()=>{
    window.scrollTo({top:0,behavior:'instant'});
    select(0);
  };
  $('.head-links [aria-current]').addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();back();
  });
  window.addEventListener('galleryarrived',()=>select(0,true));
  window.addEventListener('keydown',e=>{
    if(!here()||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return;
    if(e.key==='Escape'||e.key==='Home')select(0);
    else if(e.key==='ArrowRight'||e.key==='ArrowDown')select(index+1);
    else if(e.key==='ArrowLeft'||e.key==='ArrowUp')select(index-1);
    else return;
    e.preventDefault();
  });
  // Резкий новый импульс прерывает пролёт. Хвост жеста трекпада не листает все места подряд.
  let wheelAt=-Infinity,wheelSpeed=0,wheelDir=0,wheelSum=0,lastStep=-Infinity,momentum=false;
  atlas.addEventListener('wheel',e=>{
    if(!here()||e.ctrlKey||e.metaKey||e.shiftKey)return;
    const sideways=Math.abs(e.deltaX)>Math.abs(e.deltaY);
    // Над подписью прокрутка сразу ведёт к подвалу, над картой переключает виды.
    if(!sideways && e.clientY>=Math.max(boardTop,h*.58))return;
    const delta=(sideways?e.deltaX:e.deltaY)*(e.deltaMode===1?16:e.deltaMode===2?h:1);
    if(!delta)return;
    const speed=Math.abs(delta),dir=Math.sign(delta),now=performance.now(),dt=now-wheelAt;
    const wheelClick=(speed>=48 && Number.isInteger(delta) && dt>44 && Math.abs(speed-wheelSpeed)<1);
    if(dt>125||dir!==wheelDir||wheelClick||(now-lastStep>115&&speed>Math.max(7,wheelSpeed*1.65))){
      momentum=false;wheelSum=0;
    }
    wheelAt=now;wheelDir=dir;wheelSpeed=speed;
    if(!sideways && !momentum && ((index===4&&dir>0)||(index===0&&dir<0)))return;
    if(e.cancelable)e.preventDefault();
    if(momentum)return;
    wheelSum+=speed;
    if(wheelSum<13)return;
    momentum=true;lastStep=now;
    select(index+dir);
  },{passive:false});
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
      select(index-Math.sign(dx));
    }else if(Math.abs(dx)<6&&Math.abs(dy)<6&&index)select(0);
  });
  window.addEventListener('resize',size,{passive:true});
  motion.addEventListener('change',size);
  if('ResizeObserver' in window)new ResizeObserver(size).observe(atlas);
  document.fonts.ready.then(size);
  size();
  const hash=location.hash.slice(1);
  select(Math.max(0,views.findIndex(v=>v.key===hash)),true);
  if(hash==='address'){select(1,true);directions()}
})();

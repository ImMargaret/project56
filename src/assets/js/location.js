import "./site.js";

/* Проект 56. Координаты в системе мастер-карты из макета Figma, 2400 × 1500. */
(() => {
  'use strict';
  const $ = sel => document.querySelector(sel);
  const atlas = $('#map'), plan = $('#city-plan');
  const dialog = $('#directions'), action = $('#action'), coords = $('#coords');
  const pins = [...atlas.querySelectorAll('.pin')], titles = [...atlas.querySelectorAll('.lettering img')];
  const pinNames = pins.map(pin=>pin.getAttribute('aria-label'));
  const rivers = [...atlas.querySelectorAll('.water')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const portrait = matchMedia('(max-width:760px) and (orientation:portrait), (max-aspect-ratio:4/5)');
  const route = $('#route'), paths = [...route.children];
  const description = $('#route-description'), maps = $('.address-text .tag-link');
  const defaultText = description.textContent, defaultMap = maps.href;
  const destination = coords.firstElementChild.textContent.replace(/\s/g,'');
  // Схемы идут по улицам плана. Путь от лестницы начинается на верхней площадке,
  // от кремля — у Дмитриевской башни, от ярмарки — через Канавинский мост.
  // Около 2,18 и 2,12 км при ходьбе ~4,5 км/ч, 5,72 км при езде ~23 км/ч без пробок.
  const views = [
    {key:'city', title:'Нижний Новгород', sub:'Большая Печёрская, 56', x:1107, y:684},
    {key:'house', title:'Дом Башкирова', sub:'Большая Печёрская, 56', x:1536.235, y:687.53},
    {
      key:'stairs', title:'Чкаловская лестница', sub:'Пешком ≈ 30 мин', x:1191.4, y:636.7,
      start:'56.329994,44.009374', mode:'pd',
      text:'От верхней площадки Чкаловской лестницы по Верхне-Волжской набережной до дома на Большой Печёрской — около 30 минут пешком.',
      road:'1195.9 639.6 1197.3 641.2 1210.5 639.5 1229.5 637.1 1280.8 630 1283.6 629.9 1306.1 632.5 1325.4 634.8 1404.9 644.7 1403 663.2 1401 681.3 1440 683.9 1479.4 686.7 1505.7 688.6 1537.1 690.8 1536.235 687.53'
    },
    {
      key:'kremlin', title:'Нижегородский кремль', sub:'Пешком ≈ 28 мин', x:1175.4, y:685.2,
      start:'56.327015,44.005741', mode:'pd',
      text:'От Дмитриевской башни через площадь Минина и Пожарского до дома на Большой Печёрской — около 28 минут пешком.',
      road:'1177.3 687.2 1179.9 688.2 1181.8 689.1 1196.2 697.3 1197.2 696.4 1204.3 687.5 1205.2 686.7 1216.1 688 1236.6 690.1 1257 692.4 1268.6 673.9 1270.5 671.4 1273.3 671.7 1300.4 674 1355.9 678.2 1364.5 678.8 1401 681.3 1440 683.9 1479.4 686.7 1505.7 688.6 1537.1 690.8 1536.235 687.53'
    },
    {
      key:'fair', title:'Нижегородская ярмарка', sub:'На машине ≈ 15 мин', x:677.711, y:747.67,
      start:'56.328347,43.961248', mode:'auto',
      text:'От Главного ярмарочного дома через Канавинский мост и по Нижне-Волжской набережной — около 15 минут на машине без пробок.',
      road:'676.5 740.6 680.3 733.8 681.9 731.4 693.9 706.9 707.4 710.1 724 714.3 730.9 716.6 733.1 717.3 740.3 719.5 803.4 738.6 880.1 761.7 880.8 760.8 887.3 751.8 891.4 747.3 898.1 741 917.6 722.2 930.3 708.9 934.9 705.5 955.1 693.1 991.6 669.3 995.6 667.1 1007.4 661.8 1034.3 650.3 1054.8 641.7 1060.4 639.6 1071.8 636.1 1118.7 623.1 1136.1 618.2 1145.3 616.3 1153.8 616 1177.6 615 1186 614 1208.8 609.3 1225.8 605.3 1233.1 603.9 1237.5 603.4 1305 601.2 1314.1 601.2 1326.2 601.6 1340.5 603.5 1362.6 608.5 1386.3 615.8 1407 621.9 1458.4 637.6 1495 649 1515.2 654.9 1520.6 656.8 1522.1 658.2 1522.4 660.6 1520.5 677.9 1527.3 678.4 1528.3 678.9 1527.9 690.1 1537.1 690.8 1536.235 687.53'
    }
  ];
  const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
  let w,h,nav,compact,small,base,camera,frame=0,index=0;
  let boardTop=0;
  // В каждом ракурсе целиком помещается путь от выбранной точки до дома.
  function target(i){
    const v=views[i];
    if (i===1) return compact
      ? [v.x,v.y,clamp(w/420,.83,1.7)*1.92,-.15,w*.52,h*.36]
      : [v.x,v.y,base*2.03,0,w*.693,h*.415];
    const angle=compact ? -clamp(.24+(h/w-1.18)*.68,.22,.93) : 0;
    const c=Math.cos(angle), s=Math.sin(angle);
    const points=v.road ? [v.x,v.y,...v.road.split(' ').map(Number)] : views.slice(1).flatMap(p=>[p.x,p.y]);
    const xs=[],ys=[];
    for(let j=0;j<points.length;j+=2){
      const x=points[j]-v.x, y=points[j+1]-v.y;
      xs.push(c*x-s*y);ys.push(s*x+c*y);
    }
    const minX=Math.min(...xs), maxX=Math.max(...xs), minY=Math.min(...ys), maxY=Math.max(...ys);
    const top=nav+(compact?82:small?29:70), bottom=Math.max(top+64,Math.min(h*.57,boardTop-(small?23:35)));
    const pad=compact ? Math.max(41,w*.105) : w*(i===2?.18:i===3?.135:i===4?.105:.165);
    const scale=Math.min((w-2*pad)/(maxX-minX),(bottom-top)/(maxY-minY),compact?2.5:base*2.85);
    const x=w*(!compact&&i===2?.53:.5)-(minX+maxX)*scale/2;
    const y=clamp(h*(i===3?.365:.395),top+(maxY-minY)*scale/2,bottom-(maxY-minY)*scale/2)-(minY+maxY)*scale/2;
    return [v.x,v.y,scale,angle,x,y];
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
    if(!travelling && views[index].road){
      const width=clamp(w*.0027,3,5);
      paths[0].setAttribute('stroke-width',(width+2.6)/k);
      paths[1].setAttribute('stroke-width',width/k);
      route.classList.add('drawn');
    }
    const zoom=clamp(k/(compact ? .64 : 1.04),.62,1.45);
    for(let i=0;i<2;i++){
      const label=rivers[i], [x,y]=i?project(811,793):project(1310,516);
      const angle=i?theta+.08:theta-.148;
      const fs=(i?19:27)*zoom;
      const inFrame=!(index===4&&i)&&x>fs*2 && x<w-fs*2 && y>nav+23 && y<h*.628 &&
        !(x<w*.61 && y>boardTop-12) && !(i&&small&&h<430);
      label.style.opacity=inFrame?'.96':'0';
      label.style.fontSize=fs+'px';
      label.style.transform='translate3d('+x+'px,'+y+'px,0) rotate('+angle+'rad) translate(-50%,-50%)';
    }
    const xy=views.slice(1).map(v=>project(v.x,v.y));
    // Минимальный интервал между двумя соседними точками на маленьком экране.
    const delta=Math.hypot(xy[1][0]-xy[2][0],xy[1][1]-xy[2][1]);
    const gap=index>1?0:Math.max(0,((small?43:compact?clamp(w*.094+10,49,57):60)-delta)/2);
    if(gap){
      const vx=(xy[1][0]-xy[2][0])/delta,vy=(xy[1][1]-xy[2][1])/delta;
      xy[1][0]+=vx*gap;xy[1][1]+=vy*gap;
      xy[2][0]-=vx*gap;xy[2][1]-=vy*gap;
    }
    pins.forEach((pin,n)=>{
      const [x,y]=xy[n],pad=n?23:34;
      const visible=(!n || index<2 || n+1===index) && x>pad&&x<w-pad&&y>nav+pad&&y<h*(compact ? .63 : .735)
        && !(index && n+1!==index && x<w*.53 && y>boardTop-30);
      if(!n) pin.classList.toggle('below',y<nav+115||index===4);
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
    route.classList.remove('drawn');
    if(v.road) paths.forEach(path=>path.setAttribute('d','M'+v.x+' '+v.y+' '+v.road));
    titles.forEach((el,j)=>el.classList.toggle('on',i===j));
    pins.forEach((pin,j)=>{
      pin.classList.toggle('is-active',j+1===i);
      pin.setAttribute('aria-pressed',String(j+1===i));
      const activeName=j===0?'Дом Башкирова. Как добраться':v.title+'. Показать весь город';
      pin.setAttribute('aria-label',j+1===i?activeName:pinNames[j]);
    });
    $('#place-name').textContent=v.title;
    $('#number').textContent=String(i+1).padStart(2,'0');
    $('#subtitle').textContent=v.sub;
    description.textContent=v.text||defaultText;
    maps.href=v.start ? 'https://yandex.ru/maps/?rtext='+v.start+'~'+destination+'&rtt='+v.mode : defaultMap;
    $('#prev').setAttribute('aria-label','Назад. '+views[(i+views.length-1)%views.length].title);
    $('#next').setAttribute('aria-label','Дальше. '+views[(i+1)%views.length].title);
    fly(i,instant);
  }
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
  $('#prev').onclick=()=>select(index-1);
  $('#next').onclick=()=>select(index+1);
  action.onclick=directions;
  pins.forEach((pin,j)=>pin.onclick=()=>{
    if(j+1===index){if(!j)directions();else select(0)}
    else select(j+1);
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
    const delta=(sideways?e.deltaX:e.deltaY)*(e.deltaMode===1?16:e.deltaMode===2?h:1);
    if(!delta)return;
    const speed=Math.abs(delta),dir=Math.sign(delta),now=performance.now(),dt=now-wheelAt;
    const wheelClick=(speed>=48 && Number.isInteger(delta) && dt>44 && Math.abs(speed-wheelSpeed)<1);
    if(dt>125||dir!==wheelDir||wheelClick||(now-lastStep>115&&speed>Math.max(7,wheelSpeed*1.65))){
      momentum=false;wheelSum=0;
    }
    wheelAt=now;wheelDir=dir;wheelSpeed=speed;
    if(!sideways && !momentum && ((index===views.length-1&&dir>0)||(index===0&&dir<0)))return;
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

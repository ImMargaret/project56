import "./site.js";

/* Локальный макет. Даты считаются календарными днями, без перевода часовых поясов. */
(() => {
  'use strict';
  const $ = sel => document.querySelector(sel);
  const all = sel => Array.from(document.querySelectorAll(sel));
  const pad = x => String(x).padStart(2,'0');
  const months = ['Декабрь','Январь','Февраль','Март','Апрель','Май','Июнь'];
  const cases = ['декабря','января','февраля','марта','апреля','мая','июня'];
  const short = ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
  const weekdays = ['Понедельник','Вторник','Среда','Четверг','Пятница','Суббота','Воскресенье'];
  const base = Date.UTC(2026,11,1), dayMs = 86400000;
  const start = m => (Date.UTC(2026,m+11,1)-base)/dayMs;
  const last = start(months.length)-1;
  const valid = d => d>=0 && d<=last;
  const bound = d => Math.max(0, Math.min(last,d));
  const utcDate = d => new Date(base + d*dayMs);
  const day = d => utcDate(d).getUTCDate();
  const weekday = d => (utcDate(d).getUTCDay()+6)%7;
  const monday = d => d-weekday(d);
  const monthOf = d => (utcDate(d).getUTCMonth()+1)%12;
  const yearOf = m => m===0 ? 2026 : 2027;
  const readable = d => day(d)+' '+cases[monthOf(d)]+' '+yearOf(monthOf(d));
  const label = d => weekdays[weekday(d)]+', '+readable(d);
  const today = Math.floor((Date.now()+3*3600000-base)/dayMs);
  const arrow = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 20 20 4M4 4h16v16"/></svg>';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const $dates = $('#dates'), mini = $('#mini'), dialog = $('#reservation');
  const hall = $('#hall'), duration = $('#duration'), length = $('#length'), clock = $('#custom');
  const modeName = {month:'месяц',week:'неделю'};
  let view='month', cursor=valid(today)&&monthOf(today)===0?today:0;
  let chosen=null, minutes=null, phase='', opener=null;
  const slots=Array.from({length:15},(_,i)=>(i+8)*60);
  const formatTime = n => pad(Math.floor(n/60)%24)+':'+pad(n%60);
  const durationText = select => select.options[select.selectedIndex].text;
  function fade(node){
    if(reduced.matches||!node.animate)return;
    node.getAnimations().forEach(a=>a.cancel());
    node.animate([{opacity:.55,transform:'translateY(4px)'},{opacity:1,transform:'none'}],
      {duration:255,easing:'cubic-bezier(.22,.74,.15,1)'});
  }
  function updateHall(animate=true){
    const option=hall.selectedOptions[0];
    const scene=$('#scene'), src='media/medium/'+option.value+'.webp';
    if(scene.getAttribute('src')!==src){
      scene.src=src;
      if(animate) fade(scene);
    }
    if($('#view-photo').getAttribute('src')!==src)$('#view-photo').src=src;
    scene.alt=option.dataset.alt;
    $('#room-name').textContent=option.dataset.name;
    $('#out-hall').textContent=option.dataset.name;
  }
  hall.addEventListener('change',()=>updateHall());
  for(const [id,direction] of [['#prev-hall',-1],['#next-hall',1]]){
    $(id).onclick=()=>{
      hall.selectedIndex=(hall.selectedIndex+hall.length+direction)%hall.length;
      updateHall();
    };
  }
  const jumpers=[$('#jump'),$('#month-select')];
  jumpers.forEach(select=>{
    months.forEach((name,m)=> select.add(new Option(name+' '+yearOf(m),String(m))));
    select.onchange=()=>{cursor=start(+select.value);render()};
  });
  const calendarLabel = m => months[m]+' '+yearOf(m);
  const rangeLabel = d => {
    const a=bound(monday(d)), b=bound(monday(d)+6);
    return (monthOf(a)===monthOf(b)?day(a):day(a)+' '+cases[monthOf(a)])+' — '+readable(b);
  };
  function tile(d,m,small){
    const current=valid(d)&&monthOf(d)===m;
    const cls=[!current?'outside':'', d===chosen?'picked':'', 
      small&&view==='week'&&monday(d)===monday(cursor)&&valid(d)?'in-week':''].join(' ');
    const num=small?day(d):pad(day(d));
    if(!valid(d))return '<span class="blocked" aria-hidden="true">'+num+'</span>';
    return '<button type="button" class="'+cls+'" data-date="'+d+'" aria-label="'+label(d)+', выбрать время" '+
      'aria-pressed="'+(d===chosen)+'"'+(d===today?' aria-current="date"':'')+'><span>'+num+'</span>'+
      (!small&&current?arrow+(d===chosen?'<small>'+(minutes==null?'':formatTime(minutes))+'</small>':''):'')+'</button>';
  }
  const weekNames=short.map(n=>'<span>'+n+'</span>').join('');
  function monthGrid(m,small=false){
    let s='<div class="weekdays" aria-hidden="true">'+weekNames+'</div><div class="days">';
    const first=monday(start(m));
    const end=monday(start(m+1)-1)+7;
    for(let i=first;i<end;i++)s+=tile(i,m,small);
    return s+'</div>';
  }
  function weekGrid(){
    const a=monday(cursor);
    const split=monthOf(bound(a))!==monthOf(bound(a+6));
    const mark=d=>split?'<em>'+months[monthOf(d)].slice(0,3)+'</em>':'';
    let s='<div class="weekdays weekly">';
    for(let d=a;d<a+7;d++){
      if(!valid(d)){s+='<span class="blocked">'+short[weekday(d)]+'<b>'+pad(day(d))+'</b></span>';continue}
      s+='<button type="button" data-date="'+d+'" aria-label="'+label(d)+', другое время" class="'+
        (d===chosen?'picked':'')+'">'+short[weekday(d)]+'<b>'+pad(day(d))+'</b>'+mark(d)+'</button>';
    }
    s+='</div><div class="week-hours">';
    for(const n of slots){
      for(let d=a;d<a+7;d++) {
        const time=formatTime(n);
        s+=valid(d)?'<button type="button" data-date="'+d+'" data-slot="'+n+'" aria-label="'+label(d)+', '+time+'" aria-pressed="'+(d===chosen&&minutes===n)+'">'+time+'</button>':'<span></span>';
      }
    }
    return s+'</div>';
  }
  function render(animated=true){
    const m=monthOf(cursor), weekly=view==='week';
    $('.planner').dataset.view=view;
    $('#period').textContent=weekly?rangeLabel(cursor):calendarLabel(m);
    $('#year').textContent=yearOf(m);
    jumpers.forEach(j=>j.value=String(m));
    all('#lettering svg').forEach((el,i)=>el.style.display=m===i?'block':'none');
    $('#lettering').style.setProperty('--proportions',$('#lettering svg[data-letter="'+m+'"]').viewBox.baseVal.width/144);
    all('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===view)));
    $('#prev').disabled=weekly?monday(cursor)<=0:m===0;
    $('#next').disabled=weekly?monday(cursor)+7>last:m===months.length-1;
    $('#prev').setAttribute('aria-label',(weekly?'Предыдущую ':'Предыдущий ')+modeName[view]);
    $('#next').setAttribute('aria-label',(weekly?'Следующую ':'Следующий ')+modeName[view]);
    mini.innerHTML=monthGrid(m,true);
    $dates.innerHTML=weekly?weekGrid():monthGrid(m);
    if(animated)fade($dates);
  }
  function shift(n){
    const m=monthOf(cursor);
    if(view==='month'){
      if(m+n<0||m+n>=months.length)return;
      cursor=start(m+n);
    }else{
      const d=monday(cursor)+n*7;
      if(d+6<0||d>last)return;
      cursor=bound(d);
    }
    render();
  }
  $('#prev').onclick=()=>shift(-1);
  $('#next').onclick=()=>shift(1);
  all('[data-mode]').forEach(btn=>btn.onclick=()=>{
    if(view===btn.dataset.mode)return;
    view=btn.dataset.mode;
    render();
  });
  function focusDay(area,d){
    const b=area.querySelector('[data-date="'+d+'"]');
    if(b)b.focus({preventScroll:true});
  }
  function keyNav(e){
    const item=e.target.closest('button[data-date]');
    if(!item)return;
    const week=e.currentTarget===$dates&&view==='week';
    const offset={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];
    if(!offset)return;
    e.preventDefault();
    let d=+item.dataset.date;
    if(week && Math.abs(offset)===7){
      const buttons=Array.from($dates.querySelectorAll('[data-date="'+d+'"]'));
      buttons[buttons.indexOf(item)+Math.sign(offset)]?.focus();return;
    }
    d+=offset;
    if(!valid(d))return;
    if((!week && monthOf(d)!==monthOf(cursor))||(week && monday(d)!==monday(cursor))){
      cursor=d;render(false);
    }
    const extra=item.dataset.slot?'[data-slot="'+item.dataset.slot+'"]':'';
    e.currentTarget.querySelector('[data-date="'+d+'"]'+extra)?.focus();
  }
  const bookHall=$('#book-hall'), bookDate=$('#book-date');
  // Если посетитель начал с зала, дату можно указать прямо в сводке.
  function prepareDates(){
    if(bookDate.length===1){
      months.forEach((name,m)=>{
        const group=document.createElement('optgroup');
        group.label=calendarLabel(m);
        for(let d=start(m);d<start(m+1);d++)group.append(new Option(label(d),String(d)));
        bookDate.append(group);
      });
    }
    bookDate.value='';
    bookDate.removeAttribute('aria-invalid');
  }
  bookDate.onchange=()=>{
    if(!bookDate.value)return;
    chosen=cursor=Number(bookDate.value);
    $('#day-line').textContent=label(chosen);
    $('#day-line').hidden=false;
    $('.date-choice').hidden=true;
    $('#time-error').textContent='';
    bookDate.removeAttribute('aria-invalid');
    render(false);
    $('#time-title').focus({preventScroll:true});
  };
  function openBooking(source){
    opener=source;
    updateHall(false);
    $('#day-line').hidden=chosen===null;
    $('#day-line').textContent=chosen===null?'':label(chosen);
    $('.date-choice').hidden=chosen!==null;
    if(chosen===null)prepareDates();
    $('#out-format').textContent=$('#format').value;
    $('#out-guests').textContent=$('#guests').value;
    length.value=duration.value;
    updateTime(minutes);
    show('times');
    if(!dialog.open)dialog.showModal();
    $('#time-title').focus({preventScroll:true});
    dialog.scrollTop=0;
  }
  bookHall.onclick=()=>openBooking(bookHall);
  for(const area of [mini,$dates]){
    area.addEventListener('keydown',keyNav);
    area.onclick=e=>{
      const btn=e.target.closest('button[data-date]');
      if(!btn)return;
      const d=+btn.dataset.date;
      if(!valid(d))return;
      if(chosen!==null && chosen!==d)minutes=null;
      chosen=cursor=d;
      if(btn.hasAttribute('data-slot'))minutes=+btn.dataset.slot;
      render(false);
      focusDay(area,d);
      openBooking(area);
    };
  }
  function show(next){
    phase=next;
    const h=$('#'+next+' .prompt');
    dialog.setAttribute('aria-labelledby',h.id);
    $('#back').hidden=next==='complete';
    $('#back').setAttribute('aria-label',next==='times'?'Вернуться к календарю':'Вернуться к выбору времени');
    for(const id of ['times','callback','complete']) $('#'+id).hidden=next!==id;
    $('#time-error').textContent='';
    clearInvalid();
    dialog.scrollTop=0;
    if(dialog.open){
      h.focus({preventScroll:true});
      fade($('#'+next));
    }
  }
  function updateTime(n,keepInput=false){
    minutes=n;
    if(!keepInput)clock.value=n==null?'':formatTime(n);
    all('[data-time]').forEach(b=>b.setAttribute('aria-pressed',String(n===+b.dataset.time)));
    $('#time-error').textContent='';
    clock.removeAttribute('aria-invalid');
    const end=n+Number(duration.value)*60;
    $('#interval').textContent=n==null?durationText(duration):formatTime(n)+' — '+formatTime(end)+(end>=1440?' (+1 день)':'')+' · '+durationText(duration);
    all('#dates button.picked small').forEach(el=>{
      el.textContent=n==null?'':formatTime(n);
    });
  }
  $('.hours').innerHTML=slots.map(n=>'<button type="button" data-time="'+n+'" aria-pressed="false">'+formatTime(n)+'</button>').join('');
  $('.hours').onclick=e=>{
    const b=e.target.closest('[data-time]');
    if(b)updateTime(+b.dataset.time);
  };
  function readClock(){
    const match=/^([01]\d|2[0-3]):([0-5]\d)$/.exec(clock.value);
    return match?Number(match[1])*60+Number(match[2]):null;
  }
  clock.addEventListener('keydown',e=>{
    if(e.key==='Enter'){e.preventDefault();$('#proceed').click()}
  });
  clock.oninput=clock.onchange=()=>updateTime(readClock(),true);
  length.onchange=()=>{duration.value=length.value;updateTime(minutes,true)};
  $('#proceed').onclick=()=>{
    if(chosen===null){
      $('#time-error').textContent='Выберите дату события.';
      bookDate.setAttribute('aria-invalid','true');bookDate.focus();return;
    }
    const n=readClock();
    if(n===null){
      $('#time-error').textContent='Выберите время из списка или введите своё.';
      clock.setAttribute('aria-invalid','true');clock.focus();return;
    }
    updateTime(n);
    show('callback');
  };
  let editing=false;
  $('#back').onclick=()=>{
    if(phase==='callback')show('times');
    else{editing=true;dialog.close()}
  };
  $('.close').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  dialog.onclose=()=>{
    const previous=chosen;
    if(phase==='complete'){
      chosen=null;minutes=null;
      $('#callback').reset();
      $('#quick').reset();
    }
    render(false);
    if(editing){
      editing=false;
      $('.preferences').scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
    }else if(opener===bookHall)bookHall.focus({preventScroll:true});
    else if(previous!==null&&opener)focusDay(opener,previous);
  };
  $('#again').onclick=()=>dialog.close();
  function clearInvalid(){
    $('#contact-error').textContent='';
    all('#callback [aria-invalid]').forEach(el=>el.removeAttribute('aria-invalid'));
  }
  function issue(el,msg){
    $('#contact-error').textContent=msg;
    el.setAttribute('aria-invalid','true');
    el.setAttribute('aria-describedby','contact-error');
    el.focus();
  }
  $('#callback').oninput=clearInvalid;
  $('#callback').onsubmit=e=>{
    e.preventDefault();clearInvalid();
    const name=$('#client'),phone=$('#telephone'),email=$('#mailbox'),consent=$('#allow');
    const t=phone.value.trim(), digits=t.replace(/\D/g,'');
    if(!name.value.trim())return issue(name,'Укажите ваше имя.');
    if(!/^\+?[\d\s()–-]+$/.test(t)||digits.length<10||digits.length>15||(/^\+7/.test(t)&&digits.length!==11))
      return issue(phone,'Проверьте номер телефона. Например, +7 999 123-45-67.');
    if(email.value&&(!email.validity.valid||!/^.+@[^@\s]+\.[^@\s]+$/.test(email.value)))
      return issue(email,'Проверьте почту или оставьте поле пустым.');
    if(!consent.checked)return issue(consent,'Подтвердите согласие на обработку данных.');
    show('complete');
    $('#callback').reset();
    $('#quick').reset();
  };
  $('#quick').onsubmit=e=>{
    e.preventDefault();
    $('#mailbox').value=$('#quickmail').value.trim();
    const cal=$('#calendar');
    cal.focus({preventScroll:true});cal.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
  };
  updateHall(false);
  render(false);
})();

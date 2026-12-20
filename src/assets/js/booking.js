import "./site.js";

/* Учебный календарь с авторскими заголовками с декабря 2026 по июнь 2027. */
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const pad = x => String(x).padStart(2,'0');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width:760px), (pointer:coarse) and (max-width:1100px)');
  const months = ['Декабрь','Январь','Февраль','Март','Апрель','Май','Июнь'];
  const short = ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
  const dateLabel = new Intl.DateTimeFormat('ru-RU', {
    day:'numeric', month:'long', year:'numeric', weekday:'long', timeZone:'UTC'
  });
  const base = Date.UTC(2026,11,1), dayMs = 86400000;
  const start = m => (Date.UTC(2026,11+m,1)-base)/dayMs;
  const utcDate = d => new Date(base + d*dayMs);
  const day = d => utcDate(d).getUTCDate();
  const weekday = d => (utcDate(d).getUTCDay()+6)%7;
  const firstMonday = d => d-weekday(d);
  const monthOf = d => (utcDate(d).getUTCMonth()+1)%12;
  const label = d => dateLabel.format(utcDate(d));
  const today = Math.floor((Date.now()+3*3600000-base)/dayMs);
  const inRange = d => d>=0 && d<start(months.length);
  // Пример занятости для демонстрации. Номера дней считаются от начала месяца.
  const busy = new Set([
    ...[3,9,14,22,27].map(n=>start(0)+n-1),
    ...[4,11,17,23,30].map(n=>start(1)+n-1)
  ]);
  const dates=$('#dates'), dialog=$('#reservation');
  const bookingButton=$('#mobile-book'), dateError=$('#date-error');
  const hall=$('#hall'), duration=$('#duration'), clock=$('#custom');
  const details=$('#event-details'), contacts=$('#callback'), complete=$('#complete');
  const formatTime = n => pad(Math.floor(n/60)%24)+':'+pad(n%60);
  let cursor=inRange(today)?today:0;
  let chosen=null;

  function fade(node){
    if(reduced.matches || !node.animate)return;
    node.getAnimations().forEach(a=>a.cancel());
    node.animate([{opacity:.55,transform:'translateY(4px)'},{opacity:1,transform:'none'}],
      {duration:255,easing:'cubic-bezier(.22,.74,.15,1)'});
  }

  function updateHall(){
    const option=hall.selectedOptions[0];
    const scene=$('#scene'), src='media/medium/'+option.value+'.webp';
    if(scene.getAttribute('src')!==src){
      scene.src=src;
      fade(scene);
    }
    scene.alt=option.dataset.alt;
    $('#view-photo').src=src;
    $('#out-hall').textContent=option.dataset.name;
    $('#room-name').textContent=option.dataset.name;
    $('#room-number').textContent=pad(hall.selectedIndex+1)+' / '+pad(hall.length);
  }
  hall.addEventListener('change',updateHall);
  for(const [id,direction] of [['#prev-hall',-1],['#next-hall',1]]){
    $(id).onclick=()=>{
      hall.selectedIndex=(hall.selectedIndex+hall.length+direction)%hall.length;
      updateHall();
    };
  }

  // Посещение одного дня по Tab, перемещение по календарю стрелками.
  const weekdays=short.map(n=>'<span>'+n+'</span>').join('');
  const arrow='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 20 20 4M4 4h16v16"/></svg>';
  function tile(d,m){
    const num=pad(day(d));
    if(!inRange(d) || monthOf(d)!==m)return '<span class="outside" aria-hidden="true">'+num+'</span>';
    if(busy.has(d)){
      return '<button class="busy" type="button" disabled aria-label="'+label(d)+', занято">'+
        '<span>'+num+'</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3 21 21M21 3 3 21"/></svg></button>';
    }
    const attrs=mobile.matches ? 'aria-pressed="'+(chosen===d)+'"' : 'aria-haspopup="dialog" aria-controls="reservation"';
    const action=mobile.matches ? '' : arrow+'<small aria-hidden="true">Забронировать</small>';
    return '<button type="button" data-date="'+d+'" aria-label="'+label(d)+(mobile.matches?'':', забронировать')+'" '+
      attrs+' tabindex="'+(cursor===d?0:-1)+'"'+(d===today?' aria-current="date"':'')+
      '><span>'+num+'</span>'+action+'</button>';
  }
  function render(animated=true){
    const m=monthOf(cursor), year=utcDate(cursor).getUTCFullYear();
    if(busy.has(cursor)){
      let next=cursor;
      while(next<start(m+1) && busy.has(next))next++;
      if(next<start(m+1))cursor=next;
      else while(busy.has(cursor))cursor--;
    }
    if(chosen!==null && monthOf(chosen)!==m)chosen=null;
    dateError.textContent='';
    $('#period').textContent=months[m]+' '+year;
    $('#year').textContent=year;
    const art=$('#lettering');
    art.querySelectorAll('svg').forEach((el,i)=>el.style.display=m===i?'block':'none');
    art.style.setProperty('--proportions',art.querySelector('[data-letter="'+m+'"]').viewBox.baseVal.width/144);
    $('#prev').disabled=m===0;
    $('#next').disabled=m===months.length-1;
    let grid='<div class="weekdays" aria-hidden="true">'+weekdays+'</div><div class="days">';
    const end=firstMonday(start(m+1)-1)+7;
    for(let d=firstMonday(start(m));d<end;d++)grid+=tile(d,m);
    dates.innerHTML=grid+'</div>';
    if(animated)fade(dates);
  }
  function shift(n){
    const m=monthOf(cursor)+n;
    if(m<0||m>=months.length)return;
    cursor=Math.min(start(m)+day(cursor)-1,start(m+1)-1);
    render();
  }
  $('#prev').onclick=()=>shift(-1);
  $('#next').onclick=()=>shift(1);
  mobile.addEventListener('change',()=>render(false));
  function focusDay(){
    dates.querySelector('[data-date="'+cursor+'"]')?.focus();
  }
  dates.addEventListener('focusin',e=>{
    const button=e.target.closest('button[data-date]');
    if(!button)return;
    dates.querySelector('[tabindex="0"]').tabIndex=-1;
    button.tabIndex=0;
    cursor=Number(button.dataset.date);
  });
  dates.addEventListener('keydown',e=>{
    const button=e.target.closest('button[data-date]');
    if(!button)return;
    const offset={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];
    if(!offset)return;
    e.preventDefault();
    let d=Number(button.dataset.date)+offset;
    while(busy.has(d))d+=offset;
    if(!inRange(d))return;
    if(monthOf(d)!==monthOf(cursor)){
      cursor=d;
      render(false);
    }else cursor=d;
    focusDay();
  });

  // Зал, длительность и день из календаря общие для обоих шагов.
  function updateTime(){
    const hours=duration.selectedOptions[0].text.replace(' ','\u00a0');
    let summary=hours;
    if(clock.validity.valid && clock.value){
      const begin=clock.valueAsNumber/60000;
      const end=begin+Number(duration.value)*60;
      summary=formatTime(begin)+'–'+formatTime(end)+(end>=1440?' (+1\u00a0день)':'')+' ·\u00a0'+hours;
    }
    $('#interval').textContent=summary;
  }
  for(let h=8;h<=22;h++)$('#start-times').append(new Option('',pad(h)+':00'));
  clock.addEventListener('input',updateTime);
  clock.addEventListener('change',updateTime);

  function clearError(form){
    form.querySelector('.feedback').textContent='';
    form.querySelectorAll('[aria-invalid]').forEach(el=>el.removeAttribute('aria-invalid'));
  }
  function issue(field,msg){
    field.form.querySelector('.feedback').textContent=msg;
    field.setAttribute('aria-invalid','true');
    field.focus();
  }
  for(const form of [details,contacts]){
    form.addEventListener('input',e=>{
      if(e.target.hasAttribute('aria-invalid'))clearError(form);
    });
  }
  function show(next){
    const heading=next.querySelector('.prompt');
    dialog.setAttribute('aria-labelledby',heading.id);
    for(const step of [details,contacts,complete])step.hidden=step!==next;
    $('#event-summary').hidden=next===details;
    $('#edit-event').hidden=next!==contacts;
    if(next!==complete)clearError(next);
    if(!dialog.open)dialog.showModal();
    else fade(next);
    heading.focus({preventScroll:true});
    dialog.scrollTop=0;
  }
  function openBooking(){
    if(chosen===null || busy.has(chosen)){
      dateError.textContent='Сначала выберите свободную дату.';
      dates.focus({preventScroll:true});
      dateError.scrollIntoView({block:'end',behavior:reduced.matches?'instant':'smooth'});
      return;
    }
    updateHall();
    $('#day-line').textContent=label(chosen).replace(/\s+г\.$/,'');
    updateTime();
    show(details);
  }
  dates.onclick=e=>{
    const button=e.target.closest('button[data-date]');
    if(!button)return;
    const d=Number(button.dataset.date);
    if(chosen!==d)clock.value='';
    cursor=chosen=d;
    dateError.textContent='';
    if(mobile.matches){
      dates.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed','false');
      button.setAttribute('aria-pressed','true');
    }else openBooking();
  };
  bookingButton.onclick=openBooking;
  $('#edit-event').onclick=()=>show(details);
  details.onsubmit=e=>{
    e.preventDefault();
    clearError(details);
    const format=$('#format'),guests=$('#guests');
    if(!format.value)return issue(format,'Выберите формат события.');
    if(!guests.value)return issue(guests,'Укажите, сколько будет гостей.');
    if(!clock.validity.valid || !clock.value)return issue(clock,'Укажите время начала, например 18:30.');
    updateTime();
    $('#out-event').textContent=format.value+' · '+guests.value;
    show(contacts);
  };
  contacts.onsubmit=e=>{
    e.preventDefault();
    clearError(contacts);
    const name=$('#client'),phone=$('#telephone'),email=$('#mailbox'),consent=$('#allow');
    const t=phone.value.trim(), digits=t.replace(/\D/g,'');
    if(!name.value.trim())return issue(name,'Укажите ваше имя.');
    if(!/^\+?[\d\s()–-]+$/.test(t)||digits.length<10||digits.length>15||(/^\+7/.test(t)&&digits.length!==11))
      return issue(phone,'Проверьте номер телефона. Например, +7 999 123-45-67.');
    if(email.value&&(!email.validity.valid||!/^.+@[^@\s]+\.[^@\s]+$/.test(email.value)))
      return issue(email,'Проверьте почту или оставьте поле пустым.');
    if(!consent.checked)return issue(consent,'Подтвердите согласие на обработку данных.');
    show(complete);
    contacts.reset();
    details.reset();
    $('#quick').reset();
  };

  $('#reservation .close').onclick=$('#again').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  dialog.onclose=()=>{
    if(!complete.hidden){
      chosen=null;
      dates.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed','false');
      if(mobile.matches)dates.scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'});
    }
    if(mobile.matches && complete.hidden)bookingButton.focus({preventScroll:true});
    else focusDay();
  };
  $('#quick').onsubmit=e=>{
    e.preventDefault();
    $('#mailbox').value=$('#quickmail').value.trim();
    const cal=$('#calendar');
    cal.focus({preventScroll:true});
    cal.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
  };
  updateHall();
  render(false);
})();

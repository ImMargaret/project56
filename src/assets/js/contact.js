/* Общие формы связи. На странице бронирования почта из подвала передаётся в календарь. */
export const contact56 = (() => {
  'use strict';
  const byId=id=>document.getElementById(id);
  const quick=byId('quick'), quickmail=byId('quickmail');
  const form=byId('request'), email=byId('email'), phone=byId('phone'), consent=byId('consent');
  const notice=byId('notice'), sheet=byId('request-sheet');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const scrollMode=()=>reduced.matches?'instant':'smooth';

  function toForm(hasAddress){
    if(!form)return;
    const target=hasAddress?phone:email;
    if(sheet&&!sheet.open)sheet.showModal();
    target.focus({preventScroll:true});
    if(sheet){
      sheet.scrollTop=0;
      return;
    }
    const first=byId('contact').getBoundingClientRect().top-byId('head').offsetHeight-12;
    const last=form.getBoundingClientRect().bottom-innerHeight+80;
    const top=Math.min(form.getBoundingClientRect().top-90,Math.max(first,last));
    window.scrollTo({top:scrollY+top,behavior:scrollMode()});
  }
  function message(field){
    if(field===consent)return field.checked?'':'Подтвердите согласие на обработку данных.';
    const value=field.value.trim();
    if(field===phone){
      if(!value)return 'Укажите номер телефона.';
      const digits=value.replace(/\D/g,'');
      if(!/^\+?[\d\s()–-]+$/.test(value)||digits.length<10||digits.length>15||
          (/^\+7/.test(value)&&digits.length!==11))return 'Проверьте номер. Например, +7 999 123-45-67.';
    }else{
      if(!value)return 'Укажите электронную почту.';
      if(!field.validity.valid||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value))return 'Введите адрес в формате name@example.ru.';
    }
    return '';
  }
  function mark(field,problem){
    const error=byId(field.id+'-error');
    error.textContent=problem;
    if(problem)field.setAttribute('aria-invalid','true');
    else field.removeAttribute('aria-invalid');
  }
  function attach(field){
    const error=document.createElement('p');
    error.className='field-error';
    error.id=field.id+'-error';
    error.setAttribute('aria-live','polite');
    field.setAttribute('aria-describedby',error.id);
    if(field===quickmail)quick.append(error);
    else field.closest('label').after(error);
    field.addEventListener('input',()=>{
      if(notice)notice.textContent='';
      if(field.hasAttribute('aria-invalid'))mark(field,message(field));
    });
    field.addEventListener('blur',event=>{
      // Не сдвигаем соседние поля и кнопку в момент нажатия.
      if(field.form.contains(event.relatedTarget))return;
      if(field.type!=='checkbox'&&field.value.trim())mark(field,message(field));
    });
  }
  if(quick){
    quick.noValidate=true;
    attach(quickmail);
    quick.addEventListener('reset',()=>mark(quickmail,''));
    quick.addEventListener('submit',event=>{
      event.preventDefault();
      const problem=message(quickmail);
      mark(quickmail,problem);
      if(problem){
        event.stopImmediatePropagation();
        quickmail.focus();
        return;
      }
      if(form){
        email.value=quickmail.value.trim();
        mark(email,'');
        notice.textContent='';
        toForm(true);
      }
    },true);
  }
  if(form){
    const fields=[email,phone,consent];
    fields.forEach(attach);
    form.addEventListener('submit',event=>{
      event.preventDefault();
      notice.textContent='';
      for(const field of fields)mark(field,message(field));
      const first=fields.find(field=>field.hasAttribute('aria-invalid'));
      if(first){
        first.focus({preventScroll:true});
        first.scrollIntoView({block:'nearest',behavior:scrollMode()});
        return;
      }
      notice.classList.add('ok');
      notice.textContent='Демоверсия. Данные не отправлены и не сохранены.';
      notice.scrollIntoView({block:'nearest',behavior:scrollMode()});
    });
  }
  return {toForm};
})();

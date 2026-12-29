'use strict';
const $=(selector,root=document)=>root.querySelector(selector);
const $$=(selector,root=document)=>[...root.querySelectorAll(selector)];
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function formatCountry(code){
 code=String(code||'').trim().toUpperCase();
 if(!/^[A-Z]{2}$/.test(code)||code==='XX')return '';
 const flag=[...code].map(char=>String.fromCodePoint(char.charCodeAt(0)+127397)).join('');
 let name=code;
 try{name=new Intl.DisplayNames(['zh-CN'],{type:'region'}).of(code)||code;}catch{}
 return `${flag} ${name}`;
}
function renderClientIp(info){
 const ip=String(info?.client_ip||'').trim();
 const proto=info?.ip_proto==='IPv6'||(!info?.ip_proto&&ip.includes(':'))?'IPv6':'IPv4';
 const isV6=proto==='IPv6',countryLabel=formatCountry(info?.country);
 const html=`<span class="ip-indicator ${isV6?'is-v6':''}" aria-hidden="true"></span><span class="ip-addr" title="${esc(ip)}">${esc(ip)}</span><span class="ip-tag ${isV6?'tag-v6':'tag-v4'}">${proto}</span>${countryLabel?`<span class="ip-country">${esc(countryLabel)}</span>`:''}`;
 for(const selector of ['#auth-ip-badge','#sidebar-ip-badge','#auth-mobile-ip-badge','#workspace-mobile-ip-badge']){
  const badge=$(selector);if(!badge)continue;
  badge.innerHTML=ip?html:'';badge.hidden=!ip;
  if(ip)badge.href='https://ip.net.coffee/ip/'+encodeURIComponent(ip);
  else badge.removeAttribute('href');
  badge.target='_blank';badge.rel='noopener noreferrer';
  const summary=[ip,proto,countryLabel].filter(Boolean).join(' · ');
  badge.title=ip?summary+' · 点击查询 IP 详情（新标签页）':'';
  badge.setAttribute('aria-label',ip?'在 Net.Coffee 查询当前访问 IP：'+summary+'（新标签页）':'');
 }
}
const paths={
 home:'M3 10 12 3l9 7v10H3z M9 20v-7h6v7',
 calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2z M8 3v4m8-4v4M3 10h18m-14 4h2m4 0h2m-8 3h2',
 link:'m9 15 6-6 M9 18l-1 1a4.3 4.3 0 0 1-6-6l4-4a4.3 4.3 0 0 1 6 0 M15 6l1-1a4.3 4.3 0 0 1 6 6l-4 4a4.3 4.3 0 0 1-6 0',
 activity:'M2 13h5l3-9 4 16 3-10 2 3h3',
 settings:'M3 7h3m5 0h10M3 17h10m5 0h3M6 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0m7 10a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
 users:'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M2 21v-2a7 6 0 0 1 14 0v2 M16 4a4 4 0 0 1 0 7m2 3a6 6 0 0 1 4 6',
 portrait:'M12 22a10 10 0 1 0 0-20 10 10 0 1 0 0 20 M12 12a3 3 0 1 0 0-6 3 3 0 1 0 0 6 M5 19a8 8 0 0 1 14 0',
 terminal:'M3 4h18v16H3z M7 9l3 3-3 3m5 0h5',
 info:'M12 22a10 10 0 1 0 0-20 10 10 0 1 0 0 20 M12 11v5m0-9v.5',
 logout:'M9 4H4v16h5 M16 7l5 5-5 5m-8-5h13',
 refresh:'M21 9a9.4 9.4 0 0 0-15.5-3L3 9m0-6v6h6 M3 15a9.4 9.4 0 0 0 15.5 3l2.5-3m0 6v-6h-6',
 arrow:'M4 12h16m-7-7 7 7-7 7',chevron:'m9 5 7 7-7 7',down:'m6 9 6 6 6-6',
 alert:'m12 3 10 18H2z M12 9v5m0 3v1',book:'M12 5 3 3v16l9 2 9-2V3z M12 5v16',
 copy:'M8 8h13v13H8z M5 16H3V3h13v2',download:'M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4',
 clock:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 7v5l4 2',
 check:'m5 12 4 4L19 6',lock:'M5 10h14v11H5z M8 10V6a4 4 0 0 1 8 0v4',
 place:'M12 22S4 14.5 4 10a8 8 0 0 1 16 0c0 4.5-8 12-8 12z M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
 eye:'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
 eyeOff:'M3 3l18 18M9 5.5a10 10 0 0 1 3-.5c6.5 0 10 7 10 7a19 19 0 0 1-3 4M5 8a19 19 0 0 0-3 4s3.5 7 10 7a10 10 0 0 0 4-1',
 diagonal:'M5 19 19 5M6 5h13v13',
 close:'m6 6 12 12M6 18 18 6',plus:'M12 5v14M5 12h14'
};
const icon=(name,extra='')=>`<svg class="icon ${extra}" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]||paths.book}"/></svg>`;
$$('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
let lastAnimatedPage='',registrationBusy=false;
let updateState=null,updateChecking=false;
let editingLessonKey='';
let widgetStatus=null,widgetError='',widgetBusy=false,widgetRequest=0;
let csrf='',data=null,bootstrap=null,page='overview',authMode='login',week=1,kindFilter='all',logFilter='school',subscriptionTab='ics',adminUsers=[],polling=false;
const labels={overview:'日程概览',timetable:'我的课表',subscriptions:'订阅日历',logs:'同步记录',settings:'账户与同步',debug:'调试',admin:'用户管理'};
const kinds=['teaching','lab','exam'];
const shortKind={teaching:'教学',lab:'实验',exam:'考试'};
let agendaDate='',calendarMonth='',showSevenDays=false,clockTimer;
const kindNames={teaching:'教学课表',lab:'实验课表',exam:'考试课表',combined:'聚合课表',account:'账户设置',admin:'用户管理'};
const sourceNames={app:'校园 App',jw:'教务系统','lab-cas':'学生服务大厅 · 统一门户'};
const stateNames={ok:'同步正常',warning:'已故障转移',error:'同步异常',idle:'等待同步',running:'正在同步',queued:'等待执行'};
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date());
function fmt(value,short=false){if(!value)return '尚未更新';return new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',...(short?{}:{year:'numeric'}),hour12:false}).format(new Date(value));}
function dateISO(date){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(date);}
function shifted(date,days){return new Date(new Date(date+'T00:00:00+08:00').getTime()+days*86400000);}
function currentWeek(){return weekOf(today());}
function weekOf(date){
 const config=data.settings.config;
 const elapsed=shifted(date,0)-shifted(config.week1_monday,0);
 return Math.max(1,Math.min(config.maxWeekNumber,Math.floor(elapsed/604800000)+1));
}
function termLabel(term){
 return esc(term).replace(/^(\d{4})-(\d{4})-([12])$/,(_,start,end,part)=>start+'–'+end+' 学年 · 第'+(part==='1'?'一':'二')+'学期');
}
function enterEffect(element,frames=null,options={}){
 if(!element?.animate||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 element.getAnimations?.().forEach(animation=>animation.cancel());
 element.animate(frames||[{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'translateY(0)'}],{duration:260,easing:'cubic-bezier(.22,1,.36,1)',...options});
}
function enterPage(){
 if(lastAnimatedPage===page)return;
 lastAnimatedPage=page;
 [...($('#content').children||[])].filter(el=>!el.classList.contains('lesson-create')).forEach((el,index)=>enterEffect(el,null,{delay:Math.min(index*24,100),fill:'backwards'}));
}
function toast(message,error=false){
 const status=$('#toast');
 const host=$('#modal').open?$('#modal'):document.body;
 host.append(status);
 status.textContent=message;
 status.className='toast'+(error?' error':'');
 status.hidden=false;
 clearTimeout(toast.timer);
 toast.timer=setTimeout(()=>status.hidden=true,4500);
}
async function api(path,options={}){
 const response=await fetch(path,{credentials:'same-origin',...options,headers:{'Content-Type':'application/json',...(csrf?{'X-CSRF-Token':csrf}:{}),...(options.headers||{})}});
 const value=await response.json();if(!response.ok){if(response.status===401&&data){data=null;showAuth();}throw Error(value.error||'请求未完成');}return value;
}
function modal(title,body,actions,closable=true){
 const close=closable?`<button type="button" class="icon-button" data-action="close-modal" aria-label="关闭">${icon('close')}</button>`:'';
 const cancel=closable?'<button type="button" class="button" data-action="close-modal">取消</button>':'';
 const footer=actions?`<div class="dialog-actions">${cancel}${actions}</div>`:'';
 $('#modal-content').innerHTML=`<header class="dialog-title"><h2 id="modal-title" tabindex="-1">${esc(title)}</h2>${close}</header>
  <div class="dialog-body">${body}</div>${footer}`;
 $('#modal').showModal();
 $('#modal').scrollTop=0;
 if(!closable)$('#modal-title').focus?.();
 enterEffect($('#modal'),null,{duration:200});
}
function disclaimer(firstUse=false){
 const title='使用说明与免责声明';
 const copy=`<p class="notice-copy">${esc(bootstrap.disclaimer)}</p>
  <p class="notice-credit">版本 ${esc(bootstrap.disclaimer_version)} · <a class="credit-link" href="https://github.com/liuayueeryuan0313" target="_blank" rel="noopener noreferrer">© 2026 安稳 ↗</a></p>`;
 const confirm=`<button class="button solid" data-action="ack-disclaimer">我已阅读，继续使用 ${icon('arrow')}</button>`;
 if(firstUse&&!$('#auth').hidden){
  const notice=$('#first-use');
  notice.innerHTML=`<h1 id="welcome-title">欢迎使用课间</h1><h2>${title}</h2>${copy}${confirm}`;
  $('.auth-box').hidden=true;
  notice.hidden=false;
  enterEffect(notice);
  return;
 }
 modal(title,copy,firstUse?confirm:'',!firstUse);
}
function maybeFirstUseNotice(){
 let seen=false;
 try{seen=localStorage.getItem('koma.disclaimer.version')===bootstrap.disclaimer_version;}catch{}
 if(!seen)disclaimer(true);
}
function acknowledgeDisclaimer(){
 try{localStorage.setItem('koma.disclaimer.version',bootstrap.disclaimer_version);}catch{}
 if($('#modal').open)return $('#modal').close();
 const notice=$('#first-use');
 notice.hidden=true;
 notice.replaceChildren();
 $('.auth-box').hidden=false;
 enterEffect($('.auth-box'));
 $('#auth-form [name=username]').focus({preventScroll:true});
}
function setWorkspaceVisible(signedIn){
 $('#auth').hidden=signedIn;
 $('#workspace').hidden=!signedIn;
 $('#main-nav').hidden=!signedIn;
 $('#account-menu').hidden=!signedIn;
 $('#account-menu').open=false;
 $('#loading').hidden=true;
 clearInterval(clockTimer);
 if(!signedIn){
  drawPaperWheel($('.auth-story canvas'));
  updateClock();
  clockTimer=setInterval(updateClock,1000);
 }
}

const beijingClock=Intl.DateTimeFormat?.('en-GB',{
 timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'
});
const dayName=Intl.DateTimeFormat?.('zh-CN',{timeZone:'Asia/Shanghai',weekday:'long'});
function updateClock(){
 const now=new Date();
 const date=dateISO(now);
 $('#clock-date').dateTime=date;
 $('#clock-date').textContent=date.slice(5).replace('-','.');
 $('#clock-weekday').textContent=date.slice(0,4)+' 年　'+dayName.format(now);
 $('#clock-time').textContent=beijingClock.format(now);
}

// A ring of paper leaves. Project each sheet once and animate the finished canvas.
function drawPaperWheel(canvas){
 if(!canvas||canvas.dataset.drawn)return;
 const context=canvas.getContext('2d');
 if(!context)return;
 const {sin,cos,PI}=Math;
 const tilt=.9;
 const leaves=118;
 const scale=canvas.width/5.2;
 context.translate(canvas.width/2,canvas.height/2);
 context.scale(scale,scale);
 context.rotate(.36);
 const sheets=Array.from({length:leaves},(_,index)=>{
  const angle=2*PI*index/leaves;
  const twist=angle+.2;
  function project(u,v){
   const radius=1.16+u*cos(twist)-v*sin(twist);
   const height=u*sin(twist)+v*cos(twist);
   return [radius*cos(angle),radius*sin(angle)*cos(tilt)-height*sin(tilt)];
  }
  return {
   corners:[project(-.68,-.92),project(.68,-.92),project(.68,.92),project(-.68,.92)],
   depth:1.16*sin(angle)*sin(tilt),angle
  };
 });
 const pigment=value=>`rgb(${256*value},${48*value*value},${26*value*value})`;
 const midpoint=([x,y],[u,v])=>[(x+u)/2,(y+v)/2];
 context.lineJoin='round';
 context.lineWidth=.008;
 context.strokeStyle='rgba(255,130,83,.59)';
 for(const {angle,corners,depth} of sheets.sort((a,b)=>a.depth-b.depth)){
  const [a,b,c,d]=corners;
  const shade=context.createLinearGradient(...midpoint(a,d),...midpoint(b,c));
  const light=.73+.29*cos(angle-2.2)+.11*depth;
  shade.addColorStop(0,pigment(light*.66));
  shade.addColorStop(.55,pigment(light));
  shade.addColorStop(1,pigment(light*1.2));
  context.fillStyle=shade;
  context.beginPath();
  for(const [x,y] of corners)context.lineTo(x,y);
  context.closePath();
  context.fill();
  context.stroke();
 }
 canvas.dataset.drawn='true';
}

function showAuth(){
 $('#content').replaceChildren();
 currentFeature='';
 document.title='课间 · KOMA';
 csrf='';
 widgetRequest++;
 widgetStatus=null;widgetError='';widgetBusy=false;
 if($('#modal').open)$('#modal').close();
 clearWidgetSecret();
 page='overview';agendaDate='';calendarMonth='';showSevenDays=false;kindFilter='all';logFilter='school';subscriptionTab='ics';
 adminUsers=[];
 setWorkspaceVisible(false);
 setAuthMode('login');
 lastAnimatedPage='';
 enterEffect($('.auth-story'),null,{duration:420});
 enterEffect($('.auth-box'),null,{duration:340,delay:60,fill:'backwards'});
 document.dispatchEvent?.(new Event('koma:render'));
}
function revealPassword(visible){
 const toggle=$('.password-reveal');
 $('#auth-form [name=password]').type=visible?'text':'password';
 toggle.setAttribute('aria-label',visible?'隐藏密码':'显示密码');
 toggle.setAttribute('aria-pressed',String(visible));
 toggle.innerHTML=icon(visible?'eyeOff':'eye');
}
function setAuthMode(mode){
 const changed=authMode!==mode;
 authMode=mode;
 const login=mode==='login',setup=mode==='setup';
 $('[data-auth=login]').hidden=login;
 $('[data-auth=register]').hidden=!login||!bootstrap.registration_open;
 $('#setup-tab').hidden=!login||!bootstrap.setup_required;
 $('#auth-switch').hidden=login&&!bootstrap.registration_open;
 $('#auth-hint').textContent=login?'还没有课间账户？':'已有课间账户？';
 $('#auth-title').textContent=login?'登录课间':setup?'设置管理员':'创建账户';
 $('#auth-description').textContent=login?'登录后，可在设置中绑定学校账户。':setup?'使用一次性设置码创建首个管理员账户。':'用户名 3–32 个字符，密码至少 10 位。';
 $('#auth-submit').innerHTML=(login?'登录':setup?'创建管理员':'创建账户')+icon('arrow');
 revealPassword(false);
 $('#consent-field').hidden=login;
 $('#forgot-password').hidden=!login;
 $('#register-recovery-hint').hidden=mode!=='register';
 $('#setup-field').hidden=!setup;
 $('#auth-error').textContent='';
 const password=$('#auth-form [name=password]');
 password.autocomplete=login?'current-password':'new-password';
 password.minLength=login?0:10;
 password.maxLength=256;
 if(changed)enterEffect($('.auth-box'),null,{duration:200});
}
async function refresh(force=false){
 if(polling)return;
 polling=true;
 const session=csrf;
 try{
  const next=await api('/api/dashboard');
  if(session!==csrf)return;
  const changed=JSON.stringify(next)!==JSON.stringify(data);
  data=next;
  if($('#workspace').hidden)return;
  if(page==='settings')return updatePlatformStatuses();
  if(!force&&['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))return;
  if(changed||force||renderedDate!==today())render();
  else if(page==='overview'&&featuredMinute!==Math.floor(Date.now()/60000)){
   featuredMinute=Math.floor(Date.now()/60000);
   const feature=$('.featured');
   const fresh=featuredLesson(agendaDate||today());
   if(fresh!==currentFeature){
    currentFeature=fresh;
    feature.outerHTML=fresh;
    drawPaperWheel($('.featured canvas'));
   }
  }
 }finally{polling=false;}
}
function showWorkspace(){
 setWorkspaceVisible(true);
 week=currentWeek();
 render();
 updateVersionBadge();
 if(!updateState)checkUpdates(false);
}
function pageHeading(title,description='',action=''){
 return `<div class="page-heading"><div><h1>${title}</h1>${description?`<p>${description}</p>`:''}</div>${action}</div>`;
}
function kindMark(kind){
 return `<span class="mark ${kind}" aria-hidden="true"></span>`;
}
function sourceCard(kind){
 const state=data.states[kind]||{state:'idle'};
 const settings=data.settings;
 const calendar=data.calendars[kind];
 const busy=['running','queued'].includes(state.state);
 const identity=state.identity_name||data.user.student_name||'未获取';
 const id=state.identity_id||settings.student_id||'未设置';
 const mode=kind==='teaching'
  ?`<label>教学课表来源<select id="quick-mode">
    <option value="auto" ${settings.mode==='auto'?'selected':''}>App 优先，Token 失效时转教务</option>
    <option value="app" ${settings.mode==='app'?'selected':''}>仅使用校园 App</option>
    <option value="jw" ${settings.mode==='jw'?'selected':''}>仅使用教务系统</option>
   </select></label>`
  :kind==='lab'?'学生服务大厅统一门户 · 与 App 共用密码':'正方教务系统 · 与教学课表共用教务密码';
 const lastSync=state.last_success?fmt(state.last_success,true):'尚未更新';
 return `<article class="source">
   <div class="source-row">
    <button class="source-toggle" data-action="toggle-source" data-scope="${kind}"
            aria-expanded="false" aria-controls="source-${kind}">
     ${kindMark(kind)}
     <span class="source-label"><strong>${kindNames[kind]}</strong><small>${lastSync}</small></span>
     <span class="badge ${esc(state.state)}">${stateNames[state.state]||'等待同步'}</span>${icon('down')}
    </button>
    <button class="icon-button" data-action="sync" data-scope="${kind}" title="同步${kindNames[kind]}"
            aria-label="同步${kindNames[kind]}" ${busy?'disabled':''}>${icon('refresh',busy?'spin':'')}</button>
   </div>
   ${state.warning?`<div class="warning-box ${state.state==='error'?'error':''}">${icon('alert')}<span>${esc(state.warning)}</span></div>`:''}
   <div class="source-detail" id="source-${kind}" hidden>
    <div class="source-mode">${mode}</div>
    <dl class="source-meta">
     <div><dt>学校姓名</dt><dd>${esc(identity)}</dd></div>
     <div><dt>学号</dt><dd>${esc(id)}</dd></div>
     <div><dt>学期总计</dt><dd>${calendar?.occurrences??'—'} ${kind==='exam'?'场考试':'课次'}</dd></div>
     <div><dt>成功来源</dt><dd>${esc(sourceNames[state.active_source]||'尚未拉取')}</dd></div>
     <div><dt>最近尝试</dt><dd>${state.last_attempt?fmt(state.last_attempt,true):'尚未尝试'}</dd></div>
     <div><dt>上次成功</dt><dd>${lastSync}</dd></div>
     <div><dt>下次自动同步</dt><dd>${state.enabled?fmt(state.next_run,true):'未开启'}</dd></div>
    </dl>
    <div class="source-bottom">
     <button class="text-button" data-page="logs">查看同步记录 ${icon('arrow')}</button>
     ${kind==='teaching'&&settings.mode!=='jw'?`<button class="text-button" data-action="app-init">${settings.has_app_token?'重新获取 App Token':'获取 App Token'}</button>`:''}
    </div>
   </div>
  </article>`;
}
function examCountdown(dateText){
 const diff=Math.round((new Date(dateText+'T00:00:00+08:00')-new Date(today()+'T00:00:00+08:00'))/86400000);
 if(diff<0)return {label:'已结束',cls:'past'};
 if(diff===0)return {label:'今天',cls:'soon'};
 if(diff===1)return {label:'明天',cls:'soon'};
 if(diff<=7)return {label:diff+' 天后',cls:'soon'};
 return {label:diff+' 天后',cls:''};
}
function agendaRows(rows,{dates=false,countdown=false}={}){
 return rows.map(row=>{
  const weekday=dayName.format(shifted(row.date,0)).replace('星期','周');
  const time=row.startLocal.slice(11,16);
  const detail=row.kind==='exam'
    ?[row.location||'考场待定',row.campus,row.examName,row.examMode]
    :[row.location,row.teacher,row.projectName!==row.name?row.projectName:''];
  const meta=detail.filter(Boolean).join(' · ');
  const cd=countdown?examCountdown(row.date):null;
  return `<button type="button" class="agenda-row ${row.kind}" data-action="edit-lesson"
       data-kind="${row.kind}" data-id="${esc(row.occurrenceId)}" aria-haspopup="dialog">
    ${dates?`<span class="agenda-date">${row.date.slice(5).replace('-','.')}<small>${weekday}${countdown?' · 第'+row.week+'周':''}</small></span>`:''}
    <span class="agenda-time">${time}<small>${row.endLocal.slice(11,16)}</small></span>
    <span class="agenda-course"><strong>${esc(row.name)}</strong>
     ${meta?`<small>${row.location?icon('place'):''}${esc(meta)}</small>`:''}
     ${row.conflictFields?.length||row.timeOverlap?`<small class="pending">${row.timeOverlap?'时间重叠':'待核对'}</small>`:''}
    </span>
    ${cd?`<span class="exam-countdown ${cd.cls}">${cd.label}</span>`:`<span class="kind-label">${kindMark(row.kind)}${shortKind[row.kind]}</span>`}
    ${icon('chevron')}
   </button>`;
 }).join('');
}
function upcomingExamsSection(){
 const exams=data.occurrences.filter(row=>row.kind==='exam');
 const upcoming=exams.filter(row=>row.date>=today()).slice(0,6);
 if(!exams.length)return '';
 const rows=upcoming.map(row=>{
  const cd=examCountdown(row.date);
  return `<button type="button" class="exam-row" data-action="edit-lesson" data-kind="exam" data-id="${esc(row.occurrenceId)}" aria-haspopup="dialog">
    <span class="exam-day">${row.date.slice(5).replace('-','.')}</span>
    <span><strong>${esc(row.name)}</strong><small>${row.startLocal.slice(11,16)}–${row.endLocal.slice(11,16)} · ${esc(row.location||'考场待定')}</small></span>
    <span class="exam-countdown ${cd.cls}">${cd.label}</span>
   </button>`;
 }).join('');
 return `<section class="exams ruled">
   <div class="section-title"><h2>近期考试</h2><button class="text-button" data-action="view-exams">全部 ${exams.length} 场 ${icon('arrow')}</button></div>
   ${rows||'<p class="muted">本学期考试已结束</p>'}
  </section>`;
}
function monthCalendar(){
 const current=today();
 const selected=agendaDate||current;
 const first=(calendarMonth||selected.slice(0,7))+'-01';
 const month=Number(first.slice(5,7));
 const mondayOffset=(new Date(first+'T00:00:00Z').getUTCDay()+6)%7;
 const counts=new Map();
 for(const {date} of data.occurrences)counts.set(date,(counts.get(date)||0)+1);
 const tabStop=selected.slice(0,7)===first.slice(0,7)?selected:first;
 const dates=Array.from({length:42},(_,i)=>{
  const date=dateISO(shifted(first,i-mondayOffset));
  const outside=Number(date.slice(5,7))!==month;
  const count=counts.get(date)||0;
  return `<button type="button" data-action="agenda-date" data-date="${date}" tabindex="${tabStop===date?0:-1}"
    class="calendar-date ${outside?'outside':''} ${count?'occupied':''}"
    aria-label="${date}，${count} 项安排" aria-pressed="${date===selected}" ${date===current?'aria-current="date"':''}>
     <span>${Number(date.slice(8))}</span>
   </button>`;
 });
 return `<div class="calendar-bar">
    <h2>${first.slice(0,4)} 年 ${month} 月</h2>
    <div>
     <button class="icon-button" data-action="prev-month" aria-label="上个月">${icon('chevron','back')}</button>
     <button class="text-button" data-action="agenda-date" data-date="${today()}">今天</button>
     <button class="icon-button" data-action="next-month" aria-label="下个月">${icon('chevron')}</button>
    </div>
   </div>
   <div class="month-grid">
    ${[...'一二三四五六日'].map(day=>`<span>${day}</span>`).join('')}
    ${dates.join('')}
   </div>`;
}
function featuredLesson(date){
 const now=new Date();
 const time=beijingClock.format(now);
 const current=today();
 const rows=data.occurrences.filter(row=>row.date===date);
 const upcoming=rows.find(row=>date>current||(date===current&&row.endLocal.slice(11,19)>time));
 const nextDay=date===current&&!upcoming?data.occurrences.find(row=>row.date>current):null;
 const row=upcoming||nextDay||rows.at(-1);
 const firstUse=!data.settings.student_id&&!data.occurrences.length;
 let label=date===current?'今日安排':'当日安排';
 let title=firstUse?'连接学校账户':'当天没有安排';
 let action=firstUse?'data-page="settings"':'data-action="new-lesson"';
 let details=firstUse?'设置学号与同步来源':'手动添加课程或考试';
 if(row){
  const exam=row.kind==='exam';
  const active=upcoming&&date===current&&row.startLocal.slice(11,19)<=time;
  if(active)label='正在进行';
  else if(!upcoming&&!nextDay)label=date===current?'今日已结束':'当日最后一项';
  else if(date===current)label=exam?'下一场考试':'下一节课';
  else label='当日第一项';
  title=row.name;
  action=`data-action="edit-lesson" data-kind="${row.kind}" data-id="${esc(row.occurrenceId)}" aria-haspopup="dialog"`;
  const location=row.location||(exam?'考场待定':'');
  if(nextDay)label+='  ·  '+Number(row.date.slice(5,7))+' 月 '+Number(row.date.slice(8))+' 日';
  details=`<span>${icon('clock')}${row.startLocal.slice(11,16)} – ${row.endLocal.slice(11,16)}</span>
   ${location?`<span>${icon('place')}${esc(location)}</span>`:''}`;
 }
 return `<button type="button" class="featured" ${action}>
   <span class="feature-copy">
    <span class="feature-label">${label}</span>
    <strong>${esc(title)}</strong>
    <span class="feature-details">${details}</span>
   </span>
   <canvas class="paper-wheel" width="844" height="844" aria-hidden="true"></canvas>
   <span class="feature-open">${icon('diagonal')}</span>
  </button>`;
}
function agenda(){
 const start=agendaDate||today();
 const end=dateISO(shifted(start,showSevenDays?6:0));
 const rows=data.occurrences.filter(row=>row.date>=start&&row.date<=end);
 const caption=start===today()?'今日安排':'当日安排';
 const seven=start===today()?'未来七天':'连续七天';
 return `<div class="section-title">
    <div class="agenda-actions">
     <button data-action="agenda-range" data-range="day" aria-pressed="${!showSevenDays}">${caption}</button>
     <button data-action="agenda-range" data-range="week" aria-pressed="${showSevenDays}">${seven}</button>
    </div>
    <button class="text-button" data-action="full-timetable">完整课表 ${icon('arrow')}</button>
   </div>
   <div class="agenda ${showSevenDays?'with-dates':''}">${rows.length?agendaRows(rows,{dates:showSevenDays}):
    `<div class="empty">${icon('calendar')}${showSevenDays?'这七天暂无课程或考试':'当天暂无课程或考试'}
      <button class="text-button" data-action="new-lesson">${icon('plus')}新增安排</button></div>`}</div>`;
}
let renderedDate='',featuredMinute=0,currentFeature='';
function overview(){
 const running=Object.values(data.states).some(s=>['running','queued'].includes(s.state));
 const combined=data.calendars.combined;
 const config=data.settings.config;
 const school=config.school_profile==='custom'?config.school_custom?.name:'山东理工大学';
 const date=agendaDate||today();
 const [year,month,day]=date.split('-');
 const inTerm=date>=config.week1_monday&&date<dateISO(shifted(config.week1_monday,config.maxWeekNumber*7));
 const period=inTerm?'第 '+weekOf(date)+' 教学周':'学期外';
 featuredMinute=Math.floor(Date.now()/60000);
 currentFeature=featuredLesson(date);
 return `<header class="overview-heading">
   <div class="date-title">
    <h1 aria-label="${year}年${month}月${day}日">${Number(month)}<span>月</span>${Number(day)}<span>日</span></h1>
    <span class="weekday">${dayName.format(shifted(date,0))}</span>
    <span class="period">${period}</span>
   </div>
   <div class="hero-actions">
    <button class="button" data-page="subscriptions">${icon('link')}订阅日历</button>
    <button class="button solid" aria-label="同步全部课表" data-action="sync" data-scope="all" ${running?'disabled':''}>
     ${icon('refresh',running?'spin':'')}<span>${running?'正在同步':'同步'}<span class="desktop-only">${running?'':'全部课表'}</span></span>
    </button>
   </div>
  </header>
  <div class="overview-grid">
   <section class="calendar-panel" aria-label="选择日程日期">
    <button class="mobile-month" data-action="toggle-month" aria-expanded="false" aria-controls="month-calendar">
     ${icon('calendar')}${year} 年 ${Number(month)} 月 ${icon('down')}
    </button>
    <div id="month-calendar">${monthCalendar()}</div>
    <div class="calendar-caption">${esc(school)}<span>${termLabel(config.term)}</span></div>
   </section>
   <div class="schedule-column">
    ${currentFeature}
    <section id="agenda">${agenda()}</section>
    ${upcomingExamsSection()}
   </div>
   <section class="sync-panel">
    <div class="section-title"><h2>课表同步</h2><button class="text-button" data-action="sync-settings">${icon('settings')}设置</button></div>
    ${kinds.map(sourceCard).join('')}
    <div data-shared-sync-notice>${sharedSyncNotice()}</div>
    <div data-shared-jw-notice>${sharedJwSyncNotice()}</div>
    <button class="combined-link" data-page="subscriptions">${icon('link')}<span>${combined?`聚合课表 · 共 ${combined.occurrences} 项安排`:'首次同步后生成聚合订阅'}</span>${icon('arrow')}</button>
    ${combined?.overlaps?`<button class="warning-box" data-action="overlaps">${icon('alert')}${combined.overlaps} 处时间重叠，查看安排 ${icon('arrow')}</button>`:''}
   </section>
  </div>`;
}
function filters(active,attr,values){
 return `<div class="filters">${values.map(([value,label])=>`<button class="filter" aria-pressed="${active===value}" data-${attr}="${value}">${label}</button>`).join('')}</div>`;
}
function lessonTile(row){
 const exam=row.kind==='exam';
 const flags=[];
 if(row.conflictFields?.length)flags.push('待核对');
 else if(row.origin==='manual')flags.push('手动新增');
 else if(row.origin==='override')flags.push('已修改');
 if(row.timeOverlap)flags.push('时间重叠');
 const meta=exam?[row.location||'考场待定',[row.examName,row.examMode].filter(Boolean).join(' · ')]
  :[row.location,[row.teacher,`第 ${row.startPeriod}–${row.endPeriod} 节`].filter(Boolean).join(' · ')];
 return `<button type="button" class="lesson ${row.kind}" data-action="edit-lesson" data-kind="${row.kind}"
             data-id="${esc(row.occurrenceId)}" aria-haspopup="dialog" aria-expanded="${editingLessonKey===row.kind+':'+row.occurrenceId}">
   <span class="lesson-time">${row.startLocal.slice(11,16)}–${row.endLocal.slice(11,16)}</span>
   <strong>${esc(row.name)}</strong>
   <span class="lesson-location">${meta.filter(Boolean).map(esc).join('<br>')}</span>
   <span class="kind-label">${kindMark(row.kind)}${shortKind[row.kind]}
     ${flags.length?`<small class="${row.conflictFields?.length||row.timeOverlap?'pending':''}">${flags.join(' · ')}</small>`:''}
   </span>
  </button>`;
}
function timetable(){
 const config=data.settings.config;
 week=Math.max(1,Math.min(week,config.maxWeekNumber));
 const start=dateISO(shifted(config.week1_monday,(week-1)*7));
 const end=dateISO(shifted(start,6));
 const create=`<button type="button" class="button solid lesson-create" data-action="new-lesson" aria-label="手动新建课程或考试"
    aria-haspopup="dialog" aria-expanded="${editingLessonKey==='new'}">${icon('plus')}新增安排</button>`;
 const conflicts=data.occurrences.filter(r=>r.conflictFields?.length);
 let html=pageHeading('我的课表',termLabel(config.term)+'　/　'+start.slice(5).replace('-','.')+' – '+end.slice(5).replace('-','.'),create);
 if(conflicts.length)html+=`<section class="conflict-summary">
   <strong>${conflicts.length} 次课程安排待核对</strong><p>学校安排有变更，已保留你的修改。点击课程比较并选择。</p>
   <div>${conflicts.map(r=>`<button class="button small" data-action="edit-lesson" data-kind="${r.kind}" data-id="${esc(r.occurrenceId)}">${esc(r.name)} · ${esc(r.date)}</button>`).join('')}</div>
  </section>`;
 html+=`<div class="week-controls">
   <div class="week-select">
    <button class="icon-button" data-action="prev-week" aria-label="上一周" ${week===1?'disabled':''}>${icon('chevron','back')}</button>
    <select id="week-select" aria-label="教学周">
     ${Array.from({length:config.maxWeekNumber},(_,i)=>`<option value="${i+1}" ${week===i+1?'selected':''}>第 ${i+1} 教学周</option>`).join('')}
    </select>
    <button class="icon-button" data-action="next-week" aria-label="下一周" ${week===config.maxWeekNumber?'disabled':''}>${icon('chevron')}</button>
    <button class="button small" data-action="current-week">本周</button>
   </div>
   ${filters(kindFilter,'kind-filter',[['all','全部'],['teaching','教学'],['lab','实验'],['exam','考试']])}
  </div>`;
 if(kindFilter==='exam'){
  const exams=data.occurrences.filter(r=>r.kind==='exam');
  html+=`<section class="agenda with-dates exam-list"><h2>本学期考试</h2>
    ${exams.length?agendaRows(exams,{dates:true,countdown:true}):`<div class="empty">${icon('clock')}本学期暂无考试安排。可同步考试课表或手动添加。</div>`}
   </section>`;
 }
 const rows=data.occurrences.filter(row=>row.date>=start&&row.date<=end&&(kindFilter==='all'||row.kind===kindFilter));
 const startTime=row=>row.startLocal.slice(11,16);
 const slots=[...new Set(rows.map(startTime))].sort();
 const times=slots.map(time=>`<time class="time-marker">${time}</time>`).join('');
 const axis=times?`<div class="time-axis"><span>开始</span>${times}</div>`:'';
 const days=Array.from({length:7},(_,day)=>{
  const date=dateISO(shifted(start,day));
  const entries=rows.filter(row=>row.date===date);
  const cells=slots.map(time=>{
   const lessons=entries.filter(row=>startTime(row)===time);
   return `<div class="lesson-slot">${lessons.map(lessonTile).join('')}</div>`;
  });
  return `<section class="day-column ${date===today()?'today':''}">
    <h2 class="day-heading"><span>周${'一二三四五六日'[day]}</span><strong>${date.slice(8)}</strong></h2>
    <div class="day-schedule">${cells.join('')}${entries.length?'':'<div class="no-lesson">无安排</div>'}</div>
   </section>`;
 });
 return html+`<div class="week-grid" style="--slots:${slots.length+1}">${axis}${days.join('')}</div><p class="help-note">点击安排可查看或编辑。时间均为北京时间，课程与考试以学校公布的安排为准。</p>`;
}
function subscriptionInstructions(){
 return `<details class="subscription-guide">
   <summary>如何在手机上订阅课表？ ${icon('down')}</summary>
   <div class="guide-grid">
    <article><h3>iPhone / iPad</h3>
     <ol><li>复制需要的订阅地址，通常选择聚合课表。</li><li>打开“日历”App，在“日历”列表选择“添加日历” → “添加订阅日历”。</li><li>粘贴地址，按提示完成订阅。</li></ol>
     <p>Mac 用户在“日历”中选择“文件” → “新建日历订阅”，粘贴相同地址。</p>
     <a class="about-link" href="https://support.apple.com/zh-cn/guide/iphone/iph3d1110d4/ios" target="_blank" rel="noopener noreferrer">Apple 官方说明 ↗</a>
    </article>
    <article><h3>Android</h3>
     <ol><li>在日历应用选择“从网址订阅”或“网络日历”，粘贴地址。</li><li>也可用 ICSx⁵ 添加订阅地址，设置刷新间隔。</li><li>允许日历权限后，在日历应用中勾选订阅。需要时开启后台同步。</li></ol>
     <a class="about-link" href="https://icsx5.bitfire.at/" target="_blank" rel="noopener noreferrer">ICSx⁵ 官方说明 ↗</a>
    </article>
   </div>
   <p class="help-note">手机须能访问订阅地址。局域网地址需要连接同一网络。已订阅聚合课表时，单独订阅会重复显示。</p>
  </details>`;
}
function subscriptions(){
 return pageHeading('订阅日历','复制地址添加至日历应用，或下载 .ics 文件一次性导入。')+`
  <div class="subscription-tabs" role="tablist" aria-label="日历订阅方式">
   ${['ics','caldav'].map(tab=>`<button id="${tab}-tab" role="tab" aria-controls="${tab}-panel" aria-selected="${subscriptionTab===tab}" tabindex="${subscriptionTab===tab?0:-1}" data-subscription-tab="${tab}">${tab==='ics'?'ICS':'CalDAV'} 订阅</button>`).join('')}
  </div>
  <section id="ics-panel" role="tabpanel" aria-labelledby="ics-tab" ${subscriptionTab==='ics'?'':'hidden'}>
   ${icsSubscriptions()}${subscriptionInstructions()}
   <section id="widget-token-panel" aria-label="小组件 Token 管理" aria-live="polite">${widgetTokenCard()}</section>
  </section>
  <section id="caldav-panel" role="tabpanel" aria-labelledby="caldav-tab" ${subscriptionTab==='caldav'?'':'hidden'}>
   <div class="empty">${icon('clock')}CalDAV 正在开发，可先使用 ICS 订阅。</div>
  </section>`;
}
function maskLink(link){
 return (link||'').replace(/\/cal\/[^/]+\//,'/cal/••••••••/');
}
function icsSubscriptions(){
 const names={combined:'COMBINED',teaching:'TEACHING',lab:'LABORATORY',exam:'EXAMINATION'};
 const rows=['combined',...kinds].map(kind=>{
  const cal=data.calendars[kind];
  const unit=kind==='exam'?' 场考试 · ':kind==='combined'?' 项安排 · ':' 课次 · ';
  const link=esc(data.links[kind]);
  return `<article class="subscription-card">
    <div><h2 title="${names[kind]}">${kindMark(kind)}${kindNames[kind]}</h2><p>${cal?cal.occurrences+unit+fmt(cal.updated_at,true):'首次同步成功后可用'}</p></div>
    <div class="private-link">
     <input type="text" readonly spellcheck="false" data-action="select-link" aria-label="${kindNames[kind]}订阅地址" value="${esc(maskLink(data.links[kind]))}">
     <button class="icon-button" type="button" data-action="reveal-link" data-kind="${kind}" aria-label="显示${kindNames[kind]}订阅地址" aria-pressed="false" ${link?'':'disabled'}>${icon('eye')}</button>
    </div>
    <div class="subscription-actions">
     <button class="button small ${kind==='combined'?'solid':''}" data-action="copy-link" data-kind="${kind}" ${cal?'':'disabled'}>${icon('copy')}复制地址</button>
     <a class="button small" ${cal?`href="${link}" download="${kind}.ics"`:'aria-disabled="true"'}>${icon('download')}下载 .ics</a>
     <button class="text-button" data-action="rotate-link" data-kind="${kind}">更换私密链接</button>
    </div>
   </article>`;
 });
 return `<div class="subscription-grid">${rows.join('')}</div>
  <p class="help-note">订阅将读取最近一次同步成功的课表，刷新时间由日历应用决定。持有链接即可查看课表，请妥善保管。</p>`;
}
function widgetTokenCard(){
 const status=widgetStatus,disabled=widgetBusy||!status;
 return `<article class="subscription-card widget-token-card"><div><h2>小组件 Token</h2><p>${widgetBusy?'正在处理…':widgetError?esc(widgetError):status?.configured?'已启用 · '+fmt(status.createdAt,true):status?'尚未生成':'正在读取状态…'}</p></div><div><p class="widget-token-description">读取教学、实验与考试课表，供桌面小组件使用。长期有效。</p><div class="subscription-link">/api/widget/v1/timetable?days=3&amp;offset=0</div><div class="subscription-actions"><div><button class="button small solid" data-action="widget-generate" ${disabled?'disabled':''}>${icon('lock')}${status?.configured?'更换 Token':'生成 Token'}</button>${status?.configured?`<button class="button small danger" data-action="widget-revoke" ${widgetBusy?'disabled':''}>撤销 Token</button>`:''}${widgetError?'<button class="button small" data-action="widget-retry">重试</button>':''}</div><small>仅限本账户 · 课表只读</small></div><p class="help-note">Token 只在生成时显示一次，请妥善保存。更换或撤销后，旧 Token 立即失效；日历订阅链接独立保留。</p></div></article>`;
}
function updateWidgetCard(){const panel=$('#widget-token-panel');if(panel)panel.innerHTML=widgetTokenCard();}
async function loadWidgetStatus(){
 const request=++widgetRequest,owner=data?.user.id;widgetStatus=null;widgetError='';widgetBusy=true;updateWidgetCard();
 try{const status=await api('/api/widget/token');if(request===widgetRequest&&data?.user.id===owner)widgetStatus=status;}
 catch(error){if(request===widgetRequest&&data?.user.id===owner)widgetError=error.message;}
 finally{if(request===widgetRequest){widgetBusy=false;updateWidgetCard();}}
}
async function changeWidgetToken(action){
 if(widgetBusy)return;
 const request=++widgetRequest,owner=data?.user.id;widgetBusy=true;updateWidgetCard();
 try{
  const result=await api('/api/widget/token',{method:'POST',body:JSON.stringify({action})});
  if(request!==widgetRequest||data?.user.id!==owner)return;
  widgetError='';
  if(action==='rotate'){
   widgetStatus={configured:true,createdAt:result.createdAt};
   modal('保存你的小组件 Token','<p>仅本次显示。请复制到小组件的安全存储中；关闭后无法再次查看。</p><label class="form-stack">Token<textarea id="widget-token-secret" class="widget-token-secret" rows="2" readonly spellcheck="false" autocomplete="off" aria-label="新生成的小组件 Token"></textarea></label>','<button class="button primary" data-action="widget-copy">'+icon('copy')+'复制 Token</button>');
   $('#widget-token-secret').value=result.token;
  }else{widgetStatus={configured:false};$('#modal').close();toast('小组件 Token 已撤销');}
 }finally{if(request===widgetRequest){widgetBusy=false;updateWidgetCard();}}
}
function clearWidgetSecret(){const secret=$('#widget-token-secret');if(secret){secret.value='';secret.remove();}}
function logs(){
 const rows=data.logs.filter(r=>logFilter==='all'||r.category===logFilter);
 const tabs=filters(logFilter,'log-filter',[['school','学校拉取'],['sync','转换与同步'],['delivery','订阅访问'],['all','全部']]);
 return pageHeading('同步记录','学校拉取、日历更新与订阅访问的最近记录。')+tabs+`
  <div class="log-list">${rows.map(row=>`<div class="log-row ${row.level==='error'?'error':''}">
    <time>${fmt(row.created_at)}</time>
    <span class="log-event"><i class="log-dot ${esc(row.level)}"></i>${esc(kindNames[row.kind]||row.kind)}</span>
    <span>${esc(row.message)}</span>
   </div>`).join('')||`<div class="empty">${icon('activity')}${logFilter==='school'?'尚未向学校平台发起拉取。':'这个分类还没有记录。'}</div>`}</div>`;
}
const platformNames={app:'校园 App',jw:'教务系统',lab:'实验平台'};
function platformStatus(platform){return ['test','login'].map(action=>{const result=data.platform_checks?.[platform]?.[action];return `<div class="platform-result ${esc(result?.state||'idle')}"><strong>${action==='test'?'课表拉取测试':platform==='app'?'token 获取':'登录验证'}</strong><span>${esc(result?.message||(action==='test'?'尚未测试':platform==='app'?'尚未获取 token':'尚未登录验证'))}</span>${result?`<small>${fmt(result.checked_at)}${result.identity_name?' · '+esc(result.identity_name):''}${result.identity_id?' · '+esc(result.identity_id):''}</small>`:''}</div>`}).join('');}
function platformControls(){return `<div class="form-section"><h3>平台测试与登录</h3><p class="field-help">测试会拉取课表并显示课次数。教务和实验使用学校账户页填写的凭据，留空时复用已保存值。测试不会保存凭据或更新订阅。</p><div class="platform-list">${['app','jw','lab'].map(platform=>`<section class="platform-card"><div class="platform-heading"><strong>${platformNames[platform]}</strong><span>${platform==='app'?'教学 · App':platform==='jw'?'教学 · 独立密码':'实验 · 统一门户'}</span></div><div class="platform-actions"><button type="button" class="button small" data-action="platform-test" data-platform="${platform}" aria-label="测试${platformNames[platform]}课表拉取">${icon('activity')}测试课表拉取</button><button type="button" class="button small primary" data-action="platform-login" data-platform="${platform}" aria-label="${platform==='app'?'登录校园 App获取token':'登录'+platformNames[platform]}">${icon('lock')}${platform==='app'?'登录获取 token':'登录'}</button></div><div data-platform-status="${platform}" aria-live="polite">${platformStatus(platform)}</div>${platform==='app'?'<p class="field-help">App 登录仅获取 token。测试和同步直接使用 token；缺失或失效不会自动重新登录。获取新 token 可能使手机 App 退出，操作前会再次提示。</p>':''}</section>`).join('')}</div></div>`;}
function updatePlatformStatuses(){if(page!=='settings'||!data)return;$$('[data-shared-sync-notice]').forEach(el=>el.innerHTML=sharedSyncNotice());$$('[data-shared-jw-notice]').forEach(el=>el.innerHTML=sharedJwSyncNotice());const busy=Object.values(data.platform_checks||{}).some(group=>Object.values(group).some(result=>result.state==='running'))||Object.values(data.states).some(state=>['queued','running'].includes(state.state));$$('[data-platform-status]').forEach(el=>el.innerHTML=platformStatus(el.dataset.platformStatus));$$('[data-action=platform-test],[data-action=platform-login]').forEach(el=>el.disabled=busy);}
async function platformAction(platform,action,ack=false){const form=$('#settings-form'),values=form?Object.fromEntries(new FormData(form)):{};const body={...schoolFormValues(values),...Object.fromEntries(['student_id','campus_password','jw_password','app_token'].filter(key=>key in values).map(key=>[key,values[key]]))};if(ack)body.ack_app_relogin=true;await api(`/api/platforms/${platform}/${action}`,{method:'POST',body:JSON.stringify(body)});if(action==='login'&&form){['campus_password','jw_password','app_token'].forEach(name=>form.elements[name].value='');}await refresh();updatePlatformStatuses();toast(action==='test'?'正在验证登录并拉取课表':'正在验证学校登录');}
function sharedSyncEnabled(){
 const s=data?.settings,states=data?.states;
 return !!(s&&states&&['app','auto'].includes(s.mode)&&s.has_app_token&&!s.app_token_invalid&&states.teaching.enabled&&states.lab.enabled&&states.teaching.interval_minutes===states.lab.interval_minutes);
}
function sharedSyncNotice(){return sharedSyncEnabled()?`<div class="shared-sync-notice" role="status">${icon('link')}<div><strong>已启用两份课表合并同步</strong><p>教学与实验更新间隔相同。每轮复用 App token，实验平台仅登录一次，随后拉取两份课表。点击任一同步按钮也会一起更新；不会自动重新登录 App。</p></div></div>`:'';}
function sharedJwSyncEnabled(){
 const s=data?.settings,states=data?.states;
 const usesJw=s&&(s.mode==='jw'||(s.mode==='auto'&&s.app_token_invalid));
 return !!(usesJw&&s.has_jw_password&&states?.teaching?.enabled&&states?.exam?.enabled&&states.teaching.interval_minutes===states.exam.interval_minutes);
}
function sharedJwSyncNotice(){return sharedJwSyncEnabled()?`<div class="shared-sync-notice exam-shared" role="status">${icon('link')}<div><strong>已启用教务教学与考试合并同步</strong><p>教学（教务模式）与考试更新间隔相同。每轮自动复用同一次教务登录，同时拉取教学与考试安排，减少重复登录。</p></div></div>`:'';}
function schoolFormValues(values){const result={school_profile:values.school_profile||data.settings.config.school_profile||'sdut'};if(result.school_profile==='custom')result.school_custom=Object.fromEntries(Object.entries(values).filter(([key])=>key.startsWith('school_custom.')).map(([key,value])=>[key.slice(14),value]));if(values.period_times!==undefined)result.period_times=values.period_times;return result;}
function schoolSettings(){
 const c=data.settings.config,selected=c.school_profile||'sdut',custom=c.school_custom||{};
 const parameterDefaults={app_exchange_path:'/sys/security/login_sdutapp',app_client_version:'3.2.0',jw_campus_id:'1',lab_cas_entry:'/zxcas'};
 const field=(key,label,placeholder='',note='')=>`<label>${label}<input name="school_custom.${key}" type="${['app_origin','app_h5_base','jw_base','lab_base','sso_base'].includes(key)?'url':'text'}" value="${esc(custom[key]??parameterDefaults[key]??'')}" placeholder="${esc(placeholder)}" maxlength="${key==='name'?80:500}" ${key==='name'?'required':''} autocomplete="off">${note?`<span class="field-help">${note}</span>`:''}</label>`;
 return `<section class="panel school-panel"><h2>学校账户</h2><label class="school-selector">学校<select name="school_profile" id="school-profile"><option value="sdut" ${selected==='sdut'?'selected':''}>山东理工大学</option><option value="custom" ${selected==='custom'?'selected':''}>自定义</option></select></label><details class="school-help"><summary>平台兼容性与自定义说明</summary><p class="panel-description">自定义适用于与现有适配器使用相同协议的平台。同一厂商的不同版本、登录方式或返回格式仍可能需要单独适配。</p><div class="vendor-summary"><span>App：联奕系移动校园 + 兼容课表 H5</span><span>教务：正方新教务系统</span><span>实验：中新天达 ZXTD + 金智 CAS 风格认证</span></div><p class="field-help">App 与实验厂商归属按接口特征识别，须以本校合同或官方说明核实；“同厂商”不等于已验证兼容。只有山东理工大学已完成真实接口验收。</p></details><fieldset id="custom-school-fields" ${selected==='custom'?'':'hidden disabled'}>${field('name','学校名称','填写你的学校名称')}<div class="custom-platform-grid"><section class="custom-platform"><h3>教学 · 校园 App</h3><p class="field-help">适配 mobileapi_ydxy 登录与当前课表 H5 数据结构。</p><div class="form-stack">${field('app_origin','App 服务地址','https://mcp.example.edu.cn:8080','填写协议、域名及端口，不带接口路径；旧版接口可使用 HTTP。')}${field('app_h5_base','课表 H5 API 基址','https://schedule.example.edu.cn/schedule/api','需要完整 API 前缀，不能填写课表页面网址。')}${field('app_school_id','学校代码','从学校 App 请求中获取')}${field('app_yyid','课表应用编号 YYID','从学校 App 应用列表获取')}${field('app_exchange_path','换取 token 的接口路径','','可按同协议学校实际路径修改，不能带域名。')}${field('app_client_version','客户端版本')}</div></section><section class="custom-platform"><h3>教学 · 教务系统</h3><p class="field-help">正方新教务：RSA 登录、kbList/jcs/zcd 课表接口。</p><div class="form-stack">${field('jw_base','教务系统基址','https://jw.example.edu.cn/jwglxt','保留 /jwglxt 等部署前缀，不带 login_slogin.html。')}${field('jw_campus_id','校区编号','','用于查询节次时间；学期编码在下方单独设置。')}</div></section><section class="custom-platform"><h3>实验 · 统一门户</h3><p class="field-help">ZXTD 签名分页接口 + 当前 AES-CBC CAS 登录表单，仅适配相同接口与签名版本。</p><div class="form-stack">${field('lab_base','实验平台 API 基址','https://lab.example.edu.cn','填写接口站点及部署前缀，不带 /TEACH/# 等页面路由。')}${field('lab_cas_entry','实验 CAS 入口路径')}${field('sso_base','统一认证基址','https://auth.example.edu.cn/authserver','与实验域名分别填写，保留 /authserver 等前缀。')}</div></section></div><details class="school-help clock-editor"><summary>核对本校作息时间</summary><p>目前填入已配置的作息时间；首次自定义沿用山理工参考时间。如本校不同，请修改后保存。每行填写“节次 开始时间 结束时间”，连续节次可写成 11-12 21:05 22:45。教学和实验共用此时间表。</p><label>节次与起止时间<textarea name="period_times" rows="11" spellcheck="false">${esc([...Object.entries(c.periods||{}),...Object.entries(c.period_ranges||{})].map(([key,times])=>key+' '+times.join(' ')).join('\n'))}</textarea></label></details><p class="school-change-note">修改服务地址、学校代码等连接参数后，原学校密码、token、身份与课表会清除，订阅地址也会更换。请重新填写本校凭据，避免把旧学校凭据用于新站点。仅修改显示名称不清除数据。</p><details class="school-help"><summary>参数怎么填</summary><p>只配置要使用的平台即可，未填写的平台会提示未配置，不会访问山东理工大学。地址来自本校已登录页面的网络请求，应用编号与学校代码来自 App 请求；默认接口路径只作参考。测试会使用当前填写的配置，完整拉取但不保存；保存或登录后，定时与手动同步使用各自账户已保存的学校配置。</p></details></fieldset></section>`;
}
function reminderSettings(c){
 const enabled=c.reminder_enabled!==false;
 return `<section class="panel reminder-panel" id="calendar-reminder-settings"><form id="reminder-form"><h2>日历提醒</h2><p class="panel-description">选择是否在上课或考试前提醒，以及提前多久。</p><label class="reminder-toggle" for="reminder-enabled"><span>提前提醒<small id="reminder-status">${enabled?'已开启':'已关闭'}</small></span><input class="reminder-switch" id="reminder-enabled" name="reminder_enabled" type="checkbox" role="switch" aria-controls="reminder-minutes" ${enabled?'checked':''}></label><label for="reminder-minutes">提前时长（分钟）<input id="reminder-minutes" name="reminder_minutes" type="number" min="1" max="10080" step="1" value="${esc(c.reminder_minutes??20)}" ${enabled?'required':'disabled'}><span class="field-help">可设置 1–10080 分钟（最多 7 天）。</span></label><p class="field-help reminder-help">保存后应用于教学、实验、考试及聚合订阅，日历客户端刷新后生效。</p><button type="submit" class="button primary small reminder-save">保存提醒设置</button></form></section>`;
}
const settingSections={school:'学校账户',schedule:'自动同步与学期',platforms:'平台测试',reminders:'日历提醒',security:'账户安全'};
let settingSection='school';
function showSettingSection(name){
 settingSection=name;
 for(const pane of $$('[data-pane]'))pane.hidden=pane.dataset.pane!==name;
 for(const tab of $$('[data-setting]'))tab.setAttribute('aria-pressed',tab.dataset.setting===name);
 $('.settings-save').hidden=!['school','schedule'].includes(name);
}

function syncPlan(kind){
 const state=data.states[kind]||{enabled:false,interval_minutes:360};
 const intervals=new Map([[30,'每 30 分钟'],[60,'每小时'],[360,'每 6 小时'],[720,'每 12 小时'],[1440,'每天']]);
 if(!intervals.has(state.interval_minutes))intervals.set(state.interval_minutes,'每 '+state.interval_minutes+' 分钟');
 return `<div class="plan">
   <label class="check-label">${kindMark(kind)}${kindNames[kind]}
    <input class="reminder-switch" type="checkbox" role="switch" name="${kind}_enabled" aria-label="${kindNames[kind]}自动同步" ${state.enabled?'checked':''}>
   </label>
   <select name="${kind}_interval" aria-label="${kindNames[kind]}更新间隔">
    ${[...intervals].map(([value,label])=>`<option value="${value}" ${state.interval_minutes===value?'selected':''}>${label}</option>`).join('')}
   </select>
   <small>${state.enabled?'下次同步 '+fmt(state.next_run,true):'未开启'}</small>
  </div>`;
}
function scheduleSettings(config){
 const periods=config.periods;
 const late=config.period_ranges?.['11-12']||(periods?.[11]&&periods?.[12]?[periods[11][0],periods[12][1]]:[]);
 return `<section class="panel">
    <h2>自动同步</h2><p class="panel-description">分别设置向学校拉取课表的间隔。</p>
    ${kinds.map(syncPlan).join('')}
    <div data-shared-sync-notice>${sharedSyncNotice()}</div>
    <div data-shared-jw-notice>${sharedJwSyncNotice()}</div>
   </section>
   <section class="panel term">
    <h2>学期与时间</h2>
    <div class="field-row">
     <label>学期<input name="term" value="${esc(config.term)}" pattern="[0-9]{4}-[0-9]{4}-[12]" required></label>
     <label>教务系统学期编码<input name="jw_semester_code" value="${esc(config.jw_semester_code)}" required></label>
     <label>第一周星期一<input name="week1_monday" type="date" value="${esc(config.week1_monday)}" required></label>
     <label>总周数<input name="maxWeekNumber" type="number" min="1" max="53" value="${config.maxWeekNumber}" required></label>
    </div>
    <p class="field-help">使用学校实际学期编码。单双周按学校排课生成，第 11–12 节为 ${esc(late.join(' – ')||'未配置')}（北京时间）。</p>
   </section>`;
}

function settings(){
 const s=data.settings;
 const security=s.recovery_enabled?'修改密保问题':'设置密保问题';
 const compactTitles={school:'账户',schedule:'同步',platforms:'测试',reminders:'提醒',security:'安全'};
 const sections=Object.entries(settingSections).map(([key,title])=>`<button type="button" data-setting="${key}" aria-label="${title}" aria-pressed="${key===settingSection}">
   <span class="setting-title">${title}</span><span class="setting-short">${compactTitles[key]}</span>
  </button>`);
 const pane=name=>`data-pane="${name}" ${settingSection===name?'':'hidden'}`;
 return pageHeading('账户与同步')+`<div class="settings-layout">
   <div class="settings-nav" role="group" aria-label="设置分类">${sections.join('')}</div>
   <div class="settings-content">
    <form id="settings-form">
     <div ${pane('school')}>
      ${schoolSettings()}
      <div class="form-stack">
       <div class="field-row">
        <label>学号<input name="student_id" value="${esc(s.student_id)}" autocomplete="off" placeholder="请输入学校学号" required></label>
        <label>教学课表来源<select name="mode">
         <option value="auto" ${s.mode==='auto'?'selected':''}>App 优先，Token 失效时转教务</option>
         <option value="app" ${s.mode==='app'?'selected':''}>仅校园 App</option>
         <option value="jw" ${s.mode==='jw'?'selected':''}>仅教务系统</option>
        </select></label>
       </div>
       <div class="field-row">
        <label>统一门户密码<input name="campus_password" type="password" autocomplete="new-password" placeholder="${s.has_campus_password?'已加密保存，留空保留':'请输入统一门户密码'}"><span class="field-help">用于校园 App 授权和实验平台登录。</span></label>
        <label>教务系统密码<input name="jw_password" type="password" autocomplete="new-password" placeholder="${s.has_jw_password?'已加密保存，留空保留':'请输入独立的教务密码'}"><span class="field-help">用于教务教学课表和考试安排同步。</span></label>
       </div>
       <label>校园 App Token（可选）<input name="app_token" type="password" autocomplete="off" placeholder="${s.has_app_token?'已加密保存，留空保留':'粘贴已有 Token 可避免重新登录 App'}">
        <span class="field-help">在“平台测试”中首次授权可能使手机 App 退出。定时更新只复用已有 Token。</span>
       </label>
      </div>
     </div>
     <div ${pane('schedule')}>${scheduleSettings(s.config)}</div>
     <div class="settings-save" ${['school','schedule'].includes(settingSection)?'':'hidden'}>
      <button type="submit" class="button primary">${icon('check')}保存设置</button>
      <span>同时保存学校账户、自动同步与学期。密码留空会保留已保存值。修改学号或学校连接参数会清除旧凭据、课表并更换订阅链接。</span>
     </div>
    </form>
    <section ${pane('platforms')} class="panel platform-panel">${platformControls()}</section>
    <div ${pane('reminders')}>${reminderSettings(s.config)}</div>
    <section ${pane('security')} class="panel security">
     <h2>站内账户</h2>
     <p class="panel-description">${esc(data.user.username)} · ${data.user.role==='admin'?'管理员':'普通用户'}。站内密码和学校密码分别管理。</p>
     <div class="source-bottom">
      <button class="button" data-action="change-password">修改站内密码</button>
      ${data.user.role==='user'?`<button class="button" data-action="setup-recovery">${security}</button>`:''}
      <button class="button danger" data-action="clear-credentials">清除学校凭据</button>
     </div>
    </section>
   </div>
  </div>`;
}
function debug(){
 return pageHeading('调试')+`<section class="panel">
   <label class="reminder-toggle"><span>在日历订阅访问日志中显示源 IP</span><input id="debug-source-ip" class="reminder-switch" type="checkbox" role="switch" ${data.settings.config.debug_source_ip?'checked':''}></label>
  </section>`;
}
function admin(){
 return pageHeading('用户管理','管理账户权限与可用状态。学校密码不会在这里展示。')+`
  <table class="admin-table">
   <thead><tr><th>账户</th><th>权限组</th><th>创建日期</th><th>状态</th><th>管理</th></tr></thead>
   <tbody>${adminUsers.map(user=>`<tr>
    <td>${esc(user.username)}<small>${esc(user.student_name||'未同步学校姓名')}</small></td>
    <td><select data-role-user="${user.id}" aria-label="${esc(user.username)}权限组">
     <option value="user" ${user.role==='user'?'selected':''}>普通用户</option>
     <option value="admin" ${user.role==='admin'?'selected':''}>管理员</option>
    </select></td>
    <td>${fmt(user.created_at,true)}</td><td>${user.disabled?'已停用':'可用'}</td>
    <td><button class="button small ${user.disabled?'':'danger'}" data-action="toggle-user" data-user="${user.id}" data-disabled="${user.disabled?'0':'1'}">${user.disabled?'启用':'停用'}</button></td>
   </tr>`).join('')}</tbody>
  </table>`;
}
function updatePanelContent(){
 const status=updateChecking?'checking':updateState?.status||'unknown';
 const current=updateState?.current_version||bootstrap?.version||'—';
 const latest=updateState?.latest_version;
 const labels={checking:'正在检测正式版本…',current:'当前已是最新正式版本',available:'发现新版本',error:'暂时无法检测更新',unknown:'尚未检测正式版本'};
 const detail=updateState?.message||'';
 return `<div class="about-update-panel" id="about-update-panel"><div class="about-update-copy"><span class="eyebrow">版本更新</span><p class="about-update-status" data-state="${esc(status)}">${esc(labels[status]||labels.unknown)}</p><small>当前版本 v${esc(current)}${latest?` · 最新版本 v${esc(latest)}`:''}</small>${detail?`<small class="about-update-message">${esc(detail)}</small>`:''}</div><div class="about-update-actions"><button class="button small" type="button" data-action="check-updates" ${updateChecking?'disabled':''}>${updateChecking?'检测中…':'检测更新'}</button>${status==='available'&&updateState?.release_url?`<a class="button small primary" href="${esc(updateState.release_url)}" target="_blank" rel="noopener noreferrer">查看发布页 ↗</a>`:''}</div></div>`;
}
function refreshAboutUpdatePanel(){const panel=$('#about-update-panel');if(panel)panel.outerHTML=updatePanelContent();}
function openAboutUpdates(){modal('关于与版本更新',aboutContent());if(!updateState&&!updateChecking)checkUpdates(false);}
function aboutContent(){return `<section class="panel about-card"><div class="about-identity"><span class="brand-mark" aria-hidden="true"><svg class="brand-symbol" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21c6-2 11-1 16 3 5-4 10-5 16-3v18c-6-2-11-1-16 3-5-4-10-5-16-3Z" fill="currentColor" fill-opacity=".07"/><path d="M24 24v18M12 27c3-.4 5 .1 8 1.7m-8 4.1c3-.4 5 .1 8 1.7m8-5.8c3-1.6 5-2.1 8-1.7m-8 7.5c3-1.6 5-2.1 8-1.7"/><circle cx="24" cy="12" r="4" fill="currentColor" fill-opacity=".16"/><path d="M24 3v2M14.8 7.3l1.6 1.1M33.2 7.3l-1.6-1.1M16 15.5l-1.8.8m17.8-.8 1.8.8"/></svg></span><div><span class="eyebrow">关于</span><h2>课间 · KOMA</h2><span class="muted">v${esc(bootstrap?.version||'—')}</span></div></div><p class="about-description">将学校的教学、实验与考试安排整理成日历订阅。自动同步更新，让每天的安排清楚、有序。</p><dl class="about-details"><div><dt>构建日期</dt><dd>${esc(buildDateLabel(bootstrap).replace(/^构建(?:于 |日期：)/,''))}</dd></div><div><dt>开发者</dt><dd>安稳</dd></div><div><dt>GitHub</dt><dd><a class="about-link" href="https://github.com/liuayueeryuan0313" target="_blank" rel="noopener noreferrer">liuayueeryuan0313 <span aria-hidden="true">↗</span></a></dd></div><div><dt>Telegram</dt><dd><a class="about-link" href="https://t.me/aweodev" target="_blank" rel="noopener noreferrer">@aweodev <span aria-hidden="true">↗</span></a></dd></div></dl>${updatePanelContent()}<p class="about-note">非学校官方工具，课程安排以学校公布的信息为准。</p></section>`;}
function buildDateLabel(info){
 const date=info?.build_date?new Date(info.build_date):null;
 if(!date||!Number.isFinite(date.getTime()))return '构建日期：待构建（开发预览）';
 return '构建于 '+new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
}
function renderAppMetadata(info){
 $$('[data-app-version]').forEach(el=>el.textContent='v'+(info?.version||'—'));
 $$('[data-build-date]').forEach(el=>{const label=buildDateLabel(info);el.textContent=label;el.title=label.startsWith('构建于 ')?'构建时间（北京时间）：'+fmt(info.build_date):'本地源码预览，正式构建时自动记录日期';});
 $$('.auth-build-info').forEach(el=>el.hidden=false);
}
function updateVersionBadge(){
 const version=bootstrap?.version||'—';
 $$('[data-app-version]').forEach(el=>el.textContent='v'+version);
 const state=updateChecking?'checking':updateState?.status||'unknown';
 for(const button of $$('.version-pill[data-action="open-about-updates"]')){
 button.dataset.state=state;button.setAttribute('aria-busy',String(updateChecking));
 $('.version-update-label',button).hidden=state!=='available';
 button.setAttribute('aria-label',`关于与版本更新，当前版本 v${version}，${state==='available'?'有新版本可更新':state==='current'?'已是最新正式版本':state==='checking'?'正在检测更新':'点击查看详情'}`);
 button.title=state==='available'?`发现 v${updateState.latest_version}，点击查看详情`:state==='current'?'已是最新正式版本，点击查看详情':'查看关于与版本更新';
 }
}
async function checkUpdates(){
 if(updateChecking)return;
 updateChecking=true;updateVersionBadge();refreshAboutUpdatePanel();
 try{updateState=await api('/api/updates');}
 catch(error){updateState={status:'error',message:error.message};}
 finally{updateChecking=false;updateVersionBadge();refreshAboutUpdatePanel();}
}
function renderAvatar(){
 const avatar=$('#account-avatar');if(!avatar||!data)return;
 const version=data.user.avatar_version||'',initial=(data.user.student_name||data.user.username).slice(0,1);
 if(avatar.dataset.avatarVersion===version&&avatar.dataset.initial===initial)return;
 avatar.dataset.avatarVersion=version;avatar.dataset.initial=initial;
 avatar.innerHTML=version?`<img src="/api/account/avatar?v=${esc(version)}" alt="">`:esc(initial);
}
function avatarEditor(){
 const version=data.user.avatar_version;
 modal('更换头像',`<form id="avatar-form" class="avatar-form"><div class="avatar-preview">${version?`<img src="/api/account/avatar?v=${esc(version)}" alt="头像预览">`:`<span>${esc((data.user.student_name||data.user.username).slice(0,1))}</span>`}</div><label class="button avatar-file">选择图片<input type="file" name="avatar" accept="image/png,image/jpeg,image/webp" aria-label="选择头像图片"></label><p class="field-help">PNG、JPG 或 WebP，最大 5 MB。自动居中裁剪。</p><p id="avatar-error" class="form-error" role="alert"></p><div class="avatar-actions"><button type="submit" class="button primary" disabled>保存</button>${version?'<button type="button" class="text-button" data-action="reset-avatar">恢复默认</button>':''}</div></form>`);
}
async function prepareAvatar(input){
 const form=input.form,file=input.files?.[0];if(!file)return;
 const selection=String(Number(form.dataset.selection||0)+1);form.dataset.selection=selection;
 const error=$('#avatar-error',form),save=$('[type=submit]',form);error.textContent='';save.disabled=true;delete form.dataset.image;
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5*1024*1024){error.textContent='请选择 5 MB 以内的 PNG、JPG 或 WebP 图片';return;}
 try{
  const bitmap=await createImageBitmap(file);
  if(!form.isConnected||form.dataset.selection!==selection){bitmap.close();return;}
  const canvas=document.createElement('canvas');canvas.width=canvas.height=192;
  const side=Math.min(bitmap.width,bitmap.height);
  canvas.getContext('2d').drawImage(bitmap,(bitmap.width-side)/2,(bitmap.height-side)/2,side,side,0,0,192,192);bitmap.close();
  const image=canvas.toDataURL('image/png');
  if(image.length>218480)throw Error();
  form.dataset.image=image;$('.avatar-preview',form).innerHTML=`<img src="${image}" alt="头像预览">`;save.disabled=false;
 }catch{if(form.isConnected&&form.dataset.selection===selection)error.textContent='图片无法读取，请换一张图片';}
}
function toggleSource(button){
 const details=document.getElementById(button.getAttribute('aria-controls'));
 details.hidden=!details.hidden;
 button.setAttribute('aria-expanded',String(!details.hidden));
}
function render(){
 if(!data)return;
 renderedDate=today();
 const adminUser=data.user.role==='admin';
 if(!adminUser&&page==='admin')page='overview';
 $('#account-name').textContent=data.user.student_name||data.user.username;
 $('#account-username').textContent=data.user.username;
 renderAvatar();
 $('#account-role').textContent=adminUser?'管理员':'普通用户';
 $('#admin-nav').hidden=!adminUser;
 document.title=labels[page]+' · 课间 KOMA';
 for(const button of $$('header.masthead [data-page]')){
  if(button.dataset.page===page)button.setAttribute('aria-current','page');
  else button.removeAttribute('aria-current');
 }
 const choosingDate=$('.mobile-month')?.getAttribute('aria-expanded')==='true';
 const openSources=$$('.source-toggle[aria-expanded="true"]').map(button=>button.dataset.scope);
 $('#content').innerHTML=({overview,timetable,subscriptions,logs,settings,debug,admin}[page]||overview)();
 if(page==='overview'){
  drawPaperWheel($('.featured canvas'));
  if(choosingDate)$('.mobile-month').setAttribute('aria-expanded','true');
  for(const button of $$('.source-toggle')){
   if(openSources.includes(button.dataset.scope))toggleSource(button);
  }
 }
 if(page==='settings')updatePlatformStatuses();
 enterPage();
 document.dispatchEvent?.(new Event('koma:render'));
}
async function navigate(next){
 if(next==='admin')adminUsers=(await api('/api/admin/users')).users;
 if(page==='settings'&&next==='settings')return;
 if(next==='settings')settingSection='school';
 page=next;
 render();
 window.scrollTo({top:0,behavior:'instant'});
 if(next==='subscriptions')await loadWidgetStatus();
}
function arrangementDetails(row){
 const isExam=row.kind==='exam'||row.activityType==='exam';
 return `<dl class="arrangement-details"><dt>${isExam?'考试':'课程'}</dt><dd>${esc(row.name)}</dd><dt>时间</dt><dd>${esc(row.date)} ${esc(row.startLocal?.slice(11,16))}–${esc(row.endLocal?.slice(11,16))}</dd><dt>${isExam?'考场与座号':'地点'}</dt><dd>${esc(row.location||'未填写')}</dd>${isExam?`${row.examName?`<dt>考试批次</dt><dd>${esc(row.examName)}</dd>`:''}${row.campus?`<dt>校区</dt><dd>${esc(row.campus)}</dd>`:''}${row.examMode?`<dt>考试方式</dt><dd>${esc(row.examMode)}</dd>`:''}`:`<dt>教师</dt><dd>${esc(row.teacher||'未填写')}</dd>${row.projectName?`<dt>实验项目</dt><dd>${esc(row.projectName)}</dd>`:''}`}</dl>`;
}
function lessonComparison(row){
 if(row?.origin!=='override')return '';
 const pending=!!row.conflictFields?.length;
 return `<section class="lesson-comparison ${pending?'pending':''}"><h3>${pending?'学校安排有变更，请核对':'这次课程有手动修改'}</h3>${row.schoolMissing?'<p>学校已取消此安排，或本次同步无法唯一匹配。你的修改暂时保留。</p>':''}<div class="arrangement-grid"><div><strong>学校最新安排</strong>${row.schoolArrangement?arrangementDetails(row.schoolArrangement):'<p>当前无对应安排</p>'}</div><div><strong>你的安排</strong>${arrangementDetails(row)}</div></div><div class="resolution-actions"><button type="button" class="button small" data-action="restore-lesson" data-kind="${row.kind}" data-id="${row.occurrenceId}" data-revision="${row.revision||''}">恢复学校安排</button>${pending?`<button type="button" class="button small primary" data-action="keep-lesson" data-kind="${row.kind}" data-id="${row.occurrenceId}" data-revision="${row.revision||''}">保留我的修改</button>`:''}</div></section>`;
}
function lessonEditor(row=null,selected=null){
 editingLessonKey=row?row.kind+':'+row.occurrenceId:'new';
 const c=data.settings.config;
 const outsideTerm=selected&&(selected<c.week1_monday||selected>=dateISO(shifted(c.week1_monday,c.maxWeekNumber*7)));
 const defaultKind=selected||kindFilter==='all'?'teaching':kindFilter;
 const kind=row?.kind||(outsideTerm?'exam':defaultKind);
 const defaultWeek=selected?weekOf(selected):week;
 const weekday=selected?(new Date(selected+'T00:00:00Z').getUTCDay()||7):1;
 const options=(max,selected)=>Array.from({length:max},(_,i)=>`<option value="${i+1}" ${Number(selected)===i+1?'selected':''}>${i+1}</option>`).join('');
 const periods=[...new Set([...Object.keys(c.periods||{}),...Object.keys(c.period_ranges||{}).flatMap(range=>range.split('-'))].map(Number))].sort((a,b)=>a-b);
 const periodOptions=selected=>periods.map(n=>`<option value="${n}" ${Number(selected)===n?'selected':''}>第 ${n} 节</option>`).join('');
 const input=(key,label,value='',required=false,type='text')=>`<label>${label}<input name="${key}" type="${type}" value="${esc(value)}" maxlength="200" ${required?'required':''}></label>`;
 const examDate=row?.date||selected||today();
 const examStart=row?.startTime||row?.startLocal?.slice(11,16)||'14:00';
 const examEnd=row?.endTime||row?.endLocal?.slice(11,16)||'15:40';
 const isExam=kind==='exam';
 const title=row?(isExam?'编辑考试安排':'编辑本次课程'):'手动新建课程或考试';
 const weekdays=Array.from({length:7},(_,i)=>`<option value="${i+1}" ${Number(row?.weekday||weekday)===i+1?'selected':''}>星期${'一二三四五六日'[i]}</option>`);
 const remove=row?`<button type="button" class="text-button danger" data-action="delete-lesson" data-kind="${kind}" data-id="${esc(row.occurrenceId)}" data-revision="${esc(row.revision)}">${isExam?'删除考试':'删除课程'}</button>`:'';
 modal(title,`<form id="lesson-form" class="form-stack" data-revision="${esc(row?.revision)}" data-id="${esc(row?.occurrenceId)}" data-kind="${kind}">
    ${lessonComparison(row)}
    <div class="field-row lesson-name">
     <label>课表类型<select name="kind" ${row?'disabled':''}>
      ${kinds.map(type=>`<option value="${type}" ${kind===type?'selected':''}>${shortKind[type]}</option>`).join('')}
     </select></label>
     <label><span id="lesson-title-label">${isExam?'考试名称':'课程名称'}</span>
      <input name="name" value="${esc(row?.name)}" maxlength="200" required>
     </label>
    </div>
    <fieldset id="lesson-period-fields" class="form-fieldset" ${isExam?'hidden disabled':''}>
     <div class="field-row">
      <label>教学周<select name="week">${options(c.maxWeekNumber,row?.week||defaultWeek)}</select></label>
      <label>星期<select name="weekday">${weekdays.join('')}</select></label>
      <label>开始节次<select name="startPeriod">${periodOptions(row?.startPeriod||periods[0])}</select></label>
      <label>结束节次<select name="endPeriod">${periodOptions(row?.endPeriod||periods[1]||periods[0])}</select></label>
      ${input('location','地点',row?.location)}
      ${input('teacher','教师',row?.teacher)}
     </div>
    </fieldset>
    <fieldset id="lesson-lab-fields" ${kind==='lab'?'':'hidden disabled'}>
     <div class="field-row">
      ${input('courseName','实验所属课程',row?.courseName)}
      ${input('projectName','实验项目',row?.projectName)}
     </div>
    </fieldset>
    <fieldset id="lesson-exam-fields" class="form-fieldset" ${isExam?'':'hidden disabled'}>
     <div class="field-row">
      ${input('date','考试日期',examDate,true,'date')}
      ${input('examName','考试批次',row?.examName)}
      ${input('startTime','开始时间',examStart,true,'time')}
      ${input('endTime','结束时间',examEnd,true,'time')}
      ${input('examRoom','考场',row?.examRoom||row?.location)}
      ${input('seatNumber','座位号',row?.seatNumber)}
      ${input('campus','校区',row?.campus)}
      ${input('examMode','考试方式',row?.examMode||row?.assessmentMode)}
     </div>
    </fieldset>
    <p class="field-help"><span id="lesson-time-note">${isExam?'考试按精确起止时间保存，使用北京时间。':'起止时间按当前学校作息计算，使用北京时间。'}</span>保存后更新课表与 ICS 订阅，学校同步时会保留手动修改。</p>
    <div class="lesson-actions">
     ${remove}
     <button type="button" class="button" data-action="close-modal">取消</button>
     <button type="submit" class="button solid">${isExam?'保存考试':'保存课程'}</button>
    </div>
   </form>`);
 $$('.lesson[aria-expanded],.lesson-create[aria-expanded]').forEach(button=>button.setAttribute('aria-expanded',String(button.dataset.action==='new-lesson'?editingLessonKey==='new':editingLessonKey===button.dataset.kind+':'+button.dataset.id)));
}
document.addEventListener('close',event=>{
 if(event.target.id!=='modal')return;
 const recoveryForm=$('.recovery-form',$('#modal-content'));if(recoveryForm){recoveryForm.reset();$('#modal-content').innerHTML='';}
 if($('#modal .toast'))$('#toast').hidden=true;
 editingLessonKey='';
 $$('.lesson[aria-expanded],.lesson-create[aria-expanded]').forEach(button=>button.setAttribute('aria-expanded','false'));
},true);
function recoveryEntries(values){
 const entries=[0,1].map(index=>({question:values['question'+index],answer:values['answer'+index]}));
 if(entries[0].question===entries[1].question)throw Error('请选择两道不同的密保问题');
 return entries;
}
function recoverySetup(mode='register'){
 const questions=bootstrap.recovery_questions||[];
 const fields=[0,1].map(index=>`<section class="recovery-question"><span class="recovery-number">0${index+1}</span><div><label>密保问题 ${index+1}<select name="question${index}" required>${questions.map((question,q)=>`<option value="${esc(question.id)}" ${q===index?'selected':''}>${esc(question.label)}</option>`).join('')}</select></label><label>密保答案 ${index+1}<input name="answer${index}" type="password" autocomplete="off" spellcheck="false" minlength="2" maxlength="128" placeholder="填写只有你记得的答案" required></label></div></section>`).join('');
 modal(mode==='register'?'设置密保问题（可选）':'设置密保问题',`<form id="recovery-setup-form" class="form-stack recovery-form" data-mode="${mode}"><p class="panel-description">选择两道不同的问题。找回时需答对两题；请使用不易被别人猜到的答案，不要重复站内密码，并妥善记住。</p>${mode==='settings'?'<label>当前站内密码<input name="current_password" type="password" autocomplete="current-password" required maxlength="256"></label>':''}${fields}<p id="recovery-error" class="form-error" role="alert"></p><button type="submit" class="button primary">${mode==='register'?'保存密保并创建账户':'保存密保'}</button></form>`,mode==='register'?'<button type="button" class="button" data-action="skip-recovery">稍后设置并创建账户</button>':'');
}
async function finishRegistration(recovery=null){
 if(registrationBusy)return;
 const form=$('#auth-form');if(!form.checkValidity())throw Error('请关闭弹窗，先填写有效的用户名与站内密码');
 const values=Object.fromEntries(new FormData(form));
 if(!values.consent)throw Error('请先阅读并同意使用说明与免责声明');
 registrationBusy=true;$$('#modal button').forEach(button=>button.disabled=true);
 try{
  const result=await api('/api/register',{method:'POST',body:JSON.stringify({...values,consent:true,recovery})});
  csrf=result.csrf;form.reset();$('#modal').close();await refresh(true);showWorkspace();
 }finally{registrationBusy=false;$$('#modal button').forEach(button=>button.disabled=false);}
}
function forgotPassword(){
 modal('找回站内密码',`<form id="recovery-lookup-form" class="form-stack recovery-form"><p class="panel-description">输入账户名，回答注册时设置的两道密保问题，即可重设站内密码。</p><label>账户名<input name="username" autocomplete="username" minlength="3" maxlength="32" value="${esc($('#auth-form [name=username]').value)}" required></label><p id="recovery-error" class="form-error" role="alert"></p><button class="button primary" type="submit">下一步 · 回答密保</button><p class="field-help">尚未设置密保、忘记答案，或管理员账户，请联系站点管理员处理。</p></form>`);
}
function recoveryReset(username,questions){
 const fields=questions.map((question,index)=>`<label>${esc(question.label)}<input type="hidden" name="question${index}" value="${esc(question.id)}"><input name="answer${index}" type="password" autocomplete="off" minlength="2" maxlength="128" required placeholder="请输入密保答案"></label>`).join('');
 modal('重设站内密码',`<form id="recovery-reset-form" class="form-stack recovery-form"><p class="panel-description">两道答案都需正确。成功后，所有旧登录会话将退出。</p><label>账户名<input name="username" value="${esc(username)}" readonly autocomplete="username"></label>${fields}<div class="recovery-divider"></div><label>新站内密码<input name="new_password" type="password" autocomplete="new-password" minlength="10" maxlength="256" placeholder="至少10个字符" required></label><label>再次输入新密码<input name="confirm_password" type="password" autocomplete="new-password" minlength="10" maxlength="256" required></label><p id="recovery-error" class="form-error" role="alert"></p><button class="button primary" type="submit">验证并重设密码</button><button type="button" class="text-button recovery-back" data-action="forgot-password">返回修改账户名</button></form>`);
}
async function sync(scope,initialize=false){await api('/api/sync',{method:'POST',body:JSON.stringify({scope,initialize_app:initialize,ack_app_relogin:initialize})});toast('已开始向学校平台同步课表');await refresh(true);}
async function copy(text,message='订阅地址已复制'){if(navigator.clipboard)await navigator.clipboard.writeText(text);else{const field=document.createElement('textarea');field.value=text;document.body.append(field);field.select();document.execCommand('copy');field.remove();}toast(message);}
document.addEventListener('click',async event=>{
 const target=event.target.closest('[data-action],[data-page],[data-auth],[data-kind-filter],[data-log-filter],[data-subscription-tab],[data-setting]');
 const account=$('#account-menu');
 if(account.open&&!event.target.closest('#account-menu summary'))account.open=false;
 if(!target)return;
 try{
  if(target.dataset.setting){
   showSettingSection(target.dataset.setting);
   return;
  }
  if(target.dataset.subscriptionTab){subscriptionTab=target.dataset.subscriptionTab;render();$('#'+subscriptionTab+'-tab').focus();return;}
  if(target.dataset.auth)return setAuthMode(target.dataset.auth);
  if(target.dataset.page)return await navigate(target.dataset.page);
  if(target.dataset.action==='open-about-updates')return openAboutUpdates();
  if(target.dataset.kindFilter||target.dataset.logFilter){
   if(target.dataset.kindFilter)kindFilter=target.dataset.kindFilter;
   else logFilter=target.dataset.logFilter;
   render();
   $('.filter[aria-pressed="true"]').focus({preventScroll:true});
   return;
  }
  const action=target.dataset.action;
  if(action==='toggle-source')return toggleSource(target);
  if(action==='reveal-password')return revealPassword(target.getAttribute('aria-pressed')==='false');
  if(action==='toggle-month'){
   target.setAttribute('aria-expanded',target.getAttribute('aria-expanded')!=='true');
   return;
  }
  if(action==='prev-month'||action==='next-month'){
   const first=(calendarMonth||(agendaDate||today()).slice(0,7))+'-01';
   calendarMonth=dateISO(shifted(first,action==='prev-month'?-1:31)).slice(0,7);
   $('#month-calendar').innerHTML=monthCalendar();
   $('#month-calendar [data-action="'+action+'"]').focus({preventScroll:true});
   return;
  }
  if(action==='agenda-date'){
   agendaDate=target.dataset.date===today()?'':target.dataset.date;
   calendarMonth='';
   showSevenDays=false;
   $('.mobile-month').setAttribute('aria-expanded','false');
   render();
   const trigger=$('.mobile-month');
   const selected=$('.calendar-date[aria-pressed=true]');
   (trigger.offsetWidth?trigger:selected).focus({preventScroll:true});
   enterEffect($('#agenda .agenda'),null,{duration:180});
   return;
  }
  if(action==='agenda-range'){
   showSevenDays=target.dataset.range==='week';
   $('#agenda').innerHTML=agenda();
   $('#agenda [aria-pressed="true"]').focus({preventScroll:true});
   enterEffect($('#agenda .agenda'),null,{duration:180});
   return;
  }
  if(action==='overlaps'){
   const overlapping=data.occurrences.filter(row=>row.timeOverlap);
   return modal('时间重叠',`<section class="agenda with-dates">${agendaRows(overlapping,{dates:true})}</section>`);
  }
  if(action==='full-timetable'){
   kindFilter='all';
   week=weekOf(agendaDate||today());
   return await navigate('timetable');
  }
  if(action==='sync-settings'){
   await navigate('settings');
   if(data.settings.student_id)showSettingSection('schedule');
   return;
  }
  if(action==='widget-retry')return await loadWidgetStatus();
  if(action==='widget-copy'){const secret=$('#widget-token-secret');if(secret)return await copy(secret.value,'Token 已复制，请妥善保存');return;}
  if(action==='widget-generate'){
   if(widgetBusy||!widgetStatus)return;
   if(!widgetStatus.configured)return await changeWidgetToken('rotate');
   return modal('更换小组件 Token？','<p>旧 Token 会立即失效。使用该 Token 的所有小组件都需要更新。</p>','<button class="button danger" data-action="widget-confirm-rotate">更换 Token</button>');
  }
  if(action==='widget-revoke')return modal('撤销小组件 Token？','<p>小组件将无法继续读取课表。需要时可重新生成 Token。</p>','<button class="button danger" data-action="widget-confirm-revoke">撤销 Token</button>');
  if(action==='widget-confirm-rotate'||action==='widget-confirm-revoke')return await changeWidgetToken(action==='widget-confirm-rotate'?'rotate':'revoke');
  if(action==='change-avatar')return avatarEditor();
  if(action==='reset-avatar'){await api('/api/account/avatar',{method:'PUT',body:JSON.stringify({image:null})});$('#modal').close();await refresh();renderAvatar();return toast('已恢复默认头像');}
  if(action==='forgot-password')return forgotPassword();
  if(action==='register-recovery')return recoverySetup('register');
  if(action==='setup-recovery')return recoverySetup('settings');
  if(action==='skip-recovery'){
   try{return await finishRegistration();}catch(error){$('#recovery-error').textContent=error.message;return;}
  }
  if(action==='recovery-login'){$('#modal').close();data=null;showAuth();$('#auth-form [name=password]').value='';return;}
  if(action==='check-updates')return await checkUpdates();
  if(action==='view-exams'){kindFilter='exam';return await navigate('timetable');}
  if(action==='new-lesson')return lessonEditor(null,page==='overview'?(agendaDate||today()):null);
  if(action==='edit-lesson'){const row=data.occurrences.find(r=>r.kind===target.dataset.kind&&r.occurrenceId===target.dataset.id);if(!row)throw Error('课程已变更，请刷新后再编辑');return lessonEditor(row);}
  if(action==='delete-lesson')return modal('删除这次课程安排？','<p>删除后会从课表和日历订阅中移除，无法撤销。下次学校同步时也会保留这项删除。</p>',`<button type="button" class="button danger" data-action="confirm-delete-lesson" data-kind="${target.dataset.kind}" data-id="${target.dataset.id}" data-revision="${target.dataset.revision}">确认删除</button>`);
  if(action==='confirm-delete-lesson'){
   await api('/api/occurrences/'+target.dataset.kind+'/'+target.dataset.id,{method:'DELETE',body:JSON.stringify({revision:target.dataset.revision})});
   editingLessonKey='';$('#modal').close();await refresh(true);return toast('课程已删除，课表和订阅内容已更新');
  }
  if(action==='restore-lesson'){
   const row=data.occurrences.find(r=>r.kind===target.dataset.kind&&r.occurrenceId===target.dataset.id);
   return modal('恢复学校安排？',`<p>${row?.schoolMissing?'学校当前没有可对应的安排，恢复后将移除此课次的手动覆盖。':'将撤销本次课程的全部手动修改，使用学校最新安排。'}</p>`,`<button class="button primary" data-action="confirm-restore-lesson" data-kind="${target.dataset.kind}" data-id="${target.dataset.id}" data-revision="${target.dataset.revision}">确认恢复</button>`);
  }
  if(action==='keep-lesson'||action==='confirm-restore-lesson'){
   await api('/api/occurrences/'+target.dataset.kind+'/'+target.dataset.id+'/'+(action==='keep-lesson'?'keep':'restore'),{method:'POST',body:JSON.stringify({revision:target.dataset.revision})});
   editingLessonKey='';$('#modal').close();await refresh(true);return toast(action==='keep-lesson'?'已保留你的修改':'已恢复学校安排');
  }
  if(action==='disclaimer')return disclaimer();
  if(action==='ack-disclaimer')return acknowledgeDisclaimer();
  if(action==='close-modal')return $('#modal').close();
  if(action==='logout'){await api('/api/logout',{method:'POST',body:'{}'});data=null;return showAuth();}
  if(action==='platform-test')return await platformAction(target.dataset.platform,'test');
  if(action==='platform-login'){
   if(target.dataset.platform==='app')return modal('登录获取 App token','<p>将保存当前填写的学校凭据，并登录 App 获取新 token，可能使手机 App 退出。测试和同步仅复用 token，不会触发 App 登录。</p><label class="check-label"><input id="ack-app" type="checkbox">我接受本次登录可能影响手机会话</label>','<button class="button primary" id="confirm-app" data-action="confirm-platform-login" disabled>登录并保存 token</button>');
   return await platformAction(target.dataset.platform,'login');
  }
  if(action==='confirm-platform-login'){$('#modal').close();return await platformAction('app','login',true);}
  if(action==='sync')return await sync(target.dataset.scope);
  if(action==='cat'){target.classList.remove('nod');void target.offsetWidth;target.classList.add('nod');return;}
  if(action==='prev-week'||action==='next-week'){week=Math.min(data.settings.config.maxWeekNumber,Math.max(1,week+(action==='prev-week'?-1:1)));return render();}
  if(action==='current-week'){week=currentWeek();return render();}
  if(action==='select-link'){
   const toggle=target.nextElementSibling;
   if(toggle.getAttribute('aria-pressed')==='false')toggle.click();
   else target.select();
   return;
  }
  if(action==='reveal-link'){
   const visible=target.getAttribute('aria-pressed')==='false';
   const kind=target.dataset.kind;
   const field=target.previousElementSibling;
   field.value=visible?data.links[kind]:maskLink(data.links[kind]);
   target.setAttribute('aria-pressed',String(visible));
   target.setAttribute('aria-label',(visible?'隐藏':'显示')+kindNames[kind]+'订阅地址');
   target.innerHTML=icon(visible?'eyeOff':'eye');
   if(visible)field.select();
   return;
  }
  if(action==='copy-link')return await copy(data.links[target.dataset.kind]);
  if(action==='rotate-link')return modal('更换这份订阅链接？','<p>旧链接会立即失效。你需要在日历应用中替换为新链接；课表内容保持。</p>',`<button class="button danger" data-action="confirm-rotate" data-kind="${target.dataset.kind}">更换链接</button>`);
  if(action==='confirm-rotate'){await api('/api/links/'+target.dataset.kind+'/rotate',{method:'POST',body:'{}'});editingLessonKey='';$('#modal').close();await refresh(true);return toast('链接已更换，旧链接已失效');}
  if(action==='app-init')return modal('重新授权校园 App','<p>这会使用已保存的校园密码登录App后台并取得新token，可能使手机App退出。日常自动更新会复用token，token失效时按教学来源设置处理。</p><label class="check-label"><input id="ack-app" type="checkbox">我接受本次登录可能影响手机会话</label>','<button class="button primary" id="confirm-app" data-action="confirm-app" disabled>登录并获取 token</button>');
  if(action==='confirm-app'){$('#modal').close();return await platformAction('app','login',true);}
  if(action==='clear-credentials')return modal('清除学校凭据？','<p>将删除保存的学校密码和App token。最近成功课表继续保留；重新配置前，学校同步会失败。</p>','<button class="button danger" data-action="confirm-clear">确认清除</button>');
  if(action==='confirm-clear'){await api('/api/settings',{method:'PUT',body:JSON.stringify({clear_credentials:true})});editingLessonKey='';$('#modal').close();await refresh();render();return toast('学校凭据已清除');}
  if(action==='change-password')return modal('修改站内密码','<form id="password-form" class="form-stack"><label>当前密码<input name="current_password" type="password" autocomplete="current-password" required></label><label>新密码<input name="new_password" type="password" autocomplete="new-password" minlength="10" required></label><button class="button primary" type="submit">保存并重新登录</button></form>');
  if(action==='toggle-user'){await api('/api/admin/users/'+target.dataset.user,{method:'PATCH',body:JSON.stringify({disabled:target.dataset.disabled==='1'})});return await navigate('admin');}
 }catch(error){toast(error.message,true);}
});
document.addEventListener('keydown',event=>{
 const cell=event.target.closest('.calendar-date');
 const moves={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7};
 if(cell&&event.key in moves){
  event.preventDefault();
  const date=dateISO(shifted(cell.dataset.date,moves[event.key]));
  if(!$('.calendar-date[data-date="'+date+'"]')){
   calendarMonth=date.slice(0,7);
   $('#month-calendar').innerHTML=monthCalendar();
  }
  $('.calendar-date[tabindex="0"]').tabIndex=-1;
  const next=$('.calendar-date[data-date="'+date+'"]');
  next.tabIndex=0;
  next.focus();
 }
 if(event.key==='Escape'&&$('#account-menu').open){
  $('#account-menu').open=false;
  $('#account-menu summary').focus();
 }
});
document.addEventListener('invalid',event=>{
 const pane=event.target.closest('#settings-form [data-pane]');
 if(pane?.hidden)showSettingSection(pane.dataset.pane);
},true);
document.addEventListener('change',async event=>{
 const target=event.target;
 try{
  if(target.id==='debug-source-ip'){target.disabled=true;try{await api('/api/debug',{method:'PUT',body:JSON.stringify({show_source_ip:target.checked})});await refresh(true);}finally{target.disabled=false;}return;}
  if(target.form?.id==='avatar-form'&&target.name==='avatar'){await prepareAvatar(target);return;}
  if(target.form?.id==='lesson-form'&&target.name==='kind'){const labFields=$('#lesson-lab-fields');if(labFields){labFields.hidden=target.value!=='lab';labFields.disabled=target.value!=='lab';}const examFields=$('#lesson-exam-fields');if(examFields){examFields.hidden=target.value!=='exam';examFields.disabled=target.value!=='exam';}const periodFields=$('#lesson-period-fields');if(periodFields){
   const exam=target.value==='exam';
   periodFields.hidden=exam;
   periodFields.disabled=exam;
   $('#lesson-title-label').textContent=exam?'考试名称':'课程名称';
   $('#lesson-form [type=submit]').textContent=exam?'保存考试':'保存课程';
   $('#lesson-time-note').textContent=exam?'考试按精确起止时间保存，使用北京时间。':'起止时间按当前学校作息计算，使用北京时间。';
  }
  return;
 }
  if(target.id==='reminder-enabled'){const input=$('#reminder-minutes');input.disabled=!target.checked;input.required=target.checked;$('#reminder-status').textContent=target.checked?'已开启':'已关闭';return;}
  if(target.id==='ack-app')$('#confirm-app').disabled=!target.checked;
  if(target.id==='school-profile'){const fields=$('#custom-school-fields');fields.hidden=target.value!=='custom';fields.disabled=target.value!=='custom';return;}
  if(target.id==='week-select'){week=Number(target.value);render();}
  if(target.id==='quick-mode'){await api('/api/settings',{method:'PUT',body:JSON.stringify({mode:target.value})});await refresh(true);toast('教学课表来源已保存');}
  if(target.dataset.roleUser){await api('/api/admin/users/'+target.dataset.roleUser,{method:'PATCH',body:JSON.stringify({role:target.value})});await navigate('admin');toast('权限组已更新');}
 }catch(error){toast(error.message,true);render();}
});
document.addEventListener('submit',async event=>{
 const form=event.target;event.preventDefault();const values=Object.fromEntries(new FormData(form));const button=$('[type=submit]',form);button.disabled=true;
 try{
  if(form.id==='avatar-form'){
   if(!form.dataset.image)throw Error('请先选择头像图片');
   await api('/api/account/avatar',{method:'PUT',body:JSON.stringify({image:form.dataset.image})});$('#modal').close();await refresh();renderAvatar();toast('头像已更新');
  }else if(form.id==='auth-form'){
   if(authMode==='register'){if(!values.consent)throw Error('请先阅读并同意使用说明与免责声明');return recoverySetup('register');}
   const result=await api('/api/'+authMode,{method:'POST',body:JSON.stringify({...values,consent:!!values.consent})});csrf=result.csrf;form.reset();await refresh(true);showWorkspace();
  }else if(form.id==='recovery-setup-form'){
   const recovery=recoveryEntries(values);
   if(form.dataset.mode==='register')await finishRegistration(recovery);
   else{await api('/api/account/recovery',{method:'PUT',body:JSON.stringify({current_password:values.current_password,recovery})});$('#modal').close();await refresh(true);render();toast('密保已保存，请妥善记住两道答案');}
  }else if(form.id==='recovery-lookup-form'){
   const result=await api('/api/recovery/questions',{method:'POST',body:JSON.stringify({username:values.username})});recoveryReset(values.username,result.questions);
  }else if(form.id==='recovery-reset-form'){
   if(values.new_password!==values.confirm_password)throw Error('两次输入的新密码不一致');
   await api('/api/recovery/reset',{method:'POST',body:JSON.stringify({username:values.username,answers:recoveryEntries(values),new_password:values.new_password})});
   $('#auth-form [name=username]').value=values.username;$('#auth-form [name=password]').value='';
   modal('密码已更新。','<p>请使用新密码重新登录课间。所有旧登录会话已失效。</p>','<button class="button primary" data-action="recovery-login">返回登录</button>');
  }else if(form.id==='settings-form'){
   const body={...values,...schoolFormValues(values),maxWeekNumber:Number(values.maxWeekNumber),teaching:{enabled:!!values.teaching_enabled,interval_minutes:Number(values.teaching_interval)},lab:{enabled:!!values.lab_enabled,interval_minutes:Number(values.lab_interval)},exam:{enabled:!!values.exam_enabled,interval_minutes:Number(values.exam_interval)}};
   await api('/api/settings',{method:'PUT',body:JSON.stringify(body)});await refresh();render();toast('设置已保存，学校密码已加密存储');
  }else if(form.id==='reminder-form'){
   const body={reminder_enabled:!!values.reminder_enabled,...('reminder_minutes' in values?{reminder_minutes:Number(values.reminder_minutes)}:{})};
   await api('/api/settings',{method:'PUT',body:JSON.stringify(body)});await refresh();toast('提醒设置已保存，订阅内容已更新');
  }else if(form.id==='lesson-form'){
   const kind=values.kind||form.dataset.kind,id=form.dataset.id;
   const saved=await api('/api/occurrences/'+kind+(id?'/'+id:''),{method:id?'PUT':'POST',body:JSON.stringify({...values,revision:form.dataset.revision})});
   if(page==='overview'&&saved?.date){agendaDate=saved.date;calendarMonth='';}
   if(kindFilter!=='all'&&kindFilter!==kind)kindFilter=kind;
   if(kind==='exam'&&saved?.week)week=Math.max(1,Math.min(data.settings.config.maxWeekNumber,Number(saved.week)));
   else if(values.week)week=Number(values.week);
   editingLessonKey='';$('#modal').close();await refresh(true);toast(kind==='exam'?'考试已保存，课表和订阅内容已更新':'课程已保存，课表和订阅内容已更新');
  }else if(form.id==='password-form'){
   await api('/api/account/password',{method:'POST',body:JSON.stringify(values)});$('#modal').close();data=null;showAuth();toast('密码已修改，请重新登录');
  }
 }catch(error){if(form.classList.contains('recovery-form')){$('#recovery-error').textContent=error.message;enterEffect($('#recovery-error'),null,{duration:160});}else if(form.id==='auth-form'){$('#auth-error').textContent=error.message;enterEffect(form,[{transform:'translateX(0)'},{transform:'translateX(-4px)'},{transform:'translateX(4px)'},{transform:'translateX(0)'}],{duration:180});}else toast(error.message,true);}
 finally{button.disabled=false;}
});
async function boot(){
 try{
  bootstrap=await api('/api/bootstrap');
  renderAppMetadata(bootstrap);
  renderClientIp(bootstrap);
  try{
   const session=await api('/api/session');
   csrf=session.csrf;
   await refresh(true);
   showWorkspace();
  }catch{
   data=null;
   showAuth();
  }
  maybeFirstUseNotice();
 }catch{
  $('#loading').textContent='服务暂时不可用，请稍后刷新。';
 }
}
setInterval(()=>{if(data&&!document.hidden)refresh().catch(()=>{});},4000);
boot();

document.addEventListener('keydown',event=>{if(!event.target.matches('[data-subscription-tab]')||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const next=event.key==='Home'?'ics':event.key==='End'?'caldav':event.target.dataset.subscriptionTab==='ics'?'caldav':'ics';$('[data-subscription-tab="'+next+'"]').click();});

document.addEventListener('close',event=>{if(event.target.id==='modal')clearWidgetSecret();},true);

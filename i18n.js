// Puts Arabic under English. Practice texts, questions and answers stay in English on purpose.
{
const KEY='ebtc-ar',norm=s=>s.replace(/\s+/g,' ').trim();
let on=true;try{on=localStorage.getItem(KEY)!=='off'}catch{}
const RULES=[
 [/^Open lesson (\d+)$/i,'افتحي الدرس $1'],[/^Lesson (\d+)$/,'الدرس $1'],[/^Start (\d+) minutes$/,(m,n)=>'ابدئي '+n+(n>10?' دقيقة':' دقائق')],[/^(First|Next) lesson, Week (\d+) Day (\d)$/,(m,a,b,c)=>`${a==='First'?'الدرس الأول':'الدرس القادم'}: الأسبوع ${b}، اليوم ${c}`],
 [/^(\d+) to review$/,'$1 للمراجعة'],[/^(\d+) remembered$/,'$1 تم تثبيتها'],[/^(\d+) words$/,'$1 كلمة'],[/^(\d+) logged$/,'$1 مسجّلة'],[/^(\d+) of (\d+) correct\. Check again$/,'$1 من $2 صحيحة. تحققي مرة أخرى'],
 [/^Four skills, (baseline|Week (\d+))$/,(m,a,b)=>'المهارات الأربع: '+(b?'الأسبوع '+b:'نقطة البداية')],[/^(Listening|Reading|Speaking|Writing) \(0–25\)$/,(m,a)=>AR[a]+' (0–25)'],[/^(Listening|Reading|Speaking|Writing), out of 25$/,(m,a)=>AR[a]+' من 25'],[/^(Listening|Reading|Speaking|Writing), 20 min$/,(m,a)=>AR[a]+'، 20 دقيقة'],
 [/^Lessons? (\d+), (.+)$/,(m,n,t)=>AR[t]?`الدرس ${n}: ${AR[t]}`:''],[/^Use it for: (.+)\.$/,(m,t)=>AR['use:'+t]?'استخدميه في: '+AR['use:'+t]:''],[/^(.+), seen (\d+) times?$/,'ظهر $2 مرة'],[/^Status: (.+)$/,(m,s)=>'الحالة: '+({New:'جديد',Reviewing:'قيد المراجعة',Fixed:'تم الإصلاح'}[s]||s)],[/^\d+\/72lessons finished$/,'دروس مكتملة'],[/^[\d.]+of 108 study hours$/,'من 108 ساعات دراسة'],[/^\d+homework tasks done$/,'واجبات منجزة'],[/^\d+speaking submissions$/,'تسجيلات صوتية'],[/^\d+writing submissions$/,'نصوص مكتوبة'],[/^\d+\/\d+words remembered after a week$/,'كلمات ثابتة بعد أسبوع'],[/^Day ([1-6])$/,'اليوم $1'],[/^Total: \d+\/25$/,'المجموع من 25']];
window.tr=s=>{s=norm(s);if(AR[s])return AR[s];for(const[r,o]of RULES)if(r.test(s)){const t=s.replace(r,o);return t===s?'':t}return''};
const SEL='.nums>div,h1,h2,h3,h4,p,li,td,th,legend,summary,label,button,strong,small,b,em,span,i',CTL='textarea,select,input,.tr,.key,svg';
const own=e=>{const c=e.cloneNode(true);c.querySelectorAll(CTL).forEach(x=>x.remove());return norm(c.textContent)};
const ROOTS=['desk','wins','menu'].map(i=>document.getElementById(i));
function put(e){
  if(e.matches('label.tick')||e.querySelector(':scope>button')||e.matches('.wk>summary')||e.closest('.tr,.tb,.ar,pre,.noar,.face,.text,.model,.line')||e.querySelector(':scope>.tr'))return;
  for(let p=e.parentElement;p&&!p.matches('.wb,section,main');p=p.parentElement)if(p.querySelector(':scope>.tr'))return;
  const s=own(e);if(!s||s.length>900)return;const t=tr(s);if(!t)return;
  const n=document.createElement('span');n.className='tr';n.lang='ar';n.dir='rtl';n.textContent=t;
  const at=[...e.children].find(c=>c.matches('textarea,select,input:not([type=checkbox]):not([type=radio]),.key'));at?e.insertBefore(n,at):e.append(n)
}
let q=0;
const run=()=>{q=0;if(on)ROOTS.forEach(r=>r.querySelectorAll(SEL).forEach(put))};
const later=()=>{q||=requestAnimationFrame(run)};
const watch=new MutationObserver(later);ROOTS.forEach(r=>watch.observe(r,{childList:true,subtree:true}));
const btn=document.getElementById('lang');
const show=()=>{btn.textContent=on?'EN':'عربي';btn.setAttribute('aria-pressed',on);btn.setAttribute('aria-label',on?'Hide Arabic, English only':'إظهار الترجمة العربية');document.documentElement.classList.toggle('has-ar',on);if(on)run();else document.querySelectorAll('.tr').forEach(e=>e.remove())};
btn.addEventListener('click',()=>{on=!on;try{localStorage.setItem(KEY,on?'on':'off')}catch{}show()});
show();
}

{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0'),day=(d=new Date)=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`,plus=n=>{const d=new Date;d.setDate(d.getDate()+n);return day(d)};
const nice=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString('en-GB',{day:'numeric',month:'short'})};
const EMO={book:'📘',bug:'🐞',bus:'🚌',cards:'🗂️',case:'💼',chart:'📊',clip:'📎',folder:'📁',gear:'⚙️',globe:'🌍',hero:'🖥️',mic:'🎤',page:'📄',pencil:'✏️',phones:'🎧',robot:'🤖'};const ico=n=>`<i class="emo" aria-hidden="true">${EMO[n]||'📄'}</i>`;
const LES=WEEKS.flatMap(w=>w.days),les=id=>LES.find(l=>l.id===id),SK=['Listening','Reading','Speaking','Writing'];
const toast=t=>{const e=$('#toast');const ar=document.documentElement.classList.contains('has-ar')&&window.tr?.(t);e.textContent=ar||t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2200)};
const copy=async t=>{try{await navigator.clipboard.writeText(t);toast('Copied')}catch{toast('Copying is blocked here. Select the text by hand.')}};

/* ---- storage: shared database when available, this device otherwise ---- */
const COL=['work','done','scores','errors','cards'],LS='ebtc-v1';
let S={work:{},done:{},scores:{},errors:{},cards:{}},dirty={},db=null;
try{const j=JSON.parse(localStorage.getItem(LS)||'null');if(j){S={...S,...j.S};dirty=j.dirty||{}}}catch{}
const keep=()=>{try{localStorage.setItem(LS,JSON.stringify({S,dirty}))}catch{}};
const sync=t=>{$('#sync').textContent=t};
const busy={},wait={};
async function push(k){
  if(!db)return;if(busy[k]){wait[k]=1;return}busy[k]=1;
  const[c,id]=k.split('/');sync('Saving…');
  try{const v=S[c][id];if(v)await db.doc(k).set(v);else await db.doc(k).delete();if(!wait[k])delete dirty[k];keep();sync('Saved')}
  catch{sync('On this device')}
  busy[k]=0;if(wait[k]){delete wait[k];push(k)}
}
const timers={};
function save(c,id,v,delay=0){if(v===null)delete S[c][id];else S[c][id]=v;const k=c+'/'+id;dirty[k]=1;keep();clearTimeout(timers[k]);timers[k]=setTimeout(()=>push(k),delay)}
const work=id=>S.work[id]?.v??'';
(async()=>{
  try{db=window.claude?.use?await claude.use('db'):null}catch{db=null}
  if(!db){sync('On this device');return}
  sync('Saved');
  for(const c of COL)db.collection(c).onSnapshot(s=>{
    const n={};s.docs.forEach(d=>n[d.id]=d.data());
    for(const k in dirty){const[a,b]=k.split('/');if(a===c){if(S[c][b])n[b]=S[c][b];else delete n[b]}}
    if(s.metadata?.fromCache&&!s.docs.length)return;
    S[c]=n;keep();refresh(c)
  },()=>sync('On this device'));
  Object.keys(dirty).forEach(push)
})();
function refresh(c){
  home();const a=document.activeElement;
  $$('[data-f]').forEach(e=>{if(e===a)return;const v=work(e.dataset.f);if(e.type==='checkbox')e.checked=!!v;else if(e.type==='radio')e.checked=v===e.value;else if(e.value!==String(v))e.value=v});
  const live={errors:['errors','teacher','progress'],scores:['progress','teacher'],cards:['vocab','progress'],done:['progress','curriculum','lessons']}[c]||[];
  live.forEach(r=>{const w=wins[r];if(w&&!w.contains(a))draw(r)})
}

/* ---- reusable pieces ---- */
const tick=(id,t,on)=>`<label class="tick"><input type="checkbox" data-f="${id}" ${(on??work(id))?'checked':''}><span>${t}</span></label>`;
const area=(id,l,cls='',ph='')=>`<label>${l}<textarea data-f="${id}" class="${cls}" placeholder="${esc(ph)}">${esc(work(id))}</textarea></label>`;
const one=(q,id,i)=>{const nm=id+'_'+i,v=work(nm);return q.o?
 `<fieldset class="q"><legend>${i+1}. ${q.q}</legend>${q.o.map((o,j)=>`<label class="tick" data-ok="${j===q.a?1:0}"><input type="radio" name="${nm}" data-f="${nm}" value="${j}" ${v===String(j)?'checked':''}><span>${o}</span></label>`).join('')}<div class="key"><b>${q.o[q.a]}</b>${q.n?` <span>${q.n}</span>`:''}</div></fieldset>`:
 `<div class="q"><p id="l${nm}">${i+1}. ${q.q}</p><textarea data-f="${nm}" aria-labelledby="l${nm}" style="min-height:62px">${esc(v)}</textarea><div class="key">${q.a}${q.n?`<br><span>${q.n}</span>`:''}</div></div>`};
const quiz=(qs,id,from=0)=>`<div class="quiz">${qs.map((q,i)=>one(q,id,i+from)).join('')}<button class="btn" data-check>Check my answers</button></div>`;
const gap=(qs,id)=>`<div class="quiz">${qs.map((q,i)=>`<div class="q"><p id="l${id}${i}">${i+1}. ${q.q}</p><input data-f="${id}_${i}" data-a="${esc(q.a)}" autocomplete="off" autocapitalize="off" aria-labelledby="l${id}${i}" value="${esc(work(id+'_'+i))}"><div class="key"><b>${q.a.split('|').join(' / ')}</b> <span>${q.n}</span></div></div>`).join('')}<button class="btn" data-check>Check my answers</button></div>`;
const rev=(t,h)=>`<details class="rev"><summary>${t}</summary><div>${h}</div></details>`;
const table=(h,r,cls='stack')=>`<div class="scroll"><table class="${cls}"><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${r.map(x=>`<tr>${x.map((c,i)=>`<td data-l="${esc(h[i])}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const player=(id,script)=>`<div class="player" data-player="${id}"><button class="btn big" data-play>Play</button><p>Computer-generated voice reading an original script.</p><label>Speed <select data-rate><option value="0.85">Slower</option><option value="1" selected>Natural</option><option value="1.15">Faster</option></select></label></div>${rev('Transcript (open it after your second listen)',script.map(([s,t],i)=>`<p class="line" data-line="${i}"><b>${s}</b><span>${t}</span></p>`).join(''))}`;
const block=(id,ic,t,min,h)=>`<section class="block" id="${id}"><header>${ico(ic)}<h2>${t}</h2>${min?`<button class="btn" data-timer="${min}" data-label="${t}">Start ${min} minutes</button>`:''}</header>${h}</section>`;
const tabs=(p,l)=>`<nav class="tabs" aria-label="Sections">${l.map(([id,t])=>`<button class="btn" data-jump="${p+id}">${t}</button>`).join('')}</nav>`;

/* ---- speech ---- */
let tts=null,playing=null;const SCRIPTS={};
(async()=>{try{tts=window.claude?.use?await claude.use('tts'):null}catch{}if(tts)tts.onLine(({id})=>{$$('.line.on').forEach(e=>e.classList.remove('on'));if(playing&&id!=null)$(`[data-line="${id}"]`,playing.closest('.block'))?.classList.add('on')})})();
async function play(btn){
  const box=btn.closest('.player');
  if(playing===box){playing=null;btn.textContent='Play';tts?tts.stop():speechSynthesis?.cancel();return}
  if(playing)$('[data-play]',playing).textContent='Play';
  playing=box;btn.textContent='Stop';
  const sc=SCRIPTS[box.dataset.player],rate=+$('[data-rate]',box).value,who=[...new Set(sc.map(l=>l[0]))];
  try{
    if(tts)await tts.speak(sc.map(([s,t],i)=>({id:String(i),text:t,voice:['airy','rounded'][who.indexOf(s)%2],rate,language:'en'})));
    else if(window.speechSynthesis?.getVoices().length){const vs=speechSynthesis.getVoices().filter(v=>/^en[-_]GB/i.test(v.lang));for(const[s,t]of sc){if(playing!==box)break;await new Promise((r,j)=>{const u=new SpeechSynthesisUtterance(t);u.lang='en-GB';u.rate=rate;if(vs.length)u.voice=vs[who.indexOf(s)%vs.length];u.onend=r;u.onerror=j;speechSynthesis.speak(u)})}}
    else toast('No voice is available here. Ask a partner to read the transcript aloud.')
  }catch(e){if(playing===box&&!/stop/i.test(e?.code||''))toast('The voice stopped. Press Play to try again.')}
  if(playing===box){playing=null;btn.textContent='Play'}
}
async function say(t){try{if(tts)await tts.speak(t,{language:'en',rate:.9});else{const u=new SpeechSynthesisUtterance(t);u.lang='en-GB';speechSynthesis.speak(u)}}catch{toast('No voice is available here.')}}

/* ---- vocabulary ---- */
const words=()=>[...Object.entries(LESSONS).flatMap(([id,l])=>l.vocab.map((v,i)=>({id:`${id}_${i}`,w:v[0],pos:v[1],d:v[2],ar:v[3],ex:v[4],col:v[5],pr:v[6]}))),...Object.entries(S.cards).filter(([,c])=>c.own).map(([id,c])=>({id,w:c.w,pos:'my word',d:c.d,ar:c.ar||'',ex:c.ex||'',own:1}))];
const due=()=>words().filter(w=>{const c=S.cards[w.id];return !c?.due||c.due<=day()});
const known=()=>words().filter(w=>(S.cards[w.id]?.box||0)>=3).length;
let flip=false;
const vcard=v=>`<article><h4>${esc(v.w)} <em>${esc(v.pos)}</em></h4><p>${esc(v.d)}</p>${v.ar?`<p class="ar" lang="ar">${esc(v.ar)}</p>`:''}${v.ex?`<p>“${esc(v.ex)}”</p>`:''}${v.col?`<p><em>Goes with: ${esc(v.col)}</em></p>`:''}${v.pr?`<p><em>Note: ${esc(v.pr)}</em></p>`:''}<button class="btn" data-say="${esc(v.w+'. '+v.ex)}">Hear it</button>${v.own?` <button class="btn" data-delcard="${v.id}">Delete</button>`:''}</article>`;

/* ---- statistics ---- */
const stat=()=>{const d=Object.values(S.done),f=d.filter(x=>x.done),hw=k=>Object.keys(LESSONS).filter(id=>work(`hw_${id}_${k}`)).length;return{n:f.length,min:d.reduce((a,x)=>a+(+x.min||0),0),speak:hw('speak'),write:hw('write'),hw:Object.keys(S.work).filter(k=>k.startsWith('hw_')&&S.work[k].v).length}};
const total=s=>s&&s.every(x=>x!==''&&x!=null)?s.reduce((a,b)=>a+ +b,0):null;
const latest=()=>{const k=Object.keys(S.scores).map(Number).filter(w=>S.scores[w].s?.some(x=>x!==''&&x!=null)).sort((a,b)=>b-a)[0];return k==null?null:{w:k,s:S.scores[k].s}};
const next=()=>LES.find(l=>!S.done[l.id]?.done)||LES[71];

/* ---- programs ---- */
const APPS={
welcome:{t:'Welcome',i:'hero',f:()=>`<div class="hello"><div><p class="hi">Hello!</p><h2>Welcome</h2><p class="lede">English beyond the classroom</p><div class="ltr"><p>This is your computer, your course and your own corner. The lessons come from a real field of study, real work and a real city, so every task feels like something you will actually do.</p><p>Start with the guide, then take the diagnostic. Your answers are saved on this device.</p></div><p><b>With best wishes,</b></p><p class="sig">Ahmed Elsayed</p><p>Corporate Hacks Academy</p><button class="btn go big" data-open="guide">Start here</button></div><figure class="heroart big" aria-hidden="true"><i>🖥️</i><b>12 weeks</b><small>72 lessons · 4 skills</small></figure></div>`},
guide:{t:'شرح بالعربي',i:'gear',f:()=>`<div class="noar" lang="ar" dir="rtl">${GUIDE()}</div>`},
curriculum:{t:'Course map',i:'folder',f(){return`<h2>12 weeks, 72 lessons</h2><p class="lede">Each week starts with vocabulary and ends with a performance task. The lessons marked Ready can be studied now. The others show their full plan.</p>
${tabs('map',[['weeks','Weeks'],['prog','How skills grow'],['sched','Assessments'],['daily','A study day']])}
<div class="weeks" id="mapweeks">${WEEKS.map(w=>{const dn=w.days.filter(d=>S.done[d.id]?.done).length;return`<details class="wk" ${w.n===next().w?'open':''}><summary><b>${w.n}</b><span>${w.t}</span><em>${dn}/6</em></summary><div><p>${w.aim}</p>${w.days.map(d=>`<button class="day" data-open="lesson-${d.id}"><b>${d.no}</b><span style="flex:1"><strong>${d.t}</strong><small>${d.o.join('. ')}.</small></span><i class="${S.done[d.id]?.done?'done':LESSONS[d.id]?'ready':''}">${S.done[d.id]?.done?'Done':LESSONS[d.id]?'Ready':'Plan'}</i></button>`).join('')}<p style="margin:12px 0 0"><b>Evidence at the end of the week:</b> ${w.ev}${w.cp?' <b>Formal checkpoint.</b>':''}</p></div></details>`}).join('')}</div>
<section class="block" id="mapprog"><h2>How each skill grows</h2><p>Read across: the same skill meets longer texts, less preparation and less predictable situations.</p>${table(['Strand',...PHASE],Object.entries(PROG).map(([k,v])=>[k,...v]))}</section>
<section class="block" id="mapsched"><h2>Assessment schedule</h2><p>Each skill is worth 25 points, and each is reported on its own. The total never replaces the four results.</p>${table(['When','What happens','What it decides'],[['Before Week 1','Placement diagnostic in four skills','Baseline and starting support'],['End of every week','Listening, reading, speaking and writing, 25 points each','What to reteach before moving on'],['Week 1 checkpoint','Diagnostic and performance task compared','The two highest-priority gaps'],['Week 4 checkpoint','Same task types as Week 1, with academic sources','Changes to academic support'],['Week 8 checkpoint','Mock interview and academic discussion included','Focus for Weeks 9 to 12'],['Week 12 checkpoint','Final integrated tasks beside the baseline','The 90-day plan']])}<p class="src">These are internal coaching assessments. Certification needs a recognised external test.</p></section>
<section class="block" id="mapdaily"><h2>A 90-minute study day</h2><div class="nums"><div><b>20</b>Listening</div><div><b>20</b>Reading</div><div><b>20</b>Speaking</div><div><b>20</b>Writing</div><div><b>10</b>Feedback and recall</div></div>${table(['Day','Purpose'],[...DAYROLE.map((r,i)=>['Day '+(i+1),r]),['Day 7','Rest. A podcast or a chat is optional.']])}</section>`}},
lessons:{t:'Lessons',i:'book',f:()=>`<h2>Lessons ready to study</h2><p class="lede">Follow them in order. Each one takes about 90 minutes.</p>${Object.keys(LESSONS).map(les).map(d=>`<button class="day" data-open="lesson-${d.id}"><b>${d.no}</b><span style="flex:1"><strong>${d.t}</strong><small>${d.o.join('. ')}.</small></span><i class="${S.done[d.id]?.done?'done':'ready'}">${S.done[d.id]?.done?'Done':'Ready'}</i></button>`).join('')}<p style="margin-top:20px"><button class="btn" data-open="curriculum">Course map</button></p>`},
diagnostic:{t:'Diagnostic',i:'clip',f:diag},
vocab:{t:'Word cards',i:'cards',f(){const d=due(),c=d[0];return`<h2>Word cards</h2><p class="lede">Cards return after one, three, seven and then 21 days. A word you forget comes back tomorrow.</p>${c?`<div class="flash"><b>${esc(c.w)}</b>${flip?`<p>${esc(c.d)}</p>${c.ar?`<p class="ar" lang="ar">${esc(c.ar)}</p>`:''}${c.ex?`<p>“${esc(c.ex)}”</p>`:''}`:`<p>Say the meaning and one sentence of your own.</p>`}</div><div class="row">${flip?`<button class="btn go" data-rate-card="1">I knew it</button><button class="btn" data-rate-card="0">Show me tomorrow</button>`:`<button class="btn go" data-flip>Turn the card</button>`}<button class="btn" data-say="${esc(c.w+'. '+(flip?c.ex:''))}">Hear it</button><span>${d.length} to review</span></div>`:`<div class="empty">${ico('cards')}<p>Nothing to review today.</p></div>`}
<h3>Add a word you met in real life</h3><form data-form="card"><div class="cols"><label>Word or phrase<input name="w" id="cw" required></label><label>Meaning in simple English<input name="d" id="cd" required></label><label>Arabic (optional)<input name="ar" id="ca" dir="auto"></label><label>Where you heard it, or an example<input name="ex" id="ce"></label></div><button class="btn go">Add card</button></form><h3>All words</h3><div class="voc">${words().map(vcard).join('')}</div>`}},
errors:{t:'Bug tracker',i:'bug',f(){const l=Object.entries(S.errors).sort((a,b)=>b[1].at-a[1].at);return`<h2>Bug tracker for English</h2><p class="lede">You already know how to log a defect. Do the same for a sentence: actual result, expected result, cause, status.</p>
<form data-form="error"><label>Original sentence<textarea name="o" id="eo" required style="min-height:62px"></textarea></label><label>Corrected sentence<textarea name="c" id="ec" required style="min-height:62px"></textarea></label><div class="cols"><label>Category<select name="k" id="ek">${['Grammar','Vocabulary','Word order','Articles and prepositions','Tone','Clarity','Pronunciation','Spelling'].map(x=>`<option>${x}</option>`).join('')}</select></label><label>Why it changes<input name="y" id="ey"></label></div><button class="btn go">Log this error</button></form>
<h3>${l.length?`${l.length} logged`:'Nothing logged yet'}</h3>${l.length?l.map(([id,e])=>`<article class="err"><p><del>${esc(e.o)}</del></p><p><ins>${esc(e.c)}</ins></p>${e.y?`<p>${esc(e.y)}</p>`:''}<p class="src">${esc(e.k)}, ${nice(e.d)}, seen ${+e.n} time${e.n>1?'s':''}</p><div class="row"><button class="btn" data-err="again" data-id="${id}">Seen again</button><button class="btn" data-err="status" data-id="${id}">Status: ${esc(e.s)}</button><button class="btn" data-err="del" data-id="${id}">Delete</button></div></article>`).join(''):`<div class="empty">${ico('bug')}<p>Add the first one after today’s feedback block. An error that appears three times moves to the teacher’s list.</p></div>`}`}},
coaches:{t:'AI coaches',i:'robot',f(){return`<h2>Ten AI coaches</h2><p class="lede">Copy a prompt into Claude or ChatGPT and replace the words in square brackets. Try the task yourself first.</p>${PROMPTS.map((p,i)=>`<details class="wk" style="margin-bottom:10px"><summary><span>${p.t}<small style="display:block;font-weight:400;color:var(--soft)">${p.use}</small></span></summary><div><button class="btn go" data-prompt="${i}">Copy prompt</button><pre tabindex="0">${esc(p.p)}</pre></div></details>`).join('')}`}},
progress:{t:'My progress',i:'chart',f(){const s=stat(),w=words().length;return`<h2>My progress</h2><div class="nums"><div><b>${s.n}/72</b>lessons finished</div><div><b>${(s.min/60).toFixed(1)}</b>of 108 study hours</div><div><b>${s.hw}</b>homework tasks done</div><div><b>${s.speak}</b>speaking submissions</div><div><b>${s.write}</b>writing submissions</div><div><b>${known()}/${w}</b>words remembered after a week</div></div>
<h3>Each skill, week by week</h3>${latest()?'':'<p>The charts fill in when your teacher enters the first scores. The red bar will be your baseline.</p>'}<div class="cols" style="gap:24px">${SK.map((k,i)=>`<div><h4 style="margin-bottom:22px">${k}, out of 25</h4><div class="chart">${[...Array(13).keys()].map(n=>{const v=S.scores[n]?.s?.[i];return v===''||v==null?'<span></span>':`<i class="${n?'':'base'}" style="--v:${+v}" data-v="${+v}"></i>`}).join('')}</div><div class="axis">${['B',...Array(12).keys()].map((x,j)=>`<span>${j?j:'B'}</span>`).join('')}</div></div>`).join('')}</div><p class="src">B is the baseline diagnostic, then Weeks 1 to 12. Internal scores, not CEFR levels.</p>
<h3>Weekly reflection</h3><div class="cols">${WEEKS.map(x=>area('ref_'+x.n,`Week ${x.n}: what became easier in real life?`)).join('')}</div>`}},
teacher:{t:'Teacher desk',i:'case',f:teacher},
glasgow:{t:'Glasgow guide',i:'bus',f(){SCRIPTS.gla=GLASGOW.sc();return GLASGOW.view(player('gla',SCRIPTS.gla).split('<details')[0])}},
resources:{t:'Resources',i:'globe',f(){return`<h2>External resources</h2><p class="lede">These belong to other organisations. The lessons, scripts and texts in this course are original.</p>${[...new Set(RES.map(r=>r[0]))].map(g=>`<h3>${g}</h3>${RES.filter(r=>r[0]===g).map(r=>`<article class="err"><p><a href="${r[3]}" target="_blank" rel="noopener"><b>${r[1]}</b></a></p><p>${r[2]}</p><p>Use it for: ${r[4]}.</p><p class="src">${r[5]}</p></article>`).join('')}`).join('')}<p class="src">Checked on 28 December 2026.</p>
<h3>Ideas behind the method</h3><p>Three recommendations shape every lesson: recall before rereading, spaced review, and feedback after the task and not during it. They follow retrieval practice, spaced repetition and task-based language teaching. The can-do descriptions are written in plain words from the CEFR levels.</p>`}}
};
APPS.lesson={t:'Lesson',i:'book',f:lesson};

function scoreForm(w){const s=S.scores[w]?.s||[];return`<div class="cols">${SK.map((k,i)=>`<label>${k} (0–25)<input type="number" inputmode="numeric" min="0" max="25" data-score="${w}" data-i="${i}" value="${esc(s[i]??'')}"></label>`).join('')}</div>`}
function rubric5(rows,id){return table(['Criterion','1–2','3','4–5','Score'],rows.map((r,i)=>[...r,`<select data-f="${id}_${i}" data-sum="${id}" aria-label="${r[0]} score"><option value="">–</option>${[1,2,3,4,5].map(n=>`<option ${work(id+'_'+i)===String(n)?'selected':''}>${n}</option>`).join('')}</select>`]))+`<p><b>Total: <output data-out="${id}">${sum(id)}</output>/25</b></p>`}
const sum=id=>[0,1,2,3,4].reduce((a,i)=>a+(+work(id+'_'+i)||0),0);

function diag(){const D=DIAG;SCRIPTS.diag=D.listening.script;const L=D.listening,R=D.reading,P=D.speaking,W=D.writing;
const key=q=>`<li><b>${q.o?q.o[q.a]:q.a}</b> (${q.p} point${q.p>1?'s':''}) ${q.n}</li>`,ask=(qs,id)=>qs.map((q,i)=>one(q,id,i)).join('').replace(/<div class="key">.*?<\/div>/g,'');
return`<h2>Placement diagnostic</h2><p class="lede">Four separate results that show where to begin. The estimated B1 level is only a starting guess.</p><ul>${D.rules.map(x=>`<li>${x}</li>`).join('')}</ul>
${tabs('dg',[['l','Listening'],['r','Reading'],['s','Speaking'],['w','Writing'],['f','Reflection'],['k','Key and scoring']])}
${block('dgl','phones','Listening',20,`<p>${L.intro}</p>${player('diag',L.script)}${area('dgl_main','After the first listen: what is the talk about?')}${ask(L.qs,'dgl')}${area('dgl_sum',L.sum,'tall')}`)}
${block('dgr','page','Reading',20,`<h3>${R.title}</h3><div class="text">${R.text.map(p=>`<p>${p}</p>`).join('')}</div><p class="src">${R.source}</p>${ask(R.qs,'dgr')}`)}
${block('dgs','mic','Speaking',3,`<p><b>“${P.main}”</b></p><ol>${P.steps.map(x=>`<li>${x}</li>`).join('')}</ol><p class="note">Record with your phone’s voice recorder and send the file to your teacher. This page does not record sound.</p>${tick('dgs_sent','I have sent my recording')}${rev('Follow-up questions (for the teacher to ask)',`<ol>${P.qs.map(x=>`<li>${x}</li>`).join('')}</ol>`)}`)}
${block('dgw','pencil','Writing',25,`<p>${W.task}</p>${area('dgw_text','Your text','tall')}<p class="src" data-count="dgw_text"></p>`)}
${block('dgf','gear','Reflection',0,`<p>How confident do you feel? 1 is not at all and 5 is very.</p><div class="cols">${SK.map(k=>`<label>${k}<select data-f="dgc_${k}"><option value="">–</option>${[1,2,3,4,5].map(n=>`<option ${work('dgc_'+k)===String(n)?'selected':''}>${n}</option>`).join('')}</select></label>`).join('')}</div>${area('dgf_sit','Three situations in Glasgow where English is difficult for you now')}`)}
${block('dgk','chart','Key and scoring',0,`<p>For the teacher, after all parts are complete.</p>
${rev('Listening key, 25 points',`<ol>${L.qs.map(key).join('')}</ol><p><b>Summary.</b> ${L.sumKey}</p>`)}
${rev('Reading key, 25 points',`<ol>${R.qs.map(key).join('')}</ol>`)}
${rev('Speaking rubric, 25 points',rubric5(P.rubric,'dgsr')+'<p>Score pronunciation only from the recording, and only for how easy she is to understand. Accent itself is not marked.</p>')}
${rev('Writing rubric, 25 points',rubric5(W.rubric,'dgwr'))}
<h3>Baseline scores</h3>${scoreForm(0)}<h3>What a score suggests</h3>${table(['Points','Meaning','Next step'],D.bands)}<p class="src">Read each skill on its own row. One task cannot fix a CEFR level.</p>
<h3>Can-do reference</h3>${table(['Skill','Around B1','Around B2'],D.cefr.map(([a,b,c])=>[a,b.slice(4),c.slice(4)]))}<h3>If a skill needs support</h3>${table(['Skill','Remedial activity'],D.remedial)}`)}`}

const hearBtn=t=>`<button class="btn" data-say="${esc(t)}" aria-label="Hear it">Hear it</button>`;
function corner(id,p){const c=CORNERS[id];if(!c)return'';const s=c.snd,g=c.gla,real=(k,l)=>`<h3>Real voices</h3><p><a href="${l[1]}" target="_blank" rel="noopener">${l[0]}, ${l[2]}</a></p>${tick(p+k,'I listened to a real speaker')}`;
return block(p+'v','mic','British sounds',5,`<p class="src">Take five minutes from the speaking block for this corner.</p><h3>${s.t}</h3><p>${s.why}</p><ul>${s.how.map(x=>`<li>${x}</li>`).join('')}</ul><h3>Practise the words</h3><div class="snd">${s.words.map(([w,h])=>`<div><b>${w}</b><small>${h}</small>${hearBtn(w.replace(/ \(.*/,''))}</div>`).join('')}</div><h3>Say the sentences</h3>${s.say.map(x=>`<div class="ph"><p>${x}</p>${hearBtn(x)}</div>`).join('')}<p class="note">The Hear it buttons use a computer voice. For a model to copy, use the real speakers in the link.</p><h3>Record it</h3><p>${s.task}</p>${tick(p+'vrec','I recorded it twice')}${real('vreal',s.link)}<h3>British word, and the American one you may know</h3>${table(['In Britain','In American English','In Arabic'],s.br.map(b=>[`<b>${b[0]}</b>`,b[1],`<span class="ar" lang="ar">${AR[b[2]]||b[2]}</span>`]))}`)
+block(p+'c','bus','Glasgow corner',0,`<p class="src">For understanding first. You do not have to change your accent.</p><h3>${g.t}</h3><p>${g.how}</p>${table(['You may hear','It means','Where it fits'],g.ph.map(x=>[`<b>${x[0]}</b>`,x[1],x[2]]))}${real('creal',g.link)}<p>${g.task}</p>${area(p+'cnote','What I heard')}`)}

function lesson(id){const l=les(id),w=WEEKS[l.w-1],x=LESSONS[id],d=S.done[id]||{},p=`x${id}`;
const head=`<h2>${l.t}</h2><p class="lede">Lesson ${l.no}, Week ${l.w}: ${w.t}. Day ${l.d}, ${DAYROLE[l.d-1].toLowerCase()}. 90 minutes.</p>`;
if(!x)return head+`<p class="note">This is the plan for the lesson. Its texts, scripts, exercises and answer key have not been written yet.</p><h3>Objectives</h3><ul>${l.o.map(o=>`<li>${o}.</li>`).join('')}</ul>${table(['Block','What happens'],[['Listening, 20 min',l.L],['Reading, 20 min',l.R],['Speaking, 20 min',l.S],['Writing, 20 min',l.W],['Feedback, 10 min','Three priority corrections and recall of new phrases'],['Language focus',l.lang],['Vocabulary',l.voc]])}${l.w===2?`<p class="note">Real names and phrases for this week are in the Glasgow guide.</p><button class="btn go" data-open="glasgow">Open the Glasgow guide</button>`:''}<h3>Practise it with an AI coach now</h3><p>This prompt already contains the lesson’s objectives and tasks.</p><button class="btn go" data-lprompt="${id}">Copy the lesson prompt</button><p class="row" style="margin-top:22px">${l.no>1?`<button class="btn" data-open="lesson-${LES[l.no-2].id}">Lesson ${l.no-1}</button>`:''}${l.no<72?`<button class="btn" data-open="lesson-${LES[l.no].id}">Lesson ${l.no+1}</button>`:''}</p>`;
const L=x.listening,R=x.reading,K=x.speaking,W=x.writing,G=x.grammar,T=x.teacher;SCRIPTS[id]=L.script;const ul=a=>`<ul>${a.map(i=>`<li>${i}</li>`).join('')}</ul>`;
return head+tabs(p,[...(x.warm?[['q','Recall']]:[]),['w','Words'],['g','Grammar'],...(CORNERS[id]?[['v','Sounds'],['c','Glasgow']]:[]),['l','Listening'],['r','Reading'],['s','Speaking'],['t','Writing'],['a','AI and recall'],['h','Homework'],['n','Teacher notes']])+`
<p>${x.outcome}</p><div class="cols"><div><h3>Objectives</h3>${ul(x.goals)}</div><div><h3>What you need</h3>${ul(x.materials)}</div></div>
${x.warm?block(p+'q','gear','Quick recall',5,`<p>${x.warm.intro}</p>${gap(x.warm.qs,p+'q')}`):''}
${block(p+'w','cards','Words for this lesson',0,`<p>Read the examples aloud. You will meet and use most of these words today.</p><div class="voc">${x.vocab.map(v=>vcard({w:v[0],pos:v[1],d:v[2],ar:v[3],ex:v[4],col:v[5],pr:v[6]})).join('')}</div>`)}
${block(p+'g','gear',G.title,0,`${G.en.map(t=>`<p>${t}</p>`).join('')}<p class="ar" lang="ar">${G.ar}</p><h3>Common mistakes</h3>${table(['Instead of','Say','Why'],G.mistakes)}<h3>Check yourself</h3><p>Complete each sentence with the verb in brackets.</p>${gap(G.practice,p+'g')}<h3>Now use it</h3><p>${G.talk}</p>`)}
${corner(id,p)}
${block(p+'l','phones','Listening',20,`<p>${L.goal}</p><h3>Before you listen</h3>${ul(L.pre)}${area(p+'lpre','My three predictions')}${player(id,L.script)}<p class="src">${L.source}</p>${x.ar?rev('Arabic translation of the conversation (after your second listen)',`<div class="ar" lang="ar">${x.ar.script.map((t,i)=>`<p><b>${{Fiona:'فيونا',Nadia:'نادية'}[L.script[i][0]]||x.ar.names?.[L.script[i][0]]||L.script[i][0]}:</b> ${t}</p>`).join('')}</div>`):''}<h3>First listen: the main idea</h3>${quiz(L.first,p+'l1')}<h3>Second listen: details</h3>${quiz(L.second,p+'l2')}${area(p+'lref',L.reflect)}`)}
${block(p+'r','page','Reading',20,`<p>${R.goal}</p><p><b>Before you read:</b> ${R.pre}</p><h3>${R.title}</h3><div class="text">${R.text.map(t=>`<p>${t}</p>`).join('')}</div><p class="src">${R.source}</p>${x.ar?rev('Arabic translation of the text (after you answer)',`<div class="ar" lang="ar">${x.ar.text.map(t=>`<p>${t}</p>`).join('')}</div>`):''}<h3>Main idea</h3>${quiz(R.main,p+'r1')}<h3>Details</h3>${quiz(R.detail,p+'r2')}<h3>Words in context</h3>${quiz(R.words,p+'r3')}<h3>Reading between the lines</h3>${quiz(R.infer,p+'r4')}${area(p+'rth','<b>Your view.</b> '+R.think)}`)}
${block(p+'s','mic','Speaking',20,`<p>${K.goal}</p><p class="note">${K.situation}</p><h3>Useful expressions</h3>${table(['To…','You can say'],K.useful)}<h3>Do it</h3><ol>${K.steps.map(t=>`<li>${t}</li>`).join('')}</ol>${area(p+'skey','My six key words')}<h3>Conversation questions</h3><ol>${K.questions.map(t=>`<li>${t}</li>`).join('')}</ol><h3>Role-play</h3><p>${K.role}</p><h3>Challenge</h3><p>${K.challenge}</p>${rev('See a model after your second recording',K.model.map(t=>`<p>${t}</p>`).join(''))}<h3>Rate your recording</h3><p>Choose the description that fits best.</p>${table(['','Not yet','Nearly','Yes'],K.rubric.map((r,i)=>[r[0],...r.slice(1).map((c,j)=>`<button data-pick="${p}rb_${i}" data-v="${j}" aria-pressed="${work(p+'rb_'+i)===String(j)}">${c}</button>`)]),'stack rub')}`)}
${block(p+'t','pencil','Writing',20,`<p>${W.goal}</p><p class="note">${W.task}</p><p><b>Your reader:</b> ${W.audience}</p><h3>Structure</h3><ol>${W.structure.map(t=>`<li>${t}</li>`).join('')}</ol><p><b>Useful:</b> ${W.useful.join(' ')}</p>${area(p+'text',W.label||'Your profile','tall')}<p class="src" data-count="${p}text"></p><h3>Check it</h3>${W.check.map((c,i)=>tick(`${p}wc_${i}`,c)).join('')}${rev('Model answer (open it after your first draft)',`<p>${W.model}</p><div class="model">${W.modelText.map(t=>`<p>${t}</p>`).join('')}</div>`)}`)}
${block(p+'a','robot','AI feedback and recall',10,`<p>Copy the prompt into Claude or ChatGPT. The coach waits for your answer, then helps you correct yourself.</p><div class="row"><button class="btn go" data-lprompt="${id}">Copy today’s prompt</button><button class="btn" data-open="errors">Log an error</button></div>${rev('Read the prompt',`<pre tabindex="0">${esc(lessonPrompt(l,x.aiExtra))}</pre>`)}${area(p+'rec','Without looking back: write six phrases from today')}`)}
${block(p+'h','clip','Homework and finish',0,`${x.homework.map(([k,t])=>tick(`hw_${id}_${k}`,t)).join('')}<h3>I can…</h3>${x.can.map((c,i)=>tick(`${p}can_${i}`,c)).join('')}<div class="cols" style="margin-top:14px"><label>Minutes I studied today<input type="number" inputmode="numeric" min="0" max="300" data-min="${id}" value="${esc(d.min??'')}"></label></div><button class="btn ${d.done?'':'go'} big" data-done="${id}">${d.done?'Finished. Mark as not finished':'Finish this lesson'}</button>${l.no<72?` <button class="btn big" data-open="lesson-${LES[l.no].id}">Lesson ${l.no+1}</button>`:''}`)}
${block(p+'n','case','Teacher notes',0,`<h3>Observe</h3>${ul(T.observe)}<h3>Expect these mistakes</h3>${ul(T.mistakes)}<h3>Step in if</h3>${ul(T.step)}<h3>Follow-up</h3><p>${T.follow}</p><h3>Also accept</h3><p>${T.accept}</p>`)}`}

const DIFF=['Comprehension','Speed','Finding words','Grammar accuracy','Pronunciation clarity','Confidence','Academic conventions'];
function teacher(){const f=Object.entries(S.done).filter(([,x])=>x.done).sort((a,b)=>b[1].at<a[1].at?-1:1),rec=Object.values(S.errors).filter(e=>e.n>=3);const wk=+work('t_week')||1;
return`<h2>Teacher desk</h2>${TGUIDE()}${tabs('tc',[['a','Attendance'],['s','Scores'],['e','Errors'],['r','Weekly report']])}
<section id="tca"><h3>Attendance and consistency</h3>${f.length?table(['Lesson','Finished','Minutes','Submitted'],f.map(([id,x])=>[`${les(id).no}. ${les(id).t}`,nice(x.at),esc(x.min||'–'),['speak','write'].filter(k=>work(`hw_${id}_${k}`)).map(k=>({speak:'speaking',write:'writing'}[k])).join(', ')||'–'])):'<p>Finished lessons will appear here with their date, study time and submissions.</p>'}</section>
<section class="block" id="tcs"><h2>Scores, 25 points for each skill</h2><div class="scroll"><table class="score"><thead><tr><th>Week</th><th>List.</th><th>Read.</th><th>Spk.</th><th>Writ.</th><th>Total</th><th>Next focus</th></tr></thead><tbody>${[...Array(13).keys()].map(n=>{const s=S.scores[n]?.s||[];return`<tr><td><b>${n||'Base'}</b>${WEEKS[n-1]?.cp?' ★':''}</td>${SK.map((k,i)=>`<td><input type="number" inputmode="numeric" min="0" max="25" data-score="${n}" data-i="${i}" aria-label="${k}, ${n?'week '+n:'baseline'}" value="${esc(s[i]??'')}"></td>`).join('')}<td data-total="${n}">${total([...Array(4).keys()].map(i=>s[i]))??'–'}</td><td><input data-f="focus_${n}" aria-label="Next focus, ${n?'week '+n:'baseline'}" value="${esc(work('focus_'+n))}"></td></tr>`}).join('')}</tbody></table></div><p class="src">★ Formal checkpoint. A skill below 16 needs a remedial activity before the next week, even when the total looks strong.</p></section>
<section class="block" id="tce"><h2>Recurring errors</h2>${rec.length?table(['Error','Correct form','Category','Times'],rec.map(e=>[esc(e.o),esc(e.c),esc(e.k),+e.n])):'<p>Errors seen three times or more will be listed here.</p>'}</section>
<section class="block" id="tcr"><h2>Weekly report</h2><label style="max-width:220px">Week<select data-f="t_week" data-redraw="teacher">${WEEKS.map(w=>`<option ${w.n===wk?'selected':''}>${w.n}</option>`).join('')}</select></label><p>Expected evidence: ${WEEKS[wk-1].ev}</p><h4>Main source of difficulty</h4><div class="cols">${DIFF.map((d,i)=>tick(`t_${wk}_d${i}`,d)).join('')}</div>
${area(`t_${wk}_can`,'What she can now do independently')}${area(`t_${wk}_spk`,'Speaking development')}${area(`t_${wk}_wri`,'Writing development')}${area(`t_${wk}_int`,'What needs intervention')}${area(`t_${wk}_fb`,'Feedback to the learner')}${area(`t_${wk}_next`,'Priorities for next week')}<button class="btn go big" data-report="${wk}">Copy the report</button></section>`}
function report(w){const s=S.scores[w]?.s||[],b=S.scores[0]?.s||[],g=k=>work(`t_${w}_${k}`)||'Not recorded';return`WEEK ${w} REPORT\n${WEEKS[w-1].t}\n\nLessons finished: ${WEEKS[w-1].days.filter(d=>S.done[d.id]?.done).length} of 6\n\nSCORES (internal, out of 25)\n${SK.map((k,i)=>`${k}: ${s[i]||'not assessed'} (baseline ${b[i]||'not assessed'})`).join('\n')}\n\nMain source of difficulty: ${DIFF.filter((d,i)=>work(`t_${w}_d${i}`)).join(', ')||'Not recorded'}\nCan now do independently: ${g('can')}\nSpeaking: ${g('spk')}\nWriting: ${g('wri')}\nNeeds intervention: ${g('int')}\nFeedback: ${g('fb')}\nNext week: ${g('next')}\n\nThis is an internal programme assessment. It is not a CEFR certificate.`}

/* ---- home ---- */
function home(){const n=next(),s=stat(),l=latest(),ws=words(),ph=ws[Math.floor(Date.now()/864e5)%ws.length],dn=due().length,pc=Math.round(s.n/72*100);
$('#widgets').innerHTML=`<div class="w glass two next">${ico('book')}<h2>${s.n?'Next lesson':'First lesson'}, Week ${n.w} Day ${n.d}</h2><b>${n.t}</b><p>${n.o[0]}.</p><button class="btn" data-open="lesson-${n.id}" style="margin-top:14px">Open lesson ${n.no}</button></div>
<div class="w glass"><h2>Course progress</h2><div class="ring" style="--v:${pc}">${s.n}<small>of 72</small></div></div>
<div class="w glass"><h2>Glasgow time</h2><svg class="face" viewBox="-60 -60 120 120" role="img" aria-label="Clock showing the time in Glasgow"><defs><radialGradient id="cf" cx="35%" cy="25%"><stop stop-color="#fff"/><stop offset="1" stop-color="#cfe6ea"/></radialGradient></defs><circle r="57" fill="#00007b"/><circle r="50" fill="url(#cf)"/>${[...Array(12).keys()].map(i=>`<rect x="-2" y="-46" width="4" height="${i%3?5:10}" fill="#0d1b24" transform="rotate(${i*30})"/>`).join('')}<rect id="hh" x="-3" y="-27" width="6" height="32" rx="2" fill="#0d1b24"/><rect id="mh" x="-2" y="-40" width="4" height="45" rx="2" fill="#0d1b24"/><circle r="5" fill="#d91f33"/></svg></div>
<div class="w glass two"><h2>${l?`Four skills, ${l.w?'Week '+l.w:'baseline'}`:'Four skills'}</h2>${l?`<div class="bars">${SK.map((k,i)=>`<span>${k}</span><i style="--v:${(+l.s[i]||0)*4}"></i><b>${l.s[i]||'–'}/25</b>`).join('')}</div>`:`<b>No baseline yet</b><p>The diagnostic gives four separate results, one for each skill.</p><button class="btn" data-open="diagnostic" style="margin-top:12px">Take the diagnostic</button>`}</div>
<div class="w glass"><h2>Phrase of the day</h2><b>${esc(ph.w)}</b><p>${esc(ph.d)}</p>${ph.ar?`<p class="ar" lang="ar">${esc(ph.ar)}</p>`:''}</div>
<div class="w glass"><h2>Word cards</h2><b>${dn} to review</b><p>${known()} remembered</p><button class="btn" data-open="vocab">Review</button></div>`;clock()}
const LIST=['guide','glasgow','curriculum','diagnostic','lessons','vocab','errors','coaches','progress','teacher','resources'];
const meta=r=>{const m=/^lesson-(\d+-\d)$/.exec(r);return m&&les(m[1])?{...APPS.lesson,t:`Lesson ${les(m[1]).no}: ${les(m[1]).t}`,arg:m[1]}:r!=='lesson'?APPS[r]:null};
const short=r=>APPS[r].t;
$('#apps').innerHTML=LIST.map(r=>`<button data-open="${r}"><span class="glass">${ico(meta(r).i)}</span>${short(r)}</button>`).join('');
$('#menu').innerHTML=`<button data-desk>${ico('hero')}Desktop</button><button data-open="welcome">${ico('hero')}Welcome</button>`+LIST.map(r=>`<button data-open="${r}">${ico(meta(r).i)}${short(r)}</button>`).join('');

/* ---- windows ---- */
const wins={};let z=10,cas=0;
const G={min:'<path d="M2 11h7v2H2z"/>',max:'<path d="M1 1h12v12H1zM3 4v7h8V4z" fill-rule="evenodd"/>',x:'<path d="M1 1h3l3 4 3-4h3L9 7l4 6h-3L7 9l-3 4H1l4-6z"/>'};
function draw(r){const m=meta(r),b=$('.wb',wins[r]),y=b.scrollTop,o=$$('details',b).map(d=>d.open);b.innerHTML=m.f(m.arg);$$('details',b).forEach((d,i)=>{if(o.length&&o[i]!=null)d.open=o[i]});b.scrollTop=y;$$('[data-count]',b).forEach(count)}
function open(r){const m=meta(r);if(!m)return;
  if(!wins[r]){const e=document.createElement('section');e.className='win glass';e.dataset.r=r;e.setAttribute('role','dialog');e.setAttribute('aria-label',m.t);cas=(cas+1)%5;e.style.setProperty('--x',`calc(max(24px,(100vw - 1000px)/2) + ${cas*26}px)`);e.style.setProperty('--y',`${22+cas*22}px`);
    e.innerHTML=`<div class="tb">${ico(m.i)}<b>${m.t}</b>${[['min','Minimise'],['max','Maximise'],['x','Close']].map(([k,t])=>`<button data-w="${k}" aria-label="${t}"><svg viewBox="0 0 14 14">${G[k]}</svg></button>`).join('')}</div><div class="wb" tabindex="0"></div>`;$('#wins').append(e);wins[r]=e;draw(r)}
  wins[r].hidden=false;top(r)}
function top(r){z++;$$('.win').forEach(w=>w.classList.remove('top'));if(r){wins[r].style.zIndex=z;wins[r].classList.add('top')}
  document.body.style.overflow=r&&innerWidth<=900?'hidden':'';
  if(location.hash.slice(1)!==(r||''))history.replaceState(null,'',r?'#'+r:location.pathname+location.search);
  $('#tasks').innerHTML=Object.keys(wins).map(k=>`<button class="btn" data-task="${k}" aria-pressed="${k===r}" aria-label="${esc(meta(k).t)}">${ico(meta(k).i)}<span>${esc(meta(k).t)}</span></button>`).join('')}
const under=()=>Object.keys(wins).filter(k=>!wins[k].hidden).sort((a,b)=>wins[b].style.zIndex-wins[a].style.zIndex)[0];
function shut(r,min){if(playing&&wins[r].contains(playing)&&!min)play($('[data-play]',playing));if(min)wins[r].hidden=true;else{wins[r].remove();delete wins[r]}top(under())}
const menu=on=>{$('#menu').hidden=!on;$('#start').setAttribute('aria-expanded',on)};
let drag=null;
document.addEventListener('pointerdown',e=>{const w=e.target.closest('.win');if(w&&!w.classList.contains('top')&&!e.target.closest('[data-w]'))top(w.dataset.r);
  const t=e.target.closest('.tb');if(t&&!e.target.closest('button')&&innerWidth>900&&!w.classList.contains('max')){const b=w.getBoundingClientRect();drag={w,x:e.clientX-b.left,y:e.clientY-b.top};t.setPointerCapture(e.pointerId)}
  if(!e.target.closest('#menu,#start'))menu(false)});
document.addEventListener('pointermove',e=>{if(!drag)return;drag.w.style.setProperty('--x',Math.min(innerWidth-120,Math.max(-300,e.clientX-drag.x))+'px');drag.w.style.setProperty('--y',Math.min(innerHeight-110,Math.max(0,e.clientY-drag.y))+'px')});
for(const x of['pointerup','pointercancel'])document.addEventListener(x,()=>drag=null);
document.addEventListener('dblclick',e=>{if(e.target.closest('.tb')&&!e.target.closest('button'))e.target.closest('.win').classList.toggle('max')});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('#menu').hidden){menu(false);$('#start').focus()}else if(under()&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))shut(under())}});

/* ---- study timer ---- */
let tm=null;
const tickTimer=()=>{if(!tm)return;const l=Math.max(0,tm.end-Date.now()),b=$('#timer');b.hidden=false;b.textContent=`${Math.floor(l/6e4)}:${pad(Math.floor(l/1e3)%60)}`;b.setAttribute('aria-label',`${tm.label}, time left. Press to stop`);if(!l){toast(`${tm.label}: time is up`);b.hidden=true;tm=null}};
setInterval(tickTimer,1000);
function clock(){const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date),[h,m]=p.split(':').map(Number);$('#clock').textContent=p;$('#clock').title='Time in Glasgow';$('#hh')?.setAttribute('transform',`rotate(${h*30+m/2})`);$('#mh')?.setAttribute('transform',`rotate(${m*6})`)}
setInterval(clock,1e4);
const count=e=>{const t=work(e.dataset.count).trim();e.textContent=`${t?t.split(/\s+/).length:0} words`};

/* ---- events ---- */
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(b.id==='start')return menu($('#menu').hidden);
  if(b.id==='timer'){tm=null;b.hidden=true;return}
  if(d.desk!=null){Object.keys(wins).forEach(k=>wins[k].hidden=true);top();menu(false)}
  else if(d.open){menu(false);open(d.open)}
  else if(d.task){const w=wins[d.task];if(!w.hidden&&w.classList.contains('top'))shut(d.task,1);else{w.hidden=false;top(d.task)}}
  else if(d.w){const w=b.closest('.win');d.w==='max'?w.classList.toggle('max'):shut(w.dataset.r,d.w==='min')}
  else if(d.jump){const t=document.getElementById(d.jump);t?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'})}
  else if(d.play!=null)play(b);
  else if(d.say)say(d.say);
  else if(d.timer){tm={end:Date.now()+d.timer*6e4,label:d.label};tickTimer();toast(`${d.label}: ${d.timer} minutes started`)}
  else if(d.check!=null){const q=b.closest('.quiz');q.classList.add('shown');let r=0,n=0;$$('.q',q).forEach(f=>{const i=$('[data-a]',f);if(i){n++;const c=i.value.trim().toLowerCase().replace(/[‘’]/g,'’').replace(/\s*(\.\.\.|…|\/)\s*/g,' '),ok=i.dataset.a.toLowerCase().split('|').some(a=>a.replace(/'/g,'’').replace(/\s*…\s*/g,' ')===c.replace(/'/g,'’'));i.classList.toggle('right',ok);i.classList.toggle('wrong',!ok);r+=ok}else if($('input',f)){n++;$$('.tick',f).forEach(l=>{const ok=l.dataset.ok==='1',c=$('input',l).checked;l.classList.toggle('right',ok);l.classList.toggle('wrong',c&&!ok);if(ok&&c)r++})}});b.textContent=n?`${r} of ${n} correct. Check again`:'Compare your answers with the key'}
  else if(d.place){if(playing&&b.closest('.win').contains(playing))play($('[data-play]',playing));GLASGOW.set(d.place);draw('glasgow');$('#glp').scrollIntoView({block:'start'})}
  else if(d.gprompt)copy(GLASGOW.prompt(d.gprompt));
  else if(d.prompt)copy(PROMPTS[d.prompt].p);
  else if(d.lprompt)copy(lessonPrompt(les(d.lprompt),LESSONS[d.lprompt]?.aiExtra));
  else if(d.report)copy(report(+d.report));
  else if(d.pick){save('work',d.pick,{v:d.v});$$(`[data-pick="${d.pick}"]`).forEach(x=>x.setAttribute('aria-pressed',x===b))}
  else if(d.done){const o=S.done[d.done]||{},on=!o.done;save('done',d.done,{...o,done:on,at:on?day():o.at||day(),min:o.min??(on?90:'')});draw('lesson-'+d.done);['curriculum','lessons','progress','teacher'].forEach(r=>wins[r]&&draw(r));home();toast(on?'Lesson finished':'Marked as not finished')}
  else if(d.flip!=null){flip=true;draw('vocab')}
  else if(d.rateCard){const c=due()[0],o=S.cards[c.id]||{},bx=d.rateCard==='1'?Math.min(4,(o.box||0)+1):0;save('cards',c.id,{...o,box:bx,due:plus([1,1,3,7,21][bx])});flip=false;draw('vocab');home()}
  else if(d.delcard){save('cards',d.delcard,null);draw('vocab');home()}
  else if(d.err){const o={...S.errors[d.id]};if(d.err==='del')save('errors',d.id,null);else{if(d.err==='again')o.n++;else o.s={New:'Reviewing',Reviewing:'Fixed',Fixed:'New'}[o.s]||'New';save('errors',d.id,o)}draw('errors');if(wins.teacher)draw('teacher')}
});
document.addEventListener('input',e=>{const t=e.target,d=t.dataset;
  if(d.f&&t.type!=='radio'){save('work',d.f,{v:t.type==='checkbox'?t.checked:t.value},700);$$(`[data-count="${d.f}"]`).forEach(count);if(d.sum)$$(`[data-out="${d.sum}"]`).forEach(o=>o.textContent=sum(d.sum))}
  if(d.score!=null){const s=[...(S.scores[d.score]?.s||['','','',''])];s[d.i]=t.value===''?'':String(Math.max(0,Math.min(25,Math.round(+t.value))));save('scores',d.score,{s},700);$$(`[data-total="${d.score}"]`).forEach(x=>x.textContent=total(s)??'–')}
  if(d.min){save('done',d.min,{...(S.done[d.min]||{}),min:t.value,at:S.done[d.min]?.at||day()},700)}
});
document.addEventListener('change',e=>{const t=e.target,d=t.dataset;if(t.type==='radio'&&d.f)save('work',d.f,{v:t.value});if(d.score!=null){if(t.value!=='')t.value=S.scores[d.score].s[d.i];home()}if(d.redraw)draw(d.redraw)});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target,v=Object.fromEntries(new FormData(f)),id=Date.now().toString(36);if(f.dataset.form==='error'){save('errors',id,{...v,d:day(),at:Date.now(),n:1,s:'New'});draw('errors')}else{save('cards','own'+id,{...v,own:1,box:0,due:plus(1)});draw('vocab')}home();toast('Saved')});
const route=()=>{const r=location.hash.slice(1);if(r)open(r)};
addEventListener('hashchange',route);home();route();
/* keep half-typed forms and open windows when a new version loads */
const hot=window.claude?.hot;
hot?.snapshot?.(()=>({w:Object.keys(wins),f:$$('form [id]').map(e=>[e.id,e.value])}));
hot?.ready?.(d=>{if(!d?.w)return;const h=location.hash.slice(1);d.w.filter(r=>r!==h).forEach(open);if(h)open(h);d.f?.forEach(([i,v])=>{const e=document.getElementById(i);if(e&&!e.value)e.value=v})});
}

const TEACHER_PIN='1234'; // поменяйте код учителя!
const KEY='ys_db_v1';
const L=(id,title,level,content)=>({id,title,level,content});
const W=(id,word,tr,ex)=>({id,word,tr,ex});
const SEED={
lessons:[
L('l1','Приветствия и знакомство','A1','Hello! — Привет!\nGood morning — Доброе утро\nMy name is ... — Меня зовут ...\nHow are you? — Как дела?\nI\'m fine, thank you — Хорошо, спасибо'),
L('l2','Глагол to be','A1','I am — я\nYou are — ты / вы\nHe / She / It is — он / она / оно\nWe / They are — мы / они\n\nI am a student.\nShe is a teacher.'),
L('l3','Present Simple','A2','Привычки и факты.\n\nI / You / We / They work.\nHe / She / It works.\n\nDo you work? Does he work?\nI don\'t work. He doesn\'t work.')],
words:[W('w1','book','книга','I read a book every evening.'),W('w2','teacher','учитель','My teacher is very kind.'),W('w3','student','ученик, студент','He is a good student.'),W('w4','learn','учить(ся)','We learn English together.'),W('w5','school','школа','The school is near my house.'),W('w6','friend','друг','She is my best friend.'),W('w7','success','успех','Hard work brings success.'),W('w8','future','будущее','Education builds the future.'),W('w9','dream','мечта','Follow your dream!')],
tests:[{id:'t1',title:'Глагол to be',qs:[
{q:'I ___ a student.',o:['is','am','are','be'],a:1},
{q:'She ___ my teacher.',o:['am','are','is','be'],a:2},
{q:'They ___ at school.',o:['are','is','am','be'],a:0},
{q:'Перевод слова «успех»',o:['future','dream','success','friend'],a:2}]}],
homework:[{id:'h1',title:'Расскажи о себе',desc:'Напиши 5 предложений о себе на английском с глаголом to be.',due:''}],
subs:[],progress:{}};

const $=s=>document.querySelector(s);
const val=id=>$('#'+id).value.trim();
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const nl=s=>esc(s).replace(/\n/g,'<br>');
const card=h=>`<div class="card">${h}</div>`;
const btn=(t,f,c='')=>`<button class="btn ${c}" onclick="${f}">${t}</button>`;
const stat=(b,t)=>`<div class="stat"><b>${b}</b>${t}</div>`;
const item=(t,s,right='',f='')=>`<div class="card item" onclick="${f}"><div><h3>${t}</h3><p class="muted">${s}</p></div>${right}</div>`;
const trash=(c,id)=>btn('🗑',`del('${c}','${id}')`,'sm danger');
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
let db=read(KEY,JSON.parse(JSON.stringify(SEED)));
let user=read('ys_user',null);
let S={tab:null,open:null,quiz:null,wi:0,flip:false,draft:[],tt:'',role:'student'};

function save(){localStorage.setItem(KEY,JSON.stringify(db))}
function toast(m){const t=$('#toast');t.textContent=m;t.style.display='block';clearTimeout(toast.h);toast.h=setTimeout(()=>t.style.display='none',2500)}
function prog(){return db.progress[user.name]||={xp:0,done:[],tests:{},known:[],streak:0,last:''}}
function addXP(n){
  const p=prog(),today=new Date().toDateString();
  if(p.last!==today){p.streak=p.last===new Date(Date.now()-864e5).toDateString()?p.streak+1:1;p.last=today}
  p.xp+=n;toast('+'+n+' XP ⭐');save();
}
function say(id){
  const w=db.words.find(x=>x.id===id);
  if(!w||!window.speechSynthesis)return toast('Озвучка не поддерживается');
  speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(w.word);u.lang='en-US';speechSynthesis.speak(u);
}
const TABS={
  student:[['home','🏠','Главная'],['lessons','📚','Уроки'],['words','🔤','Слова'],['tests','📝','Тесты'],['hw','📌','Задания']],
  teacher:[['dash','📊','Панель'],['tlessons','📚','Уроки'],['twords','🔤','Слова'],['ttests','📝','Тесты'],['thw','📌','Задания']]};

function render(){
  if(!user){$('#app').innerHTML=loginView();return}
  S.tab||=TABS[user.role][0][0];
  $('#app').innerHTML=`<header><img src="icon.svg" alt=""><div><h1>Yuksalish Sari</h1><small>${user.role==='teacher'?'👩‍🏫 Учитель':'🎓 Ученик'}: ${esc(user.name)}</small></div>${btn('⎋','logout()','sm alt')}</header>
  <main>${V[S.tab]()}</main>
  <nav>${TABS[user.role].map(([id,i,l])=>`<button class="${S.tab===id?'on':''}" onclick="go('${id}')"><span>${i}</span>${l}</button>`).join('')}</nav>`;
}
function go(t){S.tab=t;S.open=S.quiz=null;S.flip=false;render();scrollTo(0,0)}
function loginView(){
  const r=(id,t)=>btn(t,`pickRole('${id}')`,S.role===id?'':'alt');
  return `<div class="login"><img src="icon.svg" alt=""><h1>Yuksalish Sari</h1><p>Учись. Расти. Достигай. 🚀</p>
  <div class="card"><input id="nm" placeholder="Имя и фамилия"><div class="row">${r('student','🎓 Ученик')}${r('teacher','👩‍🏫 Учитель')}</div>
  ${S.role==='teacher'?'<input id="pin" type="password" placeholder="Код учителя">':''}${btn('Войти','login()')}</div></div>`;
}
function pickRole(r){const v=val('nm');S.role=r;render();$('#nm').value=v}
function login(){
  const name=val('nm');
  if(!name)return toast('Введите имя');
  if(S.role==='teacher'&&val('pin')!==TEACHER_PIN)return toast('Неверный код учителя');
  user={name,role:S.role};localStorage.setItem('ys_user',JSON.stringify(user));
  if(S.role==='student'){prog();save()}
  S.tab=null;render();
}
function logout(){if(confirm('Выйти?')){localStorage.removeItem('ys_user');user=null;render()}}

const V={};
V.home=()=>{
  const p=prog(),next=db.lessons.find(l=>!p.done.includes(l.id)),w=db.words[Math.floor(Date.now()/864e5)%db.words.length];
  return card(`<h3>Привет, ${esc(user.name)}! 👋</h3><p>Уровень ${Math.floor(p.xp/100)+1} · ${p.xp} XP</p>`)
  +`<div class="grid">${stat('🔥 '+p.streak,'дней подряд')}${stat(p.done.length+'/'+db.lessons.length,'уроков')}${stat(p.known.length,'слов выучено')}${stat(Object.keys(p.tests).length,'тестов сдано')}</div>`
  +(w?card(`<h3>⭐ Слово дня: ${esc(w.word)}</h3><p>${esc(w.tr)}</p><p class="muted">${esc(w.ex)}</p>${btn('🔊 Произношение',`say('${w.id}')`,'alt')}`):'')
  +(next?card(`<h3>▶️ ${esc(next.title)}</h3>${btn('Начать урок',`openLesson('${next.id}')`)}`):card('🏆 Все уроки пройдены!'));
};
function openLesson(id){S.tab='lessons';S.open=id;render();scrollTo(0,0)}
function finishLesson(id){const p=prog();if(!p.done.includes(id)){p.done.push(id);addXP(20)}render()}
V.lessons=()=>{
  const p=prog(),l=db.lessons.find(x=>x.id===S.open);
  if(l)return btn('← Назад',"go('lessons')",'alt sm')+card(`<h2>${esc(l.title)}</h2><p>${nl(l.content)}</p>${p.done.includes(l.id)?'<p>✅ Урок пройден</p>':btn('Завершить урок +20 XP',`finishLesson('${l.id}')`)}`);
  return db.lessons.map(l=>item((p.done.includes(l.id)?'✅ ':'📖 ')+esc(l.title),'Уровень '+esc(l.level),'›',`openLesson('${l.id}')`)).join('')||card('Уроков пока нет');
};
V.words=()=>{
  if(!db.words.length)return card('Слов пока нет');
  S.wi%=db.words.length;const w=db.words[S.wi];
  return `<p class="muted">${S.wi+1} из ${db.words.length}${prog().known.includes(w.id)?' · ✅ выучено':''}</p>
  <div class="card flash" onclick="S.flip=!S.flip;render()">${S.flip?`<h2>${esc(w.tr)}</h2><p>${esc(w.ex)}</p>`:`<h2>${esc(w.word)}</h2><p class="muted">Нажмите для перевода</p>`}</div>
  ${btn('🔊 Произношение',`say('${w.id}')`,'alt')}<div class="row">${btn('🔁 Повторить','nextWord(false)','alt')}${btn('✓ Знаю','nextWord(true)')}</div>`;
};
function nextWord(k){
  const p=prog(),w=db.words[S.wi];
  S.wi=(S.wi+1)%db.words.length;S.flip=false;
  if(k&&!p.known.includes(w.id)){p.known.push(w.id);addXP(5)}
  render();
}
function startTest(id){S.quiz={id,i:0,score:0,picked:null};render();scrollTo(0,0)}
function pick(i){const q=S.quiz,t=db.tests.find(x=>x.id===q.id);if(q.picked!=null)return;q.picked=i;if(i===t.qs[q.i].a)q.score++;render()}
function nextQ(){
  const q=S.quiz,t=db.tests.find(x=>x.id===q.id);
  q.i++;q.picked=null;
  if(q.i>=t.qs.length){const p=prog();p.tests[t.id]=Math.max(p.tests[t.id]||0,Math.round(q.score/t.qs.length*100));addXP(q.score*10)}
  render();
}
V.tests=()=>{
  const p=prog(),q=S.quiz,t=q&&db.tests.find(x=>x.id===q.id);
  if(t){
    if(q.i>=t.qs.length)return card(`<h2>${q.score} из ${t.qs.length}</h2><p>+${q.score*10} XP</p>${btn('Ещё раз',`startTest('${t.id}')`)}${btn('К тестам',"go('tests')",'alt')}`);
    const Q=t.qs[q.i];
    return card(`<p class="muted">Вопрос ${q.i+1} из ${t.qs.length}</p><h2>${esc(Q.q)}</h2>${Q.o.map((o,i)=>`<button class="opt ${q.picked==null?'':i===Q.a?'ok':i===q.picked?'bad':''}" onclick="pick(${i})">${esc(o)}</button>`).join('')}${q.picked!=null?btn('Далее →','nextQ()'):''}`);
  }
  return db.tests.map(t=>item('📝 '+esc(t.title),t.qs.length+' вопросов'+(p.tests[t.id]!=null?' · лучший: '+p.tests[t.id]+'%':''),'›',`startTest('${t.id}')`)).join('')||card('Тестов пока нет');
};
const graded=s=>`<p><b>Оценка: ${esc(s.grade)}</b></p>${s.cm?`<p class="muted">💬 ${esc(s.cm)}</p>`:''}`;
V.hw=()=>db.homework.map(h=>{
  const s=db.subs.find(x=>x.hw===h.id&&x.st===user.name);
  return card(`<h3>📌 ${esc(h.title)}</h3><p>${nl(h.desc)}</p>${h.due?`<p class="muted">Срок: ${esc(h.due)}</p>`:''}`
  +(s?`<div class="sub"><p>${nl(s.text)}</p>${s.grade!=null?graded(s):'<p>⏳ На проверке</p>'}</div>`
  :`<textarea id="a_${h.id}" placeholder="Ваш ответ..."></textarea>${btn('Отправить +15 XP',`submitHw('${h.id}')`)}`));
}).join('')||card('Заданий пока нет');
function submitHw(id){
  const t=val('a_'+id);if(!t)return toast('Напишите ответ');
  db.subs.push({id:uid(),hw:id,st:user.name,text:t,grade:null,cm:''});addXP(15);render();
}
function del(c,id){
  if(!confirm('Удалить?'))return;
  db[c]=db[c].filter(x=>x.id!==id);
  if(c==='homework')db.subs=db.subs.filter(s=>s.hw!==id);
  save();render();
}
V.dash=()=>{
  const st=Object.entries(db.progress).sort((a,b)=>b[1].xp-a[1].xp),n=db.subs.filter(s=>s.grade==null).length;
  return `<div class="grid">${stat(st.length,'учеников')}${stat(db.lessons.length,'уроков')}${stat(db.tests.length,'тестов')}${stat(n,'на проверке')}</div>`
  +card('<h3>🏆 Рейтинг</h3>'+(st.map(([name,p],i)=>`<p>${i+1}. <b>${esc(name)}</b> — ${p.xp} XP, уроков ${p.done?.length||0}, слов ${p.known?.length||0}</p>`).join('')||'<p>Пока нет учеников</p>'));
};
V.tlessons=()=>card(`<h3>➕ Новый урок</h3><input id="lt" placeholder="Название"><select id="ll"><option>A1<option>A2<option>B1<option>B2<option>C1</select><textarea id="lc" placeholder="Содержание"></textarea>${btn('Добавить','addLesson()')}`)
  +db.lessons.map(l=>item(esc(l.title),esc(l.level),trash('lessons',l.id))).join('');
function addLesson(){
  const title=val('lt'),content=val('lc');if(!title||!content)return toast('Заполните все поля');
  db.lessons.push({id:uid(),title,level:val('ll'),content});toast('Урок добавлен ✓');save();render();
}
V.twords=()=>card(`<h3>➕ Новое слово</h3><input id="ww" placeholder="Слово"><input id="wt" placeholder="Перевод"><input id="we" placeholder="Пример">${btn('Добавить','addWord()')}`)
  +db.words.map(w=>item(esc(w.word),esc(w.tr),trash('words',w.id))).join('');
function addWord(){
  const word=val('ww'),tr=val('wt');if(!word||!tr)return toast('Введите слово и перевод');
  db.words.push({id:uid(),word,tr,ex:val('we')});toast('Слово добавлено ✓');save();render();
}
V.ttests=()=>card(`<h3>➕ Новый тест</h3><input id="tt" placeholder="Название теста" value="${esc(S.tt)}">
  ${S.draft.map((q,i)=>`<div class="sub">${i+1}. ${esc(q.q)} — ✓ ${esc(q.o[q.a])}</div>`).join('')}
  <input id="qq" placeholder="Вопрос ${S.draft.length+1}">${[0,1,2,3].map(i=>`<input id="o${i}" placeholder="Вариант ${i+1}">`).join('')}
  <select id="qa">${[0,1,2,3].map(i=>`<option value="${i}">Правильный: ${i+1}`).join('')}</select>
  ${btn('+ Добавить вопрос','addQ()','alt')}${btn('Сохранить тест','saveTest()')}`)
  +db.tests.map(t=>item(esc(t.title),t.qs.length+' вопросов',trash('tests',t.id))).join('');
function addQ(){
  const q=val('qq'),o=[0,1,2,3].map(i=>val('o'+i));
  if(!q||o.some(x=>!x))return toast('Заполните вопрос и 4 варианта');
  S.tt=val('tt');S.draft.push({q,o,a:+val('qa')});render();
}
function saveTest(){
  const title=val('tt');if(!title||!S.draft.length)return toast('Нужны название и вопрос');
  db.tests.push({id:uid(),title,qs:S.draft});S.draft=[];S.tt='';toast('Тест сохранён ✓');save();render();
}
V.thw=()=>card(`<h3>➕ Новое задание</h3><input id="ht" placeholder="Название"><textarea id="hd" placeholder="Описание"></textarea><input id="hdue" type="date">${btn('Добавить','addHw()')}`)
  +db.homework.map(h=>{
    const ss=db.subs.filter(s=>s.hw===h.id);
    return card(`<div class="item"><div><h3>📌 ${esc(h.title)}</h3><p class="muted">ответов: ${ss.length}</p></div>${trash('homework',h.id)}</div>`
    +ss.map(s=>`<div class="sub"><b>🎓 ${esc(s.st)}</b><p>${nl(s.text)}</p>${s.grade!=null?graded(s):`<input id="c_${s.id}" placeholder="Комментарий"><select id="g_${s.id}"><option>5<option>4<option>3<option>2</select>${btn('Оценить',`grade('${s.id}')`)}`}</div>`).join(''));
  }).join('');
function addHw(){
  const title=val('ht'),desc=val('hd');if(!title||!desc)return toast('Заполните название и описание');
  db.homework.push({id:uid(),title,desc,due:val('hdue')});toast('Задание добавлено ✓');save();render();
}
function grade(id){
  const s=db.subs.find(x=>x.id===id);
  s.grade=val('g_'+id);s.cm=val('c_'+id);toast('Оценка выставлена ✓');save();render();
}
render();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');

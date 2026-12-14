// Уровни, админ-панель, большой словарь и ИИ-репетитор
const APPCHECK_KEY = ''; // ключ reCAPTCHA Enterprise из Firebase App Check
const LEVELS = ['Beginner','Elementary','Pre-Intermediate','Intermediate','Upper-Intermediate','Advanced C1','IELTS'];
let packs = [], chat = [], busy = false;
let level = localStorage.getItem('ys_level') || LEVELS[0];

const allWords = () => [
  ...db.words.map(w => ({level: LEVELS[0], ...w})),
  ...packs.flatMap(p => p.words.map((w, i) => ({...w, id: p.id + ':' + i, level: p.level})))
];
const levelWords = () => allWords().filter(w => w.level === level);
const options = () => LEVELS.map(l => `<option ${l===level?'selected':''}>${l}</option>`).join('');
const picker = () => `<select onchange="setLevel(this.value)">${options()}</select>`;
function setLevel(v){ level = v; localStorage.setItem('ys_level', v); S.wi = 0; S.flip = false; chat = []; render(); }

// Слова хранятся пачками, чтобы не тратить тысячи чтений базы
if (window.firebase && firebase.apps.length) firebase.auth().onAuthStateChanged(u => {
  if (u) firebase.firestore().collection('packs').onSnapshot(s => {
    packs = s.docs.map(d => ({id: d.id, ...d.data()}));
    if (user && ['admin','words'].includes(S.tab) && !busy && !$('#imp')?.value) render();
  }, e => toast('Ошибка базы: ' + e.code));
});

async function addPack(lvl, words){
  const seen = new Set(allWords().map(w => w.word.toLowerCase()));
  const fresh = words.filter(w => {
    const k = String(w.word || '').trim().toLowerCase();
    if (!k || !w.tr || seen.has(k)) return false;
    seen.add(k); return true;
  });
  for (let i = 0; i < fresh.length; i += 500)
    await firebase.firestore().collection('packs').add({level: lvl, words: fresh.slice(i, i + 500)});
  return fresh.length;
}

/* ИИ */
let modelPromise;
function getModel(){
  return modelPromise ||= (async () => {
    const base = 'https://www.gstatic.com/firebasejs/13.5.0/firebase-';
    const [A, C, AI] = await Promise.all(['app','app-check','ai'].map(n => import(base + n + '.js')));
    const app = A.initializeApp(firebaseConfig, 'ai');
    C.initializeAppCheck(app, {provider: new C.ReCaptchaEnterpriseProvider(APPCHECK_KEY), isTokenAutoRefreshEnabled: true});
    return AI.getGenerativeModel(AI.getAI(app, {backend: new AI.GoogleAIBackend()}), {model: 'gemini-3.8-flash'});
  })();
}
async function ask(prompt){
  if (!APPCHECK_KEY) throw new Error('не вставлен ключ App Check');
  return (await (await getModel()).generateContent(prompt)).response.text();
}

async function sendAI(){
  const q = val('aiq'); if (!q || busy) return;
  chat.push(['Вы', q]); busy = true; render();
  try {
    const history = chat.slice(-10).map(m => m[0] + ': ' + m[1]).join('\n');
    chat.push(['ИИ', await ask(`Ты репетитор английского. Уровень ученика: ${level}. Объясняй по-русски, примеры на английском, коротко. Помогай готовиться: разговор, грамматика, проверка текста, мини-тесты по одному вопросу. Для IELTS давай примерный балл и советы. Домашнее задание за ученика не выполняй, а подсказывай.\n\n${history}`)]);
  } catch (e) { chat.push(['Ошибка', e.message]); }
  busy = false; if (S.tab === 'ai') render();
}
V.ai = () => `<div class="card"><h3>🤖 ИИ-репетитор</h3>${picker()}</div>
  ${chat.map(m => card(`<b>${m[0]}</b><p>${nl(m[1])}</p>`)).join('')}
  ${busy ? card('⏳ Думаю…') : `<textarea id="aiq" placeholder="Например: проверь моё эссе"></textarea>${btn('Отправить', 'sendAI()')}`}`;

/* Слова по уровням */
V.words = () => {
  const list = levelWords();
  if (!list.length) return picker() + card('На этом уровне пока нет слов');
  S.wi %= list.length; const w = list[S.wi];
  return picker() + `<p class="muted">${S.wi+1} из ${list.length}${prog().known.includes(w.id)?' · ✅ выучено':''}</p>
  <div class="card flash" onclick="S.flip=!S.flip;render()">${S.flip ? `<h2>${esc(w.tr)}</h2><p>${esc(w.ex)}</p>` : `<h2>${esc(w.word)}</h2>`}</div>
  ${btn('🔊 Произношение', `say('${w.id}')`, 'alt')}<div class="row">${btn('🔁 Повторить','nextWord(false)','alt')}${btn('✓ Знаю','nextWord(true)')}</div>`;
};
nextWord = k => {
  const list = levelWords(), p = prog(), w = list[S.wi];
  S.wi = (S.wi + 1) % list.length; S.flip = false;
  if (k && !p.known.includes(w.id)) { p.known.push(w.id); addXP(5); }
  render();
};
say = id => {
  const w = allWords().find(x => x.id === id);
  if (!w || !window.speechSynthesis) return toast('Озвучка не поддерживается');
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(w.word); u.lang = 'en-US'; speechSynthesis.speak(u);
};

/* Админ-панель (учитель) */
V.admin = () => {
  const all = allWords();
  return card(`<h3>⚙️ Слова: ${all.length} из 4000</h3>${LEVELS.map(l => `<p>${l}: ${all.filter(w => w.level === l).length}</p>`).join('')}${picker()}
    ${btn(busy ? '⏳ Подождите…' : '🤖 Добавить около 100 слов ИИ', 'genWords()')}`)
  + card(`<h3>📥 Загрузить список</h3><p class="muted">Каждая строка: слово;перевод;пример</p><textarea id="imp"></textarea>${btn('Загрузить', 'importWords()')}`)
  + card('<h3>👥 Ученики</h3>' + Object.keys(db.progress).map((n, i) => `<div class="row"><p>${esc(n)}</p>${btn('🗑', `removeStudent(${i})`, 'sm danger')}</div>`).join(''));
};
async function genWords(){
  if (busy) return; busy = true; const lvl = level; render();
  try {
    const used = allWords().filter(w => w.level === lvl).map(w => w.word).join(', ');
    const text = await ask(`Give 100 useful English words for level ${lvl}. Exclude: ${used}. Reply with a JSON array only: [{"word":"","tr":"Russian translation","ex":"short English example"}]`);
    const n = await addPack(lvl, JSON.parse(text.slice(text.indexOf('['), text.lastIndexOf(']') + 1)));
    toast('Добавлено слов: ' + n + '. Проверьте переводы');
  } catch (e) { toast('Ошибка ИИ: ' + e.message); }
  busy = false; render();
}
async function importWords(){
  const words = val('imp').split('\n').map(line => {
    const [word, tr, ex = ''] = line.split(/;|\t/).map(x => x.trim());
    return {word, tr, ex};
  });
  try { const n = await addPack(level, words); toast('Загружено слов: ' + n); $('#imp').value = ''; render(); }
  catch (e) { toast('Ошибка загрузки: ' + e.message); }
}
function removeStudent(i){
  const n = Object.keys(db.progress)[i];
  if (!confirm('Удалить ученика ' + n + '?')) return;
  delete db.progress[n]; db.subs = db.subs.filter(s => s.st !== n); save(); render();
}

TABS.student.push(['ai','🤖','ИИ']);
TABS.teacher.push(['admin','⚙️','Админ']);
if (user) render();

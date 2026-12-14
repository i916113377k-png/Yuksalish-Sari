// Общая база Firebase для Yuksalish Sari
const firebaseConfig = {
  apiKey: "AIzaSyC8jKAbStb0F6DjV6Qs7zhMpU-LSCWOn7c",
  authDomain: "edu-center-e5ac9.firebaseapp.com",
  projectId: "edu-center-e5ac9",
  storageBucket: "edu-center-e5ac9.firebasestorage.app",
  messagingSenderId: "906730593703",
  appId: "1:906730593703:web:9b49d1adc98a994cd4aa82"
};

(() => {
  if (!window.firebase || !firebaseConfig.apiKey) { toast('Firebase не настроен'); return; }
  firebase.initializeApp(firebaseConfig);
  const fs = firebase.firestore();
  fs.enablePersistence().catch(() => {});

  const COLS = ['lessons','words','tests','homework','subs','progress'];
  const remote = {}, loaded = new Set();
  const stable = v => JSON.stringify(v, (k, x) =>
    x && typeof x === 'object' && !Array.isArray(x)
      ? Object.fromEntries(Object.keys(x).sort().map(n => [n, x[n]])) : x);
  const entries = (data, c) => c === 'progress'
    ? Object.entries(data.progress).map(([n, p]) => [encodeURIComponent(n), p])
    : data[c].map(x => [x.id, x]);

  // Пишем в облако только то, что изменилось
  save = () => {
    localStorage.setItem(KEY, JSON.stringify(db));
    if (loaded.size < COLS.length) return toast('Нет связи с базой, изменение не отправлено');
    const batch = fs.batch();
    let n = 0;
    COLS.forEach(c => {
      const now = new Map(entries(db, c));
      now.forEach((val, id) => {
        if (remote[c].get(id) !== stable(val)) { batch.set(fs.collection(c).doc(id), val); n++; }
      });
      remote[c].forEach((_, id) => {
        if (!now.has(id)) { batch.delete(fs.collection(c).doc(id)); n++; }
      });
    });
    if (n) batch.commit().catch(e => toast('Ошибка базы: ' + e.code));
  };

  function refresh() {
    const typing = [...document.querySelectorAll('main input, main textarea')].some(e => e.value);
    if (user && !typing) render();
  }

  function listen(c) {
    fs.collection(c).onSnapshot({ includeMetadataChanges: true }, snap => {
      if (snap.empty && snap.metadata.fromCache) return;
      const docs = snap.docs.map(d => [d.id, d.data()]);
      remote[c] = new Map(docs.map(([id, v]) => [id, stable(v)]));
      db[c] = c === 'progress'
        ? Object.fromEntries(docs.map(([id, v]) => [decodeURIComponent(id), v]))
        : docs.map(([, v]) => v);
      loaded.add(c);
      localStorage.setItem(KEY, JSON.stringify(db));
      if (snap.docChanges().length) refresh();
    }, e => toast('Ошибка базы: ' + e.code));
  }

  // Первый запуск: заливаем стартовые уроки, слова и тесты
  async function seed() {
    const mark = fs.collection('meta').doc('seed');
    if ((await mark.get({ source: 'server' })).exists) return;
    const batch = fs.batch();
    COLS.forEach(c => entries(SEED, c).forEach(([id, v]) => batch.set(fs.collection(c).doc(id), v)));
    batch.set(mark, { done: true });
    await batch.commit();
  }

  firebase.auth().signInAnonymously()
    .then(() => seed().catch(() => {}))
    .then(() => COLS.forEach(listen))
    .catch(e => toast('Не удалось войти: ' + e.code));
})();

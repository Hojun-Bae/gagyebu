// 우리집 가계부: Firebase 로그인과 저장소 연결
(() => {
  const cfg = window.GAGYEBU_CONFIG;
  let auth, user = null;
  const screen = (main, title, text, label, onClick) => {
    main.innerHTML = '<div class="login"><h2></h2><p></p></div>';
    const box = main.firstChild;
    box.querySelector('h2').textContent = title;
    box.querySelector('p').textContent = text;
    if (label) {
      const b = document.createElement('button');
      b.className = 'btn'; b.textContent = label;
      b.onclick = () => onClick(box.querySelector('p'));
      box.appendChild(b);
    }
  };
  // 서버 확인 여부가 바뀔 때도 알림을 받도록 감싼 저장소
  const meta = { includeMetadataChanges: true };
  const query = q => ({
    orderBy: (...a) => query(q.orderBy(...a)),
    limit: n => query(q.limit(n)),
    onSnapshot: (ok, bad) => q.onSnapshot(meta, ok, bad),
  });
  const wrap = fs => ({
    doc: p => { const r = fs.doc(p); return { set: d => r.set(d), onSnapshot: (ok, bad) => r.onSnapshot(meta, ok, bad) }; },
    // 서버의 최신 내용을 읽고 합친 뒤 저장까지 한 번에 처리
    tx: (p, merge) => { const r = fs.doc(p); return fs.runTransaction(async t => { const s = await t.get(r); const out = merge(s.exists ? s.data() : null); t.set(r, out); return out; }); },
    collection: p => { const r = fs.collection(p); return Object.assign(query(r), { add: d => r.add(d) }); },
  });
  const signOut = () => auth.signOut().then(() => location.reload());
  const loginError = e => ({
    'auth/popup-blocked': '로그인 창이 차단됐어요. 브라우저에서 팝업을 허용한 뒤 다시 눌러 주세요.',
    'auth/popup-closed-by-user': '로그인 창이 닫혔어요. 다시 눌러 주세요.',
    'auth/unauthorized-domain': '이 주소가 Firebase의 승인된 도메인에 없어요. Authentication 설정에서 추가해 주세요.',
    'auth/operation-not-allowed': 'Firebase에서 Google 로그인이 켜져 있지 않아요.',
  })[e.code] || '로그인하지 못했어요. 카카오톡 같은 앱 안에서 열었다면 Safari나 Chrome에서 열어 주세요. (' + (e.code || '오류') + ')';

  window.GAGYEBU_BACKEND = {
    email: () => (user && user.email) || '',
    uid: () => (user && user.uid) || '',
    name: () => (user && user.displayName) || '',
    signOut,
    connect: (main, setSync) => new Promise(resolve => {
      if (!cfg || !window.firebase) {
        if (window.GAGYEBU_SHOWN && window.GAGYEBU_SHOWN()) return;
        setSync('연결 전', true);
        screen(main, '아직 준비 중이에요', cfg ? 'Firebase를 불러오지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.' : 'Firebase 설정값이 아직 들어 있지 않아요.');
        return;
      }
      firebase.initializeApp(cfg);
      auth = firebase.auth();
      auth.languageCode = 'ko';
      let opened = false;
      auth.onAuthStateChanged(u => {
        if (u) { user = u; if (!opened) { opened = true; setSync('불러오는 중'); resolve(wrap(firebase.firestore())); } return; }
        if (opened) { location.reload(); return; }
        if (window.GAGYEBU_CLEAR) window.GAGYEBU_CLEAR();
        setSync('로그인 필요');
        screen(main, '우리집 가계부', '등록된 Google 계정으로 로그인하면 열려요.', 'Google로 로그인', msg => {
          const g = new firebase.auth.GoogleAuthProvider();
          g.setCustomParameters({ prompt: 'select_account' });
          auth.signInWithPopup(g).catch(e => { msg.textContent = loginError(e); });
        });
      });
    }),
    explain: (main, e) => {
      if (e && e.code === 'permission-denied') screen(main, '이 계정으로는 열 수 없어요', user.email + ' 계정은 가계부에 등록되어 있지 않아요.', '다른 계정으로 로그인', signOut);
      else screen(main, '데이터를 불러오지 못했어요', '잠시 뒤 다시 시도해 주세요. (' + ((e && e.code) || '오류') + ')', '새로고침', () => location.reload());
    },
  };
})();

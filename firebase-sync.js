// Firebase authentication (Google) + Firestore sync of the shared list.
// Runs only when firebase-config.js is filled in and the app is served over http(s).
import { firebaseConfig, HOUSEHOLD, ALLOWED_EMAILS } from './firebase-config.js';

const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
const enabled = !!firebaseConfig.apiKey && /^https?:$/.test(location.protocol);
window.W2W_CLOUD = enabled;

const $ = s => document.querySelector(s);
const app = () => window.W2W;
// device only: the titles the cloud had at our last sync (see onRemote)
const LS_SYNCED = 'cinelist.syncedIds';

const AUTH_ERRORS = {
  'auth/unauthorized-domain': 'auth.err.domain',
  'auth/network-request-failed': 'auth.err.network',
  'auth/too-many-requests': 'auth.err.tooMany',
  'auth/popup-closed-by-user': '',
  'auth/cancelled-popup-request': '',
  'permission-denied': 'auth.err.denied'
};

function gate(mode, email = '') {
  $('#auth-gate').hidden = mode === 'off';
  ['loading', 'login', 'denied'].forEach(m => { $('#auth-' + m).hidden = m !== mode; });
  $('#auth-denied-email').textContent = email;
  $('#auth-error').textContent = '';
}

function showError(err) {
  const key = AUTH_ERRORS[err?.code];
  $('#auth-error').textContent = key !== undefined ? (key && app().t(key)) : (err?.message || app().t('auth.err.generic'));
}

// Stable key order so local and Firestore copies compare equal
const stable = o => JSON.stringify(o, Object.keys(o).sort());

async function initCloud() {
  const [{ initializeApp }, A, F] = await Promise.all([
    import(SDK + 'firebase-app.js'),
    import(SDK + 'firebase-auth.js'),
    import(SDK + 'firebase-firestore.js')
  ]);
  const fb = initializeApp(firebaseConfig);
  const auth = A.getAuth(fb);
  const db = F.initializeFirestore(fb, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) });
  const itemsCol = F.collection(db, 'households', HOUSEHOLD, 'items');
  const settingsRef = F.doc(db, 'households', HOUSEHOLD, 'meta', 'settings');

  let synced = new Map();
  let unsub = null;
  let unsubSettings = null;
  let timer = null;
  const rememberSynced = () => localStorage.setItem(LS_SYNCED, JSON.stringify([...synced.keys()]));

  $('#auth-google').onclick = async () => {
    const provider = new A.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      await A.signInWithPopup(auth, provider);
    } catch (err) {
      if (err.code === 'auth/popup-blocked' || err.code === 'auth/operation-not-supported-in-this-environment') {
        await A.signInWithRedirect(auth, provider);
      } else {
        showError(err);
      }
    }
  };

  const doSignOut = async () => {
    stopSync();
    app().clearLocal();
    localStorage.removeItem(LS_SYNCED);
    await A.signOut(auth);
    location.reload();
  };
  $('#auth-signout').onclick = doSignOut;
  $('#account-signout').onclick = doSignOut;

  function stopSync() {
    unsub?.();
    unsub = null;
    unsubSettings?.();
    unsubSettings = null;
    clearTimeout(timer);
    app().onLocalSave = null;
    app().onKeysChanged = null;
    app().onViewersChanged = null;
  }

  async function pushChanges() {
    const items = app().items();
    const ids = new Set();
    const ops = [];
    for (const it of items) {
      ids.add(it.imdbID);
      const json = stable(it);
      if (synced.get(it.imdbID) !== json) {
        ops.push(['set', it.imdbID, JSON.parse(json)]);
        synced.set(it.imdbID, json);
      }
    }
    for (const id of [...synced.keys()]) {
      if (!ids.has(id)) { ops.push(['del', id]); synced.delete(id); }
    }
    for (let i = 0; i < ops.length; i += 400) {
      const batch = F.writeBatch(db);
      ops.slice(i, i + 400).forEach(([op, id, data]) =>
        op === 'set' ? batch.set(F.doc(itemsCol, id), data) : batch.delete(F.doc(itemsCol, id)));
      await batch.commit();
    }
    rememberSynced();
  }

  function scheduleSync() {
    clearTimeout(timer);
    timer = setTimeout(() => pushChanges().catch(err => app().toast(app().t('cloud.syncError', { msg: err.message }), 'error')), 400);
  }

  function onRemote(snap, first) {
    const remote = snap.docs.map(d => d.data());
    const local = app().items();
    if (first) {
      // Merge on the first snapshot. A title the cloud had at our last sync and that is gone now was deleted
      // on another device, so it goes. A title this device has that the cloud never had is new here: keep it and upload it.
      let knownIds = [];
      try { knownIds = JSON.parse(localStorage.getItem(LS_SYNCED)) || []; } catch { /* unreadable: treat as nothing known */ }
      const known = new Set(knownIds);
      const remoteIds = new Set(remote.map(i => i.imdbID));
      const newHere = local.filter(i => !remoteIds.has(i.imdbID) && !known.has(i.imdbID));
      synced = new Map(remote.map(i => [i.imdbID, stable(i)]));
      app().applyRemote([...remote, ...newHere]);
      rememberSynced();
      if (newHere.length) scheduleSync();
      return;
    }
    // keep local edits/deletions that are not pushed yet
    const dirty = new Map(local.filter(i => synced.get(i.imdbID) !== stable(i)).map(i => [i.imdbID, i]));
    const deleted = new Set([...synced.keys()].filter(id => !local.some(i => i.imdbID === id)));
    synced = new Map(remote.map(i => [i.imdbID, stable(i)]));
    const merged = remote.filter(i => !deleted.has(i.imdbID)).map(i => dirty.get(i.imdbID) || i);
    dirty.forEach((v, k) => { if (!synced.has(k)) merged.push(v); });
    app().applyRemote(merged);
    rememberSynced();
    if (dirty.size || deleted.size) scheduleSync();
  }

  async function startSync() {
    const s = await F.getDoc(settingsRef);
    if (s.exists()) {
      app().setKeys(s.data());
      if (Array.isArray(s.data().viewers)) app().setViewers(s.data().viewers);
      else await F.setDoc(settingsRef, { viewers: app().viewers() }, { merge: true });
    } else {
      const k = Object.fromEntries(Object.entries(app().keys()).filter(([, v]) => v));
      await F.setDoc(settingsRef, { ...k, viewers: app().viewers() }, { merge: true });
    }
    app().onKeysChanged = () => {
      const k = Object.fromEntries(Object.entries(app().keys()).filter(([, v]) => v));
      F.setDoc(settingsRef, k, { merge: true }).catch(() => {});
    };
    app().onViewersChanged = () => {
      F.setDoc(settingsRef, { viewers: app().viewers() }, { merge: true })
        .catch(err => app().toast(app().t('cloud.syncError', { msg: err.message }), 'error'));
    };
    // viewer names edited on another device show up here without a reload
    unsubSettings = F.onSnapshot(settingsRef, snap => {
      if (Array.isArray(snap.data()?.viewers)) app().setViewers(snap.data().viewers);
    }, () => {});
    app().onLocalSave = scheduleSync;

    let first = true;
    await new Promise((resolve, reject) => {
      unsub = F.onSnapshot(itemsCol, snap => {
        onRemote(snap, first);
        if (first) { first = false; resolve(); }
      }, err => {
        if (first) reject(err);
        else app().toast(app().t('cloud.syncStopped', { msg: err.message }), 'error');
      });
    });
  }

  A.onAuthStateChanged(auth, async user => {
    if (!user) { stopSync(); gate('login'); return; }
    const allowed = ALLOWED_EMAILS.map(e => e.toLowerCase());
    if (allowed.length && !allowed.includes((user.email || '').toLowerCase())) { gate('denied', user.email); return; }
    gate('loading');
    try {
      await startSync();
      $('#account-email').textContent = user.email;
      $('#account-box').hidden = false;
      gate('off');
      app().start();
    } catch (err) {
      stopSync();
      if (err.code === 'permission-denied') gate('denied', user.email);
      else { gate('login'); showError(err); }
    }
  });
}

if (enabled) {
  gate('loading');
  try {
    await initCloud();
  } catch (err) {
    console.error(err);
    gate('off');
    app().start();
    app().toast(app().t('cloud.offline'), 'warn');
  }
}

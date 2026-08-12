/**
 * js/auth.js
 * ─────────────────────────────────────────────────────────────
 * 認証モジュール（SHA-256ハッシュ照合 + sessionStorage管理）
 *
 * 【構成】
 *   index.html 1ファイルで完結。hidden の切り替えで表示制御。
 *
 * 【認証情報】
 *   ID: 3keys
 *   PW: threekeys
 * ─────────────────────────────────────────────────────────────
 */

const AUTH_CONFIG = {
  // SHA-256("3keys")
  idHash: 'f76d5b0839d62b6c6058699d5ce1e34ab8b7f9d1e693ddbc1ce92ea50928c9ef',
  // SHA-256("threekeys")
  pwHash: '7489539aa70d18974c005a121fc61b30974869600cb34fe6cfd40fb29e483e1f'
};

/* ── SHA-256 ─────────────────────────────────── */

async function sha256(text) {
  const data = new TextEncoder().encode(text);
  const buf  = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buf))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

/* ── ログイン状態管理（sessionStorage） ────────── */

function isLoggedIn() {
  return sessionStorage.getItem('3keys_auth') === 'ok';
}
function setLoggedIn() {
  sessionStorage.setItem('3keys_auth', 'ok');
}
function clearLogin() {
  sessionStorage.removeItem('3keys_auth');
}

/* ── 初期化 ─────────────────────────────────── */

document.addEventListener('DOMContentLoaded', () => {

  // ログアウトボタン
  document.getElementById('logout-btn').addEventListener('click', () => {
    clearLogin();
    location.reload();
  });

  // 既にログイン済みならそのままメイン表示
  if (isLoggedIn()) {
    showMain();
    return;
  }

  // ログインボタン
  document.getElementById('login-btn').addEventListener('click', handleLogin);

  // Enter キー対応
  ['login-id', 'login-pw'].forEach(id => {
    document.getElementById(id).addEventListener('keydown', e => {
      if (e.key === 'Enter') handleLogin();
    });
  });
});

/* ── ログイン処理 ────────────────────────────── */

async function handleLogin() {
  const loginBtn = document.getElementById('login-btn');
  const errorEl  = document.getElementById('login-error');
  const inputId  = document.getElementById('login-id').value.trim();
  const inputPw  = document.getElementById('login-pw').value;

  loginBtn.disabled    = true;
  loginBtn.textContent = '確認中…';

  try {
    const [idHash, pwHash] = await Promise.all([
      sha256(inputId),
      sha256(inputPw)
    ]);

    if (idHash === AUTH_CONFIG.idHash && pwHash === AUTH_CONFIG.pwHash) {
      setLoggedIn();
      errorEl.hidden = true;
      showMain();
    } else {
      errorEl.hidden = false;
      document.getElementById('login-pw').value = '';
      document.getElementById('login-pw').focus();
    }
  } finally {
    loginBtn.disabled    = false;
    loginBtn.textContent = 'ログイン';
  }
}

/* ── 画面切り替え ────────────────────────────── */

function showMain() {
  document.getElementById('login-screen').hidden  = true;
  document.getElementById('main-content').hidden  = false;
  document.getElementById('logout-btn').hidden    = false;

  // app.js の初期化
  if (typeof loadDataAndInitSite === 'function') {
    loadDataAndInitSite();
  }
}


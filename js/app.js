// ============================================
// app.js  プルダウン生成・一覧表生成・Google Drive連携
//         （教科→教材→学年 の3段階選択／プレビュー・フォルダを開くの2ボタン）
// ============================================

let DATA = [];

// --- 学年の表示順（固定） ---
const GRADE_ORDER = [
  '年少', '年中', '年長',
  '小1', '小2', '小3', '小4', '小5', '小6',
  '中1', '中2', '中3'
];

function sortByGrade(arr) {
  return [...arr].sort((a, b) => {
    let ia = GRADE_ORDER.indexOf(a);
    let ib = GRADE_ORDER.indexOf(b);
    if (ia === -1) ia = 999; // GRADE_ORDERにない未知の学年は末尾へ
    if (ib === -1) ib = 999;
    return ia - ib;
  });
}

function driveFilePreviewUrl(id) {
  return `https://drive.google.com/file/d/${id}/view`;
}
function driveFolderUrl(id) {
  return `https://drive.google.com/drive/folders/${id}`;
}

function uniq(arr) { return [...new Set(arr)]; }

// --- データ読み込み・初期化（auth.js の showMain() から呼ばれる） ---
function loadDataAndInitSite() {
  fetch('data/materials.json')
    .then(res => res.json())
    .then(json => {
      DATA = json;
      initTabs();
      initDropdown();
      renderTable();
    })
    .catch(err => console.error('materials.json の読み込みに失敗:', err));
}

// --- タブ切り替え ---
function initTabs() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.target).classList.add('active');
    });
  });
}

// --- ① プルダウン（教科 → 教材 → 学年） ---
function initDropdown() {
  const subjectSel = document.getElementById('subject-select');
  const unitSel    = document.getElementById('unit-select');
  const gradeSel   = document.getElementById('grade-select');
  const previewBtn = document.getElementById('preview-btn');
  const openBtn    = document.getElementById('open-btn');

  const subjectDefaultText = '-- 「教科」を選択 --';
  const unitDefaultText    = '-- 「教材」を選択 --';
  const gradeDefaultText   = '-- 「学年」を選択 --';

  if (!subjectSel || !unitSel || !gradeSel || !previewBtn || !openBtn) {
    console.error('[initDropdown] 必要なDOM要素が見つかりません', {
      subjectSel: !!subjectSel, unitSel: !!unitSel, gradeSel: !!gradeSel,
      previewBtn: !!previewBtn, openBtn: !!openBtn
    });
    return;
  }

  const downloadable = DATA.filter(d => d.source === '3keysオリジナル');

  function disableButtons() {
    previewBtn.disabled = true;
    openBtn.disabled    = true;
    previewBtn.dataset.previewId = '';
    openBtn.dataset.folderId     = '';
  }

  // 1段目：教科を初期化
  fillOptions(subjectSel, uniq(downloadable.map(d => d.subject)), subjectDefaultText);
  subjectSel.disabled = false;
  resetSelect(unitSel, unitDefaultText);
  resetSelect(gradeSel, gradeDefaultText);
  disableButtons();

  // 教科選択 → 2段目（教材）を更新
  subjectSel.addEventListener('change', () => {
    if (!subjectSel.value) {
      resetSelect(unitSel, unitDefaultText);
      resetSelect(gradeSel, gradeDefaultText);
      disableButtons();
      return;
    }
    const units = uniq(
      downloadable.filter(d => d.subject === subjectSel.value).map(d => d.unit)
    );
    fillOptions(unitSel, units, unitDefaultText);
    unitSel.disabled = false;
    resetSelect(gradeSel, gradeDefaultText);
    disableButtons();

    // 選択肢が1つだけなら自動選択し、次段の処理を連鎖させる
    if (units.length === 1) {
      unitSel.value = units[0];
      unitSel.dispatchEvent(new Event('change'));
    }
  });

  // 教材選択 → 3段目（学年）を更新
  unitSel.addEventListener('change', () => {
    if (!unitSel.value) {
      resetSelect(gradeSel, gradeDefaultText);
      disableButtons();
      return;
    }
    const grades = sortByGrade(uniq(
      downloadable
        .filter(d => d.subject === subjectSel.value && d.unit === unitSel.value)
        .map(d => d.grade)
    ));
    fillOptions(gradeSel, grades, gradeDefaultText);
    gradeSel.disabled = false;
    disableButtons();

    // 選択肢が1つだけなら自動選択し、ボタン有効化まで連鎖させる
    if (grades.length === 1) {
      gradeSel.value = grades[0];
      gradeSel.dispatchEvent(new Event('change'));
    }
  });

  // 学年選択 → ボタン有効化
  gradeSel.addEventListener('change', () => {
    if (!gradeSel.value) { disableButtons(); return; }

    const item = downloadable.find(d =>
      d.subject === subjectSel.value &&
      d.unit    === unitSel.value    &&
      d.grade   === gradeSel.value
    );

    if (!item) { disableButtons(); return; }

    previewBtn.dataset.previewId = item.previewId || '';
    openBtn.dataset.folderId     = item.folderId  || '';
    previewBtn.disabled = !item.previewId;
    openBtn.disabled    = !item.folderId;
  });

  previewBtn.addEventListener('click', () => {
    const id = previewBtn.dataset.previewId;
    if (id) window.open(driveFilePreviewUrl(id), '_blank');
  });
  openBtn.addEventListener('click', () => {
    const id = openBtn.dataset.folderId;
    if (id) window.open(driveFolderUrl(id), '_blank');
  });
}

function fillOptions(select, list, defaultText = '選択してください') {
  select.innerHTML = `<option value="">${defaultText}</option>`;
  list.forEach(v => {
    const opt = document.createElement('option');
    opt.value = v;
    opt.textContent = v;
    select.appendChild(opt);
  });
}
function resetSelect(select, defaultText = '選択してください') {
  select.innerHTML = `<option value="">${defaultText}</option>`;
  select.disabled = true;
}

// --- ② 一覧表（学年 / 教材 / 3keysオリジナル / STAD / 教科書 / 市販教材） ---
function renderTable() {
  const area = document.getElementById('table-area');
  area.innerHTML = '';
  ['国語', '算数', '英語'].forEach(subject => {
    const rows = DATA.filter(d => d.subject === subject);
    if (rows.length === 0) return;

    const section = document.createElement('div');
    section.className = 'subject-section';

    const h3 = document.createElement('h3');
    h3.className = 'subject-heading';
    h3.textContent = subject;
    section.appendChild(h3);

    const wrapper = document.createElement('div');
    wrapper.className = 'table-wrapper';
    wrapper.innerHTML = buildTableHTML(rows);
    section.appendChild(wrapper);
    area.appendChild(section);
  });
}

function buildTableHTML(rows) {
  const grades = sortByGrade(uniq(rows.map(d => d.grade)));

  let html = `<table class="materials-table"><thead><tr>
    <th>学年</th>
    <th>教材</th>
    <th class="col-3keys">3keysオリジナル<span class="th-sub">クリックでフォルダを開く</span></th>
    <th>STAD</th>
    <th>教科書</th>
    <th>市販教材</th>
  </tr></thead><tbody>`;

  grades.forEach(grade => {
    const gradeRows = rows.filter(d => d.grade === grade);
    const units = uniq(gradeRows.map(d => d.unit));
    units.forEach((unit, i) => {
      const unitRows = gradeRows.filter(d => d.unit === unit);
      const get = src => unitRows.filter(d => d.source === src);

      html += '<tr>';
      if (i === 0) html += `<td class="grade-cell" rowspan="${units.length}">${grade}</td>`;
      html += `<td class="unit-cell">${unit}</td>`;
      html += `<td class="col-3keys-cell">${cellLinks(get('3keysオリジナル'))}</td>`;
      html += `<td>${cellText(get('STAD'))}</td>`;
      html += `<td>${cellText(get('教科書'))}</td>`;
      html += `<td>${cellText(get('市販教材'))}</td>`;
      html += '</tr>';
    });
  });
  return html + '</tbody></table>';
}

function cellText(items) {
  return items.length
    ? items.map(i => `<span class="text-normal">${i.label}</span>`).join('<br>')
    : '<span class="no-data">—</span>';
}
function cellLinks(items) {
  return items.length
    ? items.map(i =>
        i.folderId
          ? `<a href="${driveFolderUrl(i.folderId)}" class="pink-link" target="_blank" rel="noopener">${i.label}</a>`
          : `<span class="text-normal">${i.label}</span>`
      ).join(' ')
    : '<span class="no-data">—</span>';
}

// ============================================
// app.js
// プルダウン生成・一覧表生成・Google Drive連携
// （教科 → 教材 → 学年 の3段階選択）
// ============================================

let DATA = [];


// --- Google Drive URL ---

function driveFilePreviewUrl(id) {
  return `https://drive.google.com/file/d/${id}/view`;
}

function driveFolderUrl(id) {
  return `https://drive.google.com/drive/folders/${id}`;
}


// --- 重複を削除 ---

function uniq(arr) {
  return [...new Set(arr)];
}


// --- データ読み込み・初期化 ---
// auth.js の showMain() から呼ばれる

function loadDataAndInitSite() {

  fetch('data/materials.json')
    .then(res => res.json())
    .then(json => {

      DATA = json;

      initTabs();
      initDropdown();
      renderTable();

    })
    .catch(err => {
      console.error('materials.json の読み込みに失敗:', err);
    });
}


// --- タブ切り替え ---

function initTabs() {

  document.querySelectorAll('.tab-btn').forEach(btn => {

    btn.addEventListener('click', () => {

      document.querySelectorAll('.tab-btn')
        .forEach(b => b.classList.remove('active'));

      document.querySelectorAll('.tab-panel')
        .forEach(p => p.classList.remove('active'));

      btn.classList.add('active');

      document
        .getElementById(btn.dataset.target)
        .classList.add('active');

    });

  });

}


// --- ① プルダウン ---
// 教科 → 教材 → 学年

function initDropdown() {

  const subjectSel = document.getElementById('subject-select');
  const unitSel = document.getElementById('unit-select');
  const gradeSel = document.getElementById('grade-select');

  const previewBtn = document.getElementById('preview-btn');
  const openBtn = document.getElementById('open-btn');


  // 必要なDOM要素が存在しない場合

  if (
    !subjectSel ||
    !unitSel ||
    !gradeSel ||
    !previewBtn ||
    !openBtn
  ) {

    console.error(
      '[initDropdown] 必要なDOM要素が見つかりません',
      {
        subjectSel: !!subjectSel,
        unitSel: !!unitSel,
        gradeSel: !!gradeSel,
        previewBtn: !!previewBtn,
        openBtn: !!openBtn
      }
    );

    return;
  }


  // 3keysオリジナルだけを対象

  const downloadable = DATA.filter(
    d => d.source === '3keysオリジナル'
  );


  // ボタンを無効化

  function disableButtons() {

    previewBtn.disabled = true;
    openBtn.disabled = true;

    previewBtn.dataset.previewId = '';
    openBtn.dataset.folderId = '';
  }


  // 1段目：教科

  fillOptions(
    subjectSel,
    uniq(downloadable.map(d => d.subject))
  );

  subjectSel.disabled = false;

  resetSelect(unitSel);
  resetSelect(gradeSel);

  disableButtons();


  // 教科選択 → 教材を更新

  subjectSel.addEventListener('change', () => {

    if (!subjectSel.value) {

      resetSelect(unitSel);
      resetSelect(gradeSel);
      disableButtons();

      return;
    }


    const units = uniq(
      downloadable
        .filter(d => d.subject === subjectSel.value)
        .map(d => d.unit)
    );


    fillOptions(unitSel, units);

    unitSel.disabled = false;

    resetSelect(gradeSel);

    disableButtons();

  });


  // 教材選択 → 学年を更新

  unitSel.addEventListener('change', () => {

    if (!unitSel.value) {

      resetSelect(gradeSel);
      disableButtons();

      return;
    }


    const grades = uniq(
      downloadable
        .filter(
          d =>
            d.subject === subjectSel.value &&
            d.unit === unitSel.value
        )
        .map(d => d.grade)
    );


    fillOptions(gradeSel, grades);

    gradeSel.disabled = false;

    disableButtons();

  });


  // 学年選択 → ボタン有効化

  gradeSel.addEventListener('change', () => {

    if (!gradeSel.value) {

      disableButtons();

      return;
    }


    const item = downloadable.find(
      d =>
        d.subject === subjectSel.value &&
        d.unit === unitSel.value &&
        d.grade === gradeSel.value
    );


    if (!item) {

      disableButtons();

      return;
    }


    previewBtn.dataset.previewId =
      item.previewId || '';

    openBtn.dataset.folderId =
      item.folderId || '';


    previewBtn.disabled =
      !item.previewId;

    openBtn.disabled =
      !item.folderId;

  });


  // プレビュー

  previewBtn.addEventListener('click', () => {

    const id = previewBtn.dataset.previewId;

    if (id) {
      window.open(
        driveFilePreviewUrl(id),
        '_blank'
      );
    }

  });


  // フォルダを開く

  openBtn.addEventListener('click', () => {

    const id = openBtn.dataset.folderId;

    if (id) {
      window.open(
        driveFolderUrl(id),
        '_blank'
      );
    }

  });

}


// --- プルダウン選択肢を作る ---

function fillOptions(select, list) {

  select.innerHTML =
    '<option value="">選択してください</option>';

  list.forEach(v => {

    const opt =
      document.createElement('option');

    opt.value = v;
    opt.textContent = v;

    select.appendChild(opt);

  });

}


// --- プルダウンをリセット ---

function resetSelect(select) {

  select.innerHTML =
    '<option value="">選択してください</option>';

  select.disabled = true;

}


// --- ② 一覧表 ---
// 学年 / 単元 / 3keysオリジナル / STAD / 教科書 / 市販教材

function renderTable() {

  const area =
    document.getElementById('table-area');

  area.innerHTML = '';


  ['国語', '算数', '英語'].forEach(subject => {

    const rows =
      DATA.filter(
        d => d.subject === subject
      );


    if (rows.length === 0) {
      return;
    }


    const section =
      document.createElement('div');

    section.className =
      'subject-section';


    const h3 =
      document.createElement('h3');

    h3.className =
      'subject-heading';

    h3.textContent =
      subject;


    section.appendChild(h3);


    const wrapper =
      document.createElement('div');

    wrapper.className =
      'table-wrapper';

    wrapper.innerHTML =
      buildTableHTML(rows);


    section.appendChild(wrapper);

    area.appendChild(section);

  });

}


// --- 一覧表HTMLを作る ---

function buildTableHTML(rows) {

  const grades =
    uniq(rows.map(d => d.grade));


  let html = `
    <table class="materials-table">
      <thead>
        <tr>
          <th>学年</th>
          <th>単元</th>
          <th class="col-3keys">
            3keysオリジナル
            <span class="th-sub">
              クリックでフォルダを開く
            </span>
          </th>
          <th>STAD</th>
          <th>教科書</th>
          <th>市販教材</th>
        </tr>
      </thead>
      <tbody>
  `;


  grades.forEach(grade => {

    const gradeRows =
      rows.filter(
        d => d.grade === grade
      );


    const units =
      uniq(
        gradeRows.map(d => d.unit)
      );


    units.forEach((unit, i) => {

      const unitRows =
        gradeRows.filter(
          d => d.unit === unit
        );


      const get = src =>
        unitRows.filter(
          d => d.source === src
        );


      html += '<tr>';


      if (i === 0) {

        html += `
          <td
            class="grade-cell"
            rowspan="${units.length}"
          >
            ${grade}
          </td>
        `;

      }


      html += `
        <td class="unit-cell">
          ${unit}
        </td>
      `;


      html += `
        <td class="col-3keys-cell">
          ${cellLinks(
            get('3keysオリジナル')
          )}
        </td>
      `;


      html += `
        <td>
          ${cellText(
            get('STAD')
          )}
        </td>
      `;


      html += `
        <td>
          ${cellText(
            get('教科書')
          )}
        </td>
      `;


      html += `
        <td>
          ${cellText(
            get('市販教材')
          )}
        </td>
      `;


      html += '</tr>';

    });

  });


  html += `
      </tbody>
    </table>
  `;


  return html;
}


// --- 通常テキスト表示 ---

function cellText(items) {

  return items.length

    ? items
        .map(
          i =>
            `<span class="text-normal">
              ${i.label}
            </span>`
        )
        .join('<br>')

    : '<span class="no-data">—</span>';
}


// --- 3keysオリジナルのリンク表示 ---

function cellLinks(items) {

  return items.length

    ? items
        .map(i =>

          i.folderId

            ? `
              <a
                href="${driveFolderUrl(i.folderId)}"
                class="pink-link"
                target="_blank"
                rel="noopener"
              >
                ${i.label}
              </a>
            `

            : `
              <span class="text-normal">
                ${i.label}
              </span>
            `

        )
        .join(' ')

    : '<span class="no-data">—</span>';
}

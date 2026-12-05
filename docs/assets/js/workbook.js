/* 워크북 쓰기 화면. 쪽 그림 위에 입력칸을 얹고, 메모·그리기·체크 표시를 더해 PDF로 저장한다. */
(function () {
  'use strict';

  const data = window.REPORT_DATA;
  const root = document.getElementById('wb');
  if (!data || !root) {
    return;
  }

  const reportKeyMatch = String(data.sourcePdf?.href || '').match(/\/([^/]+)\/source\.pdf$/i);
  const reportKey = reportKeyMatch ? reportKeyMatch[1] : '';
  const kindLabel = String(data.brand?.subtitle || '').replace('편 워크북', ' 워크북') || '워크북';
  const FONT = '"Pretendard Variable", Pretendard, "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
  const REMOVED_KEYS = new Set(['student_class', 'student_name']);
  const onNextFrame = (callback) => window.requestAnimationFrame(callback);

  const esc = (value = '') =>
    String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
  const slugify = (value = '') =>
    String(value)
      .toLowerCase()
      .replace(/[^a-z0-9가-힣]+/g, '-')
      .replace(/^-+|-+$/g, '');

  /* 쪽별 입력칸 손질 자료 (옛 viewer.js에서 그대로 옮김) */
  const worksheetRowFields = (rows = [], x = 0, w = 0.6, h = 0.04, kind = 'textarea') =>
    rows.map((y) => ({ kind, x, y, w, h }));
  const worksheetPairFields = (rows = [], left = {}, right = {}) =>
    rows.flatMap((row) => [
      { kind: left.kind || 'text', x: left.x, y: row.y, w: left.w, h: row.h || left.h },
      { kind: right.kind || 'textarea', x: right.x, y: row.y, w: right.w, h: row.h || right.h },
    ]);
  const WORKSHEET_PAGE_OVERRIDES = {
    'secondary-workbook': {
      7: {
        append: [
          { kind: 'textarea', x: 0.2915, y: 0.235, w: 0.555, h: 0.045 },
          { kind: 'textarea', x: 0.2915, y: 0.283, w: 0.555, h: 0.045 },
          { kind: 'textarea', x: 0.2915, y: 0.331, w: 0.555, h: 0.045 },
          { kind: 'textarea', x: 0.2915, y: 0.379, w: 0.555, h: 0.045 },
          { kind: 'textarea', x: 0.152, y: 0.791, w: 0.694, h: 0.061 },
          { kind: 'textarea', x: 0.152, y: 0.888, w: 0.694, h: 0.061 },
        ],
      },
      8: {
        replace: [0.249, 0.291, 0.333, 0.375, 0.417].map((y) => ({ kind: 'choice', x: 0.565, y, w: 0.26, h: 0.028, options: ['1', '2', '3'] })),
      },
      10: {
        replace: [
          { kind: 'text', x: 0.162, y: 0.205, w: 0.69, h: 0.042 },
          { kind: 'textarea', x: 0.162, y: 0.319, w: 0.69, h: 0.055 },
          { kind: 'textarea', x: 0.163, y: 0.486, w: 0.28, h: 0.165 },
          { kind: 'textarea', x: 0.162, y: 0.848, w: 0.69, h: 0.052 },
        ],
      },
      17: {
        replace: [0.241, 0.281, 0.321, 0.361, 0.401, 0.61, 0.65, 0.69, 0.73, 0.77].map((y) => ({ kind: 'choice', x: 0.457, y, w: 0.38, h: 0.027, options: ['1', '2', '3', '4', '5'] })),
      },
      22: {
        replace: [
          { kind: 'text', x: 0.309, y: 0.246, w: 0.23, h: 0.022 },
          { kind: 'text', x: 0.309, y: 0.283, w: 0.23, h: 0.022 },
          { kind: 'text', x: 0.309, y: 0.32, w: 0.23, h: 0.022 },
          { kind: 'textarea', x: 0.152, y: 0.419, w: 0.695, h: 0.145 },
        ],
      },
      24: {
        replace: worksheetRowFields([0.274, 0.319, 0.364, 0.409, 0.454, 0.499, 0.544, 0.589], 0.328, 0.515, 0.03, 'text').concat([
          { kind: 'textarea', x: 0.266, y: 0.71, w: 0.58, h: 0.066 },
          { kind: 'textarea', x: 0.266, y: 0.841, w: 0.58, h: 0.066 },
        ]),
      },
      35: {
        replace: [
          { kind: 'textarea', x: 0.252, y: 0.161, w: 0.595, h: 0.12 },
          { kind: 'textarea', x: 0.286, y: 0.472, w: 0.56, h: 0.09 },
          { kind: 'textarea', x: 0.286, y: 0.583, w: 0.56, h: 0.09 },
          { kind: 'textarea', x: 0.286, y: 0.694, w: 0.56, h: 0.09 },
        ],
      },
      42: {
        replace: [
          { kind: 'text', x: 0.267, y: 0.198, w: 0.58, h: 0.033 },
          { kind: 'text', x: 0.267, y: 0.253, w: 0.58, h: 0.033 },
          { kind: 'text', x: 0.267, y: 0.356, w: 0.58, h: 0.027 },
          { kind: 'text', x: 0.267, y: 0.408, w: 0.58, h: 0.027 },
          { kind: 'text', x: 0.267, y: 0.459, w: 0.58, h: 0.027 },
          { kind: 'textarea', x: 0.267, y: 0.577, w: 0.58, h: 0.094 },
          { kind: 'choice', x: 0.271, y: 0.763, w: 0.024, h: 0.024, options: ['O'] },
          { kind: 'choice', x: 0.271, y: 0.802, w: 0.024, h: 0.024, options: ['O'] },
          { kind: 'textarea', x: 0.267, y: 0.827, w: 0.58, h: 0.05 },
          { kind: 'textarea', x: 0.267, y: 0.902, w: 0.58, h: 0.05 },
        ],
      },
      44: {
        replace: [
          { kind: 'text', x: 0.15, y: 0.316, w: 0.695, h: 0.034 },
          { kind: 'text', x: 0.152, y: 0.475, w: 0.695, h: 0.042 },
          { kind: 'textarea', x: 0.152, y: 0.564, w: 0.695, h: 0.151 },
          { kind: 'textarea', x: 0.152, y: 0.831, w: 0.695, h: 0.067 },
        ],
      },
      45: {
        replace: [
          { kind: 'text', x: 0.266, y: 0.191, w: 0.58, h: 0.033 },
          { kind: 'text', x: 0.266, y: 0.295, w: 0.58, h: 0.033 },
          { kind: 'text', x: 0.266, y: 0.399, w: 0.58, h: 0.033 },
          { kind: 'text', x: 0.266, y: 0.504, w: 0.58, h: 0.033 },
          { kind: 'textarea', x: 0.152, y: 0.648, w: 0.695, h: 0.276 },
        ],
      },
      77: {
        replace: [
          { kind: 'text', x: 0.595, y: 0.171, w: 0.25, h: 0.033 },
          ...worksheetPairFields(
            [
              { y: 0.315, h: 0.053 },
              { y: 0.379, h: 0.053 },
              { y: 0.443, h: 0.053 },
            ],
            { x: 0.167, w: 0.147, kind: 'text' },
            { x: 0.324, w: 0.522, kind: 'textarea' }
          ),
          ...worksheetPairFields(
            [
              { y: 0.575, h: 0.053 },
              { y: 0.639, h: 0.053 },
              { y: 0.703, h: 0.053 },
              { y: 0.767, h: 0.053 },
            ],
            { x: 0.167, w: 0.147, kind: 'text' },
            { x: 0.324, w: 0.522, kind: 'textarea' }
          ),
          { kind: 'text', x: 0.321, y: 0.854, w: 0.524, h: 0.041 },
        ],
      },
      82: {
        replace: worksheetPairFields(
          [
            { y: 0.247, h: 0.123 },
            { y: 0.383, h: 0.123 },
            { y: 0.565, h: 0.123 },
            { y: 0.746, h: 0.123 },
          ],
          { x: 0.152, w: 0.102, kind: 'text' },
          { x: 0.271, w: 0.575, kind: 'textarea' }
        ),
      },
      108: {
        replace: [
          { kind: 'text', x: 0.267, y: 0.265, w: 0.577, h: 0.03 },
          { kind: 'text', x: 0.267, y: 0.306, w: 0.577, h: 0.03 },
          { kind: 'textarea', x: 0.271, y: 0.401, w: 0.574, h: 0.048 },
          { kind: 'text', x: 0.152, y: 0.532, w: 0.313, h: 0.037 },
          { kind: 'text', x: 0.466, y: 0.532, w: 0.379, h: 0.037 },
          { kind: 'textarea', x: 0.152, y: 0.693, w: 0.313, h: 0.139 },
          { kind: 'textarea', x: 0.466, y: 0.693, w: 0.379, h: 0.139 },
        ],
      },
    },
    'elementary-workbook': {
      17: {
        replace: [
          { kind: 'choice', x: 0.214, y: 0.304, w: 0.42, h: 0.034, options: ['1', '2', '3', '4', '5'] },
          ...worksheetRowFields([0.445, 0.499, 0.552, 0.606, 0.659, 0.712, 0.765, 0.818], 0.375, 0.468, 0.028, 'text'),
        ],
      },
      19: {
        replace: [
          { kind: 'textarea', x: 0.152, y: 0.214, w: 0.695, h: 0.505 },
          { kind: 'choice', x: 0.214, y: 0.852, w: 0.42, h: 0.038, options: ['1', '2', '3', '4', '5'] },
        ],
      },
      20: {
        replace: worksheetRowFields([0.168, 0.25, 0.332, 0.414, 0.496, 0.578, 0.66, 0.742, 0.824], 0.268, 0.578, 0.032, 'text'),
      },
      21: {
        replace: [
          { kind: 'choice', x: 0.214, y: 0.849, w: 0.42, h: 0.038, options: ['1', '2', '3', '4', '5'] },
        ],
      },
      24: {
        replace: worksheetRowFields([0.164, 0.248, 0.332, 0.416], 0.267, 0.578, 0.034, 'text'),
      },
      43: {
        replace: [
          { kind: 'text', x: 0.323, y: 0.315, w: 0.522, h: 0.028 },
          { kind: 'text', x: 0.323, y: 0.358, w: 0.522, h: 0.028 },
          ...worksheetRowFields([0.41, 0.455, 0.5], 0.548, 0.298, 0.026, 'text'),
          { kind: 'textarea', x: 0.151, y: 0.634, w: 0.438, h: 0.077 },
          { kind: 'choice', x: 0.591, y: 0.634, w: 0.115, h: 0.03, options: ['타당하다', '믿을 수 있다'] },
          { kind: 'textarea', x: 0.151, y: 0.71, w: 0.438, h: 0.077 },
          { kind: 'choice', x: 0.591, y: 0.71, w: 0.115, h: 0.03, options: ['타당하다', '믿을 수 있다'] },
          { kind: 'textarea', x: 0.151, y: 0.842, w: 0.347, h: 0.088 },
          { kind: 'textarea', x: 0.5, y: 0.842, w: 0.347, h: 0.088 },
        ],
      },
      44: {
        replace: [
          ...[0.304, 0.333, 0.362].map((y) => ({ kind: 'choice', x: 0.291, y, w: 0.03, h: 0.022, options: ['O'] })),
          { kind: 'textarea', x: 0.293, y: 0.44, w: 0.553, h: 0.11 },
          { kind: 'textarea', x: 0.293, y: 0.584, w: 0.553, h: 0.11 },
          ...[0.634, 0.687, 0.74].flatMap((y) =>
            [0.555, 0.617, 0.679, 0.741, 0.803].map((x) => ({ kind: 'choice', x, y, w: 0.03, h: 0.028, options: ['O'] }))
          ),
          { kind: 'textarea', x: 0.383, y: 0.824, w: 0.463, h: 0.135 },
        ],
      },
      48: {
        replace: [
          { kind: 'textarea', x: 0.152, y: 0.315, w: 0.695, h: 0.116 },
          { kind: 'textarea', x: 0.152, y: 0.514, w: 0.695, h: 0.11 },
          ...[0.739, 0.774, 0.808, 0.842, 0.876].map((y) => ({ kind: 'choice', x: 0.782, y, w: 0.04, h: 0.022, options: ['O'] })),
        ],
      },
      55: {
        replace: [
          ...[0.419, 0.454, 0.49, 0.603, 0.638, 0.674].map((y) => ({ kind: 'choice', x: 0.214, y, w: 0.03, h: 0.024, options: ['O'] })),
          { kind: 'textarea', x: 0.151, y: 0.75, w: 0.347, h: 0.11 },
          { kind: 'textarea', x: 0.5, y: 0.75, w: 0.347, h: 0.11 },
          { kind: 'textarea', x: 0.151, y: 0.901, w: 0.228, h: 0.078 },
          { kind: 'textarea', x: 0.381, y: 0.901, w: 0.227, h: 0.078 },
          { kind: 'textarea', x: 0.61, y: 0.901, w: 0.236, h: 0.078 },
        ],
      },
      62: {
        replace: worksheetPairFields(
          [
            { y: 0.236, h: 0.118 },
            { y: 0.38, h: 0.118 },
            { y: 0.523, h: 0.118 },
            { y: 0.667, h: 0.118 },
            { y: 0.811, h: 0.118 },
          ],
          { x: 0.152, w: 0.314, kind: 'textarea' },
          { x: 0.467, w: 0.379, kind: 'textarea' }
        ),
      },
    },
  };

  const keepField = (field = {}) => !REMOVED_KEYS.has(String(field.key || '').trim());

  const normalizePage = (page = {}) => {
    const pageOverride = (WORKSHEET_PAGE_OVERRIDES[reportKey] || {})[page.pageNumber] || {};
    const withDefaults = (list, prefix) =>
      list.map((field, fieldIndex) => ({
        ...field,
        id: field.id || `p${page.pageNumber}-${prefix}${fieldIndex}`,
        kind: field.kind || 'textarea',
      }));
    /* fields.js(쪽 그림에서 읽은 입력칸)가 있으면 그것만 쓴다 */
    const fixed = window.WORKBOOK_FIELDS;
    if (fixed) {
      return {
        pageNumber: page.pageNumber,
        src: page.src,
        width: page.width || 623.622,
        height: page.height || 870.236,
        fields: withDefaults(fixed[page.pageNumber] || [], 'w'),
      };
    }
    const replaceFields = withDefaults(pageOverride.replace || [], 'replace-');
    const appendFields = withDefaults(pageOverride.append || [], 'extra-');
    const baseFields = pageOverride.replace ? replaceFields : withDefaults((page.fields || []).filter(keepField), 'f');
    return {
      pageNumber: page.pageNumber,
      src: page.src,
      width: page.width || 623.622,
      height: page.height || 870.236,
      fields: baseFields.concat(pageOverride.replace ? [] : appendFields),
    };
  };

  /* 장 > 활동 > 쪽 */
  const chapters = (data.sections || [])
    .map((section) => ({
      title: section.title,
      acts: (section.items || [])
        .map((item) => ({ title: item.title, pages: (item.worksheet?.pages || []).map(normalizePage) }))
        .filter((act) => act.pages.length),
    }))
    .filter((chapter) => chapter.acts.length);
  const pages = [];
  chapters.forEach((chapter, ci) =>
    chapter.acts.forEach((act, ai) =>
      act.pages.forEach((page) => {
        page.ci = ci;
        page.ai = ai;
        page.index = pages.length;
        pages.push(page);
      })
    )
  );
  if (!pages.length) {
    return;
  }

  /* 화면 뼈대 */
  root.innerHTML = `
    <section class="page-h wb-head"><div class="wrap">
      <h1>${esc(kindLabel)}</h1>
      <p>${esc(data.brand?.title || '')}</p>
    </div></section>
    <section class="wb-pick"><div class="wrap">
      <div class="tabs wb-tabs" role="group" aria-label="장">
        ${chapters.map((chapter, ci) => `<button type="button" data-ci="${ci}" aria-pressed="false">${esc(chapter.title)}</button>`).join('')}
      </div>
      <div class="wb-sel">
        <label class="wb-lab"><span>활동</span><select class="wb-act" aria-label="활동"></select></label>
        <div class="wb-chips" role="group" aria-label="쪽"></div>
      </div>
    </div></section>
    <div class="wb-bar"><div class="wrap wb-bar-in">
      <div class="wb-nav">
        <button class="rb" type="button" data-nav="-1">이전</button>
        <span class="wb-pos" aria-live="polite"></span>
        <button class="rb" type="button" data-nav="1">다음</button>
      </div>
      <div class="wb-tools" role="group" aria-label="도구">
        <button class="rb" type="button" data-mode="note" aria-pressed="false">메모</button>
        <button class="rb" type="button" data-mode="draw" aria-pressed="false">그리기</button>
        <button class="rb" type="button" data-mode="check" aria-pressed="false">체크</button>
        <button class="rb" type="button" data-act="erase">지우기</button>
      </div>
      <div class="wb-out">
        <button class="rb" type="button" data-act="reset">입력 지우기</button>
        <button class="rb fill" type="button" data-act="pdf">PDF 받기</button>
      </div>
    </div></div>
    <div class="wrap"><p class="wb-hint" aria-live="polite" hidden></p></div>
    <div class="wb-stage"><div class="wb-pages"></div></div>
  `;

  const $ = (selector) => root.querySelector(selector);
  const tabButtons = [...root.querySelectorAll('[data-ci]')];
  const actSelect = $('.wb-act');
  const chipsBox = $('.wb-chips');
  const posLabel = $('.wb-pos');
  const hintBox = $('.wb-hint');
  const stage = $('.wb-stage');
  const pagesBox = $('.wb-pages');
  const bar = $('.wb-bar');
  const modeButtons = [...root.querySelectorAll('[data-mode]')];
  const prevButton = $('[data-nav="-1"]');
  const nextButton = $('[data-nav="1"]');
  const pdfButton = $('[data-act="pdf"]');
  let current = null;
  let mode = '';
  let customCounter = 0;

  /* 입력칸 */
  const fieldStyle = (field) =>
    `--x:${(field.x || 0) * 100}%;--y:${(field.y || 0) * 100}%;--w:${(field.w || 0) * 100}%;--h:${(field.h || 0) * 100}%;`;

  const renderField = (field, page, fieldIndex) => {
    const kind = field.kind || 'text';
    const label = field.label || `${page.pageNumber}쪽 입력 ${fieldIndex + 1}`;
    const attrs = [
      `data-field-id="${esc(field.id)}"`,
      `data-field-key="${esc(field.key || '')}"`,
      `data-field-kind="${esc(kind)}"`,
      `data-x="${esc(field.x || 0)}"`,
      `data-y="${esc(field.y || 0)}"`,
      `data-w="${esc(field.w || 0)}"`,
      `data-h="${esc(field.h || 0)}"`,
      `aria-label="${esc(label)}"`,
    ].join(' ');
    if (kind === 'choice') {
      const options = (field.options || []).map(String);
      return `
        <div class="wb-choice-shell" style="${fieldStyle(field)}">
          <input class="wb-input wb-choice-value" type="text" readonly tabindex="-1" aria-hidden="true" data-options="${esc(JSON.stringify(options))}" ${attrs} />
          <div class="wb-choice${options.length === 1 ? ' single' : ''}" role="group" aria-label="${esc(label)}">
            ${options.map((option) => `<button class="wb-choice-option${options.length === 1 ? ' single' : ''}" type="button" data-choice-value="${esc(option)}" aria-pressed="false">${esc(option)}</button>`).join('')}
          </div>
        </div>`;
    }
    const tag = kind === 'textarea' ? 'textarea' : 'input';
    return `<${tag} class="wb-input ${kind === 'textarea' ? 'is-area' : 'is-line'}" style="${fieldStyle(field)}" ${attrs}${tag === 'input' ? ' type="text"' : ''}>${tag === 'textarea' ? '</textarea>' : ''}`;
  };

  /* 글자 크기: 칸 높이에 맞추고, PDF에도 같은 비율로 쓴다 */
  const getBaseFontSize = (width, height, multiline) => {
    const byHeight = multiline ? height * 0.16 : height * 0.52;
    const byWidth = multiline ? width * 0.09 : width * 0.11;
    return Math.max(10, Math.min(multiline ? 22 : 20, Math.min(byHeight, byWidth)));
  };

  const applyTypography = (input) => {
    const multiline = input.dataset.fieldKind === 'textarea';
    const width = Math.max(24, input.clientWidth - 16);
    const height = Math.max(16, input.clientHeight - 12);
    const size = getBaseFontSize(width, height, multiline);
    input.dataset.fontScale = String(size / Math.max(height, 1));
    input.style.fontSize = `${size}px`;
    input.style.lineHeight = multiline ? '1.35' : '1.2';
  };

  const refreshTypography = (scope) => {
    scope.querySelectorAll('.wb-input').forEach((input) => {
      if (input.clientWidth && input.clientHeight) {
        applyTypography(input);
      }
    });
  };

  const syncChoice = (input) => {
    const shell = input.closest('.wb-choice-shell');
    if (!shell) {
      return;
    }
    shell.querySelectorAll('.wb-choice-option').forEach((button) => {
      const on = button.dataset.choiceValue === input.value;
      button.classList.toggle('on', on);
      button.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  };

  /* 손그림과 체크 표시 */
  const inkOps = (pageEl) => (pageEl._ink = pageEl._ink || []);

  const paintOp = (ctx, op, width, height) => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(20, 24, 31, 0.92)';
    ctx.lineWidth = Math.max(2, Math.min(width, height) * 0.0045);
    if (op.type === 'path' && op.points?.length) {
      ctx.beginPath();
      op.points.forEach((point, index) => {
        if (!index) {
          ctx.moveTo(point.x * width, point.y * height);
        } else {
          ctx.lineTo(point.x * width, point.y * height);
        }
      });
      ctx.stroke();
    }
    if (op.type === 'check') {
      const size = Math.max(14, Math.min(width, height) * 0.03);
      const x = op.x * width;
      const y = op.y * height;
      ctx.beginPath();
      ctx.moveTo(x - size * 0.4, y);
      ctx.lineTo(x - size * 0.12, y + size * 0.32);
      ctx.lineTo(x + size * 0.44, y - size * 0.4);
      ctx.stroke();
    }
    ctx.restore();
  };

  const redrawInk = (pageEl, draft = null) => {
    const layer = pageEl.querySelector('.wb-ink');
    if (!layer) {
      return;
    }
    const bounds = layer.getBoundingClientRect();
    if (!bounds.width) {
      return;
    }
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, Math.round(bounds.width * dpr));
    const h = Math.max(1, Math.round(bounds.height * dpr));
    if (layer.width !== w || layer.height !== h) {
      layer.width = w;
      layer.height = h;
    }
    const ctx = layer.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    inkOps(pageEl).forEach((op) => paintOp(ctx, op, w, h));
    if (draft) {
      paintOp(ctx, draft, w, h);
    }
  };

  /* 메모 상자 */
  const canvasPoint = (canvas, event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: clamp((event.clientX - rect.left) / Math.max(rect.width, 1)),
      y: clamp((event.clientY - rect.top) / Math.max(rect.height, 1)),
    };
  };

  const setRect = (node, rect) => {
    node.style.setProperty('--x', `${rect.x * 100}%`);
    node.style.setProperty('--y', `${rect.y * 100}%`);
    node.style.setProperty('--w', `${rect.w * 100}%`);
    node.style.setProperty('--h', `${rect.h * 100}%`);
  };

  const dragRect = (start, end) => {
    const minW = 0.18;
    const minH = 0.06;
    const x = clamp(Math.min(start.x, end.x), 0, 1 - minW);
    const y = clamp(Math.min(start.y, end.y), 0, 1 - minH);
    return {
      x,
      y,
      w: clamp(Math.max(Math.abs(end.x - start.x), minW), minW, 1 - x),
      h: clamp(Math.max(Math.abs(end.y - start.y), minH), minH, 1 - y),
    };
  };

  const addNote = (pageEl, rect) => {
    const canvas = pageEl.querySelector('.wb-canvas');
    const shell = document.createElement('div');
    shell.className = 'wb-note';
    setRect(shell, rect);
    const move = document.createElement('button');
    move.type = 'button';
    move.className = 'wb-note-move';
    move.textContent = '이동';
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'wb-note-del';
    del.textContent = '×';
    del.setAttribute('aria-label', '메모 상자 지우기');
    const input = document.createElement('textarea');
    input.className = 'wb-input is-area';
    input.dataset.fieldId = `note-${pageEl.dataset.no}-${customCounter++}`;
    input.dataset.fieldKey = '';
    input.dataset.fieldKind = 'textarea';
    input.dataset.x = String(rect.x);
    input.dataset.y = String(rect.y);
    input.dataset.w = String(rect.w);
    input.dataset.h = String(rect.h);
    input.setAttribute('aria-label', '메모');
    shell.append(move, del, input);
    canvas.append(shell);
    onNextFrame(() => {
      applyTypography(input);
      input.focus({ preventScroll: true });
    });
  };

  const startMove = (event, handle) => {
    const shell = handle.closest('.wb-note');
    const canvas = shell.closest('.wb-canvas');
    const input = shell.querySelector('.wb-input');
    event.preventDefault();
    handle.setPointerCapture(event.pointerId);
    const start = canvasPoint(canvas, event);
    const from = { x: Number(input.dataset.x), y: Number(input.dataset.y), w: Number(input.dataset.w), h: Number(input.dataset.h) };
    const onMove = (moveEvent) => {
      const point = canvasPoint(canvas, moveEvent);
      const rect = {
        x: clamp(from.x + point.x - start.x, 0, 1 - from.w),
        y: clamp(from.y + point.y - start.y, 0, 1 - from.h),
        w: from.w,
        h: from.h,
      };
      setRect(shell, rect);
      input.dataset.x = String(rect.x);
      input.dataset.y = String(rect.y);
    };
    const onEnd = () => {
      handle.removeEventListener('pointermove', onMove);
      handle.removeEventListener('pointerup', onEnd);
      handle.removeEventListener('pointercancel', onEnd);
    };
    handle.addEventListener('pointermove', onMove);
    handle.addEventListener('pointerup', onEnd);
    handle.addEventListener('pointercancel', onEnd);
  };

  /* 도구 */
  const HINTS = {
    note: '쪽 위를 끌어서 메모 상자를 만듭니다.',
    draw: '쪽 위에 손으로 그립니다.',
    check: '체크할 자리를 누릅니다.',
  };

  const showHint = () => {
    let text = HINTS[mode] || '';
    if (!text && current && !current.fields.length) {
      text = '이 쪽에는 입력칸이 없습니다. 메모와 그리기를 쓸 수 있습니다.';
    }
    hintBox.textContent = text;
    hintBox.hidden = !text;
  };

  const setMode = (next) => {
    mode = next;
    modeButtons.forEach((button) => button.setAttribute('aria-pressed', button.dataset.mode === mode ? 'true' : 'false'));
    pagesBox.querySelectorAll('.wb-canvas').forEach((canvas) => {
      canvas.dataset.mode = mode;
    });
    showHint();
  };

  const bindCanvas = (pageEl) => {
    const canvas = pageEl.querySelector('.wb-canvas');

    canvas.addEventListener('input', (event) => {
      const target = event.target;
      const key = target.dataset?.fieldKey;
      if (!key) {
        return;
      }
      canvas.querySelectorAll('.wb-input').forEach((other) => {
        if (other !== target && other.dataset.fieldKey === key) {
          other.value = target.value;
        }
      });
    });

    canvas.addEventListener('click', (event) => {
      const option = event.target.closest('.wb-choice-option');
      if (option) {
        const input = option.closest('.wb-choice-shell').querySelector('.wb-input');
        input.value = input.value === option.dataset.choiceValue ? '' : option.dataset.choiceValue;
        syncChoice(input);
        return;
      }
      const del = event.target.closest('.wb-note-del');
      if (del) {
        const shell = del.closest('.wb-note');
        const filled = shell.querySelector('.wb-input').value.trim();
        if (!filled || window.confirm('이 메모 상자를 지울까요?')) {
          shell.remove();
        }
      }
    });

    canvas.addEventListener('pointerdown', (event) => {
      const move = event.target.closest('.wb-note-move');
      if (move) {
        startMove(event, move);
        return;
      }
      if (!mode || event.button !== 0 || event.target.closest('.wb-input, .wb-note, .wb-choice-option')) {
        return;
      }
      event.preventDefault();
      const start = canvasPoint(canvas, event);
      canvas.setPointerCapture(event.pointerId);

      if (mode === 'check') {
        inkOps(pageEl).push({ type: 'check', x: start.x, y: start.y });
        redrawInk(pageEl);
        setMode('');
        return;
      }

      if (mode === 'draw') {
        const draft = { type: 'path', points: [start] };
        const onMove = (moveEvent) => {
          draft.points.push(canvasPoint(canvas, moveEvent));
          redrawInk(pageEl, draft);
        };
        const onEnd = () => {
          canvas.removeEventListener('pointermove', onMove);
          canvas.removeEventListener('pointerup', onEnd);
          canvas.removeEventListener('pointercancel', onEnd);
          if (draft.points.length > 1) {
            inkOps(pageEl).push(draft);
          }
          redrawInk(pageEl);
        };
        canvas.addEventListener('pointermove', onMove);
        canvas.addEventListener('pointerup', onEnd);
        canvas.addEventListener('pointercancel', onEnd);
        return;
      }

      const preview = document.createElement('div');
      preview.className = 'wb-preview';
      canvas.append(preview);
      setRect(preview, { x: start.x, y: start.y, w: 0, h: 0 });
      const onMove = (moveEvent) => setRect(preview, dragRect(start, canvasPoint(canvas, moveEvent)));
      const onEnd = (endEvent) => {
        canvas.removeEventListener('pointermove', onMove);
        canvas.removeEventListener('pointerup', onEnd);
        canvas.removeEventListener('pointercancel', onEnd);
        preview.remove();
        if (endEvent.type === 'pointerup') {
          addNote(pageEl, dragRect(start, canvasPoint(canvas, endEvent)));
        }
        setMode('');
      };
      canvas.addEventListener('pointermove', onMove);
      canvas.addEventListener('pointerup', onEnd);
      canvas.addEventListener('pointercancel', onEnd);
    });
  };

  /* 쪽 만들기 */
  const buildPage = (page) => {
    if (page.el) {
      return page.el;
    }
    const el = document.createElement('article');
    el.className = 'wb-page';
    el.hidden = true;
    el.dataset.no = String(page.pageNumber);
    el.dataset.width = String(page.width);
    el.dataset.height = String(page.height);
    el.dataset.src = page.src;
    el.innerHTML = `
      <div class="wb-canvas" style="--ratio:${esc(page.width)} / ${esc(page.height)}">
        <img src="${esc(page.src)}" alt="${esc(page.pageNumber)}쪽" draggable="false" />
        <canvas class="wb-ink" aria-hidden="true"></canvas>
        ${page.fields.map((field, index) => renderField(field, page, index)).join('')}
      </div>`;
    pagesBox.append(el);
    bindCanvas(el);
    page.el = el;
    return el;
  };

  /* 고르는 자리 */
  const stickyOffset = () => {
    const head = document.querySelector('header.top');
    const barStick = getComputedStyle(bar).position === 'sticky' && getComputedStyle(bar).top !== 'auto';
    return (head ? head.offsetHeight : 0) + (barStick ? bar.offsetHeight : 0) + 8;
  };

  const renderPick = (page) => {
    tabButtons.forEach((button) => button.setAttribute('aria-pressed', Number(button.dataset.ci) === page.ci ? 'true' : 'false'));
    const chapter = chapters[page.ci];
    actSelect.innerHTML = chapter.acts.map((act, ai) => `<option value="${ai}">${esc(act.title)}</option>`).join('');
    actSelect.value = String(page.ai);
    chipsBox.innerHTML = chapter.acts[page.ai].pages
      .map((item) => `<button class="chip" type="button" data-go="${item.index}" aria-pressed="${item === page ? 'true' : 'false'}">${esc(item.pageNumber)}쪽</button>`)
      .join('');
    posLabel.innerHTML = `<b>${esc(page.pageNumber)}쪽</b><i>${page.index + 1} / ${pages.length}</i>`;
    prevButton.disabled = page.index <= 0;
    nextButton.disabled = page.index >= pages.length - 1;
  };

  const show = (index, options = {}) => {
    const page = pages[clamp(index, 0, pages.length - 1)];
    const el = buildPage(page);
    pagesBox.querySelectorAll('.wb-page').forEach((other) => {
      other.hidden = other !== el;
    });
    current = page;
    setMode('');
    renderPick(page);
    try {
      history.replaceState(null, '', `#${page.pageNumber}`);
    } catch (error) {
      /* 주소를 바꿀 수 없는 환경은 건너뜀 */
    }
    onNextFrame(() => {
      refreshTypography(el);
      el.querySelectorAll('.wb-choice-value').forEach(syncChoice);
      redrawInk(el);
      if (options.scroll && stage.getBoundingClientRect().top < stickyOffset()) {
        window.scrollTo({ top: window.scrollY + stage.getBoundingClientRect().top - stickyOffset(), behavior: 'auto' });
      }
    });
  };

  tabButtons.forEach((button) =>
    button.addEventListener('click', () => show(chapters[Number(button.dataset.ci)].acts[0].pages[0].index, { scroll: true }))
  );
  actSelect.addEventListener('change', () => {
    show(chapters[current.ci].acts[Number(actSelect.value)].pages[0].index, { scroll: true });
  });
  chipsBox.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-go]');
    if (chip) {
      show(Number(chip.dataset.go), { scroll: true });
    }
  });
  root.querySelectorAll('[data-nav]').forEach((button) =>
    button.addEventListener('click', () => show(current.index + Number(button.dataset.nav), { scroll: true }))
  );
  modeButtons.forEach((button) =>
    button.addEventListener('click', () => setMode(mode === button.dataset.mode ? '' : button.dataset.mode))
  );

  /* 지우기 */
  $('[data-act="erase"]').addEventListener('click', () => {
    inkOps(current.el).length = 0;
    redrawInk(current.el);
    setMode('');
  });

  const pageHasContent = (page) =>
    !!page.el &&
    (inkOps(page.el).length > 0 || [...page.el.querySelectorAll('.wb-input')].some((input) => input.value.trim()));

  $('[data-act="reset"]').addEventListener('click', () => {
    if (pageHasContent(current) && !window.confirm('이 쪽에 쓴 내용을 모두 지울까요?')) {
      return;
    }
    const el = current.el;
    el.querySelectorAll('.wb-input').forEach((input) => {
      input.value = '';
    });
    el.querySelectorAll('.wb-choice-value').forEach(syncChoice);
    el.querySelectorAll('.wb-note').forEach((note) => note.remove());
    inkOps(el).length = 0;
    redrawInk(el);
    setMode('');
  });

  /* PDF 받기 */
  const imageCache = new Map();
  const loadImage = (src) => {
    if (!imageCache.has(src)) {
      imageCache.set(
        src,
        new Promise((resolve, reject) => {
          const image = new Image();
          image.onload = () => resolve(image);
          image.onerror = reject;
          image.src = src;
        })
      );
    }
    return imageCache.get(src);
  };

  const measureCtx = document.createElement('canvas').getContext('2d');

  const wrapText = (ctx, text, maxWidth) => {
    const lines = [];
    String(text || '')
      .split(/\r?\n/)
      .forEach((paragraph) => {
        const words = paragraph.split(/\s+/).filter(Boolean);
        if (!words.length) {
          lines.push('');
          return;
        }
        let line = words[0];
        for (let i = 1; i < words.length; i += 1) {
          const attempt = `${line} ${words[i]}`;
          if (ctx.measureText(attempt).width <= maxWidth) {
            line = attempt;
          } else {
            lines.push(line);
            line = words[i];
          }
        }
        lines.push(line);
      });
    return lines;
  };

  const fitText = (ctx, value, width, height, multiline, baseSize) => {
    let size = Math.max(10, Math.round(baseSize));
    const minSize = Math.max(10, Math.floor(baseSize * 0.74));
    const weight = multiline ? 500 : 600;
    while (size >= minSize) {
      ctx.font = `${weight} ${size}px ${FONT}`;
      const lines = multiline ? wrapText(ctx, value, width) : [String(value || '')];
      const tooWide = lines.some((line) => ctx.measureText(line).width > width);
      if (!tooWide && lines.length * size * (multiline ? 1.35 : 1.1) <= height) {
        return { size, lines };
      }
      size -= 1;
    }
    ctx.font = `${weight} ${minSize}px ${FONT}`;
    return { size: minSize, lines: multiline ? wrapText(ctx, value, width) : [String(value || '')] };
  };

  const paintField = (ctx, input, canvasWidth, canvasHeight) => {
    const value = input.value;
    if (!String(value || '').trim()) {
      return;
    }
    const x = Number(input.dataset.x) * canvasWidth;
    const y = Number(input.dataset.y) * canvasHeight;
    const width = Number(input.dataset.w) * canvasWidth;
    const height = Number(input.dataset.h) * canvasHeight;
    if (!width || !height) {
      return;
    }
    if (input.dataset.fieldKind === 'choice') {
      /* 고른 자리에 표시: 한 칸짜리는 체크, 여럿 중 하나는 동그라미 */
      let options = [];
      try {
        options = JSON.parse(input.dataset.options || '[]');
      } catch (error) {
        options = [];
      }
      const count = Math.max(1, options.length);
      const index = Math.max(0, options.indexOf(value));
      const cellW = width / count;
      const cx = x + cellW * (index + 0.5);
      const cy = y + height / 2;
      ctx.save();
      ctx.strokeStyle = '#14181f';
      ctx.lineWidth = Math.max(2, Math.min(cellW, height) * 0.09);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (count === 1) {
        const r = Math.min(width, height) * 0.5;
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.55, cy + r * 0.05);
        ctx.lineTo(cx - r * 0.15, cy + r * 0.45);
        ctx.lineTo(cx + r * 0.65, cy - r * 0.55);
        ctx.stroke();
      } else {
        ctx.beginPath();
        const radius = Math.max(6, Math.min(cellW, height) * 0.46);
        ctx.ellipse(cx, cy, radius, radius, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }
    const multiline = input.dataset.fieldKind === 'textarea';
    const inset = multiline ? 8 : 6;
    const boxWidth = Math.max(24, width - inset * 2);
    const boxHeight = Math.max(16, height - inset * 2);
    const scale = Number(input.dataset.fontScale || 0);
    const baseSize = scale ? boxHeight * scale : getBaseFontSize(boxWidth, boxHeight, multiline);
    const { size, lines } = fitText(ctx, value, boxWidth, boxHeight, multiline, baseSize);
    const lineHeight = size * (multiline ? 1.35 : 1.1);
    const startY = y + inset + (multiline ? 0 : Math.max(0, (boxHeight - lineHeight) / 2));
    ctx.save();
    ctx.font = `${multiline ? 500 : 600} ${size}px ${FONT}`;
    ctx.fillStyle = '#14181f';
    ctx.textBaseline = 'top';
    lines.forEach((line, index) => {
      if (startY + index * lineHeight <= y + height - inset) {
        ctx.fillText(line, x + inset, startY + index * lineHeight, boxWidth);
      }
    });
    ctx.restore();
  };

  const renderPageCanvas = async (page) => {
    const el = page.el;
    const image = await loadImage(page.src);
    await document.fonts?.ready;
    const pdfWidth = page.width;
    const pdfHeight = page.height;
    const scale = image.naturalWidth ? image.naturalWidth / pdfWidth : 2;
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(pdfWidth * scale));
    canvas.height = Math.max(1, Math.round(pdfHeight * scale));
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    el.querySelectorAll('.wb-input').forEach((input) => paintField(ctx, input, canvas.width, canvas.height));
    inkOps(el).forEach((op) => paintOp(ctx, op, canvas.width, canvas.height));
    return { canvas, pdfWidth, pdfHeight };
  };

  const canvasBytes = (canvas) =>
    new Promise((resolve, reject) => {
      canvas.toBlob(async (blob) => {
        if (!blob) {
          reject(new Error('쪽 그림을 만들지 못했습니다.'));
          return;
        }
        resolve(new Uint8Array(await blob.arrayBuffer()));
      }, 'image/png');
    });

  pdfButton.addEventListener('click', async () => {
    if (!window.PDFLib) {
      window.alert('PDF를 만들 수 없습니다.');
      return;
    }
    const written = pages.filter(pageHasContent);
    const targets = written.length ? written : [current];
    const label = pdfButton.textContent;
    pdfButton.disabled = true;
    pdfButton.textContent = 'PDF 만드는 중';
    try {
      const doc = await window.PDFLib.PDFDocument.create();
      doc.setTitle(`${data.brand?.title || ''} ${kindLabel}`.trim());
      doc.setProducer('AI교육 2.0');
      doc.setCreator('AI교육 2.0');
      for (const page of targets) {
        const { canvas, pdfWidth, pdfHeight } = await renderPageCanvas(page);
        const image = await doc.embedPng(await canvasBytes(canvas));
        doc.addPage([pdfWidth, pdfHeight]).drawImage(image, { x: 0, y: 0, width: pdfWidth, height: pdfHeight });
      }
      const bytes = await doc.save();
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
      link.download = `${slugify(kindLabel)}${targets.length === 1 ? `-${targets[0].pageNumber}쪽` : ''}.pdf`;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 4000);
    } catch (error) {
      console.error(error);
      window.alert('PDF를 만들지 못했습니다. 다시 눌러 주세요.');
    } finally {
      pdfButton.disabled = false;
      pdfButton.textContent = label;
    }
  });

  window.addEventListener('resize', () => {
    if (current && current.el) {
      refreshTypography(current.el);
      redrawInk(current.el);
    }
  });

  const fromHash = () => {
    const wanted = Number(String(location.hash || '').replace('#', ''));
    const found = pages.find((page) => page.pageNumber === wanted);
    return found ? found.index : -1;
  };
  window.addEventListener('hashchange', () => {
    const index = fromHash();
    if (index >= 0 && (!current || current.index !== index)) {
      show(index);
    }
  });

  const first = fromHash();
  show(first >= 0 ? first : Math.max(0, pages.findIndex((page) => page.fields.length)));
})();

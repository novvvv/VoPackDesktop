import { isWholeParagraphAllCode } from './richDocCodeRuns';

const EMPTY_DOC = {
  type: 'doc',
  blocks: [
    {
      type: 'paragraph',
      segments: [{ text: '', marks: [] }]
    }
  ]
};

function createEmptyDoc() {
  return JSON.parse(JSON.stringify(EMPTY_DOC));
}

function parseDoc(contentJson) {
  if (!contentJson) return createEmptyDoc();
  try {
    const parsed = typeof contentJson === 'string' ? JSON.parse(contentJson) : contentJson;
    if (!parsed || parsed.type !== 'doc' || !Array.isArray(parsed.blocks)) return createEmptyDoc();
    return parsed;
  } catch (_e) {
    return createEmptyDoc();
  }
}

function stringifyDoc(doc) {
  return JSON.stringify(doc || createEmptyDoc());
}

function plainTextFromDoc(doc) {
  return (doc.blocks || [])
    .map((block) => (block.segments || []).map((seg) => seg.text || '').join(''))
    .join('\n');
}

function createDocFromText(text) {
  const lines = (text || '').split('\n');
  return {
    type: 'doc',
    blocks: lines.map((line) => ({
      type: 'paragraph',
      segments: [{ text: line, marks: [] }]
    }))
  };
}

function flattenDoc(doc) {
  const parsed = parseDoc(doc);
  const items = [];
  (parsed.blocks || []).forEach((block, blockIndex) => {
    (block.segments || []).forEach((seg) => {
      items.push({ ...seg, marks: Array.isArray(seg.marks) ? seg.marks : [] });
    });
    if (blockIndex < parsed.blocks.length - 1) {
      items.push({ text: '\n', marks: [], _lineBreak: true });
    }
  });
  return items;
}

function rebuildDoc(flatItems) {
  const blocks = [];
  let current = [];

  flatItems.forEach((item) => {
    if (item._lineBreak) {
      blocks.push({
        type: 'paragraph',
        segments: current.length ? current : [{ text: '', marks: [] }]
      });
      current = [];
      return;
    }

    if (!item.text) return;
    const { _lineBreak, ...clean } = item;
    current.push(clean);
  });

  blocks.push({
    type: 'paragraph',
    segments: current.length ? current : [{ text: '', marks: [] }]
  });

  return { type: 'doc', blocks };
}

function splitByRange(item, itemStart, start, end) {
  const itemEnd = itemStart + item.text.length;
  if (end <= itemStart || start >= itemEnd) return [{ ...item, _selected: false }];

  const leftLen = Math.max(0, start - itemStart);
  const rightLen = Math.max(0, itemEnd - end);
  const selectedStart = leftLen;
  const selectedEnd = item.text.length - rightLen;
  const parts = [];

  if (leftLen > 0) {
    parts.push({ ...item, text: item.text.slice(0, leftLen), _selected: false });
  }

  if (selectedEnd > selectedStart) {
    parts.push({
      ...item,
      text: item.text.slice(selectedStart, selectedEnd),
      _selected: true
    });
  }

  if (rightLen > 0) {
    parts.push({ ...item, text: item.text.slice(selectedEnd), _selected: false });
  }

  return parts;
}

function applySelectionTransform(doc, start, end, transformSelected) {
  const parsed = parseDoc(doc);
  if (start == null || end == null || start === end) return parsed;

  const flat = flattenDoc(parsed);
  const next = [];
  let cursor = 0;

  flat.forEach((item) => {
    if (item._lineBreak) {
      next.push(item);
      cursor += 1;
      return;
    }

    const pieces = splitByRange(item, cursor, start, end);
    pieces.forEach((piece) => {
      if (piece._selected) {
        const transformed = transformSelected(piece);
        const { _selected, ...clean } = transformed;
        next.push(clean);
      } else {
        const { _selected, ...clean } = piece;
        next.push(clean);
      }
    });
    cursor += item.text.length;
  });

  return rebuildDoc(next);
}

function marksEqual(a, b) {
  const ma = [...(a || [])].sort().join(',');
  const mb = [...(b || [])].sort().join(',');
  return ma === mb;
}

/** 인접 세그먼트가 동일 마크·동일 clozeId면 텍스트만 합침 */
function coalesceAdjacentSegmentsWithSameMarks(segments) {
  if (!segments.length) return [{ text: '', marks: [] }];
  const merged = [];
  for (const raw of segments) {
    const seg = {
      text: raw.text ?? '',
      marks: [...(raw.marks || [])],
      ...(raw.clozeId ? { clozeId: raw.clozeId, answer: raw.answer } : {})
    };
    const last = merged[merged.length - 1];
    if (
      last &&
      marksEqual(last.marks, seg.marks) &&
      (last.clozeId || null) === (seg.clozeId || null)
    ) {
      last.text += seg.text;
      if ((last.marks || []).includes('cloze')) {
        last.answer = last.text;
      }
    } else {
      merged.push(seg);
    }
  }
  return merged.length ? merged : [{ text: '', marks: [] }];
}

function mergeCodeParagraphRun(run) {
  const mergedSegs = [];
  run.forEach((block, bi) => {
    if (bi > 0) {
      mergedSegs.push({ text: '\n', marks: ['code'] });
    }
    for (const seg of block.segments || []) {
      mergedSegs.push({
        text: seg.text ?? '',
        marks: [...(seg.marks || [])],
        ...(seg.clozeId ? { clozeId: seg.clozeId, answer: seg.answer ?? seg.text } : {})
      });
    }
  });
  return {
    type: 'paragraph',
    segments: coalesceAdjacentSegmentsWithSameMarks(mergedSegs)
  };
}

/**
 * 연속된 "문단 전체가 코드"인 블록을 하나의 문단으로 합침(줄바꿈은 \\n 세그먼트로 보존).
 * 코드 블록 도구로 여러 줄을 한 번에 지정했을 때 한 덩어리로 보이도록 함.
 */
function mergeConsecutiveWholeCodeParagraphs(doc) {
  const parsed = parseDoc(doc);
  const blocks = parsed.blocks || [];
  if (blocks.length <= 1) return parsed;

  const out = [];
  let i = 0;
  let changed = false;
  while (i < blocks.length) {
    const b = blocks[i];
    if (!isWholeParagraphAllCode(b)) {
      out.push(b);
      i += 1;
      continue;
    }
    const run = [];
    while (i < blocks.length && isWholeParagraphAllCode(blocks[i])) {
      run.push(blocks[i]);
      i += 1;
    }
    if (run.length === 1) {
      out.push(run[0]);
    } else {
      out.push(mergeCodeParagraphRun(run));
      changed = true;
    }
  }
  if (!changed) return parsed;
  return { ...parsed, blocks: out };
}

function applyMarkToSelection(doc, start, end, markType) {
  const next = applySelectionTransform(doc, start, end, (piece) => ({
    ...piece,
    marks: Array.from(new Set([...(piece.marks || []), markType]))
  }));
  if (markType === 'code') {
    return normalizeClozeSegmentAnswers(mergeConsecutiveWholeCodeParagraphs(next));
  }
  return next;
}

function applyClozeToSelection(doc, start, end) {
  const clozeId = `cloze_${Date.now()}`;
  return applySelectionTransform(doc, start, end, (piece) => ({
    ...piece,
    marks: Array.from(new Set([...(piece.marks || []), 'cloze'])),
    clozeId,
    answer: piece.text
  }));
}

/** doc을 글자 단위로 펼침(줄바꿈은 \\n 한 글자). plainTextFromDoc 순서와 동일해야 함 */
function flattenDocToChars(parsed) {
  const chars = [];
  const blocks = parsed.blocks || [];
  blocks.forEach((block, bi) => {
    (block.segments || []).forEach((seg) => {
      const text = seg.text || '';
      const marks = Array.isArray(seg.marks) ? [...seg.marks] : [];
      for (let k = 0; k < text.length; k++) {
        chars.push({
          ch: text[k],
          marks,
          clozeId: seg.clozeId,
          answer: seg.answer
        });
      }
    });
    if (bi < blocks.length - 1) {
      chars.push({ ch: '\n', marks: [], clozeId: undefined, answer: undefined });
    }
  });
  return chars;
}

function sameCharRun(a, b) {
  if (JSON.stringify(a.marks || []) !== JSON.stringify(b.marks || [])) return false;
  const mc = (a.marks || []).includes('cloze');
  if (mc !== (b.marks || []).includes('cloze')) return false;
  if (mc && a.clozeId !== b.clozeId) return false;
  return true;
}

function mergeLineCharsToSegments(lineChars) {
  if (!lineChars.length) {
    return [{ text: '', marks: [] }];
  }
  const segments = [];
  let run = {
    text: lineChars[0].ch,
    marks: [...(lineChars[0].marks || [])],
    clozeId: lineChars[0].clozeId,
    answer: lineChars[0].answer
  };

  const pushRun = () => {
    const seg = { text: run.text, marks: [...(run.marks || [])] };
    if ((run.marks || []).includes('cloze') && run.clozeId) {
      seg.clozeId = run.clozeId;
      seg.answer = run.text;
    }
    segments.push(seg);
  };

  for (let i = 1; i < lineChars.length; i++) {
    const c = lineChars[i];
    if (
      sameCharRun(
        { marks: run.marks, clozeId: run.clozeId },
        { marks: c.marks, clozeId: c.clozeId }
      )
    ) {
      run.text += c.ch;
    } else {
      pushRun();
      run = {
        text: c.ch,
        marks: [...(c.marks || [])],
        clozeId: c.clozeId,
        answer: c.answer
      };
    }
  }
  pushRun();
  return segments;
}

function charsToDoc(chars) {
  if (!chars.length) {
    return createDocFromText('');
  }
  const lines = [];
  let current = [];
  for (const c of chars) {
    if (c.ch === '\n') {
      lines.push(current);
      current = [];
    } else {
      current.push(c);
    }
  }
  lines.push(current);

  const blocks = lines.map((lineChars) => ({
    type: 'paragraph',
    segments: mergeLineCharsToSegments(lineChars)
  }));

  return { type: 'doc', blocks };
}

function normalizeClozeSegmentAnswers(doc) {
  const cloned = JSON.parse(JSON.stringify(parseDoc(doc)));
  (cloned.blocks || []).forEach((block) => {
    (block.segments || []).forEach((seg) => {
      const marks = Array.isArray(seg.marks) ? seg.marks : [];
      if (marks.includes('cloze')) {
        seg.answer = seg.text;
      }
    });
  });
  return cloned;
}

/**
 * textarea 입력 한 번에 대해 평문 변경을 doc에 반영. 기존 마크(굵게·형광·코드·빈칸 등)를 유지한다.
 */
function applyPlainTextEdit(doc, newPlainText) {
  const parsed = parseDoc(doc);
  const oldPlain = plainTextFromDoc(parsed);
  if (oldPlain === newPlainText) return parsed;

  const chars = flattenDocToChars(parsed);
  const oldLen = oldPlain.length;
  const newLen = newPlainText.length;

  if (chars.length !== oldLen) {
    const fallback = createDocFromText(newPlainText);
    if (parsed.hint) {
      fallback.hint = JSON.parse(JSON.stringify(parsed.hint));
    }
    return fallback;
  }

  let i = 0;
  let j = 0;
  while (i < oldLen && j < newLen && oldPlain[i] === newPlainText[j]) {
    i++;
    j++;
  }
  let i2 = oldLen - 1;
  let j2 = newLen - 1;
  while (i2 >= i && j2 >= j && oldPlain[i2] === newPlainText[j2]) {
    i2--;
    j2--;
  }

  const deleteCount = i2 >= i ? i2 - i + 1 : 0;
  const insertStr = newPlainText.slice(j, j2 + 1);

  let inheritSource = null;
  if (deleteCount > 0 && i < chars.length) {
    inheritSource = chars[i];
  } else if (i > 0) {
    inheritSource = chars[i - 1];
  }

  const inserted = insertStr.split('').map((ch) => ({
    ch,
    marks: inheritSource ? [...(inheritSource.marks || [])] : [],
    clozeId: inheritSource?.clozeId,
    answer: inheritSource?.answer
  }));

  chars.splice(i, deleteCount, ...inserted);

  let newDoc = charsToDoc(chars);
  newDoc = normalizeClozeSegmentAnswers(newDoc);
  if (parsed.hint) {
    newDoc = { ...newDoc, hint: JSON.parse(JSON.stringify(parsed.hint)) };
  }
  return newDoc;
}

/** 객관식 JSON의 questionDoc/hintDoc(객체 또는 JSON 문자열)을 doc으로 복원. 없거나 손상 시 plain Fallback으로 새 doc. */
function mcqRichFieldToDoc(storedDoc, plainFallback = '') {
  if (storedDoc != null && storedDoc !== '') {
    try {
      const d = typeof storedDoc === 'string' ? JSON.parse(storedDoc) : storedDoc;
      if (d && d.type === 'doc' && Array.isArray(d.blocks)) {
        return JSON.parse(JSON.stringify(d));
      }
    } catch (_e) {
      /* fall through */
    }
  }
  return createDocFromText(plainFallback || '');
}

/** 빈 doc인지 (모든 segment의 text가 빈 문자열) */
function isDocEmpty(doc) {
  const parsed = parseDoc(doc);
  return (parsed.blocks || []).every((block) =>
    (block.segments || []).every((seg) => !(seg.text || '').trim())
  );
}

/** doc에 hint(부속 doc)를 첨부해 반환 (원본 불변) */
function attachHintToDoc(doc, hintDoc) {
  const parsed = parseDoc(doc);
  const cloned = JSON.parse(JSON.stringify(parsed));
  if (hintDoc && !isDocEmpty(hintDoc)) {
    cloned.hint = parseDoc(hintDoc);
  } else {
    delete cloned.hint;
  }
  return cloned;
}

/** doc에서 hint(부속 doc) 추출. 없거나 비어있으면 null */
function extractHintFromDoc(doc) {
  const parsed = parseDoc(doc);
  if (parsed && parsed.hint && parsed.hint.type === 'doc' && Array.isArray(parsed.hint.blocks)) {
    if (isDocEmpty(parsed.hint)) return null;
    return JSON.parse(JSON.stringify(parsed.hint));
  }
  return null;
}

export {
  createEmptyDoc,
  parseDoc,
  stringifyDoc,
  plainTextFromDoc,
  createDocFromText,
  applyMarkToSelection,
  applyClozeToSelection,
  applyPlainTextEdit,
  mcqRichFieldToDoc,
  isDocEmpty,
  attachHintToDoc,
  extractHintFromDoc
};

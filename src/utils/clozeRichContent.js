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

function applyMarkToSelection(doc, start, end, markType) {
  return applySelectionTransform(doc, start, end, (piece) => ({
    ...piece,
    marks: Array.from(new Set([...(piece.marks || []), markType]))
  }));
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

function applyPlainTextEdit(_doc, text) {
  return createDocFromText(text);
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

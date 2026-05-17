/**
 * doc.blocks를 렌더 그룹으로 묶기. 연속된 "전체 줄이 코드인 문단"을 한 코드블록으로.
 *
 * - codeRun:      코드 마크만 (cloze 없음). 학습/미리보기 동일하게 한 덩어리 출력.
 * - codeRunCloze: 코드 마크 + 일부/전부 cloze. 학습 시 한 덩어리로 보이되 cloze 위치만 가려짐.
 * - normal:       일반 문단.
 *
 * @param {object[]} blocks - doc.blocks
 */

export function isWholeParagraphAllCode(block) {
  if (!block || block.type !== 'paragraph') return false;
  const segs = block.segments;
  if (!Array.isArray(segs) || segs.length === 0) return false;
  let hasNonEmpty = false;
  for (const seg of segs) {
    const marks = Array.isArray(seg.marks) ? seg.marks : [];
    const t = seg.text ?? '';
    if (t === '') continue;
    hasNonEmpty = true;
    if (!marks.includes('code')) return false;
  }
  return hasNonEmpty;
}

function paragraphHasCloze(block) {
  if (!block) return false;
  const segs = block.segments || [];
  for (const seg of segs) {
    const marks = Array.isArray(seg.marks) ? seg.marks : [];
    if (marks.includes('cloze')) return true;
  }
  return false;
}

export function groupDocBlocksForCodeRuns(blocks) {
  const list = Array.isArray(blocks) ? blocks : [];
  const out = [];
  let i = 0;
  while (i < list.length) {
    const b = list[i];
    if (!isWholeParagraphAllCode(b)) {
      out.push({ kind: 'normal', blockIndex: i, block: b });
      i += 1;
      continue;
    }
    const start = i;
    const paras = [];
    let anyCloze = false;
    while (i < list.length && isWholeParagraphAllCode(list[i])) {
      paras.push(list[i]);
      if (paragraphHasCloze(list[i])) anyCloze = true;
      i += 1;
    }
    /* 문단 전체가 코드면 줄 수와 관계없이 <pre> (한 줄도 동일 마커 규칙) */
    out.push({
      kind: anyCloze ? 'codeRunCloze' : 'codeRun',
      startBlockIndex: start,
      paragraphs: paras
    });
  }
  return out;
}

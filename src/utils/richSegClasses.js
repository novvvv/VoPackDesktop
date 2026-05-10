/**
 * 카드 미리보기·암기/게임 모드 공통 인라인 rich segment className (CSS: .rich-seg*)
 * 빈칸(cloze) 우선. 코드+빈칸은 공개 전 빈칸만(코드 박스 없음), 공개 후에만 --code.
 */
export function richSegClassName({
  bold = false,
  highlight = false,
  code = false,
  cloze = false,
  clozeRevealed = false
}) {
  const parts = ['rich-seg'];
  if (bold) parts.push('rich-seg--bold');

  if (cloze) {
    parts.push('rich-seg--cloze');
    if (clozeRevealed) parts.push('rich-seg--cloze-revealed');
    if (highlight) parts.push('rich-seg--highlight');
    if (code && clozeRevealed) parts.push('rich-seg--code');
    if (bold) parts.push('rich-seg--bold');
    return parts.join(' ');
  }

  if (code) {
    parts.push('rich-seg--code');
    if (bold) parts.push('rich-seg--bold');
    return parts.join(' ');
  }

  if (highlight) parts.push('rich-seg--highlight');
  return parts.join(' ');
}

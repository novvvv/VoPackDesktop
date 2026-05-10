/**
 * 카드 미리보기·암기/게임 모드 공통 인라인 rich segment className (CSS: .rich-seg*)
 *
 * - clozePreview = true 면 편집 미리보기 — 빈칸 텍스트 보임 + 마커(노션풍 노란 형광)
 * - clozeRevealed = true 면 학습 중 공개됨 — 텍스트 보임, 마커 없음
 * - 그 외엔 학습 모드 가려진 빈칸
 */
export function richSegClassName({
  bold = false,
  highlight = false,
  code = false,
  cloze = false,
  clozeRevealed = false,
  clozePreview = false
}) {
  const parts = ['rich-seg'];
  if (bold) parts.push('rich-seg--bold');

  if (cloze) {
    parts.push('rich-seg--cloze');
    if (clozeRevealed) parts.push('rich-seg--cloze-revealed');
    if (clozePreview) parts.push('rich-seg--cloze-preview');
    if (highlight) parts.push('rich-seg--highlight');
    if (code && (clozeRevealed || clozePreview)) parts.push('rich-seg--code');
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

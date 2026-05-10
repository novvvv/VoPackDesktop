import React from 'react';
import { parseDoc, plainTextFromDoc } from '../utils/clozeRichContent';
import { richSegClassName } from '../utils/richSegClasses';

/**
 * clozeRich doc 형식(blob)을 문제/힌트 등 한 줄 또는 여러 문단 인라인으로 표시합니다.
 * doc가 없거나 비면 plainFallback 문자열을 씁니다.
 */
export default function RichDocInline({ doc, plainFallback = '', className }) {
  const parsed = doc && typeof doc === 'object' && doc.type === 'doc' ? doc : parseDoc(doc);
  const fromDoc = plainTextFromDoc(parsed).trim();
  const showFallback = !fromDoc && (plainFallback ?? '').trim();
  const textToShow = showFallback ? plainFallback : fromDoc;

  if (!textToShow) return null;

  if (showFallback) {
    return <span className={className}>{plainFallback}</span>;
  }

  return (
    <span className={className}>
      {(parsed.blocks || []).map((block, blockIndex) => (
        <React.Fragment key={`rd-${blockIndex}`}>
          {blockIndex > 0 ? <br /> : null}
          {(block.segments || []).map((seg, segIndex) => {
            const marks = Array.isArray(seg.marks) ? seg.marks : [];
            const isBold = marks.includes('bold');
            const isHighlight = marks.includes('highlight');
            const isCloze = marks.includes('cloze');
            const isCode = marks.includes('code');
            const cn = richSegClassName({
              bold: isBold,
              highlight: isHighlight,
              code: isCode,
              cloze: isCloze,
              clozeRevealed: isCloze
            });

            return (
              <span key={`rd-${blockIndex}-${segIndex}`} className={cn}>
                {isCloze ? (seg.answer || seg.text || '') : (seg.text || '')}
              </span>
            );
          })}
        </React.Fragment>
      ))}
    </span>
  );
}

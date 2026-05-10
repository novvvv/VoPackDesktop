import React from 'react';
import { parseDoc, plainTextFromDoc } from '../utils/clozeRichContent';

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
            const spanStyle = {
              fontWeight: isBold ? 700 : 400,
              backgroundColor: isHighlight
                ? '#fff59d'
                : isCode
                  ? 'var(--rich-code-bg)'
                  : 'transparent',
              padding: isCode ? '2px 8px' : isCloze ? '0 2px' : 0,
              borderRadius: isCode ? 6 : 0,
              fontFamily: isCode
                ? '"JetBrains Mono", "SF Mono", Menlo, Consolas, monospace'
                : 'inherit',
              fontSize: isCode ? '0.88em' : 'inherit',
              color: isCode ? 'var(--rich-code-fg)' : 'inherit',
              whiteSpace: 'pre-wrap',
              border: isCode ? '1px solid var(--rich-code-border)' : 'none',
              borderBottom: isCloze && !isCode ? '1px dashed #999' : undefined
            };

            return (
              <span key={`rd-${blockIndex}-${segIndex}`} style={spanStyle}>
                {isCloze ? (seg.answer || seg.text || '') : (seg.text || '')}
              </span>
            );
          })}
        </React.Fragment>
      ))}
    </span>
  );
}

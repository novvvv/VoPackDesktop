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
            return (
              <span
                key={`rd-${blockIndex}-${segIndex}`}
                style={{
                  fontWeight: isBold ? 700 : 400,
                  backgroundColor: isHighlight
                    ? '#fff59d'
                    : isCode
                      ? 'rgba(0,0,0,0.06)'
                      : 'transparent',
                  borderBottom: isCloze ? '1px dashed #999' : 'none',
                  padding: isCode ? '1px 5px' : isCloze ? '0 2px' : 0,
                  borderRadius: isCode ? '4px' : 0,
                  fontFamily: isCode
                    ? '"JetBrains Mono", "SF Mono", Menlo, Consolas, monospace'
                    : 'inherit',
                  fontSize: isCode ? '0.92em' : 'inherit',
                  color: isCode ? '#a4361e' : 'inherit',
                  whiteSpace: 'pre-wrap'
                }}
              >
                {isCloze ? (seg.answer || seg.text || '') : (seg.text || '')}
              </span>
            );
          })}
        </React.Fragment>
      ))}
    </span>
  );
}

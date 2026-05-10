import React from 'react';
import { parseDoc, plainTextFromDoc } from '../utils/clozeRichContent';
import { groupDocBlocksForCodeRuns } from '../utils/richDocCodeRuns';
import { SegmentsInParagraph, CodeRunBlock } from './RichDocBlockList';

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

  const grouped = groupDocBlocksForCodeRuns(parsed.blocks || []);

  return (
    <div className={className ? `rich-doc-inline ${className}` : 'rich-doc-inline'}>
      {grouped.map((item, gi) => {
        if (item.kind === 'codeRun' || item.kind === 'codeRunCloze') {
          return (
            <CodeRunBlock
              key={`hint-cr-${item.startBlockIndex}`}
              paragraphs={item.paragraphs}
              startBlockIndex={item.startBlockIndex}
              hasCloze={item.kind === 'codeRunCloze'}
              mode="plain"
            />
          );
        }
        const { blockIndex, block } = item;
        return (
          <React.Fragment key={`hint-b-${blockIndex}`}>
            {gi > 0 ? <br /> : null}
            <SegmentsInParagraph
              block={block}
              blockIndex={blockIndex}
              revealedClozeIds={[]}
              mode="plain"
            />
          </React.Fragment>
        );
      })}
    </div>
  );
}

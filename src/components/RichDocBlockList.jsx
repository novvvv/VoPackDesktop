import React from 'react';
import { richSegClassName } from '../utils/richSegClasses';
import { groupDocBlocksForCodeRuns } from '../utils/richDocCodeRuns';
import { highlightCodeFragment } from '../utils/codeHighlight';

/**
 * mode:
 *   'study'   — 학습/게임/암기 모드: cloze는 가려짐, 클릭 시 공개 (기본)
 *   'preview' — 편집 미리보기: cloze 텍스트 보이되 마커로 표시
 *   'plain'   — 단순 표시(힌트 등): cloze 텍스트 그냥 보임, 마커 없음
 */

export function SegmentsInParagraph({
  block,
  blockIndex,
  revealedClozeIds = [],
  onRevealCloze,
  mode = 'study'
}) {
  return (block.segments || []).map((seg, segIndex) => {
    const marks = Array.isArray(seg.marks) ? seg.marks : [];
    const isCloze = marks.includes('cloze');
    const isBold = marks.includes('bold');
    const isHighlight = marks.includes('highlight');
    const isCode = marks.includes('code');
    const clozeId = seg.clozeId || `cloze-${blockIndex}-${segIndex}`;

    const isPreview = mode === 'preview';
    const isPlain = mode === 'plain';
    const isStudy = mode === 'study';
    const isRevealed = isStudy ? revealedClozeIds.includes(clozeId) : true;

    const cn = richSegClassName({
      bold: isBold,
      highlight: isHighlight,
      code: isCode,
      cloze: isCloze,
      clozeRevealed: isCloze && (isRevealed || isPlain) && !isPreview,
      clozePreview: isCloze && isPreview
    });

    if (isCloze) {
      const showText = isPreview || isPlain || isRevealed;
      return (
        <span
          key={`${blockIndex}-${segIndex}`}
          className={cn}
          onClick={() => {
            if (isStudy && !isRevealed && onRevealCloze) onRevealCloze(clozeId);
          }}
          title={
            isPreview
              ? '빈칸 (학습 시 가려짐)'
              : isStudy
                ? (isRevealed ? '정답 공개됨' : '클릭하면 정답 공개')
                : undefined
          }
        >
          {showText ? (seg.answer || seg.text) : ''}
        </span>
      );
    }

    return (
      <span key={`${blockIndex}-${segIndex}`} className={cn}>
        {seg.text}
      </span>
    );
  });
}

function renderCodeClozeSpan({
  bid,
  si,
  seg,
  mode,
  revealedClozeIds,
  onRevealCloze
}) {
  const marks = Array.isArray(seg.marks) ? seg.marks : [];
  const bold = marks.includes('bold');
  const clozeId = seg.clozeId || `code-cloze-${bid}-${si}`;
  const text = seg.text || '';

  const isPreview = mode === 'preview';
  const isPlain = mode === 'plain';
  const isStudy = mode === 'study';
  const revealed = isStudy ? revealedClozeIds.includes(clozeId) : true;
  const show = isPreview || isPlain || revealed;

  const tokParts = ['rich-code-block__tok', 'rich-code-block__cloze'];
  if (isPreview) tokParts.push('rich-code-block__cloze--preview');
  else if (revealed) tokParts.push('rich-code-block__cloze--revealed');
  else tokParts.push('rich-code-block__cloze--hidden');
  if (bold) tokParts.push('rich-code-block__tok--bold');

  return (
    <span
      key={`code-cloze-${bid}-${si}`}
      className={tokParts.join(' ')}
      onClick={() => {
        if (isStudy && !revealed && onRevealCloze) onRevealCloze(clozeId);
      }}
      title={
        isPreview
          ? '빈칸 (학습 시 가려짐)'
          : isStudy
            ? (revealed ? '정답 공개됨' : '클릭하면 정답 공개')
            : undefined
      }
      data-placeholder={
        !show ? '\u00A0'.repeat(Math.max(text.length, 4)) : undefined
      }
    >
      {show ? text : '\u00A0'.repeat(Math.max(text.length, 4))}
    </span>
  );
}

export function CodeRunBlock({
  paragraphs,
  startBlockIndex,
  hasCloze = false,
  mode = 'study',
  revealedClozeIds = [],
  onRevealCloze
}) {
  const wrapperClass = hasCloze
    ? 'rich-code-block rich-code-block--cloze rich-code-block--hljs'
    : 'rich-code-block rich-code-block--hljs';

  const flat = [];
  paragraphs.forEach((para, pi) => {
    const bid = startBlockIndex + pi;
    if (pi > 0) flat.push({ kind: 'text', text: '\n' });
    (para.segments || []).forEach((seg, si) => {
      const marks = Array.isArray(seg.marks) ? seg.marks : [];
      const isCloze = marks.includes('cloze');
      if (isCloze) {
        flat.push({ kind: 'cloze', bid, si, seg });
      } else {
        flat.push({ kind: 'text', text: seg.text || '' });
      }
    });
  });

  const children = [];
  let textBuf = '';
  let hlKey = 0;
  const flushText = () => {
    if (!textBuf) return;
    const html = highlightCodeFragment(textBuf);
    children.push(
      <span
        key={`coderun-hl-${hlKey++}`}
        className="rich-code-block__hl"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
    textBuf = '';
  };

  flat.forEach((item) => {
    if (item.kind === 'text') {
      textBuf += item.text;
    } else {
      flushText();
      children.push(
        renderCodeClozeSpan({
          bid: item.bid,
          si: item.si,
          seg: item.seg,
          mode,
          revealedClozeIds,
          onRevealCloze
        })
      );
    }
  });
  flushText();

  return (
    <pre className={wrapperClass}>
      <code className="rich-code-block__inner hljs">
        {children}
      </code>
    </pre>
  );
}

/**
 * doc.blocks를 연속 코드 줄은 한 덩어리 `<pre>`로, 나머지는 문단별 세그먼트로 렌더.
 */
export default function RichDocBlockList({
  blocks,
  revealedClozeIds = [],
  onRevealCloze,
  paragraphClassName,
  ParagraphTag = 'p',
  mode = 'study'
}) {
  const grouped = groupDocBlocksForCodeRuns(blocks || []);

  return grouped.map((item) => {
    if (item.kind === 'codeRun' || item.kind === 'codeRunCloze') {
      return (
        <CodeRunBlock
          key={`coderun-${item.startBlockIndex}`}
          paragraphs={item.paragraphs}
          startBlockIndex={item.startBlockIndex}
          hasCloze={item.kind === 'codeRunCloze'}
          mode={mode}
          revealedClozeIds={revealedClozeIds}
          onRevealCloze={onRevealCloze}
        />
      );
    }
    const { blockIndex, block } = item;
    return (
      <ParagraphTag key={`block-${blockIndex}`} className={paragraphClassName}>
        <SegmentsInParagraph
          block={block}
          blockIndex={blockIndex}
          revealedClozeIds={revealedClozeIds}
          onRevealCloze={onRevealCloze}
          mode={mode}
        />
      </ParagraphTag>
    );
  });
}

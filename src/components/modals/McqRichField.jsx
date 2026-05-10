import React from 'react';
import {
  plainTextFromDoc,
  parseDoc,
  applyMarkToSelection,
  applyPlainTextEdit
} from '../../utils/clozeRichContent';

export default function McqRichField({
  textareaId,
  label,
  placeholder,
  required,
  rows = 3,
  doc,
  setDoc,
  helpText = '텍스트를 드래그한 뒤 굵게·형광펜을 적용할 수 있습니다.'
}) {
  const previewDoc = parseDoc(doc);

  const withSelection = (transformer) => {
    const textarea = document.getElementById(textareaId);
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    setDoc(transformer(doc, start, end));
  };

  return (
    <div className="modal-field">
      <label htmlFor={textareaId}>{label}</label>
      <div className="rich-editor-toolbar">
        <button
          className="rich-editor-tool-btn"
          type="button"
          onClick={() => withSelection((d, s, e) => applyMarkToSelection(d, s, e, 'bold'))}
        >
          굵게
        </button>
        <button
          className="rich-editor-tool-btn"
          type="button"
          onClick={() => withSelection((d, s, e) => applyMarkToSelection(d, s, e, 'highlight'))}
        >
          형광펜
        </button>
        <button
          className="rich-editor-tool-btn"
          type="button"
          onClick={() => withSelection((d, s, e) => applyMarkToSelection(d, s, e, 'code'))}
        >
          {'</>'}
        </button>
      </div>
      <textarea
        id={textareaId}
        value={plainTextFromDoc(doc)}
        onChange={(e) => setDoc(applyPlainTextEdit(doc, e.target.value))}
        placeholder={placeholder}
        rows={rows}
        required={required}
      />
      {helpText ? (
        <small className="rich-editor-help">
          {helpText}
        </small>
      ) : null}
      <div className="rich-editor-preview">
        {(previewDoc.blocks || []).map((block, blockIndex) => (
          <p key={`mcq-prev-${textareaId}-${blockIndex}`}>
            {(block.segments || []).map((seg, segIndex) => {
              const marks = Array.isArray(seg.marks) ? seg.marks : [];
              const isBold = marks.includes('bold');
              const isHighlight = marks.includes('highlight');
              const isCloze = marks.includes('cloze');
              const isCode = marks.includes('code');
              return (
                <span
                  key={`seg-${blockIndex}-${segIndex}`}
                  style={{
                    fontWeight: isBold ? 700 : 400,
                    backgroundColor: isHighlight ? '#fff59d' : isCode ? 'var(--rich-code-bg)' : 'transparent',
                    border: isCode ? '1px solid var(--rich-code-border)' : 'none',
                    borderBottom: isCloze && !isCode ? '1px dashed #999' : undefined,
                    padding: isCode ? '2px 8px' : isCloze ? '0 2px' : 0,
                    borderRadius: isCode ? 6 : 0,
                    fontFamily: isCode ? '"JetBrains Mono", "SF Mono", Menlo, Consolas, monospace' : 'inherit',
                    fontSize: isCode ? '0.88em' : 'inherit',
                    color: isCode ? 'var(--rich-code-fg)' : 'inherit',
                  }}
                >
                  {isCloze ? `[빈칸:${seg.answer || seg.text}]` : seg.text}
                </span>
              );
            })}
          </p>
        ))}
      </div>
    </div>
  );
}

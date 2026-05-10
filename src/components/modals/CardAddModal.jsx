import React, { useState } from 'react';
import { packAPI, systemAPI } from '../../api';
import {
  createDocFromText,
  stringifyDoc,
  applyMarkToSelection,
  applyClozeToSelection,
  parseDoc,
  applyPlainTextEdit,
  plainTextFromDoc,
  attachHintToDoc
} from '../../utils/clozeRichContent';
import McqRichField from './McqRichField';

export const PACK_TYPE_META = {
  basic:          { label: 'Basic',    desc: '앞·뒷면 카드' },
  word:           { label: 'Word',     desc: '단어·발음·의미 카드' },
  clozeRich:      { label: 'Cloze',    desc: '빈칸 채우기 카드' },
  multipleChoice: { label: 'MCQ',      desc: '객관식 카드' },
};

export function RichPreview({ doc: rawDoc }) {
  const doc = parseDoc(rawDoc);
  const blocks = doc.blocks || [];
  const hasContent = blocks.some(b => (b.segments || []).some(s => s.text));
  if (!hasContent) return null;
  return (
    <div className="cam-preview">
      {blocks.map((block, bi) => (
        <p key={bi} className="cam-preview-line">
          {(block.segments || []).map((seg, si) => {
            const marks = Array.isArray(seg.marks) ? seg.marks : [];
            const bold = marks.includes('bold');
            const hl   = marks.includes('highlight');
            const cl   = marks.includes('cloze');
            const code = marks.includes('code');
            return (
              <span key={si} style={{
                fontWeight: bold ? 700 : 400,
                backgroundColor: hl ? '#fff59d' : code ? 'var(--rich-code-bg)' : 'transparent',
                border: code ? '1px solid var(--rich-code-border)' : 'none',
                borderBottom: cl && !code ? '1.5px dashed var(--text-muted)' : undefined,
                padding: code ? '2px 8px' : cl ? '0 2px' : 0,
                borderRadius: code ? 6 : 0,
                fontFamily: code ? '"JetBrains Mono", "SF Mono", Menlo, Consolas, monospace' : 'inherit',
                fontSize: code ? '0.88em' : 'inherit',
                color: code ? 'var(--rich-code-fg)' : 'inherit',
              }}>
                {cl ? `[${seg.answer || seg.text}]` : seg.text}
              </span>
            );
          })}
        </p>
      ))}
    </div>
  );
}

export function RichToolbar({ onBold, onHighlight, onCode, onCloze }) {
  return (
    <div className="cam-toolbar">
      <button type="button" className="cam-tool-btn" onClick={onBold}>B</button>
      <button type="button" className="cam-tool-btn cam-tool-btn--hl" onClick={onHighlight}>HL</button>
      {onCode && (
        <button type="button" className="cam-tool-btn cam-tool-btn--code" onClick={onCode}>{'</>'}</button>
      )}
      {onCloze && (
        <button type="button" className="cam-tool-btn" onClick={onCloze}>빈칸</button>
      )}
      <span className="cam-toolbar-hint">텍스트 선택 후 클릭</span>
    </div>
  );
}

export function Field({ label, required: req, optional, children }) {
  return (
    <div className="cam-field">
      <div className="cam-field-label-row">
        <label className="cam-field-label">{label}</label>
        {req     && <span className="cam-field-badge cam-field-badge--req">필수</span>}
        {optional && <span className="cam-field-badge cam-field-badge--opt">선택</span>}
      </div>
      {children}
    </div>
  );
}

function CardAddModal({ packId, onClose, onSave }) {
  const [packType, setPackType]               = useState('basic');
  const [front, setFront]                     = useState('');
  const [back, setBack]                       = useState('');
  const [word, setWord]                       = useState('');
  const [pronounce, setPronounce]             = useState('');
  const [mean, setMean]                       = useState('');
  const [example, setExample]                 = useState('');
  const [exampleMean, setExampleMean]         = useState('');
  const [title, setTitle]                     = useState('');
  const [clozeBody, setClozeBody]             = useState('');
  const [clozeDoc, setClozeDoc]               = useState(createDocFromText(''));
  const [clozeHintBody, setClozeHintBody]     = useState('');
  const [clozeHintDoc, setClozeHintDoc]       = useState(createDocFromText(''));
  const [mcQuestionDoc, setMcQuestionDoc]     = useState(() => createDocFromText(''));
  const [mcChoices, setMcChoices]             = useState(['', '', '', '']);
  const [mcCorrectIndex, setMcCorrectIndex]   = useState(0);
  const [mcHintDoc, setMcHintDoc]             = useState(() => createDocFromText(''));
  const [isSaving, setIsSaving]               = useState(false);
  const [loading, setLoading]                 = useState(true);
  const [selectedImagePath, setSelectedImagePath] = useState(null);
  const [imagePreview, setImagePreview]       = useState(null);

  React.useEffect(() => {
    async function loadPack() {
      try {
        const pack = await packAPI.getById(packId);
        setPackType(pack?.type || 'basic');
      } catch (err) {
        console.error('Pack 로드 실패:', err);
      } finally {
        setLoading(false);
      }
    }
    loadPack();
  }, [packId]);

  const reset = () => {
    setFront(''); setBack(''); setWord(''); setPronounce('');
    setMean(''); setExample(''); setExampleMean(''); setTitle('');
    setClozeBody(''); setClozeDoc(createDocFromText(''));
    setClozeHintBody(''); setClozeHintDoc(createDocFromText(''));
    setMcQuestionDoc(createDocFromText(''));
    setMcChoices(['', '', '', '']); setMcCorrectIndex(0);
    setMcHintDoc(createDocFromText(''));
    setSelectedImagePath(null); setImagePreview(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (packType === 'clozeRich') {
      if (!title.trim())     { alert('카드 이름을 입력해주세요.'); return; }
      if (!clozeBody.trim()) { alert('본문을 입력해주세요.');     return; }
    } else if (packType === 'word') {
      if (!word.trim()) { alert('단어를 입력해주세요.'); return; }
      if (!mean.trim()) { alert('의미를 입력해주세요.'); return; }
    } else if (packType === 'multipleChoice') {
      if (!plainTextFromDoc(mcQuestionDoc).trim()) { alert('문제를 입력해주세요.'); return; }
      if (mcChoices.some(c => !c.trim()))           { alert('선택지 4개를 모두 입력해주세요.'); return; }
    } else {
      if (!front.trim()) { alert('Front 내용을 입력해주세요.'); return; }
    }

    setIsSaving(true);
    try {
      await onSave(
        packId,
        packType === 'word'           ? word
          : packType === 'clozeRich'    ? title.trim()
          : packType === 'multipleChoice' ? plainTextFromDoc(mcQuestionDoc).trim()
          : front.trim(),
        packType === 'word' || packType === 'clozeRich' || packType === 'multipleChoice'
          ? null : back.trim(),
        packType,
        packType === 'word' ? word.trim()                  : null,
        packType === 'word' ? (pronounce.trim() || null)   : null,
        packType === 'word' ? (mean.trim() || null)        : null,
        packType === 'word' ? (example.trim() || null)     : null,
        packType === 'word' ? (exampleMean.trim() || null) : null,
        selectedImagePath,
        false,
        packType === 'clozeRich'        ? title.trim()
          : packType === 'multipleChoice' ? plainTextFromDoc(mcQuestionDoc).trim()
          : null,
        packType === 'clozeRich'
          ? stringifyDoc(attachHintToDoc(clozeDoc, clozeHintDoc))
          : packType === 'multipleChoice'
            ? JSON.stringify({
                question:     plainTextFromDoc(mcQuestionDoc).trim(),
                questionDoc:  JSON.parse(stringifyDoc(mcQuestionDoc)),
                choices:      mcChoices.map(c => c.trim()),
                correctIndex: mcCorrectIndex,
                hint:         plainTextFromDoc(mcHintDoc).trim(),
                hintDoc:      JSON.parse(stringifyDoc(mcHintDoc)),
              })
            : null,
        1,
      );
      reset();
      onClose();
    } catch (err) {
      console.error('카드 추가 실패:', err);
      alert('카드 추가에 실패했습니다.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => { reset(); onClose(); };

  const withClozeSelection = (transformer) => {
    const ta = document.getElementById('card-cloze-body');
    if (!ta) return;
    const doc = transformer(clozeDoc, ta.selectionStart, ta.selectionEnd);
    setClozeDoc(doc);
    setClozeBody(plainTextFromDoc(doc));
  };

  const withClozeHintSelection = (transformer) => {
    const ta = document.getElementById('card-cloze-hint');
    if (!ta) return;
    const doc = transformer(clozeHintDoc, ta.selectionStart, ta.selectionEnd);
    setClozeHintDoc(doc);
    setClozeHintBody(plainTextFromDoc(doc));
  };

  const handleSelectImage = async () => {
    try {
      const result = await systemAPI.selectImageFile();
      if (result.success && result.filePath) {
        setSelectedImagePath(result.filePath);
        setImagePreview(`file://${result.filePath}`);
      }
    } catch (err) {
      console.error('이미지 선택 실패:', err);
    }
  };

  const isSubmitDisabled = isSaving || (
    packType === 'word'           ? (!word.trim() || !mean.trim())
    : packType === 'clozeRich'    ? (!title.trim() || !clozeBody.trim())
    : packType === 'multipleChoice' ? (!plainTextFromDoc(mcQuestionDoc).trim() || mcChoices.some(c => !c.trim()))
    : !front.trim()
  );

  const meta = PACK_TYPE_META[packType] || PACK_TYPE_META.basic;

  if (loading) {
    return (
      <div className="cam-overlay">
        <div className="cam-shell cam-shell--loading">로딩 중…</div>
      </div>
    );
  }

  return (
    <div className="cam-overlay">
      <div className="cam-shell">

        {/* ── 헤더 ── */}
        <div className="cam-header">
          <div className="cam-header-left">
            <span className="cam-type-badge">{meta.label}</span>
            <span className="cam-header-title">카드 추가</span>
          </div>
          <button type="button" className="cam-close-btn" onClick={handleCancel} aria-label="닫기">✕</button>
        </div>

        {/* ── 폼 ── */}
        <form onSubmit={handleSubmit} className="cam-body">

          {/* ── WORD ── */}
          {packType === 'word' && (
            <>
              <div className="cam-row">
                <Field label="단어" required>
                  <input
                    id="card-word"
                    className="cam-input"
                    type="text"
                    value={word}
                    onChange={e => setWord(e.target.value)}
                    placeholder="단어를 입력하세요"
                    autoFocus
                  />
                </Field>
                <Field label="발음" optional>
                  <input
                    id="card-pronounce"
                    className="cam-input"
                    type="text"
                    value={pronounce}
                    onChange={e => setPronounce(e.target.value)}
                    placeholder="/pəˈnʌŋsiˈeɪʃn/"
                  />
                </Field>
              </div>
              <Field label="의미" required>
                <textarea
                  id="card-mean"
                  className="cam-textarea"
                  rows={3}
                  value={mean}
                  onChange={e => setMean(e.target.value)}
                  placeholder="단어의 의미를 입력하세요"
                />
              </Field>
              <div className="cam-row">
                <Field label="예문" optional>
                  <textarea
                    id="card-example"
                    className="cam-textarea"
                    rows={3}
                    value={example}
                    onChange={e => setExample(e.target.value)}
                    placeholder="예문을 입력하세요"
                  />
                </Field>
                <Field label="예문 뜻" optional>
                  <textarea
                    id="card-example-mean"
                    className="cam-textarea"
                    rows={3}
                    value={exampleMean}
                    onChange={e => setExampleMean(e.target.value)}
                    placeholder="예문의 뜻을 입력하세요"
                  />
                </Field>
              </div>
            </>
          )}

          {/* ── CLOZE ── */}
          {packType === 'clozeRich' && (
            <>
              <Field label="카드 이름" required>
                <input
                  id="card-title"
                  className="cam-input"
                  type="text"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="카드 이름을 입력하세요"
                  autoFocus
                />
              </Field>
              <Field label="본문">
                <RichToolbar
                  onBold={()      => withClozeSelection((d,s,e) => applyMarkToSelection(d,s,e,'bold'))}
                  onHighlight={() => withClozeSelection((d,s,e) => applyMarkToSelection(d,s,e,'highlight'))}
                  onCode={()      => withClozeSelection((d,s,e) => applyMarkToSelection(d,s,e,'code'))}
                  onCloze={()     => withClozeSelection(applyClozeToSelection)}
                />
                <textarea
                  id="card-cloze-body"
                  className="cam-textarea"
                  rows={7}
                  value={clozeBody}
                  onChange={e => {
                    setClozeBody(e.target.value);
                    setClozeDoc(applyPlainTextEdit(clozeDoc, e.target.value));
                  }}
                  placeholder="본문을 입력하고 텍스트를 선택한 뒤 툴바 버튼을 눌러 스타일·빈칸을 지정하세요."
                />
                <p className="cam-help">빈칸은 학습 화면에서 가려지며, 클릭하면 정답이 공개됩니다.</p>
                <RichPreview doc={clozeDoc} />
              </Field>
              <Field label="힌트" optional>
                <RichToolbar
                  onBold={()      => withClozeHintSelection((d,s,e) => applyMarkToSelection(d,s,e,'bold'))}
                  onHighlight={() => withClozeHintSelection((d,s,e) => applyMarkToSelection(d,s,e,'highlight'))}
                  onCode={()      => withClozeHintSelection((d,s,e) => applyMarkToSelection(d,s,e,'code'))}
                />
                <textarea
                  id="card-cloze-hint"
                  className="cam-textarea"
                  rows={2}
                  value={clozeHintBody}
                  onChange={e => {
                    setClozeHintBody(e.target.value);
                    setClozeHintDoc(applyPlainTextEdit(clozeHintDoc, e.target.value));
                  }}
                  placeholder="힌트를 입력하세요 (학습 화면에서 클릭 시 표시)"
                />
                <RichPreview doc={clozeHintDoc} />
              </Field>
            </>
          )}

          {/* ── MCQ ── */}
          {packType === 'multipleChoice' && (
            <>
              <McqRichField
                textareaId="mc-question"
                label="문제"
                placeholder="문제를 입력하세요"
                rows={3}
                required
                doc={mcQuestionDoc}
                setDoc={setMcQuestionDoc}
              />
              <div className="cam-choice-grid">
                {mcChoices.map((choice, idx) => (
                  <Field key={idx} label={`선택지 ${idx + 1}`} required>
                    <input
                      id={`mc-choice-${idx}`}
                      className="cam-input"
                      type="text"
                      value={choice}
                      onChange={e => {
                        const next = [...mcChoices];
                        next[idx] = e.target.value;
                        setMcChoices(next);
                      }}
                      placeholder={`선택지 ${idx + 1}`}
                    />
                  </Field>
                ))}
              </div>
              <Field label="정답" required>
                <div className="cam-correct-row">
                  {['①', '②', '③', '④'].map((mark, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className={`cam-correct-btn${mcCorrectIndex === idx ? ' is-active' : ''}`}
                      onClick={() => setMcCorrectIndex(idx)}
                    >
                      {mark}
                    </button>
                  ))}
                </div>
              </Field>
              <McqRichField
                textareaId="mc-hint"
                label="힌트"
                placeholder="힌트 메모를 입력하세요 (선택사항)"
                rows={2}
                required={false}
                doc={mcHintDoc}
                setDoc={setMcHintDoc}
                helpText=""
              />
            </>
          )}

          {/* ── BASIC ── */}
          {packType === 'basic' && (
            <>
              <Field label="앞면" required>
                <textarea
                  id="card-front"
                  className="cam-textarea"
                  rows={4}
                  value={front}
                  onChange={e => setFront(e.target.value)}
                  placeholder="카드 앞면 내용을 입력하세요"
                  autoFocus
                />
              </Field>
              <Field label="뒷면" optional>
                <textarea
                  id="card-back"
                  className="cam-textarea"
                  rows={4}
                  value={back}
                  onChange={e => setBack(e.target.value)}
                  placeholder="카드 뒷면 내용을 입력하세요"
                />
              </Field>
            </>
          )}

          {/* ── 이미지 ── */}
          <div className="cam-image-section">
            {imagePreview ? (
              <div className="cam-image-wrap">
                <img src={imagePreview} alt="미리보기" className="cam-image-preview" />
                <button
                  type="button"
                  className="cam-image-remove"
                  onClick={() => { setSelectedImagePath(null); setImagePreview(null); }}
                >✕</button>
              </div>
            ) : (
              <button
                type="button"
                className="cam-image-btn"
                onClick={handleSelectImage}
                disabled={isSaving}
              >
                <span className="cam-image-icon">+</span>
                이미지 추가
              </button>
            )}
            {imagePreview && (
              <button
                type="button"
                className="cam-image-change"
                onClick={handleSelectImage}
                disabled={isSaving}
              >이미지 변경</button>
            )}
          </div>

          {/* ── 푸터 ── */}
          <div className="cam-footer">
            <button
              type="button"
              className="cam-btn cam-btn--ghost"
              onClick={handleCancel}
              disabled={isSaving}
            >취소</button>
            <button
              type="submit"
              className="cam-btn cam-btn--primary"
              disabled={isSubmitDisabled}
            >{isSaving ? '저장 중…' : '카드 저장'}</button>
          </div>

        </form>
      </div>
    </div>
  );
}

export default CardAddModal;

import React, { useState, useEffect } from 'react';
import { packAPI, systemAPI, cardAPI } from '../../api';
import {
  createDocFromText,
  parseDoc,
  plainTextFromDoc,
  stringifyDoc,
  applyMarkToSelection,
  applyClozeToSelection,
  applyPlainTextEdit,
  mcqRichFieldToDoc,
  attachHintToDoc,
  extractHintFromDoc
} from '../../utils/clozeRichContent';
import McqRichField from './McqRichField';
import { PACK_TYPE_META, RichPreview, RichToolbar, Field } from './CardAddModal';

function CardEditModal({ cardId, card, onClose, onSave, onDelete }) {
  const [packType, setPackType] = useState('basic');
  const [front, setFront] = useState(card?.front || '');
  const [back, setBack] = useState(card?.back || '');
  const [word, setWord] = useState(card?.word || '');
  const [pronounce, setPronounce] = useState(card?.pronounce || '');
  const [mean, setMean] = useState(card?.mean || '');
  const [example, setExample] = useState(card?.example || '');
  const [exampleMean, setExampleMean] = useState(card?.example_mean || '');
  const [title, setTitle] = useState(card?.title || '');
  const [clozeBody, setClozeBody] = useState('');
  const [clozeDoc, setClozeDoc] = useState(createDocFromText(''));
  const [clozeHintBody, setClozeHintBody] = useState('');
  const [clozeHintDoc, setClozeHintDoc] = useState(createDocFromText(''));
  const [mcQuestionDoc, setMcQuestionDoc] = useState(() => createDocFromText(''));
  const [mcChoices, setMcChoices] = useState(['', '', '', '']);
  const [mcCorrectIndex, setMcCorrectIndex] = useState(0);
  const [mcHintDoc, setMcHintDoc] = useState(() => createDocFromText(''));
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedImagePath, setSelectedImagePath] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [currentImagePath, setCurrentImagePath] = useState(card?.image_path || null);

  useEffect(() => {
    async function loadPack() {
      if (card?.pack_id) {
        try {
          const pack = await packAPI.getById(card.pack_id);
          setPackType(pack?.type || 'basic');
        } catch (error) {
          console.error('Pack 로드 실패:', error);
        } finally {
          setLoading(false);
        }
      } else {
        setLoading(false);
      }
    }

    if (card) {
      setFront(card.front || '');
      setBack(card.back || '');
      setWord(card.word || '');
      setPronounce(card.pronounce || '');
      setMean(card.mean || '');
      setExample(card.example || '');
      setExampleMean(card.example_mean || '');
      setTitle(card.title || card.front || '');
      const parsed = parseDoc(card.content_json);
      const hintDocFromCard = extractHintFromDoc(card.content_json);
      const cleanedBody = { ...parsed };
      delete cleanedBody.hint;
      setClozeDoc(cleanedBody);
      setClozeBody(plainTextFromDoc(cleanedBody));
      setClozeHintDoc(hintDocFromCard || createDocFromText(''));
      setClozeHintBody(hintDocFromCard ? plainTextFromDoc(hintDocFromCard) : '');
      try {
        const mc = card?.content_json ? JSON.parse(card.content_json) : null;
        if (mc && Array.isArray(mc.choices) && mc.choices.length === 4) {
          const qPlain = mc.question || card.front || '';
          setMcQuestionDoc(mcqRichFieldToDoc(mc.questionDoc, qPlain));
          setMcChoices(mc.choices.map((c) => String(c ?? '')));
          setMcCorrectIndex(
            Number.isInteger(mc.correctIndex) && mc.correctIndex >= 0 && mc.correctIndex < 4
              ? mc.correctIndex
              : 0
          );
          setMcHintDoc(mcqRichFieldToDoc(mc.hintDoc, mc.hint || ''));
        }
      } catch {
        setMcQuestionDoc(createDocFromText(card.front || ''));
        setMcChoices(['', '', '', '']);
        setMcCorrectIndex(0);
        setMcHintDoc(createDocFromText(''));
      }
      setCurrentImagePath(card.image_path || null);
      if (card.image_path) {
        systemAPI.getImageAbsolutePath(card.image_path).then((result) => {
          if (result.success && result.path) {
            setImagePreview(`file://${result.path}`);
          }
        });
      }
      loadPack();
    }
  }, [card]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (packType === 'clozeRich') {
      if (!title.trim())     { alert('카드 이름을 입력해주세요.'); return; }
      if (!clozeBody.trim()) { alert('본문을 입력해주세요.');      return; }
    } else if (packType === 'word') {
      if (!word.trim()) { alert('단어를 입력해주세요.'); return; }
      if (!mean.trim()) { alert('의미를 입력해주세요.'); return; }
    } else if (packType === 'multipleChoice') {
      if (!plainTextFromDoc(mcQuestionDoc).trim()) { alert('문제를 입력해주세요.'); return; }
      if (mcChoices.some((c) => !c.trim()))         { alert('선택지 4개를 모두 입력해주세요.'); return; }
    } else {
      if (!front.trim()) { alert('Front 내용을 입력해주세요.'); return; }
    }

    setIsSaving(true);
    try {
      let imagePath = currentImagePath;

      if (selectedImagePath) {
        try {
          const uploadResult = await cardAPI.uploadImage(selectedImagePath, cardId);
          if (uploadResult.success) imagePath = uploadResult.imagePath;
        } catch (error) {
          console.error('이미지 업로드 실패:', error);
          alert('이미지 업로드에 실패했습니다. 카드는 저장되지만 이미지는 업데이트되지 않았습니다.');
        }
      }

      if (packType === 'word') {
        await onSave(
          cardId,
          word,
          null,
          'word',
          word.trim(),
          pronounce.trim() || null,
          mean.trim() || null,
          example.trim() || null,
          exampleMean.trim() || null,
          imagePath
        );
      } else if (packType === 'multipleChoice') {
        await onSave(
          cardId,
          plainTextFromDoc(mcQuestionDoc).trim(),
          null,
          'multipleChoice',
          null, null, null, null, null,
          imagePath,
          plainTextFromDoc(mcQuestionDoc).trim(),
          JSON.stringify({
            question:     plainTextFromDoc(mcQuestionDoc).trim(),
            questionDoc:  JSON.parse(stringifyDoc(mcQuestionDoc)),
            choices:      mcChoices.map((c) => c.trim()),
            correctIndex: mcCorrectIndex,
            hint:         plainTextFromDoc(mcHintDoc).trim(),
            hintDoc:      JSON.parse(stringifyDoc(mcHintDoc))
          }),
          1
        );
      } else {
        await onSave(
          cardId,
          packType === 'clozeRich' ? title.trim() : front.trim(),
          packType === 'clozeRich' ? null : back.trim(),
          packType === 'clozeRich' ? 'clozeRich' : 'basic',
          null, null, null, null, null,
          imagePath,
          packType === 'clozeRich' ? title.trim() : null,
          packType === 'clozeRich' ? stringifyDoc(attachHintToDoc(clozeDoc, clozeHintDoc)) : null,
          1
        );
      }
      onClose();
    } catch (error) {
      console.error('Card 수정 실패:', error);
      alert('Card 수정에 실패했습니다.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('정말 이 카드를 삭제하시겠습니까?')) return;
    setIsDeleting(true);
    try {
      await onDelete(cardId);
      onClose();
    } catch (error) {
      console.error('Card 삭제 실패:', error);
      alert('Card 삭제에 실패했습니다.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCancel = () => onClose();

  const handleSelectImage = async () => {
    try {
      const result = await systemAPI.selectImageFile();
      if (result.success && result.filePath) {
        setSelectedImagePath(result.filePath);
        setImagePreview(`file://${result.filePath}`);
      }
    } catch (error) {
      console.error('이미지 선택 실패:', error);
      alert('이미지 선택에 실패했습니다.');
    }
  };

  const handleRemoveImage = () => {
    setSelectedImagePath(null);
    setImagePreview(null);
    setCurrentImagePath(null);
  };

  const withClozeSelection = (transformer) => {
    const ta = document.getElementById('card-cloze-body-edit');
    if (!ta) return;
    const doc = transformer(clozeDoc, ta.selectionStart, ta.selectionEnd);
    setClozeDoc(doc);
    setClozeBody(plainTextFromDoc(doc));
  };

  const withClozeHintSelection = (transformer) => {
    const ta = document.getElementById('card-cloze-hint-edit');
    if (!ta) return;
    const doc = transformer(clozeHintDoc, ta.selectionStart, ta.selectionEnd);
    setClozeHintDoc(doc);
    setClozeHintBody(plainTextFromDoc(doc));
  };

  const isSubmitDisabled = isSaving || isDeleting || (
    packType === 'word'           ? (!word.trim() || !mean.trim())
    : packType === 'clozeRich'    ? (!title.trim() || !clozeBody.trim())
    : packType === 'multipleChoice' ? (!plainTextFromDoc(mcQuestionDoc).trim() || mcChoices.some((c) => !c.trim()))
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
            <span className="cam-header-title">카드 수정</span>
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
                    id="card-word-edit"
                    className="cam-input"
                    type="text"
                    value={word}
                    onChange={(e) => setWord(e.target.value)}
                    placeholder="단어를 입력하세요"
                    autoFocus
                  />
                </Field>
                <Field label="발음" optional>
                  <input
                    id="card-pronounce-edit"
                    className="cam-input"
                    type="text"
                    value={pronounce}
                    onChange={(e) => setPronounce(e.target.value)}
                    placeholder="/pəˈnʌŋsiˈeɪʃn/"
                  />
                </Field>
              </div>
              <Field label="의미" required>
                <textarea
                  id="card-mean-edit"
                  className="cam-textarea"
                  rows={3}
                  value={mean}
                  onChange={(e) => setMean(e.target.value)}
                  placeholder="단어의 의미를 입력하세요"
                />
              </Field>
              <div className="cam-row">
                <Field label="예문" optional>
                  <textarea
                    id="card-example-edit"
                    className="cam-textarea"
                    rows={3}
                    value={example}
                    onChange={(e) => setExample(e.target.value)}
                    placeholder="예문을 입력하세요"
                  />
                </Field>
                <Field label="예문 뜻" optional>
                  <textarea
                    id="card-example-mean-edit"
                    className="cam-textarea"
                    rows={3}
                    value={exampleMean}
                    onChange={(e) => setExampleMean(e.target.value)}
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
                  id="card-title-edit"
                  className="cam-input"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="카드 이름을 입력하세요"
                  autoFocus
                />
              </Field>
              <Field label="본문">
                <RichToolbar
                  onBold={()      => withClozeSelection((d, s, e) => applyMarkToSelection(d, s, e, 'bold'))}
                  onHighlight={() => withClozeSelection((d, s, e) => applyMarkToSelection(d, s, e, 'highlight'))}
                  onCode={()      => withClozeSelection((d, s, e) => applyMarkToSelection(d, s, e, 'code'))}
                  onCloze={()     => withClozeSelection(applyClozeToSelection)}
                />
                <textarea
                  id="card-cloze-body-edit"
                  className="cam-textarea"
                  rows={7}
                  value={clozeBody}
                  onChange={(e) => {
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
                  onBold={()      => withClozeHintSelection((d, s, e) => applyMarkToSelection(d, s, e, 'bold'))}
                  onHighlight={() => withClozeHintSelection((d, s, e) => applyMarkToSelection(d, s, e, 'highlight'))}
                  onCode={()      => withClozeHintSelection((d, s, e) => applyMarkToSelection(d, s, e, 'code'))}
                />
                <textarea
                  id="card-cloze-hint-edit"
                  className="cam-textarea"
                  rows={2}
                  value={clozeHintBody}
                  onChange={(e) => {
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
                textareaId="mc-question-edit"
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
                      id={`mc-choice-edit-${idx}`}
                      className="cam-input"
                      type="text"
                      value={choice}
                      onChange={(e) => {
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
                textareaId="mc-hint-edit"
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
                  id="card-front-edit"
                  className="cam-textarea"
                  rows={4}
                  value={front}
                  onChange={(e) => setFront(e.target.value)}
                  placeholder="카드 앞면 내용을 입력하세요"
                  autoFocus
                />
              </Field>
              <Field label="뒷면" optional>
                <textarea
                  id="card-back-edit"
                  className="cam-textarea"
                  rows={4}
                  value={back}
                  onChange={(e) => setBack(e.target.value)}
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
                  onClick={handleRemoveImage}
                >✕</button>
              </div>
            ) : (
              <button
                type="button"
                className="cam-image-btn"
                onClick={handleSelectImage}
                disabled={isSaving || isDeleting}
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
                disabled={isSaving || isDeleting}
              >이미지 변경</button>
            )}
          </div>

          {/* ── 푸터 (삭제 + 취소/저장) ── */}
          <div className="cam-footer cam-footer--split">
            <button
              type="button"
              className="cam-btn cam-btn--danger"
              onClick={handleDelete}
              disabled={isDeleting || isSaving}
            >{isDeleting ? '삭제 중…' : '삭제'}</button>
            <div className="cam-footer-right">
              <button
                type="button"
                className="cam-btn cam-btn--ghost"
                onClick={handleCancel}
                disabled={isSaving || isDeleting}
              >취소</button>
              <button
                type="submit"
                className="cam-btn cam-btn--primary"
                disabled={isSubmitDisabled}
              >{isSaving ? '저장 중…' : '저장'}</button>
            </div>
          </div>

        </form>
      </div>
    </div>
  );
}

export default CardEditModal;

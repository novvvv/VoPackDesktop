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
      // 기존 이미지가 있으면 미리보기 설정
      if (card.image_path) {
        systemAPI.getImageAbsolutePath(card.image_path).then(result => {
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
      if (!title.trim()) {
        alert('카드 이름을 입력해주세요.');
        return;
      }
      if (!clozeBody.trim()) {
        alert('본문을 입력해주세요.');
        return;
      }
    } else if (packType === 'word') {
      if (!word.trim()) {
        alert('단어를 입력해주세요.');
        return;
      }
      if (!mean.trim()) {
        alert('의미를 입력해주세요.');
        return;
      }
    } else if (packType === 'multipleChoice') {
      if (!plainTextFromDoc(mcQuestionDoc).trim()) {
        alert('문제를 입력해주세요.');
        return;
      }
      if (mcChoices.some((choice) => !choice.trim())) {
        alert('선택지 4개를 모두 입력해주세요.');
        return;
      }
    } else {
      if (!front.trim()) {
        alert('Front 내용을 입력해주세요.');
        return;
      }
    }

    setIsSaving(true);
    try {
      let imagePath = currentImagePath;

      // 새 이미지가 선택되어 있으면 업로드
      if (selectedImagePath) {
        try {
          const uploadResult = await cardAPI.uploadImage(selectedImagePath, cardId);
          if (uploadResult.success) {
            imagePath = uploadResult.imagePath;
          }
        } catch (error) {
          console.error('이미지 업로드 실패:', error);
          alert('이미지 업로드에 실패했습니다. 카드는 저장되지만 이미지는 업데이트되지 않았습니다.');
        }
      }

      if (packType === 'word') {
        await onSave(
          cardId,
          word, // front에 word 저장
          null, // back은 null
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
            question: plainTextFromDoc(mcQuestionDoc).trim(),
            questionDoc: JSON.parse(stringifyDoc(mcQuestionDoc)),
            choices: mcChoices.map((c) => c.trim()),
            correctIndex: mcCorrectIndex,
            hint: plainTextFromDoc(mcHintDoc).trim(),
            hintDoc: JSON.parse(stringifyDoc(mcHintDoc))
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
    if (!confirm('정말 이 카드를 삭제하시겠습니까?')) {
      return;
    }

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

  const handleCancel = () => {
    onClose();
  };

  const handleSelectImage = async () => {
    try {
      const result = await systemAPI.selectImageFile();
      if (result.success && result.filePath) {
        setSelectedImagePath(result.filePath);
        // 이미지 미리보기용 경로 생성 (file:// 프로토콜)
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

  const withSelection = (transformer) => {
    const textarea = document.getElementById('card-cloze-body-edit');
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const doc = transformer(clozeDoc, start, end);
    const nextText = plainTextFromDoc(doc);
    setClozeDoc(doc);
    setClozeBody(nextText);
  };

  const withHintSelection = (transformer) => {
    const textarea = document.getElementById('card-cloze-hint-edit');
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const doc = transformer(clozeHintDoc, start, end);
    const nextText = plainTextFromDoc(doc);
    setClozeHintDoc(doc);
    setClozeHintBody(nextText);
  };

  if (loading) {
    return (
      <div className="modal-overlay">
        <div className="modal-content">로딩 중...</div>
      </div>
    );
  }

  return (
    <div className="modal-overlay" onClick={handleCancel}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Card 설정</h2>
          <button className="modal-close-btn" onClick={handleCancel}>✕</button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          {packType === 'clozeRich' ? (
            <>
              <div className="modal-field">
                <label htmlFor="card-title-edit">카드 이름 *</label>
                <input
                  id="card-title-edit"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="카드 이름을 입력하세요"
                  required
                />
              </div>
              <div className="modal-field">
                <label>본문 편집</label>
                <div style={{ display: 'flex', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
                  <button type="button" onClick={() => withSelection((text, s, e) => applyMarkToSelection(text, s, e, 'bold'))}>굵게</button>
                  <button type="button" onClick={() => withSelection((text, s, e) => applyMarkToSelection(text, s, e, 'highlight'))}>형광펜</button>
                  <button type="button" onClick={() => withSelection((text, s, e) => applyMarkToSelection(text, s, e, 'code'))}>{'</>'}</button>
                  <button type="button" onClick={() => withSelection(applyClozeToSelection)}>빈칸 생성</button>
                </div>
                <textarea
                  id="card-cloze-body-edit"
                  value={clozeBody}
                  onChange={(e) => {
                    setClozeBody(e.target.value);
                    setClozeDoc(applyPlainTextEdit(clozeDoc, e.target.value));
                  }}
                  placeholder="본문을 입력하고 드래그 후 툴바 버튼을 눌러 스타일/빈칸을 지정하세요."
                  rows={8}
                  required
                />
                <div style={{ marginTop: '8px', padding: '8px', border: '1px solid var(--border-light)', borderRadius: '6px' }}>
                  {(parseDoc(clozeDoc).blocks || []).map((block, blockIndex) => (
                    <p key={`preview-edit-${blockIndex}`} style={{ margin: '0 0 6px 0', lineHeight: 1.5 }}>
                      {(block.segments || []).map((seg, segIndex) => {
                        const marks = Array.isArray(seg.marks) ? seg.marks : [];
                        const isBold = marks.includes('bold');
                        const isHighlight = marks.includes('highlight');
                        const isCloze = marks.includes('cloze');
                        const isCode = marks.includes('code');
                        return (
                          <span
                            key={`seg-edit-${blockIndex}-${segIndex}`}
                            style={{
                              fontWeight: isBold ? 700 : 400,
                              backgroundColor: isHighlight ? '#fff59d' : isCode ? 'rgba(0,0,0,0.06)' : 'transparent',
                              borderBottom: isCloze ? '1px dashed #999' : 'none',
                              padding: isCode ? '1px 5px' : isCloze ? '0 2px' : 0,
                              borderRadius: isCode ? '4px' : 0,
                              fontFamily: isCode ? '"JetBrains Mono", "SF Mono", Menlo, Consolas, monospace' : 'inherit',
                              fontSize: isCode ? '0.92em' : 'inherit',
                              color: isCode ? '#a4361e' : 'inherit',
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
              <div className="modal-field">
                <label>힌트 (선택)</label>
                <div style={{ display: 'flex', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
                  <button type="button" onClick={() => withHintSelection((text, s, e) => applyMarkToSelection(text, s, e, 'bold'))}>굵게</button>
                  <button type="button" onClick={() => withHintSelection((text, s, e) => applyMarkToSelection(text, s, e, 'highlight'))}>형광펜</button>
                  <button type="button" onClick={() => withHintSelection((text, s, e) => applyMarkToSelection(text, s, e, 'code'))}>{'</>'}</button>
                </div>
                <textarea
                  id="card-cloze-hint-edit"
                  value={clozeHintBody}
                  onChange={(e) => {
                    setClozeHintBody(e.target.value);
                    setClozeHintDoc(applyPlainTextEdit(clozeHintDoc, e.target.value));
                  }}
                  placeholder="힌트를 입력하세요 (학습 화면에서 클릭 시 표시)"
                  rows={2}
                />
              </div>
            </>
          ) : packType === 'word' ? (
            <>
              <div className="modal-field">
                <label htmlFor="card-word-edit">단어 (Word) *</label>
                <input
                  id="card-word-edit"
                  type="text"
                  value={word}
                  onChange={(e) => setWord(e.target.value)}
                  placeholder="단어를 입력하세요"
                  required
                />
              </div>

              <div className="modal-field">
                <label htmlFor="card-mean-edit">의미 (Mean) *</label>
                <textarea
                  id="card-mean-edit"
                  value={mean}
                  onChange={(e) => setMean(e.target.value)}
                  placeholder="단어의 의미를 입력하세요"
                  rows={3}
                  required
                />
              </div>

              <div className="modal-field">
                <label htmlFor="card-pronounce-edit">발음 (Pronounce)</label>
                <input
                  id="card-pronounce-edit"
                  type="text"
                  value={pronounce}
                  onChange={(e) => setPronounce(e.target.value)}
                  placeholder="발음을 입력하세요 (선택사항)"
                />
              </div>

              <div className="modal-field">
                <label htmlFor="card-example-edit">예문 (Example)</label>
                <textarea
                  id="card-example-edit"
                  value={example}
                  onChange={(e) => setExample(e.target.value)}
                  placeholder="예문을 입력하세요 (선택사항)"
                  rows={3}
                />
              </div>

              <div className="modal-field">
                <label htmlFor="card-example-mean-edit">예문 뜻 (Example Mean)</label>
                <textarea
                  id="card-example-mean-edit"
                  value={exampleMean}
                  onChange={(e) => setExampleMean(e.target.value)}
                  placeholder="예문의 뜻을 입력하세요 (선택사항)"
                  rows={3}
                />
              </div>
            </>
          ) : packType === 'multipleChoice' ? (
            <>
              <McqRichField
                textareaId="mc-question-edit"
                label="문제 *"
                placeholder="문제를 입력하세요"
                rows={3}
                required
                doc={mcQuestionDoc}
                setDoc={setMcQuestionDoc}
              />
              {mcChoices.map((choice, idx) => (
                <div className="modal-field" key={`mc-choice-edit-${idx}`}>
                  <label htmlFor={`mc-choice-edit-${idx}`}>선택지 {idx + 1} *</label>
                  <input
                    id={`mc-choice-edit-${idx}`}
                    type="text"
                    value={choice}
                    onChange={(e) => {
                      const next = [...mcChoices];
                      next[idx] = e.target.value;
                      setMcChoices(next);
                    }}
                    placeholder={`선택지 ${idx + 1}`}
                    required
                  />
                </div>
              ))}
              <div className="modal-field">
                <label htmlFor="mc-correct-edit">정답 *</label>
                <select
                  id="mc-correct-edit"
                  value={mcCorrectIndex}
                  onChange={(e) => setMcCorrectIndex(Number(e.target.value))}
                >
                  <option value={0}>선택지 1</option>
                  <option value={1}>선택지 2</option>
                  <option value={2}>선택지 3</option>
                  <option value={3}>선택지 4</option>
                </select>
              </div>
              <McqRichField
                textareaId="mc-hint-edit"
                label="힌트 (선택)"
                placeholder="힌트 메모를 입력하세요"
                rows={2}
                required={false}
                doc={mcHintDoc}
                setDoc={setMcHintDoc}
                helpText=""
              />
            </>
          ) : (
            <>
              <div className="modal-field">
                <label htmlFor="card-front-edit">Front *</label>
                <textarea
                  id="card-front-edit"
                  value={front}
                  onChange={(e) => setFront(e.target.value)}
                  placeholder="카드 앞면 내용을 입력하세요"
                  rows={4}
                  required
                />
              </div>

              <div className="modal-field">
                <label htmlFor="card-back-edit">Back</label>
                <textarea
                  id="card-back-edit"
                  value={back}
                  onChange={(e) => setBack(e.target.value)}
                  placeholder="카드 뒷면 내용을 입력하세요"
                  rows={4}
                />
              </div>
            </>
          )}

          {/* 이미지 업로드 섹션 */}
          <div className="modal-field">
            <label>이미지 (선택사항)</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {imagePreview ? (
                <div style={{ position: 'relative', display: 'inline-block' }}>
                  <img 
                    src={imagePreview} 
                    alt="미리보기" 
                    style={{ 
                      maxWidth: '100%',
                      maxHeight: '400px',
                      borderRadius: '8px',
                      border: '1px solid var(--border-light)'
                    }} 
                  />
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    style={{
                      position: 'absolute',
                      top: '8px',
                      right: '8px',
                      background: 'rgba(0, 0, 0, 0.7)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '50%',
                      width: '28px',
                      height: '28px',
                      cursor: 'pointer',
                      fontSize: '16px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    ✕
                  </button>
                </div>
              ) : null}
              <button
                type="button"
                onClick={handleSelectImage}
                disabled={isSaving || isDeleting}
                style={{
                  padding: '8px 16px',
                  border: '1px solid var(--border-light)',
                  borderRadius: '6px',
                  background: 'var(--bg-secondary)',
                  color: 'var(--text-primary)',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
              >
                {imagePreview ? '이미지 변경' : '이미지 선택'}
              </button>
            </div>
          </div>

          <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
            <button
              type="button"
              className="modal-cancel-btn"
              onClick={handleDelete}
              disabled={isDeleting || isSaving}
              style={{ backgroundColor: '#dc3545', color: 'white', borderColor: '#dc3545' }}
            >
              {isDeleting ? '삭제 중...' : '삭제'}
            </button>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="modal-cancel-btn"
                onClick={handleCancel}
                disabled={isSaving || isDeleting}
              >
                취소
              </button>
              <button
                type="submit"
                className="modal-save-btn"
                disabled={
                  isSaving || (
                    packType === 'word'
                      ? (!word.trim() || !mean.trim())
                      : packType === 'clozeRich'
                        ? (!title.trim() || !clozeBody.trim())
                        : packType === 'multipleChoice'
                          ? (!plainTextFromDoc(mcQuestionDoc).trim() || mcChoices.some((choice) => !choice.trim()))
                          : !front.trim()
                  ) || isDeleting
                }
              >
                {isSaving ? '저장 중...' : '저장'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CardEditModal;

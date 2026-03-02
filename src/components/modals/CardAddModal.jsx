import React, { useState } from 'react';
import { packAPI, systemAPI, cardAPI } from '../../api';

function CardAddModal({ packId, onClose, onSave }) {
  const [packType, setPackType] = useState('basic');
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [word, setWord] = useState('');
  const [pronounce, setPronounce] = useState('');
  const [mean, setMean] = useState('');
  const [example, setExample] = useState('');
  const [exampleMean, setExampleMean] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedImagePath, setSelectedImagePath] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  React.useEffect(() => {
    async function loadPack() {
      try {
        const pack = await packAPI.getById(packId);
        setPackType(pack?.type || 'basic');
      } catch (error) {
        console.error('Pack 로드 실패:', error);
      } finally {
        setLoading(false);
      }
    }
    loadPack();
  }, [packId]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (packType === 'word') {
      if (!word.trim()) {
        alert('단어를 입력해주세요.');
        return;
      }
      if (!mean.trim()) {
        alert('의미를 입력해주세요.');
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
      // onSave를 통해 카드 생성 (중복 생성 방지)
      await onSave(
        packId,
        packType === 'word' ? word : front.trim(),
        packType === 'word' ? null : back.trim(),
        packType,
        packType === 'word' ? word.trim() : null,
        packType === 'word' ? (pronounce.trim() || null) : null,
        packType === 'word' ? (mean.trim() || null) : null,
        packType === 'word' ? (example.trim() || null) : null,
        packType === 'word' ? (exampleMean.trim() || null) : null,
        selectedImagePath // 이미지 경로 전달
      );

      // 성공 후 폼 초기화
      setFront('');
      setBack('');
      setWord('');
      setPronounce('');
      setMean('');
      setExample('');
      setExampleMean('');
      setSelectedImagePath(null);
      setImagePreview(null);
      onClose();
    } catch (error) {
      console.error('카드 추가 실패:', error);
      alert('카드 추가에 실패했습니다.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setFront('');
    setBack('');
    setWord('');
    setPronounce('');
    setMean('');
    setExample('');
    setExampleMean('');
    setSelectedImagePath(null);
    setImagePreview(null);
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
  };

  if (loading) {
    return (
      <div className="modal-overlay">
        <div className="modal-content">로딩 중...</div>
      </div>
    );
  }

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2>Card 추가</h2>
          <button className="modal-close-btn" onClick={handleCancel}>✕</button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          {packType === 'word' ? (
            <>
              <div className="modal-field">
                <label htmlFor="card-word">단어 (Word) *</label>
                <input
                  id="card-word"
                  type="text"
                  value={word}
                  onChange={(e) => setWord(e.target.value)}
                  placeholder="단어를 입력하세요"
                  required
                />
              </div>

              <div className="modal-field">
                <label htmlFor="card-mean">의미 (Mean) *</label>
                <textarea
                  id="card-mean"
                  value={mean}
                  onChange={(e) => setMean(e.target.value)}
                  placeholder="단어의 의미를 입력하세요"
                  rows={3}
                  required
                />
              </div>

              <div className="modal-field">
                <label htmlFor="card-pronounce">발음 (Pronounce)</label>
                <input
                  id="card-pronounce"
                  type="text"
                  value={pronounce}
                  onChange={(e) => setPronounce(e.target.value)}
                  placeholder="발음을 입력하세요 (선택사항)"
                />
              </div>

              <div className="modal-field">
                <label htmlFor="card-example">예문 (Example)</label>
                <textarea
                  id="card-example"
                  value={example}
                  onChange={(e) => setExample(e.target.value)}
                  placeholder="예문을 입력하세요 (선택사항)"
                  rows={3}
                />
              </div>

              <div className="modal-field">
                <label htmlFor="card-example-mean">예문 뜻 (Example Mean)</label>
                <textarea
                  id="card-example-mean"
                  value={exampleMean}
                  onChange={(e) => setExampleMean(e.target.value)}
                  placeholder="예문의 뜻을 입력하세요 (선택사항)"
                  rows={3}
                />
              </div>
            </>
          ) : (
            <>
              <div className="modal-field">
                <label htmlFor="card-front">Front *</label>
                <textarea
                  id="card-front"
                  value={front}
                  onChange={(e) => setFront(e.target.value)}
                  placeholder="카드 앞면 내용을 입력하세요"
                  rows={4}
                  required
                />
              </div>

              <div className="modal-field">
                <label htmlFor="card-back">Back</label>
                <textarea
                  id="card-back"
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
                      maxHeight: '200px',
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
                disabled={isSaving}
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

          <div className="modal-footer">
            <button
              type="button"
              className="modal-cancel-btn"
              onClick={handleCancel}
              disabled={isSaving}
            >
              취소
            </button>
            <button
              type="submit"
              className="modal-save-btn"
              disabled={isSaving || (packType === 'word' ? (!word.trim() || !mean.trim()) : !front.trim())}
            >
              {isSaving ? '저장 중...' : '저장'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CardAddModal;

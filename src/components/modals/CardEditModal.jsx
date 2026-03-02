import React, { useState, useEffect } from 'react';
import { packAPI, systemAPI, cardAPI } from '../../api';

function CardEditModal({ cardId, card, onClose, onSave, onDelete }) {
  const [packType, setPackType] = useState('basic');
  const [front, setFront] = useState(card?.front || '');
  const [back, setBack] = useState(card?.back || '');
  const [word, setWord] = useState(card?.word || '');
  const [pronounce, setPronounce] = useState(card?.pronounce || '');
  const [mean, setMean] = useState(card?.mean || '');
  const [example, setExample] = useState(card?.example || '');
  const [exampleMean, setExampleMean] = useState(card?.example_mean || '');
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
      } else {
        await onSave(
          cardId,
          front.trim(),
          back.trim(),
          'basic',
          null, null, null, null, null,
          imagePath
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
          {packType === 'word' ? (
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
                disabled={isSaving || (packType === 'word' ? (!word.trim() || !mean.trim()) : !front.trim()) || isDeleting}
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

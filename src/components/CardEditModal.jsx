import React, { useState, useEffect } from 'react';
import { packAPI } from '../api';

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
          exampleMean.trim() || null
        );
      } else {
        await onSave(
          cardId,
          front.trim(),
          back.trim(),
          'basic',
          null, null, null, null, null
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

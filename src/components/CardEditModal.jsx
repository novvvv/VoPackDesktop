import React, { useState, useEffect } from 'react';

function CardEditModal({ cardId, card, onClose, onSave, onDelete }) {
  const [front, setFront] = useState(card?.front || '');
  const [back, setBack] = useState(card?.back || '');
  const [cardType, setCardType] = useState(card?.card_type || 'basic');
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (card) {
      setFront(card.front || '');
      setBack(card.back || '');
      setCardType(card.card_type || 'basic');
    }
  }, [card]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!front.trim()) {
      alert('Front 내용을 입력해주세요.');
      return;
    }

    setIsSaving(true);
    try {
      await onSave(cardId, front.trim(), back.trim(), cardType);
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

  return (
    <div className="modal-overlay" onClick={handleCancel}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Card 설정</h2>
          <button className="modal-close-btn" onClick={handleCancel}>✕</button>
        </div>
        
        <form onSubmit={handleSubmit} className="modal-form">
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

          <div className="modal-field">
            <label htmlFor="card-type-edit">Type</label>
            <select
              id="card-type-edit"
              value={cardType}
              onChange={(e) => setCardType(e.target.value)}
            >
              <option value="basic">Basic</option>
              <option value="cloze">Cloze</option>
              <option value="reverse">Reverse</option>
            </select>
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
                disabled={isSaving || !front.trim() || isDeleting}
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

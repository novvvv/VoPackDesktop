import React, { useState } from 'react';

function CardAddModal({ packId, onClose, onSave }) {
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [cardType, setCardType] = useState('basic');
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!front.trim()) {
      alert('Front 내용을 입력해주세요.');
      return;
    }

    setIsSaving(true);
    try {
      await onSave(packId, front.trim(), back.trim(), cardType);
      // 성공 후 폼 초기화
      setFront('');
      setBack('');
      setCardType('basic');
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
    setCardType('basic');
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={handleCancel}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Card 추가</h2>
          <button className="modal-close-btn" onClick={handleCancel}>✕</button>
        </div>
        
        <form onSubmit={handleSubmit} className="modal-form">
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

          <div className="modal-field">
            <label htmlFor="card-type">Type</label>
            <select
              id="card-type"
              value={cardType}
              onChange={(e) => setCardType(e.target.value)}
            >
              <option value="basic">Basic</option>
              <option value="cloze">Cloze</option>
              <option value="reverse">Reverse</option>
            </select>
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
              disabled={isSaving || !front.trim()}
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

import React, { useState } from 'react';

function DeckAddModal({ onClose, onSave }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      alert('Deck 이름을 입력해주세요.');
      return;
    }

    setIsSaving(true);
    try {
      await onSave(name.trim(), description.trim());
      onClose();
    } catch (error) {
      console.error('Deck 생성 실패:', error);
      alert('Deck 생성에 실패했습니다.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={handleCancel}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>새 Deck 추가</h2>
          <button className="modal-close-btn" onClick={handleCancel}>✕</button>
        </div>
        
        <form onSubmit={handleSubmit} className="modal-form">
          <div className="modal-field">
            <label htmlFor="deck-name-add">Deck 이름 *</label>
            <input
              id="deck-name-add"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Deck 이름을 입력하세요"
              required
              autoFocus
            />
          </div>

          <div className="modal-field">
            <label htmlFor="deck-description-add">Description</label>
            <textarea
              id="deck-description-add"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Deck 설명을 입력하세요 (선택사항)"
              rows={4}
            />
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
              disabled={isSaving || !name.trim()}
            >
              {isSaving ? '생성 중...' : '생성'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default DeckAddModal;

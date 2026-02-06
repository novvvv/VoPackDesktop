import React, { useState, useEffect } from 'react';

function DeckEditModal({ deckId, deck, onClose, onSave, onDelete }) {
  const [name, setName] = useState(deck?.name || '');
  const [description, setDescription] = useState(deck?.description || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (deck) {
      setName(deck.name || '');
      setDescription(deck.description || '');
    }
  }, [deck]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      alert('Deck 이름을 입력해주세요.');
      return;
    }

    setIsSaving(true);
    try {
      await onSave(deckId, name.trim(), description.trim());
      onClose();
    } catch (error) {
      console.error('Deck 수정 실패:', error);
      alert('Deck 수정에 실패했습니다.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('정말 이 Deck을 삭제하시겠습니까? 포함된 모든 Pack과 카드도 함께 삭제됩니다.')) {
      return;
    }

    setIsDeleting(true);
    try {
      await onDelete(deckId);
      onClose();
    } catch (error) {
      console.error('Deck 삭제 실패:', error);
      alert('Deck 삭제에 실패했습니다.');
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
          <h2>Deck 설정</h2>
          <button className="modal-close-btn" onClick={handleCancel}>✕</button>
        </div>
        
        <form onSubmit={handleSubmit} className="modal-form">
          <div className="modal-field">
            <label htmlFor="deck-name-edit">Deck 이름 *</label>
            <input
              id="deck-name-edit"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Deck 이름을 입력하세요"
              required
            />
          </div>

          <div className="modal-field">
            <label htmlFor="deck-description-edit">Description</label>
            <textarea
              id="deck-description-edit"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Deck 설명을 입력하세요 (선택사항)"
              rows={4}
            />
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
                disabled={isSaving || !name.trim() || isDeleting}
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

export default DeckEditModal;

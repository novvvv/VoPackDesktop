import React, { useState } from 'react';

function PackAddModal({ deckId, onClose, onSave }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState('basic');
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      alert('Pack 이름을 입력해주세요.');
      return;
    }

    setIsSaving(true);
    try {
      await onSave(deckId, name.trim(), description.trim(), type);
      // 성공 후 폼 초기화
      setName('');
      setDescription('');
      setType('basic');
      onClose();
    } catch (error) {
      console.error('Pack 추가 실패:', error);
      alert('Pack 추가에 실패했습니다.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setName('');
    setDescription('');
    setType('basic');
    onClose();
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2>Pack 추가</h2>
          <button className="modal-close-btn" onClick={handleCancel}>✕</button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="modal-field">
            <label htmlFor="pack-name">Pack 이름 *</label>
            <input
              id="pack-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Pack 이름을 입력하세요"
              required
            />
          </div>

          <div className="modal-field">
            <label htmlFor="pack-description">Description</label>
            <textarea
              id="pack-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Pack 설명을 입력하세요 (선택사항)"
              rows={4}
            />
          </div>

          <div className="modal-field">
            <label htmlFor="pack-type">Type *</label>
            <select
              id="pack-type"
              value={type}
              onChange={(e) => setType(e.target.value)}
              required
            >
              <option value="basic">Basic</option>
              <option value="word">Word</option>
              <option value="clozeRich">Cloze Rich</option>
              <option value="multipleChoice">Multiple Choice (4)</option>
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
              disabled={isSaving || !name.trim()}
            >
              {isSaving ? '저장 중...' : '저장'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default PackAddModal;

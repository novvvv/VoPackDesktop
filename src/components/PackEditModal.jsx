import React, { useState, useEffect } from 'react';

function PackEditModal({ packId, pack, onClose, onSave, onDelete, onCSVConnect, onCSVDisconnect }) {
  const [name, setName] = useState(pack?.name || '');
  const [description, setDescription] = useState(pack?.description || '');
  const [type, setType] = useState(pack?.type || 'basic');
  const [csvPath, setCsvPath] = useState(pack?.csv_path || null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isConnectingCSV, setIsConnectingCSV] = useState(false);

  useEffect(() => {
    if (pack) {
      setName(pack.name || '');
      setDescription(pack.description || '');
      setType(pack.type || 'basic');
      setCsvPath(pack.csv_path || null);
    }
  }, [pack]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      alert('Pack 이름을 입력해주세요.');
      return;
    }

    setIsSaving(true);
    try {
      await onSave(packId, name.trim(), description.trim(), type);
      onClose();
    } catch (error) {
      console.error('Pack 수정 실패:', error);
      alert('Pack 수정에 실패했습니다.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCSVConnect = async () => {
    setIsConnectingCSV(true);
    try {
      await onCSVConnect(packId);
      // CSV 연결 성공 후 모달 닫기 (부모 컴포넌트에서 pack 목록 새로고침)
      onClose();
    } catch (error) {
      console.error('CSV 연결 실패:', error);
      alert('CSV 파일 연결에 실패했습니다.');
    } finally {
      setIsConnectingCSV(false);
    }
  };

  const handleCSVDisconnect = async () => {
    if (!confirm('CSV 파일 연결을 해제하시겠습니까?')) {
      return;
    }

    try {
      await onCSVDisconnect(packId);
      // CSV 연결 해제 성공 후 모달 닫기 (부모 컴포넌트에서 pack 목록 새로고침)
      onClose();
    } catch (error) {
      console.error('CSV 연결 해제 실패:', error);
      alert('CSV 파일 연결 해제에 실패했습니다.');
    }
  };

  const handleDelete = async () => {
    if (!confirm('정말 이 Pack을 삭제하시겠습니까? 포함된 모든 카드도 함께 삭제됩니다.')) {
      return;
    }

    setIsDeleting(true);
    try {
      await onDelete(packId);
      onClose();
    } catch (error) {
      console.error('Pack 삭제 실패:', error);
      alert('Pack 삭제에 실패했습니다.');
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
          <h2>Pack 설정</h2>
          <button className="modal-close-btn" onClick={handleCancel}>✕</button>
        </div>
        
        <form onSubmit={handleSubmit} className="modal-form">
          <div className="modal-field">
            <label htmlFor="pack-name-edit">Pack 이름 *</label>
            <input
              id="pack-name-edit"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Pack 이름을 입력하세요"
              required
            />
          </div>

          <div className="modal-field">
            <label htmlFor="pack-description-edit">Description</label>
            <textarea
              id="pack-description-edit"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Pack 설명을 입력하세요 (선택사항)"
              rows={4}
            />
          </div>

          <div className="modal-field">
            <label htmlFor="pack-type-edit">Type *</label>
            <select
              id="pack-type-edit"
              value={type}
              onChange={(e) => setType(e.target.value)}
              required
            >
              <option value="basic">Basic</option>
              <option value="word">Word</option>
            </select>
          </div>

          <div className="modal-field">
            <label>CSV 파일 연동</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {csvPath ? (
                <>
                  <div style={{ fontSize: '12px', color: '#787774', wordBreak: 'break-all' }}>
                    {csvPath}
                  </div>
                  <button
                    type="button"
                    className="modal-cancel-btn"
                    onClick={handleCSVDisconnect}
                    style={{ width: 'auto', alignSelf: 'flex-start' }}
                  >
                    CSV 연결 해제
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="modal-save-btn"
                  onClick={handleCSVConnect}
                  disabled={isConnectingCSV}
                  style={{ width: 'auto', alignSelf: 'flex-start' }}
                >
                  {isConnectingCSV ? '연결 중...' : 'CSV 파일 연결'}
                </button>
              )}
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

export default PackEditModal;

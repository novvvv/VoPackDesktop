import React, { useState, useEffect } from 'react';
import { csvAPI } from '../../api';

function PackEditModal({ packId, pack, onClose, onSave, onDelete, onCSVConnect, onCSVDisconnect, onCSVRefresh }) {
  const [name, setName] = useState(pack?.name || '');
  const [description, setDescription] = useState(pack?.description || '');
  const [type, setType] = useState(pack?.type || 'basic');
  const [csvPath, setCsvPath] = useState(pack?.csv_path || null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isConnectingCSV, setIsConnectingCSV] = useState(false);
  const [showCSVOptions, setShowCSVOptions] = useState(false);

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

  const handleCSVConnectFromFile = async () => {
    setIsConnectingCSV(true);
    try {
      const selectedPath = await csvAPI.selectFile();
      if (!selectedPath) {
        setIsConnectingCSV(false);
        return;
      }
      await onCSVConnect(packId, selectedPath);
      setShowCSVOptions(false);
      // CSV 연결 성공 후 모달 닫기 (부모 컴포넌트에서 pack 목록 새로고침)
      onClose();
    } catch (error) {
      console.error('CSV 연결 실패:', error);
      alert('CSV 파일 연결에 실패했습니다.');
    } finally {
      setIsConnectingCSV(false);
    }
  };

  const handleCSVGenerate = async () => {
    setIsConnectingCSV(true);
    try {
      const defaultFileName = `${pack?.name || 'pack'}.csv`;
      const savePath = await csvAPI.selectSavePath(defaultFileName);
      if (!savePath) {
        setIsConnectingCSV(false);
        return;
      }

      const result = await csvAPI.generateAndConnect(packId, savePath);
      if (result.success) {
        // Pack 목록 새로고침 (연동 표시 업데이트)
        if (onCSVRefresh) {
          await onCSVRefresh();
        }
        setShowCSVOptions(false);
        alert('CSV 파일이 생성되고 연결되었습니다. 파일이 변경되면 자동으로 동기화됩니다.');
        onClose();
      } else {
        alert(result.error || 'CSV 파일 생성에 실패했습니다.');
      }
    } catch (error) {
      console.error('CSV 파일 생성 실패:', error);
      alert('CSV 파일 생성에 실패했습니다.');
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
              <option value="clozeRich">Cloze Rich</option>
              <option value="multipleChoice">Multiple Choice (4)</option>
            </select>
          </div>

          <div className="modal-field">
            <label>CSV 파일 연동</label>
            <div className="csv-connect-section">
              {csvPath ? (
                <>
                  <div className="csv-path-display">
                    <span className="csv-path-text" title={csvPath}>{csvPath}</span>
                  </div>
                  <button
                    type="button"
                    className="modal-btn-secondary"
                    onClick={handleCSVDisconnect}
                  >
                    연결 해제
                  </button>
                </>
              ) : (
                <>
                  {!showCSVOptions ? (
                    <button
                      type="button"
                      className="modal-btn-primary"
                      onClick={() => setShowCSVOptions(true)}
                      disabled={isConnectingCSV}
                    >
                      CSV 파일 연결
                    </button>
                  ) : (
                    <div className="csv-options">
                      <button
                        type="button"
                        className="modal-btn-primary"
                        onClick={handleCSVConnectFromFile}
                        disabled={isConnectingCSV}
                      >
                        {isConnectingCSV ? '연결 중...' : '내 컴퓨터에서 연동'}
                      </button>
                      <button
                        type="button"
                        className="modal-btn-primary"
                        onClick={handleCSVGenerate}
                        disabled={isConnectingCSV}
                      >
                        {isConnectingCSV ? '생성 중...' : 'CSV 연동 파일 생성'}
                      </button>
                      <button
                        type="button"
                        className="modal-btn-secondary"
                        onClick={() => setShowCSVOptions(false)}
                        disabled={isConnectingCSV}
                      >
                        취소
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="modal-btn-danger"
              onClick={handleDelete}
              disabled={isDeleting || isSaving}
            >
              {isDeleting ? '삭제 중...' : '삭제'}
            </button>
            <div className="modal-footer-actions">
              <button
                type="button"
                className="modal-btn-secondary"
                onClick={handleCancel}
                disabled={isSaving || isDeleting}
              >
                취소
              </button>
              <button
                type="submit"
                className="modal-btn-primary"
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

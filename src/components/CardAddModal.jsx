import React, { useState } from 'react';
import { packAPI } from '../api';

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
      if (packType === 'word') {
        await onSave(
          packId,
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
          packId,
          front.trim(),
          back.trim(),
          'basic',
          null, null, null, null, null
        );
      }
      // 성공 후 폼 초기화
      setFront('');
      setBack('');
      setWord('');
      setPronounce('');
      setMean('');
      setExample('');
      setExampleMean('');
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

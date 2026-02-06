import React, { useState, useEffect } from 'react';
import { packAPI } from '../../api';
import CardAddModal from './CardAddModal';

function QuickAddModal({ decks, onClose, onCardAdded }) {
  const [selectedDeckId, setSelectedDeckId] = useState(null);
  const [selectedPackId, setSelectedPackId] = useState(null);
  const [deckPacks, setDeckPacks] = useState({});
  const [expandedDeckId, setExpandedDeckId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showCardAdd, setShowCardAdd] = useState(false);

  // localStorage에서 저장된 선택 정보 불러오기 (자동으로 넘어가지 않음)
  useEffect(() => {
    const savedDeckId = localStorage.getItem('quickAdd_deckId');
    const savedPackId = localStorage.getItem('quickAdd_packId');

    if (savedDeckId && savedPackId) {
      const deckId = parseInt(savedDeckId);
      const packId = parseInt(savedPackId);
      setSelectedDeckId(deckId);
      setSelectedPackId(packId);
      setExpandedDeckId(deckId);
      loadPacks(deckId);
    }
  }, []);

  const loadPacks = async (deckId) => {
    if (deckPacks[deckId]) return;

    setLoading(true);
    try {
      const packs = await packAPI.getByDeckId(deckId);
      setDeckPacks(prev => ({ ...prev, [deckId]: packs }));
    } catch (error) {
      console.error('Pack 로드 실패:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleDeck = (deckId) => {
    if (expandedDeckId === deckId) {
      setExpandedDeckId(null);
    } else {
      setExpandedDeckId(deckId);
      loadPacks(deckId);
    }
  };

  const handlePackSelect = (packId, deckId) => {
    setSelectedDeckId(deckId);
    setSelectedPackId(packId);
    // localStorage에 저장
    localStorage.setItem('quickAdd_deckId', deckId.toString());
    localStorage.setItem('quickAdd_packId', packId.toString());
  };

  const handleStart = () => {
    if (selectedPackId) {
      setShowCardAdd(true);
    }
  };

  // 선택된 팩 이름 가져오기
  const getSelectedPackName = () => {
    if (!selectedDeckId || !selectedPackId) return null;
    const packs = deckPacks[selectedDeckId] || [];
    const pack = packs.find(p => p.id === selectedPackId);
    return pack ? pack.name : null;
  };

  const getSelectedDeckName = () => {
    if (!selectedDeckId) return null;
    const deck = decks.find(d => d.id === selectedDeckId);
    return deck ? deck.name : null;
  };

  if (showCardAdd && selectedPackId) {
    return (
      <CardAddModal
        packId={selectedPackId}
        onClose={() => {
          setShowCardAdd(false);
          onClose();
        }}
        onSave={async (packId, front, back, cardType, word, pronounce, mean, example, exampleMean) => {
          if (onCardAdded) {
            await onCardAdded(packId, front, back, cardType, word, pronounce, mean, example, exampleMean);
          }
          setShowCardAdd(false);
          onClose();
        }}
      />
    );
  }

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0, 0, 0, 0.25)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 99999
    }} onClick={onClose}>
      <div style={{
        background: 'var(--bg-primary)',
        width: '100%',
        maxWidth: '380px',
        maxHeight: '60vh',
        display: 'flex',
        flexDirection: 'column'
      }} onClick={e => e.stopPropagation()}>

        {/* 헤더 */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '12px 16px'
        }}>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '12px',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              padding: 0
            }}
          >
            ✕ 취소
          </button>
          {selectedPackId && (
            <button
              onClick={handleStart}
              style={{
                background: 'none',
                border: 'none',
                fontSize: '12px',
                fontWeight: 500,
                color: 'var(--accent-primary)',
                cursor: 'pointer',
                padding: 0
              }}
            >
              추가 →
            </button>
          )}
        </div>

        {/* 선택 정보 */}
        <div style={{ padding: '0 16px 16px', textAlign: 'center' }}>
          {selectedPackId && getSelectedDeckName() && getSelectedPackName() ? (
            <div style={{ fontSize: '13px', color: 'var(--text-primary)' }}>
              {getSelectedDeckName()} › {getSelectedPackName()}
            </div>
          ) : (
            <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              팩을 선택하세요
            </div>
          )}
        </div>

        {/* 덱/팩 리스트 */}
        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: '0 16px 16px'
        }}>
          {decks.length === 0 ? (
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center' }}>
              덱이 없습니다
            </div>
          ) : (
            decks.map(deck => (
              <div key={deck.id}>
                <div
                  onClick={() => toggleDeck(deck.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    padding: '8px 0',
                    cursor: 'pointer'
                  }}
                >
                  <span style={{ fontSize: '8px', color: 'var(--text-muted)', width: '14px' }}>
                    {expandedDeckId === deck.id ? '▼' : '▶'}
                  </span>
                  <span style={{ fontSize: '13px', color: 'var(--text-primary)' }}>
                    {deck.name}
                  </span>
                </div>

                {expandedDeckId === deck.id && (
                  <div style={{ paddingLeft: '14px' }}>
                    {loading ? (
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', padding: '6px 0' }}>...</div>
                    ) : (deckPacks[deck.id] || []).length === 0 ? (
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', padding: '6px 0' }}>Pack 없음</div>
                    ) : (
                      (deckPacks[deck.id] || []).map(pack => (
                        <div
                          key={pack.id}
                          onClick={() => handlePackSelect(pack.id, deck.id)}
                          style={{
                            padding: '6px 0',
                            fontSize: '12px',
                            color: selectedPackId === pack.id ? 'var(--text-title)' : 'var(--text-secondary)',
                            fontWeight: selectedPackId === pack.id ? 500 : 400,
                            cursor: 'pointer'
                          }}
                        >
                          {selectedPackId === pack.id ? '• ' : ''}{pack.name}
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default QuickAddModal;

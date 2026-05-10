import React, { useCallback, useEffect, useState } from 'react';
import { deckAPI, cardAPI } from '../../api';
import MemorizationResumeBar from '../MemorizationResumeBar';

function MemorizationStatusView({ refreshTrigger = 0, memSessionPreview, onResumeMemorization }) {
  const [deckStats, setDeckStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [localTick, setLocalTick] = useState(0);
  const [lastLoadedAt, setLastLoadedAt] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const decks = await deckAPI.getAll();
      const data = [];
      for (const deck of decks) {
        const cards = await cardAPI.getByDeckId(deck.id);
        const memorized = cards.filter((c) => c.memorization_status === 1);
        const notMemorized = cards.filter((c) => c.memorization_status !== 1);
        data.push({
          deckId: deck.id,
          deckName: deck.name,
          total: cards.length,
          memorized,
          notMemorized
        });
      }
      setDeckStats(data);
      setLastLoadedAt(new Date());
    } catch (err) {
      console.error('[MemorizationStatusView] load 실패:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, refreshTrigger, localTick]);

  const cardLabel = (card) => card.word || card.title || card.front || '(제목 없음)';

  const renderCardList = (list, emptyColor) => {
    if (list.length === 0) {
      return <div style={{ opacity: 0.6, padding: '6px 0' }}>없음</div>;
    }
    return list.map((card) => (
      <div
        key={card.id}
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '8px',
          padding: '6px 8px',
          borderRadius: '6px',
          background: 'var(--surface-subtle, rgba(0,0,0,0.03))',
          marginBottom: '4px'
        }}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {cardLabel(card)}
        </span>
        <span style={{ fontSize: '11px', opacity: 0.65 }}>
          {card.pack_name || `#${card.pack_id}`} · status={String(card.memorization_status)}
        </span>
      </div>
    ));
  };

  return (
    <div className="main-content">
      <MemorizationResumeBar preview={memSessionPreview} onResume={onResumeMemorization} />
      <div className="content-header" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '12px' }}>
        <div>
          <div className="content-title">암기 상태 보기</div>
          <div className="content-description">
            덱별로 외운 단어 / 안외운 단어를 확인할 수 있습니다.
            {lastLoadedAt && (
              <span style={{ marginLeft: '8px', fontSize: '12px', opacity: 0.65 }}>
                마지막 업데이트: {lastLoadedAt.toLocaleTimeString()}
              </span>
            )}
          </div>
        </div>
        <button
          className="game-mode-hint-btn"
          onClick={() => setLocalTick((v) => v + 1)}
          disabled={loading}
          style={{ whiteSpace: 'nowrap' }}
        >
          {loading ? '불러오는 중...' : '새로고침'}
        </button>
      </div>

      <div style={{ padding: '16px 24px' }}>
        {loading && deckStats.length === 0 ? (
          <div>암기 상태 로딩 중...</div>
        ) : deckStats.length === 0 ? (
          <div>덱이 아직 없습니다.</div>
        ) : (
          deckStats.map((deck) => (
            <div key={deck.deckId} style={{ marginBottom: '24px' }}>
              <h3 style={{ marginBottom: '10px', display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                <span>{deck.deckName}</span>
                <span style={{ fontSize: '12px', opacity: 0.65, fontWeight: 400 }}>
                  총 {deck.total}장
                </span>
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div style={{ border: '1px solid var(--border-light)', borderRadius: '6px', padding: '12px' }}>
                  <div style={{ fontWeight: 600, marginBottom: '8px', color: '#0F1A2B', fontSize: '12px', letterSpacing: '0.3px' }}>
                    외움 · {deck.memorized.length}
                  </div>
                  {renderCardList(deck.memorized, '#0F1A2B')}
                </div>
                <div style={{ border: '1px solid var(--border-light)', borderRadius: '6px', padding: '12px' }}>
                  <div style={{ fontWeight: 600, marginBottom: '8px', color: '#64748b', fontSize: '12px', letterSpacing: '0.3px' }}>
                    안외움 · {deck.notMemorized.length}
                  </div>
                  {renderCardList(deck.notMemorized, '#64748b')}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default MemorizationStatusView;

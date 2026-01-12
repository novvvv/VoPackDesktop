import React, { useState } from 'react';

// Pack 선택 화면
function PackSelector({ packs, onSelectPack, onCancel }) {
  const [selectedPacks, setSelectedPacks] = useState([]);

  const togglePack = (packId) => {
    setSelectedPacks(prev => 
      prev.includes(packId) 
        ? prev.filter(id => id !== packId)
        : [...prev, packId]
    );
  };

  const handleStart = () => {
    if (selectedPacks.length > 0) {
      onSelectPack(selectedPacks);
    }
  };

  const selectAll = () => {
    setSelectedPacks(packs.map(p => p.id));
  };

  const deselectAll = () => {
    setSelectedPacks([]);
  };

  return (
    <div className="study-mode-overlay">
      <div className="study-pack-selector">
        <div className="study-header">
          <h2>학습할 Pack 선택</h2>
          <button className="study-close-btn" onClick={onCancel}>✕</button>
        </div>
        
        <div className="study-select-actions">
          <button onClick={selectAll} className="study-select-btn">전체 선택</button>
          <button onClick={deselectAll} className="study-select-btn">전체 해제</button>
        </div>
        
        <div className="study-pack-list">
          {packs.length === 0 ? (
            <div className="study-empty">이 덱에 Pack이 없습니다.</div>
          ) : (
            packs.map(pack => (
              <label key={pack.id} className="study-pack-item">
                <input 
                  type="checkbox"
                  checked={selectedPacks.includes(pack.id)}
                  onChange={() => togglePack(pack.id)}
                />
                <span className="study-pack-name">{pack.name}</span>
                {pack.description && (
                  <span className="study-pack-desc">{pack.description}</span>
                )}
              </label>
            ))
          )}
        </div>
        
        <div className="study-footer">
          <button className="study-cancel-btn" onClick={onCancel}>취소</button>
          <button 
            className="study-start-btn" 
            onClick={handleStart}
            disabled={selectedPacks.length === 0}
          >
            학습 시작 ({selectedPacks.length}개 선택됨)
          </button>
        </div>
      </div>
    </div>
  );
}

// 플래시카드 학습 화면
function Flashcard({ cards, onExit }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showBack, setShowBack] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [showPronounce, setShowPronounce] = useState(false);
  const [showMean, setShowMean] = useState(false);

  if (cards.length === 0) {
    return (
      <div className="study-mode-overlay">
        <div className="flashcard-container">
          <div className="flashcard-empty">
            <h2>선택한 Pack에 카드가 없습니다.</h2>
            <button className="study-exit-btn" onClick={onExit}>돌아가기</button>
          </div>
        </div>
      </div>
    );
  }

  if (completed) {
    return (
      <div className="study-mode-overlay">
        <div className="flashcard-container">
          <div className="flashcard-complete">
            <div className="complete-icon">🎉</div>
            <h2>학습 완료!</h2>
            <p>총 {cards.length}개의 카드를 학습했습니다.</p>
            <div className="complete-actions">
              <button className="study-restart-btn" onClick={() => {
                setCurrentIndex(0);
                setShowBack(false);
                setCompleted(false);
              }}>
                다시 학습하기
              </button>
              <button className="study-exit-btn" onClick={onExit}>
                종료
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const currentCard = cards[currentIndex];
  const progress = ((currentIndex + 1) / cards.length) * 100;
  const isWordType = currentCard?.card_type === 'word';
  const hasPronounce = currentCard?.pronounce && currentCard.pronounce.trim();
  const hasMean = currentCard?.mean && currentCard.mean.trim(); // 의미는 필수이므로 항상 true

  const handleNext = () => {
    if (currentIndex < cards.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setShowBack(false);
      setShowPronounce(false);
      setShowMean(false);
    } else {
      setCompleted(true);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
      setShowBack(false);
      setShowPronounce(false);
      setShowMean(false);
    }
  };

  const handleFlip = () => {
    setShowBack(prev => !prev);
  };

  const handlePronounceClick = () => {
    setShowPronounce(true);
  };

  const handleMeanClick = () => {
    setShowMean(true);
  };

  return (
    <div className="study-mode-overlay">
      <div className="flashcard-container">
        <div className="flashcard-header">
          <button className="study-exit-btn-small" onClick={onExit}>✕ 종료</button>
          <div className="flashcard-progress-info">
            {currentIndex + 1} / {cards.length}
          </div>
        </div>
        
        <div className="flashcard-progress-bar">
          <div 
            className="flashcard-progress-fill" 
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flashcard-card">
          <div className="flashcard-content-area">
            {isWordType ? (
              <>
                <div className="flashcard-word-main">
                  <div className="flashcard-word">{currentCard.word || currentCard.front}</div>
                  {currentCard.example && (
                    <div className="flashcard-example">{currentCard.example}</div>
                  )}
                </div>
                
                {showPronounce && hasPronounce && (
                  <div className="flashcard-pronounce">
                    <div className="flashcard-pronounce-label">발음</div>
                    <div className="flashcard-pronounce-content">{currentCard.pronounce}</div>
                  </div>
                )}
                
                {showMean && (
                  <div className="flashcard-mean-section">
                    {hasMean && (
                      <div className="flashcard-mean">
                        <div className="flashcard-mean-label">의미</div>
                        <div className="flashcard-mean-content">{currentCard.mean}</div>
                      </div>
                    )}
                    {currentCard.example && currentCard.example_mean && (
                      <div className="flashcard-example-mean">
                        <div className="flashcard-example-mean-label">예문 뜻</div>
                        <div className="flashcard-example-mean-content">{currentCard.example_mean}</div>
                      </div>
                    )}
                  </div>
                )}
                
                <div className="flashcard-word-buttons">
                  <button
                    className={`flashcard-word-btn ${!hasPronounce ? 'disabled' : ''}`}
                    onClick={handlePronounceClick}
                    disabled={!hasPronounce}
                  >
                    발음
                  </button>
                  <button
                    className="flashcard-word-btn"
                    onClick={handleMeanClick}
                  >
                    의미
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flashcard-label">{showBack ? 'Back' : 'Front'}</div>
                <div className="flashcard-content">
                  {showBack ? currentCard.back : currentCard.front}
                </div>
                <button 
                  className="flashcard-flip-btn"
                  onClick={handleFlip}
                >
                  {showBack ? '앞면 보기' : '뒷면 보기'}
                </button>
              </>
            )}
          </div>
        </div>

        <div className="flashcard-navigation">
          <button 
            className="flashcard-nav-btn prev" 
            onClick={handlePrev}
            disabled={currentIndex === 0}
          >
            ← 이전
          </button>
          <button 
            className="flashcard-nav-btn next" 
            onClick={handleNext}
          >
            {currentIndex === cards.length - 1 ? '완료' : '다음 →'}
          </button>
        </div>
      </div>
    </div>
  );
}

// 메인 학습 모드 컴포넌트
function StudyMode({ deck, packs, onExit, loadCardsForPacks }) {
  const [studyPhase, setStudyPhase] = useState('select'); // 'select' | 'study'
  const [studyCards, setStudyCards] = useState([]);
  const [loading, setLoading] = useState(false);

  const handlePackSelect = async (selectedPackIds) => {
    setLoading(true);
    try {
      const cards = await loadCardsForPacks(selectedPackIds);
      // 카드 셔플
      const shuffled = [...cards].sort(() => Math.random() - 0.5);
      setStudyCards(shuffled);
      setStudyPhase('study');
    } catch (error) {
      console.error('카드 로드 실패:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="study-mode-overlay">
        <div className="study-loading">
          <div className="loading-spinner"></div>
          <p>카드를 불러오는 중...</p>
        </div>
      </div>
    );
  }

  if (studyPhase === 'select') {
    return (
      <PackSelector 
        packs={packs}
        onSelectPack={handlePackSelect}
        onCancel={onExit}
      />
    );
  }

  return (
    <Flashcard 
      cards={studyCards}
      onExit={onExit}
    />
  );
}

export default StudyMode;


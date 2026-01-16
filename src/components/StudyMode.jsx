import React, { useState } from 'react';
import { cardAPI } from '../api';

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

// 플래시카드 학습 화면 (SM2 알고리즘 기반)
function Flashcard({ cards, onExit }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showBack, setShowBack] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [showPronounce, setShowPronounce] = useState(false);
  const [showMean, setShowMean] = useState(false);
  const [showQualityButtons, setShowQualityButtons] = useState(false);
  const [isReviewing, setIsReviewing] = useState(false);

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
    setShowBack(prev => {
      const newShowBack = !prev;
      // 뒷면을 보면 Quality 버튼 표시
      if (newShowBack) {
        setShowQualityButtons(true);
      }
      return newShowBack;
    });
  };

  const handlePronounceClick = () => {
    setShowPronounce(true);
  };

  const handleMeanClick = () => {
    setShowMean(true);
    setShowQualityButtons(true); // 의미를 보면 Quality 버튼 표시
  };

  // Quality 선택 핸들러 (SM2 알고리즘 적용)
  const handleQualitySelect = async (quality) => {
    if (isReviewing) return; // 이미 처리 중이면 무시
    
    const currentCard = cards[currentIndex];
    if (!currentCard) return;

    setIsReviewing(true);
    try {
      // SM2 알고리즘으로 카드 복습 처리
      await cardAPI.review(currentCard.id, quality);
      
      // 다음 카드로 이동
      if (currentIndex < cards.length - 1) {
        setCurrentIndex(prev => prev + 1);
        setShowBack(false);
        setShowPronounce(false);
        setShowMean(false);
        setShowQualityButtons(false);
      } else {
        // 마지막 카드 - 학습 완료
        setCompleted(true);
      }
    } catch (error) {
      console.error('카드 복습 처리 실패:', error);
      alert('복습 처리 중 오류가 발생했습니다.');
    } finally {
      setIsReviewing(false);
    }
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

        {/* Quality 버튼 (SM2 알고리즘 2단계) - 항상 표시 */}
        <div className="flashcard-quality-buttons">
          <div className="quality-btn-group">
            {/* 기존 5단계 버튼 (주석처리 - 롤백용) */}
            {/* 
            <button className="quality-btn quality-1" onClick={() => showQualityButtons && handleQualitySelect(1)} disabled={!showQualityButtons || isReviewing}>모름</button>
            <button className="quality-btn quality-2" onClick={() => showQualityButtons && handleQualitySelect(2)} disabled={!showQualityButtons || isReviewing}>어려움</button>
            <button className="quality-btn quality-3" onClick={() => showQualityButtons && handleQualitySelect(3)} disabled={!showQualityButtons || isReviewing}>정답</button>
            <button className="quality-btn quality-4" onClick={() => showQualityButtons && handleQualitySelect(4)} disabled={!showQualityButtons || isReviewing}>쉬움</button>
            <button className="quality-btn quality-5" onClick={() => showQualityButtons && handleQualitySelect(5)} disabled={!showQualityButtons || isReviewing}>매우쉬움</button>
            */}
            
            {/* 새로운 2단계 버튼 */}
            <button
              className="quality-btn quality-wrong"
              onClick={() => showQualityButtons && handleQualitySelect(0)}
              disabled={!showQualityButtons || isReviewing}
            >
              모름
            </button>
            <button
              className="quality-btn quality-correct"
              onClick={() => showQualityButtons && handleQualitySelect(1)}
              disabled={!showQualityButtons || isReviewing}
            >
              정답
            </button>
          </div>
        </div>

        {/* 기본 네비게이션 (Quality 버튼이 없을 때만 표시) */}
        {!showQualityButtons && (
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
        )}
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
      // SM2 알고리즘: 복습할 카드만 가져오기
      const allDueCards = [];
      for (const packId of selectedPackIds) {
        const dueCards = await cardAPI.getDueCards(packId);
        allDueCards.push(...dueCards);
      }
      
      if (allDueCards.length === 0) {
        alert('선택한 Pack에 복습할 카드가 없습니다.');
        setLoading(false);
        return;
      }
      
      // 카드 셔플
      const shuffled = [...allDueCards].sort(() => Math.random() - 0.5);
      setStudyCards(shuffled);
      setStudyPhase('study');
    } catch (error) {
      console.error('카드 로드 실패:', error);
      alert('카드를 불러오는 중 오류가 발생했습니다.');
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


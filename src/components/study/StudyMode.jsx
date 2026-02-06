import React, { useState, useEffect } from 'react';
import { cardAPI, packAPI, deckAPI } from '../../api';

// IndexedDB 설정
const DB_NAME = 'vopack_study';
const DB_VERSION = 1;
const STORE_NAME = 'study_selection';

// IndexedDB 초기화
function initDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
  });
}

// 저장된 선택 상태 불러오기
async function loadSavedSelection() {
  try {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get('selection');

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const result = request.result;
        resolve(result || { selectedDeckId: null, selectedPackIds: [] });
      };
    });
  } catch (error) {
    console.error('선택 상태 불러오기 실패:', error);
    return { selectedDeckId: null, selectedPackIds: [] };
  }
}

// 선택 상태 저장
async function saveSelection(selectedDeckId, selectedPackIds) {
  try {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.put({
        selectedDeckId,
        selectedPackIds
      }, 'selection');

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  } catch (error) {
    console.error('선택 상태 저장 실패:', error);
  }
}

// Deck/Pack 선택 화면 (계층 구조)
function DeckPackSelector({ decks, onStart, onCancel }) {
  const [selectedDeckId, setSelectedDeckId] = useState(null);
  const [selectedPackIds, setSelectedPackIds] = useState([]);
  const [expandedDeckId, setExpandedDeckId] = useState(null);
  const [deckPacks, setDeckPacks] = useState({}); // { deckId: [packs] }
  const [dueCardCounts, setDueCardCounts] = useState({}); // { packId: count }
  const [loading, setLoading] = useState(false);
  const [totalDueCards, setTotalDueCards] = useState(0);

  // 저장된 선택 상태 불러오기 및 Pack 데이터 로드
  useEffect(() => {
    const loadSavedData = async () => {
      const saved = await loadSavedSelection();
      if (saved.selectedDeckId) {
        setSelectedDeckId(saved.selectedDeckId);
        setExpandedDeckId(saved.selectedDeckId);
        setSelectedPackIds(saved.selectedPackIds || []);

        // 저장된 Deck의 Pack 목록도 함께 로드
        setLoading(true);
        try {
          const packs = await packAPI.getByDeckId(saved.selectedDeckId);
          setDeckPacks(prev => ({ ...prev, [saved.selectedDeckId]: packs }));

          // 각 Pack의 복습할 카드 수 계산
          const counts = {};
          for (const pack of packs) {
            const dueCards = await cardAPI.getDueCards(pack.id);
            counts[pack.id] = dueCards.length;
          }
          setDueCardCounts(prev => ({ ...prev, ...counts }));
        } catch (error) {
          console.error('저장된 Pack 로드 실패:', error);
        } finally {
          setLoading(false);
        }
      }
    };

    loadSavedData();
  }, []);

  // 선택 상태가 변경되면 저장
  useEffect(() => {
    if (selectedDeckId !== null) {
      saveSelection(selectedDeckId, selectedPackIds).catch(error => {
        console.error('선택 상태 저장 실패:', error);
      });
    }
  }, [selectedDeckId, selectedPackIds]);

  // Deck 확장/축소 토글
  const toggleDeck = async (deckId) => {
    if (expandedDeckId === deckId) {
      // 이미 열려있으면 닫기
      setExpandedDeckId(null);
    } else {
      // 새로 열기
      setExpandedDeckId(deckId);
      setSelectedDeckId(deckId);

      // Pack 목록 로드 (캐시되어 있지 않으면)
      if (!deckPacks[deckId]) {
        setLoading(true);
        try {
          const packs = await packAPI.getByDeckId(deckId);
          setDeckPacks(prev => ({ ...prev, [deckId]: packs }));

          // 각 Pack의 복습할 카드 수 계산
          const counts = {};
          for (const pack of packs) {
            const dueCards = await cardAPI.getDueCards(pack.id);
            counts[pack.id] = dueCards.length;
          }
          setDueCardCounts(prev => ({ ...prev, ...counts }));
        } catch (error) {
          console.error('Pack 로드 실패:', error);
        } finally {
          setLoading(false);
        }
      }
    }
  };

  // Pack 선택/해제
  const togglePack = (packId, deckId) => {
    // Deck가 변경되면 선택 초기화
    if (selectedDeckId !== deckId) {
      setSelectedDeckId(deckId);
      setSelectedPackIds([packId]);
    } else {
      setSelectedPackIds(prev =>
        prev.includes(packId)
          ? prev.filter(id => id !== packId)
          : [...prev, packId]
      );
    }
  };

  // 전체 선택/해제
  const selectAllPacks = (deckId) => {
    const packs = deckPacks[deckId] || [];
    setSelectedDeckId(deckId);
    setSelectedPackIds(packs.map(p => p.id));
  };

  const deselectAllPacks = () => {
    setSelectedPackIds([]);
  };

  // 선택된 Pack의 총 학습할 카드 수 계산
  useEffect(() => {
    let total = 0;
    for (const packId of selectedPackIds) {
      total += dueCardCounts[packId] || 0;
    }
    setTotalDueCards(total);
  }, [selectedPackIds, dueCardCounts]);

  // 학습 시작
  const handleStart = () => {
    if (selectedPackIds.length > 0 && totalDueCards > 0) {
      onStart(selectedPackIds);
    }
  };

  return (
    <div className="study-mode-overlay">
      <div className="study-selector-container">
        <div className="study-header">
          <h2>자동 학습</h2>
          <button className="study-close-btn" onClick={onCancel}>✕</button>
        </div>

        {/* 학습할 단어 수 표시 */}
        <div className="study-summary">
          <div className="study-summary-count">{totalDueCards}</div>
          <div className="study-summary-label">학습할 단어</div>
        </div>

        {/* 학습 시작 버튼 */}
        <button
          className="study-start-btn-large"
          onClick={handleStart}
          disabled={selectedPackIds.length === 0 || totalDueCards === 0}
        >
          학습 시작
        </button>

        {/* Deck/Pack 선택 영역 */}
        <div className="study-deck-list">
          <div className="study-section-header">
            <span>학습할 Deck 선택</span>
            {selectedDeckId && expandedDeckId && (
              <div className="study-select-actions-inline">
                <button onClick={() => selectAllPacks(expandedDeckId)} className="study-select-btn-small">전체 선택</button>
                <button onClick={deselectAllPacks} className="study-select-btn-small">전체 해제</button>
              </div>
            )}
          </div>

          {decks.length === 0 ? (
            <div className="study-empty">덱이 없습니다.</div>
          ) : (
            decks.map(deck => (
              <div key={deck.id} className="study-deck-item">
                {/* Deck 헤더 (토글) */}
                <div
                  className={`study-deck-header ${expandedDeckId === deck.id ? 'expanded' : ''}`}
                  onClick={() => toggleDeck(deck.id)}
                >
                  <span className="study-deck-toggle">
                    {expandedDeckId === deck.id ? '▼' : '▶'}
                  </span>
                  <span className="study-deck-name">{deck.name}</span>
                  {deck.description && (
                    <span className="study-deck-desc">{deck.description}</span>
                  )}
                </div>

                {/* Pack 목록 (확장 시 표시) */}
                {expandedDeckId === deck.id && (
                  <div className="study-pack-list-nested">
                    {loading ? (
                      <div className="study-loading-inline">로딩 중...</div>
                    ) : (
                      (deckPacks[deck.id] || []).length === 0 ? (
                        <div className="study-empty-inline">Pack이 없습니다.</div>
                      ) : (
                        (deckPacks[deck.id] || []).map(pack => (
                          <label key={pack.id} className="study-pack-item-nested">
                            <input
                              type="checkbox"
                              checked={selectedPackIds.includes(pack.id)}
                              onChange={() => togglePack(pack.id, deck.id)}
                            />
                            <span className="study-pack-name">{pack.name}</span>
                            <span className="study-pack-due-count">
                              {dueCardCounts[pack.id] !== undefined
                                ? `${dueCardCounts[pack.id]}개`
                                : '...'}
                            </span>
                          </label>
                        ))
                      )
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        <div className="study-footer">
          <button className="study-cancel-btn" onClick={onCancel}>취소</button>
        </div>
      </div>
    </div>
  );
}

// 플래시카드 학습 화면 (SM2 알고리즘 기반)
function Flashcard({ cards, onExit, onCardReviewed }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showBack, setShowBack] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [showPronounce, setShowPronounce] = useState(false);
  const [showMean, setShowMean] = useState(false);
  const [isReviewing, setIsReviewing] = useState(false);

  // 학습 통계
  const [startTime] = useState(Date.now());
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);

  // 중간 종료 시 통계 표시
  const [showExitStats, setShowExitStats] = useState(false);

  if (cards.length === 0) {
    return (
      <div className="study-mode-overlay">
        <div className="flashcard-container">
          <div className="flashcard-empty">
            <h2>학습할 카드가 없습니다</h2>
            <p>선택한 Pack에 복습할 카드가 없습니다.</p>
            <button className="study-exit-btn" onClick={onExit}>돌아가기</button>
          </div>
        </div>
      </div>
    );
  }

  // 통계 화면 렌더링 함수 (완료/중간종료 공용)
  const renderStatsScreen = (isEarlyExit = false) => {
    const elapsedTime = Math.floor((Date.now() - startTime) / 1000);
    const minutes = Math.floor(elapsedTime / 60);
    const seconds = elapsedTime % 60;
    const totalAnswered = correctCount + wrongCount;
    const accuracy = totalAnswered > 0 ? Math.round((correctCount / totalAnswered) * 100) : 0;
    const avgTimePerCard = totalAnswered > 0 ? Math.round(elapsedTime / totalAnswered) : 0;
    const remainingCards = cards.length - totalAnswered;

    return (
      <div className="study-mode-overlay">
        <div className="flashcard-container flashcard-complete-container">
          <div className="flashcard-complete">
            <div className="complete-header">
              <h2>{isEarlyExit ? '학습 중단' : '학습 완료'}</h2>
            </div>

            <div className="complete-stats">
              <div className="complete-stat-row">
                <div className="complete-stat-item">
                  <span className="stat-value">{totalAnswered}</span>
                  <span className="stat-label">학습한 카드</span>
                </div>
                <div className="complete-stat-item">
                  <span className="stat-value">{minutes > 0 ? `${minutes}분 ${seconds}초` : `${seconds}초`}</span>
                  <span className="stat-label">학습 시간</span>
                </div>
              </div>

              {totalAnswered > 0 && (
                <div className="complete-stat-row">
                  <div className="complete-stat-item correct">
                    <span className="stat-value">{correctCount}</span>
                    <span className="stat-label">정답</span>
                  </div>
                  <div className="complete-stat-item wrong">
                    <span className="stat-value">{wrongCount}</span>
                    <span className="stat-label">오답</span>
                  </div>
                </div>
              )}

              {totalAnswered > 0 && (
                <div className="complete-stat-summary">
                  <div className="accuracy-bar">
                    <div className="accuracy-fill" style={{ width: `${accuracy}%` }}></div>
                  </div>
                  <div className="accuracy-text">
                    <span>정답률</span>
                    <span className="accuracy-value">{accuracy}%</span>
                  </div>
                  <div className="avg-time">
                    카드당 평균 {avgTimePerCard}초
                  </div>
                </div>
              )}

              {isEarlyExit && remainingCards > 0 && (
                <div className="remaining-info">
                  남은 카드: {remainingCards}개
                </div>
              )}
            </div>

            <div className="complete-actions">
              {isEarlyExit ? (
                <>
                  <button className="study-restart-btn" onClick={() => setShowExitStats(false)}>
                    계속 학습
                  </button>
                  <button className="study-exit-btn" onClick={() => {
                    if (onCardReviewed) onCardReviewed();
                    onExit();
                  }}>
                    종료
                  </button>
                </>
              ) : (
                <>
                  <button className="study-restart-btn" onClick={() => {
                    setCurrentIndex(0);
                    setShowBack(false);
                    setCompleted(false);
                    setCorrectCount(0);
                    setWrongCount(0);
                    setShowPronounce(false);
                    setShowMean(false);
                  }}>
                    다시 학습하기
                  </button>
                  <button className="study-exit-btn" onClick={onExit}>
                    종료
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // 중간 종료 통계 화면
  if (showExitStats) {
    return renderStatsScreen(true);
  }

  // 완료 화면
  if (completed) {
    return renderStatsScreen(false);
  }

  const currentCard = cards[currentIndex];
  const progress = ((currentIndex + 1) / cards.length) * 100;
  const isWordType = currentCard?.card_type === 'word';
  const hasPronounce = currentCard?.pronounce && currentCard.pronounce.trim();
  const hasMean = currentCard?.mean && currentCard.mean.trim();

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

  const handleQualitySelect = async (quality) => {
    if (isReviewing) return;

    const currentCard = cards[currentIndex];
    if (!currentCard) return;

    setIsReviewing(true);
    try {
      await cardAPI.review(currentCard.id, quality);

      // 정답/오답 카운트 업데이트
      if (quality === 1) {
        setCorrectCount(prev => prev + 1);
      } else {
        setWrongCount(prev => prev + 1);
      }

      const isLastCard = currentIndex >= cards.length - 1;

      if (!isLastCard) {
        setCurrentIndex(prev => prev + 1);
        setShowBack(false);
        setShowPronounce(false);
        setShowMean(false);
      } else {
        // 마지막 카드일 때만 통계 갱신
        if (onCardReviewed) {
          onCardReviewed();
        }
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
          <button className="study-exit-btn-small" onClick={() => setShowExitStats(true)}>✕ 종료</button>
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

        <div className="flashcard-quality-buttons">
          <div className="quality-btn-group">
            <button
              className="quality-btn quality-wrong"
              onClick={() => handleQualitySelect(0)}
              disabled={isReviewing}
            >
              모름
            </button>
            <button
              className="quality-btn quality-correct"
              onClick={() => handleQualitySelect(1)}
              disabled={isReviewing}
            >
              알고있음
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// 메인 학습 모드 컴포넌트
function StudyMode({ decks, onExit, onCardReviewed }) {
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
      <DeckPackSelector
        decks={decks}
        onStart={handlePackSelect}
        onCancel={onExit}
      />
    );
  }

  return (
    <Flashcard
      cards={studyCards}
      onExit={onExit}
      onCardReviewed={onCardReviewed}
    />
  );
}

export default StudyMode;

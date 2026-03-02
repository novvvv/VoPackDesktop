import React, { useState, useEffect } from 'react';
import { cardAPI, packAPI, systemAPI } from '../../api';
import StudyCandleChart from '../charts/StudyCandleChart';
import WeeklyAddedWordsChart from '../charts/WeeklyAddedWordsChart';

// Deck/Pack 선택 화면 (계층 구조)
function DeckPackSelector({ decks, onStart, onCancel }) {


    const [selectedPackIds, setSelectedPackIds] = useState(() => {
        const lastSelected = localStorage.getItem('gameMode_lastSelectedPackIds');

        // * lastSelected 정보가 있다면 직렬화하여 반환 * 
        if (lastSelected) {
            try {
                return JSON.parse(lastSelected);
            }
            catch (error) {
                return [];
            }
        }
        return [];
    });
    const [selectedDeckId, setSelectedDeckId] = useState(null);
    const [expandedDeckIds, setExpandedDeckIds] = useState([]);
    // 학습모드에서 펼쳐진 덱 정보를 저장할 배열
    const [deckPacks, setDeckPacks] = useState({}); // { deckId: [packs] }
    const [dueCardCounts, setDueCardCounts] = useState({}); // { packId: count }
    const [loading, setLoading] = useState(false);
    const [totalDueCards, setTotalDueCards] = useState(0);

    // Note1. 기존에 선택된 팩 정보를 확인해 자동 토글 
    // 기존에 선택했던 팩이 있는 덱 리스트를 탐색해 데이터를 로드한다
    useEffect(() => {
        if (selectedPackIds.length > 0 && decks.length > 0) {
            const restoreSelection = async () => {
                for (const deck of decks) {
                    try {

                        // 현재 선택된 덱의 목록을 API로 호출한 뒤 selectedPackIds에 포함된 팩이
                        // 정말 목록에 있는지 검증한다. 

                        const packs = await packAPI.getByDeckId(deck.id); // 현재 선택된 덱의 목록을 API로 호출
                        const hasSelectedPack = packs.some(pack => selectedPackIds.includes(pack.id));

                        // packs.some -> 배열의 요소 중 하나라도 조건을 만족하면 true, 
                        // 모두 만족하지 않으면 false 
                        // packs 배열의 원소중 하나라도 selectedPacksId에 포함되어 있는지 확인한다. 
                        // selectedPacksIds = 이전에 사용자가 선택했던 팩의 목록 

                        if (hasSelectedPack) {

                            // UI에 표시하기 위해서 팩 목록을 저장한다. 
                            setDeckPacks(prev => ({ ...prev, [deck.id]: packs }));

                            // 모든 복습할 카드의 수를 계산한다. (UI 표기 용도))
                            packs.forEach(pack => {
                                cardAPI.getDueCards(pack.id)
                                    .then(dueCards => {
                                        setDueCardCounts(prev => ({ ...prev, [pack.id]: dueCards.length }));
                                    });
                            });

                        }
                    }

                    catch (error) {
                        console.error('덱 정보 로드 실패:', error);
                    }

                }
            };
            restoreSelection();
        }
    }, [selectedPackIds, decks]);

    // Pack 데이터 로드
    useEffect(() => {
        if (selectedDeckId && !deckPacks[selectedDeckId]) {
            setLoading(true);
            packAPI.getByDeckId(selectedDeckId)
                .then(packs => {
                    setDeckPacks(prev => ({ ...prev, [selectedDeckId]: packs }));
                    // 각 Pack의 복습할 카드 수 계산
                    const counts = {};
                    packs.forEach(pack => {
                        cardAPI.getDueCards(pack.id)
                            .then(dueCards => {
                                counts[pack.id] = dueCards.length;
                                setDueCardCounts(prev => ({ ...prev, ...counts }));
                            });
                    });
                })
                .catch(error => {
                    console.error('Pack 로드 실패:', error);
                })
                .finally(() => {
                    setLoading(false);
                });
        }
    }, [selectedDeckId, deckPacks]);

    // Deck 확장/축소 토글 스위치
    const toggleDeck = async (deckId) => {
        if (expandedDeckIds.includes(deckId)) {
            // 덱이 이미 확장되어 있으면 축소
            setExpandedDeckIds(prev => prev.filter(id => id !== deckId));
        } else {
            // 덱이 축소되어 있으면 확장
            setExpandedDeckIds(prev => [...prev, deckId]);
            setSelectedDeckId(deckId);
        }
    };

    // Pack 선택/해제
    const togglePack = (packId, deckId) => {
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
        selectedPackIds.forEach(packId => {
            total += dueCardCounts[packId] || 0;
        });
        setTotalDueCards(total);
    }, [selectedPackIds, dueCardCounts]);

    // 게임 시작
    const handleStart = () => {
        if (selectedPackIds.length > 0 && totalDueCards > 0) {
            localStorage.setItem('gameMode_lastSelectedPackIds', JSON.stringify(selectedPackIds));
            onStart(selectedPackIds);
        }
    };

    return (
        <div className="game-mode-selector">
            <div className="game-mode-selector-header">
                <button className="game-mode-close-btn" onClick={onCancel}>✕ 취소</button>
                <div style={{ flex: 1 }}></div>
            </div>

            <div className="game-mode-selector-top">
                <div className="game-mode-selector-count-big">
                    {totalDueCards > 0 ? totalDueCards : 0}
                </div>
                <button
                    className="game-mode-start-btn"
                    onClick={handleStart}
                    disabled={selectedPackIds.length === 0 || totalDueCards === 0}
                >
                    시작
                </button>
            </div>

            <div className="game-mode-deck-list">
                <div className="game-mode-deck-list-inner">
                    {decks.length === 0 ? (
                        <div className="game-mode-empty">덱이 없습니다.</div>
                    ) : (
                        decks.map(deck => {
                            // 선택한 팩이 이 덱에 있는지 확인
                            const packs = deckPacks[deck.id] || [];
                            const hasSelectedPack = packs.some(pack => selectedPackIds.includes(pack.id));

                            return (
                                <div key={deck.id} className="game-mode-deck-item">
                                    <div
                                        className="game-mode-deck-header"
                                        onClick={() => toggleDeck(deck.id)}
                                    >
                                        <span className="game-mode-deck-toggle">
                                            {expandedDeckIds.includes(deck.id) ? '▼' : '▶'}
                                        </span>
                                        <span
                                            className="game-mode-deck-name"
                                            style={{ fontWeight: hasSelectedPack ? 'bold' : 'normal' }}
                                        >
                                            {deck.name}
                                        </span>
                                    </div>

                                    {expandedDeckIds.includes(deck.id) && (
                                        <div className="game-mode-pack-list">
                                            {loading ? (
                                                <div className="game-mode-loading">로딩 중...</div>
                                            ) : (
                                                <>
                                                    {(deckPacks[deck.id] || []).length > 0 && (
                                                        <div className="game-mode-pack-actions">
                                                            <button onClick={() => selectAllPacks(deck.id)} className="game-mode-pack-action-btn">전체</button>
                                                            <button onClick={deselectAllPacks} className="game-mode-pack-action-btn">해제</button>
                                                        </div>
                                                    )}
                                                    {(deckPacks[deck.id] || []).length === 0 ? (
                                                        <div className="game-mode-empty-inline">Pack이 없습니다.</div>
                                                    ) : (
                                                        (deckPacks[deck.id] || []).map(pack => (
                                                            <label key={pack.id} className="game-mode-pack-item">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={selectedPackIds.includes(pack.id)}
                                                                    onChange={() => togglePack(pack.id, deck.id)}
                                                                />
                                                                <span className="game-mode-pack-name">{pack.name}</span>
                                                                <span className="game-mode-pack-due-count">
                                                                    {dueCardCounts[pack.id] !== undefined
                                                                        ? dueCardCounts[pack.id]
                                                                        : '...'}
                                                                </span>
                                                            </label>
                                                        ))
                                                    )}
                                                </>
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </div>
    );
}

// 게임 화면 (대시보드에 직접 표시)
function GameScreen({ cards, onExit, onCardReviewed, decks }) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [showPronounce, setShowPronounce] = useState(false);
    const [showMean, setShowMean] = useState(false);
    const [showBack, setShowBack] = useState(false);
    const [completed, setCompleted] = useState(false);
    const [correctCount, setCorrectCount] = useState(0);
    const [wrongCount, setWrongCount] = useState(0);
    const [isReviewing, setIsReviewing] = useState(false);
    const [currentImagePath, setCurrentImagePath] = useState(null);
    const [isFavorite, setIsFavorite] = useState(false);

    if (cards.length === 0) {
        return (
            <div className="game-mode-empty-screen">
                <h2>학습할 카드가 없습니다</h2>
                <p>선택한 Pack에 복습할 카드가 없습니다.</p>
                <button className="game-mode-exit-btn" onClick={onExit}>돌아가기</button>
            </div>
        );
    }

    if (completed) {
        const totalAnswered = correctCount + wrongCount;
        const accuracy = totalAnswered > 0 ? Math.round((correctCount / totalAnswered) * 100) : 0;

        return (
            <div className="game-mode-screen" style={{ overflowY: 'auto' }}>
                <div className="game-mode-complete" style={{ position: 'relative', top: '0', left: '0', transform: 'none', margin: '40px auto', width: '100%', maxWidth: '900px' }}>
                    <div className="game-mode-complete-header">
                        <h2>게임 완료!</h2>
                    </div>
                    <div className="game-mode-complete-stats">
                        <div className="game-mode-stat-item">
                            <span className="game-mode-stat-value">{totalAnswered}</span>
                            <span className="game-mode-stat-label">학습한 카드</span>
                        </div>
                        <div className="game-mode-stat-item">
                            <span className="game-mode-stat-value">{correctCount}</span>
                            <span className="game-mode-stat-label">정답</span>
                        </div>
                        <div className="game-mode-stat-item">
                            <span className="game-mode-stat-value">{wrongCount}</span>
                            <span className="game-mode-stat-label">오답</span>
                        </div>
                        <div className="game-mode-stat-item">
                            <span className="game-mode-stat-value">{accuracy}%</span>
                            <span className="game-mode-stat-label">정답률</span>
                        </div>
                    </div>

                    {/* 추가된 통계 차트 */}
                    <div style={{ display: 'flex', gap: '24px', margin: '32px 0', width: '100%', height: '300px' }}>
                        <div style={{ flex: 2 }}>
                            <StudyCandleChart decks={decks} />
                        </div>
                        <div style={{ flex: 1 }}>
                            <WeeklyAddedWordsChart />
                        </div>
                    </div>

                    <div className="game-mode-complete-actions">
                        <button className="game-mode-restart-btn" onClick={() => {
                            setCurrentIndex(0);
                            setShowPronounce(false);
                            setShowMean(false);
                            setShowBack(false);
                            setCompleted(false);
                            setCorrectCount(0);
                            setWrongCount(0);
                            setCurrentImagePath(null);
                        }}>
                            다시 하기
                        </button>
                        <button className="game-mode-exit-btn" onClick={() => {
                            // 상태 초기화 후 종료
                            setCurrentIndex(0);
                            setShowPronounce(false);
                            setShowMean(false);
                            setShowBack(false);
                            setCompleted(false);
                            setCorrectCount(0);
                            setWrongCount(0);
                            setCurrentImagePath(null);
                            // 약간의 딜레이 후 종료 (상태 초기화 완료 대기)
                            setTimeout(() => {
                                onExit();
                            }, 50);
                        }}>
                            종료
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    const currentCard = cards[currentIndex];
    // 현재 카드 위치 기반 진행도 계산
    const progress = cards.length > 0 ? ((currentIndex + 1) / cards.length) * 100 : 0;
    const isWordType = currentCard?.card_type === 'word';
    const hasPronounce = currentCard?.pronounce && currentCard.pronounce.trim();
    const hasMean = currentCard?.mean && currentCard.mean.trim();

    // 현재 카드의 이미지 경로 로드
    useEffect(() => {
        if (currentCard?.image_path) {
            systemAPI.getImageAbsolutePath(currentCard.image_path)
                .then(result => {
                    if (result.success && result.path) {
                        setCurrentImagePath(`file://${result.path}`);
                    } else {
                        setCurrentImagePath(null);
                    }
                })
                .catch(() => {
                    setCurrentImagePath(null);
                });
        } else {
            setCurrentImagePath(null);
        }
    }, [currentCard]);

    // 현재 카드의 즐겨찾기 상태 로드
    useEffect(() => {
        if (currentCard) {
            setIsFavorite(currentCard.is_favorite === 1);
        }
    }, [currentCard]);

    // 즐겨찾기 토글 핸들러
    const handleToggleFavorite = async () => {
        try {
            const updatedCard = await cardAPI.toggleFavorite(currentCard.id);
            setIsFavorite(updatedCard.is_favorite === 1);
        } catch (error) {
            console.error('즐겨찾기 토글 실패:', error);
        }
    };

    const handleQualitySelect = async (quality) => {
        if (isReviewing) return;

        setIsReviewing(true);
        try {
            await cardAPI.review(currentCard.id, quality);

            if (quality === 1) {
                setCorrectCount(prev => prev + 1);
            } else {
                setWrongCount(prev => prev + 1);
            }

            if (currentIndex >= cards.length - 1) {
                setCompleted(true);
            } else {
                setCurrentIndex(prev => prev + 1);
                setShowPronounce(false);
                setShowMean(false);
                setShowBack(false);
                setIsFavorite(false); // 다음 카드로 이동 시 즐겨찾기 상태 초기화
            }
        } catch (error) {
            console.error('카드 복습 처리 실패:', error);
            alert('복습 처리 중 오류가 발생했습니다.');
        } finally {
            setIsReviewing(false);
        }
    };

    return (
        <div className="game-mode-screen">
            {/* 미니멀한 상단 진행도 바 */}
            <div className="game-progress-minimal">
                <div
                    className="game-progress-minimal-bar"
                    style={{ width: `${progress}%` }}
                />
            </div>

            {/* 상단 헤더 */}
            <div className="game-mode-screen-header">
                <button className="game-mode-exit-btn-small" onClick={onExit}>✕</button>
                <div className="game-mode-progress-info">
                    {currentIndex + 1} / {cards.length}
                </div>
                <button 
                    className={`game-mode-favorite-btn ${isFavorite ? 'active' : ''}`}
                    onClick={handleToggleFavorite}
                    title={isFavorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}
                >
                    {isFavorite ? '★' : '☆'}
                </button>
            </div>

            {/* 중앙 콘텐츠 영역 */}
            <div className="game-mode-main-area">
                {isWordType ? (
                    <>
                        {/* 이미지 표시 */}
                        {currentImagePath && (
                            <div className="game-mode-image-container">
                                <img
                                    src={currentImagePath}
                                    alt="카드 이미지"
                                    className="game-mode-card-image"
                                />
                            </div>
                        )}
                        <div className="game-mode-word">{currentCard.word || currentCard.front}</div>
                        {currentCard.example && (
                            <div className="game-mode-example">{currentCard.example}</div>
                        )}

                        {/* 고정 높이 답변 영역 */}
                        <div className="game-mode-answer-area">
                            {showPronounce && hasPronounce && (
                                <div className="game-mode-answer-text">{currentCard.pronounce}</div>
                            )}
                            {showMean && hasMean && (
                                <div className="game-mode-answer-text">{currentCard.mean}</div>
                            )}
                            {showMean && currentCard.example_mean && (
                                <div className="game-mode-answer-sub">{currentCard.example_mean}</div>
                            )}
                        </div>

                        {/* 발음/의미 버튼 */}
                        <div className="game-mode-hint-btns">
                            <button
                                className={`game-mode-hint-btn ${showPronounce ? 'active' : ''}`}
                                onClick={() => setShowPronounce(true)}
                                disabled={!hasPronounce}
                            >
                                발음
                            </button>
                            <button
                                className={`game-mode-hint-btn ${showMean ? 'active' : ''}`}
                                onClick={() => setShowMean(true)}
                            >
                                의미
                            </button>
                        </div>
                    </>
                ) : (
                    <>
                        {/* 이미지 표시 */}
                        {currentImagePath && (
                            <div className="game-mode-image-container">
                                <img
                                    src={currentImagePath}
                                    alt="카드 이미지"
                                    className="game-mode-card-image"
                                />
                            </div>
                        )}
                        <div className="game-mode-card-text">
                            {showBack ? currentCard.back : currentCard.front}
                        </div>
                        <button
                            className="game-mode-hint-btn"
                            onClick={() => setShowBack(!showBack)}
                        >
                            {showBack ? '앞면' : '뒷면'}
                        </button>
                    </>
                )}
            </div>

            {/* 하단 고정 버튼 */}
            <div className="game-mode-bottom-btns">
                <button
                    className="game-mode-answer-btn wrong"
                    onClick={() => handleQualitySelect(0)}
                    disabled={isReviewing}
                >
                    모름
                </button>
                <button
                    className="game-mode-answer-btn correct"
                    onClick={() => handleQualitySelect(1)}
                    disabled={isReviewing}
                >
                    알고있음
                </button>
            </div>
        </div>
    );
}

// 메인 게임 모드 컴포넌트
function GameMode({ decks, onExit, onCardReviewed }) {

    // Variable : gamePhase - select : 게임 선택 화면 | game : 게임 모드 
    const [gamePhase, setGamePhase] = useState('select');
    const [gameCards, setGameCards] = useState([]);
    const [loading, setLoading] = useState(false);

    // 게임 종료 핸들러 (상태 초기화 포함)
    const handleExit = () => {
        // 상태 초기화
        setGamePhase('select');
        setGameCards([]);
        setLoading(false);
        // 부모 컴포넌트의 onExit 호출
        onExit();
    };

    const handlePackSelect = async (selectedPackIds) => {

        // 선택 정보를 localStorage에 저장
        localStorage.setItem('gameMode_lastSelectedPackIds', JSON.stringify(selectedPackIds));

        setLoading(true);

        try {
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

            const shuffled = [...allDueCards].sort(() => Math.random() - 0.5);
            setGameCards(shuffled);
            setGamePhase('game');

        } catch (error) {
            console.error('카드 로드 실패:', error);
            alert('카드를 불러오는 중 오류가 발생했습니다.');
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="game-mode-loading-screen">
                <div className="game-mode-loading-spinner"></div>
                <p>카드를 불러오는 중...</p>
            </div>
        );
    }

    if (gamePhase === 'select') {
        return (
            <DeckPackSelector
                decks={decks}
                onStart={handlePackSelect}
                onCancel={handleExit}
            />
        );
    }

    return (
        <GameScreen
            cards={gameCards}
            onExit={handleExit}
            onCardReviewed={onCardReviewed}
            decks={decks}
        />
    );
}

export default GameMode;

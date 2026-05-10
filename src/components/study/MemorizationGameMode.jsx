import React, { useEffect, useMemo, useRef, useState } from 'react';
import { packAPI, cardAPI, systemAPI } from '../../api';
import { parseDoc, extractHintFromDoc } from '../../utils/clozeRichContent';
import RichDocInline from '../RichDocInline';
import {
  readMemorizationSession,
  writeMemorizationSession,
  clearMemorizationSession
} from '../../utils/memorizationSession';
import {
  readMemGameSelectPrefs,
  writeMemGameSelectPrefs,
  filterValidPackIds,
  decksContainingSelectedPacks
} from '../../utils/memGameModePrefs';
import RichDocBlockList from '../RichDocBlockList';

const PACK_TYPE_LABEL = {
  basic: 'Basic',
  word: 'Word',
  clozeRich: 'Cloze',
  multipleChoice: 'MCQ'
};

function MemorizationGameMode({
  decks,
  onExit,
  onStatusChanged,
  resumeRequested = false,
  onResumeConsumed,
  onMemSessionPreviewRefresh
}) {
  /** 이어하기 대기 중엔 저장된 선택 복원을 막음 (resume와 레이스 방지) */
  const [prefsGateOpen, setPrefsGateOpen] = useState(() => !resumeRequested);
  const hydratedOnceRef = useRef(false);
  const resumeFlowStartedRef = useRef(false);
  /** hydrate 직후 한 번 선택 저장 스킵 (persist가 빈 상태로 덮어쓰는 것 방지) */
  const deferMemPrefsWriteRef = useRef(false);

  const [selectedPackIds, setSelectedPackIds] = useState([]);
  /** 덱 헤더 클릭으로 펼침; 기본 false(접힘). 저장 선택 복원 시 해당 덱만 펼침 */
  const [deckExpandedById, setDeckExpandedById] = useState({});
  const [packsByDeck, setPacksByDeck] = useState({});
  const [cards, setCards] = useState([]);
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [phase, setPhase] = useState('select');
  const [revealedClozeIds, setRevealedClozeIds] = useState([]);
  const [showClozeHint, setShowClozeHint] = useState(false);
  const [saving, setSaving] = useState(false);
  const [flash, setFlash] = useState(null); // { text, kind }
  const [currentImagePath, setCurrentImagePath] = useState(null);
  const [showExitSummary, setShowExitSummary] = useState(false);
  const [summaryMode, setSummaryMode] = useState('exit');
  const [reviewScope, setReviewScope] = useState(null); // null | 'all' | 'notMemorized'
  const [selectedMcqIndex, setSelectedMcqIndex] = useState(null);
  const [showMcqHint, setShowMcqHint] = useState(false);
  const [hideImages, setHideImages] = useState(() => {
    try {
      return localStorage.getItem('memGameMode_hideImages') === '1';
    } catch {
      return false;
    }
  });
  const [shuffleOrder, setShuffleOrder] = useState(true);
  const [isFavorite, setIsFavorite] = useState(false);

  useEffect(() => {
    async function loadPacks() {
      const map = {};
      for (const deck of decks) {
        map[deck.id] = await packAPI.getByDeckId(deck.id);
      }
      setPacksByDeck(map);
    }
    loadPacks();
  }, [decks]);

  useEffect(() => {
    if (!prefsGateOpen) return;
    if (hydratedOnceRef.current) return;
    if (phase !== 'select') return;

    const packsReady =
      decks.length > 0 &&
      decks.every((d) => Array.isArray(packsByDeck[d.id]));
    if (!packsReady) return;

    const prefs = readMemGameSelectPrefs();
    const validIds = filterValidPackIds(prefs?.selectedPackIds, decks, packsByDeck);

    if (validIds.length > 0) {
      setSelectedPackIds(validIds);
      const openDeckIds = decksContainingSelectedPacks(validIds, decks, packsByDeck);
      const expanded = {};
      openDeckIds.forEach((deckId) => {
        expanded[deckId] = true;
      });
      setDeckExpandedById(expanded);
    }

    const rs = prefs?.reviewScope;
    if (rs === 'all' || rs === 'notMemorized') {
      setReviewScope(rs);
    }

    const hi = prefs?.hideImages;
    if (typeof hi === 'boolean') {
      setHideImages(hi);
    }

    const so = prefs?.shuffleOrder;
    if (typeof so === 'boolean') {
      setShuffleOrder(so);
    }

    deferMemPrefsWriteRef.current = true;
    hydratedOnceRef.current = true;
  }, [decks, packsByDeck, phase, prefsGateOpen]);

  useEffect(() => {
    if (phase !== 'select' || !prefsGateOpen || !hydratedOnceRef.current) return;
    if (deferMemPrefsWriteRef.current) {
      deferMemPrefsWriteRef.current = false;
      return;
    }
    writeMemGameSelectPrefs({ selectedPackIds, reviewScope, hideImages, shuffleOrder });
  }, [phase, prefsGateOpen, selectedPackIds, reviewScope, hideImages, shuffleOrder]);

  useEffect(() => {
    if (!resumeRequested) {
      resumeFlowStartedRef.current = false;
      return undefined;
    }

    setPrefsGateOpen(false);

    if (resumeFlowStartedRef.current) return undefined;

    const packsReady =
      decks.length > 0 &&
      decks.every((d) => Array.isArray(packsByDeck[d.id]));
    if (!packsReady) return undefined;

    resumeFlowStartedRef.current = true;
    let cancelled = false;

    (async () => {
      try {
        const session = readMemorizationSession();
        if (!session) return;

        setLoading(true);
        const loaded = [];
        for (const packId of session.selectedPackIds) {
          const packCards = await cardAPI.getByPackId(packId);
          loaded.push(...packCards);
        }
        if (cancelled) return;
        const byId = new Map(loaded.map((c) => [c.id, c]));
        const ordered = session.cardIds.map((id) => byId.get(id)).filter(Boolean);
        if (ordered.length === 0) {
          clearMemorizationSession();
          onMemSessionPreviewRefresh?.();
          return;
        }

        const idx = Math.min(Math.max(0, session.currentIndex), ordered.length - 1);
        hydratedOnceRef.current = true;
        const openDeckIds = decksContainingSelectedPacks(
          session.selectedPackIds,
          decks,
          packsByDeck
        );
        const expanded = {};
        openDeckIds.forEach((deckId) => {
          expanded[deckId] = true;
        });
        setDeckExpandedById(expanded);
        setSelectedPackIds(session.selectedPackIds);
        setReviewScope(session.reviewScope);
        setHideImages(session.hideImages === true);
        setCards(ordered);
        setIndex(idx);
        setPhase('play');
      } catch (e) {
        console.error('[MemorizationGameMode] 이어하기 복원 실패:', e);
        clearMemorizationSession();
        onMemSessionPreviewRefresh?.();
      } finally {
        if (!cancelled) {
          setLoading(false);
          setPrefsGateOpen(true);
          onResumeConsumed?.();
        }
      }
    })();

    return () => {
      cancelled = true;
      resumeFlowStartedRef.current = false;
    };
  }, [resumeRequested, decks, packsByDeck]);

  const currentCard = cards[index];
  const progressText = useMemo(
    () => `${cards.length === 0 ? 0 : index + 1} / ${cards.length}`,
    [index, cards.length]
  );

  const stats = useMemo(() => {
    const memorized = cards.filter((c) => c.memorization_status === 1).length;
    const notMemorized = cards.filter((c) => c.memorization_status === 0).length;
    const untouched = cards.filter(
      (c) => c.memorization_status !== 0 && c.memorization_status !== 1
    ).length;
    return { memorized, notMemorized, untouched };
  }, [cards]);

  useEffect(() => {
    setRevealedClozeIds([]);
    setSelectedMcqIndex(null);
    setShowMcqHint(false);
    setShowClozeHint(false);
  }, [index, phase]);

  useEffect(() => {
    if (!flash) return;
    const timer = setTimeout(() => setFlash(null), 1200);
    return () => clearTimeout(timer);
  }, [flash]);

  useEffect(() => {
    async function loadImage() {
      if (hideImages) {
        setCurrentImagePath(null);
        return;
      }
      if (!currentCard?.image_path) {
        setCurrentImagePath(null);
        return;
      }
      try {
        const result = await systemAPI.getImageAbsolutePath(currentCard.image_path);
        if (result?.success && result.path) {
          const encoded = result.path.startsWith('file://')
            ? encodeURI(result.path)
            : encodeURI(`file://${result.path}`);
          setCurrentImagePath(encoded);
        } else {
          setCurrentImagePath(null);
        }
      } catch {
        setCurrentImagePath(null);
      }
    }
    loadImage();
  }, [currentCard, hideImages]);

  useEffect(() => {
    if (currentCard) {
      setIsFavorite(currentCard.is_favorite === 1);
    }
  }, [currentCard]);

  const loadSelectedCards = async () => {
    if (selectedPackIds.length === 0) {
      alert('최소 1개 이상의 팩을 선택해주세요.');
      return;
    }
    hydratedOnceRef.current = true;
    setLoading(true);
    try {
      const loaded = [];
      for (const packId of selectedPackIds) {
        const packCards = await cardAPI.getByPackId(packId);
        loaded.push(...packCards);
      }
      const filtered = reviewScope === 'notMemorized'
        ? loaded.filter((card) => card.memorization_status === 0)
        : loaded;

      if (filtered.length === 0) {
        alert(
          reviewScope === 'notMemorized'
            ? '선택한 팩에 "안외움" 상태 카드가 없습니다.'
            : '선택한 팩에 카드가 없습니다.'
        );
        return;
      }
      clearMemorizationSession();
      onMemSessionPreviewRefresh?.();
      const ordered = shuffleOrder
        ? [...filtered].sort(() => Math.random() - 0.5)
        : [...filtered].reverse();
      setCards(ordered);
      setIndex(0);
      setPhase('play');
    } finally {
      setLoading(false);
    }
  };

  const toggleDeckExpand = (deckId) => {
    setDeckExpandedById((prev) => ({
      ...prev,
      [deckId]: !prev[deckId]
    }));
  };

  const togglePack = (packId, deckId) => {
    setSelectedPackIds((prev) => (
      prev.includes(packId) ? prev.filter((id) => id !== packId) : [...prev, packId]
    ));
    setDeckExpandedById((prev) => ({ ...prev, [deckId]: true }));
  };

  const renderCardMainText = () => {
    if (!currentCard) return '';
    if (currentCard.card_type === 'word') return currentCard.word || currentCard.front;
    if (currentCard.card_type === 'clozeRich') return currentCard.title || currentCard.front;
    if (currentCard.card_type === 'multipleChoice') return currentCard.front;
    return currentCard.front;
  };

  const renderCardSubText = () => {
    if (!currentCard) return '';
    if (currentCard.card_type === 'word') return currentCard.mean || '';
    if (currentCard.card_type === 'clozeRich') return '';
    if (currentCard.card_type === 'multipleChoice') {
      try {
        const parsed = currentCard.content_json ? JSON.parse(currentCard.content_json) : null;
        if (!parsed || !Array.isArray(parsed.choices)) return '';
        return parsed.choices.slice(0, 4).map((c, i) => `${i + 1}. ${c}`).join('\n');
      } catch {
        return '';
      }
    }
    return currentCard.back || '';
  };

  const getMultipleChoice = () => {
    if (!currentCard || currentCard.card_type !== 'multipleChoice') return null;
    try {
      const parsed = currentCard.content_json ? JSON.parse(currentCard.content_json) : null;
      if (!parsed || !Array.isArray(parsed.choices)) return null;
      return {
        question: parsed.question || currentCard.front || '',
        questionDoc: parsed.questionDoc,
        choices: parsed.choices.slice(0, 4).filter(Boolean),
        correctIndex: Number.isInteger(parsed.correctIndex) ? parsed.correctIndex : null,
        hint: parsed.hint || currentCard.back || currentCard.mean || '',
        hintDoc: parsed.hintDoc
      };
    } catch {
      return null;
    }
  };

  const revealAllCloze = () => {
    if (!currentCard || currentCard.card_type !== 'clozeRich') return;
    const doc = parseDoc(currentCard.content_json);
    const ids = [];
    (doc.blocks || []).forEach((block, bIdx) => {
      (block.segments || []).forEach((seg, sIdx) => {
        const isCloze = Array.isArray(seg.marks) && seg.marks.includes('cloze');
        if (isCloze) {
          ids.push(seg.clozeId || `cloze-${bIdx}-${sIdx}`);
        }
      });
    });
    setRevealedClozeIds(ids);
  };

  const renderClozeRichContent = () => {
    const doc = parseDoc(currentCard?.content_json);
    const hintDoc = extractHintFromDoc(currentCard?.content_json);
    return (
      <div className="mem-mode-cloze-content">
        <div className="mem-mode-cloze-paper">
          <RichDocBlockList
            blocks={doc.blocks || []}
            revealedClozeIds={revealedClozeIds}
            onRevealCloze={(id) => setRevealedClozeIds((prev) => [...prev, id])}
            paragraphClassName="mem-mode-cloze-paragraph"
          />
        </div>
        {hintDoc && (
          <div className="mem-mode-hint-wrap">
            <button
              type="button"
              className="mem-mode-hint-toggle"
              onClick={() => setShowClozeHint((prev) => !prev)}
            >
              {showClozeHint ? '힌트 숨기기' : '힌트 보기'}
            </button>
            {showClozeHint && (
              <div className="mem-mode-hint-note">
                <RichDocInline doc={hintDoc} />
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const statusLabel = (status) => {
    if (status === 1) return { text: '외움', kind: 'ok' };
    if (status === 0) return { text: '안외움', kind: 'bad' };
    return { text: '미지정', kind: 'neutral' };
  };

  const handleSetStatus = async (status) => {
    if (!currentCard || saving) return;
    setSaving(true);
    try {
      const updated = await cardAPI.setMemorizationStatus(currentCard.id, status);
      const nextStatus = updated && typeof updated.memorization_status === 'number'
        ? updated.memorization_status
        : status;
      setCards((prev) => prev.map((c, i) => (
        i === index ? { ...c, memorization_status: nextStatus } : c
      )));
      setFlash({
        text: status === 1 ? '외움 저장됨' : '안외움 저장됨',
        kind: status === 1 ? 'ok' : 'bad'
      });
      if (onStatusChanged) onStatusChanged();
      if (index < cards.length - 1) {
        setIndex((prev) => prev + 1);
      } else {
        setSummaryMode('complete');
        setShowExitSummary(true);
      }
    } catch (err) {
      console.error('[MemorizationGameMode] setMemorizationStatus 실패:', err);
      alert('상태 저장에 실패했어요. 콘솔을 확인해주세요.');
    } finally {
      setSaving(false);
    }
  };

  const goPrev = () => {
    if (index > 0) setIndex((prev) => prev - 1);
  };

  const goNext = () => {
    if (index < cards.length - 1) setIndex((prev) => prev + 1);
  };

  const currentStatus = currentCard ? statusLabel(currentCard.memorization_status) : null;
  const mcq = getMultipleChoice();
  const totalCards = cards.length;
  const currentPosition = totalCards === 0 ? 0 : index + 1;
  const completionRate = totalCards > 0 ? Math.round(((stats.memorized + stats.notMemorized) / totalCards) * 100) : 0;

  const handleCloseClick = () => {
    if (phase === 'play' && totalCards > 0) {
      setSummaryMode('exit');
      setShowExitSummary(true);
      return;
    }
    onExit();
  };

  const handleToggleFavorite = async () => {
    if (!currentCard) return;
    try {
      const updated = await cardAPI.toggleFavorite(currentCard.id);
      const next = updated.is_favorite === 1;
      setIsFavorite(next);
      setCards((prev) => prev.map((c, i) => (
        i === index ? { ...c, is_favorite: updated.is_favorite } : c
      )));
      if (onStatusChanged) onStatusChanged();
    } catch (err) {
      console.error('즐겨찾기 토글 실패:', err);
    }
  };

  const handleSaveProgressAndExit = () => {
    if (phase !== 'play' || cards.length === 0) return;
    writeMemorizationSession({
      selectedPackIds,
      reviewScope,
      hideImages,
      cardIds: cards.map((c) => c.id),
      currentIndex: index
    });
    onMemSessionPreviewRefresh?.();
    onExit();
  };

  const handleConfirmExitFromSummary = () => {
    clearMemorizationSession();
    onMemSessionPreviewRefresh?.();
    setShowExitSummary(false);
    onExit();
  };

  const showPlayChrome = phase === 'play' && cards.length > 0;

  return (
    <div className="game-mode-screen mem-mode-screen">
      <div className="mem-mode-topbar">
        <button type="button" className="mem-mode-close" onClick={handleCloseClick} title="나가기">✕</button>
        {showPlayChrome ? (
          <div className="mem-mode-topbar-center">
            <span className="game-mode-progress-info">{progressText}</span>
          </div>
        ) : (
          <div className="mem-mode-topbar-center" aria-hidden="true" />
        )}
        {showPlayChrome ? (
          <button
            type="button"
            className={`game-mode-favorite-btn ${isFavorite ? 'active' : ''}`}
            onClick={handleToggleFavorite}
            title={isFavorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}
          >
            {isFavorite ? '★' : '☆'}
          </button>
        ) : (
          <div className="mem-mode-topbar-trail" aria-hidden="true" />
        )}
      </div>

      {phase === 'select' ? (
        <div className="mem-mode-scroll">
          <div className="mem-mode-inner">
            <div className="mem-mode-select-panel">
              <div className="mem-mode-select-title-row">
                <h3>팩 선택</h3>
                <span className="mem-mode-select-hint">복수 선택 가능</span>
              </div>

              <div className="mem-mode-select-shell mem-note-paper">
                <div className="mem-note-paper-margin" aria-hidden="true" />
                <div className="mem-note-paper-rows">
                  <div className="mem-note-row mem-mode-scope-row">
                    <div className="mem-mode-scope-select">
                      <button
                        type="button"
                        className={`mem-mode-scope-btn ${reviewScope === 'all' ? 'active' : ''}`}
                        onClick={() => setReviewScope('all')}
                      >
                        전체 카드
                      </button>
                      <button
                        type="button"
                        className={`mem-mode-scope-btn ${reviewScope === 'notMemorized' ? 'active' : ''}`}
                        onClick={() => setReviewScope('notMemorized')}
                      >
                        안외움만
                      </button>
                    </div>
                  </div>
                  {!reviewScope && (
                    <div className="mem-note-row mem-mode-scope-help">시작 전에 학습 범위를 선택해주세요.</div>
                  )}

                  <label className="mem-note-row mem-mode-text-only-toggle">
                    <input
                      type="checkbox"
                      checked={hideImages}
                      onChange={(e) => setHideImages(e.target.checked)}
                    />
                    <span>사진 없이 (글·문제·힌트만)</span>
                  </label>

                  <label className="mem-note-row mem-mode-text-only-toggle">
                    <input
                      type="checkbox"
                      checked={!shuffleOrder}
                      onChange={(e) => setShuffleOrder(!e.target.checked)}
                    />
                    <span>순서대로 (섞지 않기)</span>
                  </label>

                  {decks.map((deck) => {
                    const expanded = !!deckExpandedById[deck.id];
                    return (
                      <div key={deck.id} className="mem-mode-deck-group">
                        <button
                          type="button"
                          className="mem-note-row mem-mode-deck-header"
                          aria-expanded={expanded}
                          onClick={() => toggleDeckExpand(deck.id)}
                        >
                          <span className="mem-mode-deck-chevron" aria-hidden>
                            {expanded ? '▼' : '▶'}
                          </span>
                          <span className="mem-mode-deck-title-text">{deck.name}</span>
                        </button>
                        {expanded ? (
                          <div className="mem-mode-pack-grid">
                            {(packsByDeck[deck.id] || []).map((pack) => (
                              <label key={pack.id} className="mem-note-row mem-mode-pack-label">
                                <input
                                  type="checkbox"
                                  checked={selectedPackIds.includes(pack.id)}
                                  onChange={() => togglePack(pack.id, deck.id)}
                                />
                                <span className="mem-mode-pack-name">{pack.name}</span>
                                <span className="mem-mode-pack-type">{PACK_TYPE_LABEL[pack.type] || pack.type}</span>
                              </label>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>

                <div className="mem-mode-select-actions">
                  <button
                    className="mem-mode-primary-btn"
                    disabled={loading || selectedPackIds.length === 0 || !reviewScope}
                    onClick={loadSelectedCards}
                  >
                    {loading
                      ? '로딩 중...'
                      : reviewScope === 'notMemorized'
                        ? `시작 · 안외움만 · ${selectedPackIds.length}개 팩`
                        : `시작 · 전체 · ${selectedPackIds.length}개 팩`}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : loading ? (
        <div className="mem-mode-center-message">카드 로딩 중...</div>
      ) : cards.length === 0 ? (
        <div className="mem-mode-center-message">
          카드가 없습니다.
          <button className="mem-mode-ghost-btn" onClick={() => setPhase('select')}>
            다시 선택
          </button>
        </div>
      ) : (
        <>
          <div className="mem-mode-scroll">
            <div className="mem-mode-inner">
              <div className="mem-mode-stats-bar">
                <span className="mem-mode-stat is-ok">외움 {stats.memorized}</span>
                <span className="mem-mode-stat is-bad">안외움 {stats.notMemorized}</span>
                <span className="mem-mode-stat is-neutral">미지정 {stats.untouched}</span>
              </div>

              {currentStatus && (
              <div className="mem-mode-progress-row">
                  <span className={`mem-mode-status-chip is-${currentStatus.kind}`}>
                    {currentStatus.text}
                  </span>
              </div>
              )}

              <div className="mem-mode-card-body mem-note-paper mem-note-paper--play">
                <div className="mem-note-paper-margin" aria-hidden="true" />
                <div className={`mem-note-paper-rows mem-mode-content-wrap ${(!hideImages && currentImagePath) ? 'has-image' : ''}`}>
                  {!hideImages && currentImagePath && (
                    <div className="mem-mode-image-side">
                      <img
                        src={currentImagePath}
                        alt="카드 이미지"
                        className="mem-mode-card-image"
                      />
                    </div>
                  )}

                  <div className="mem-mode-content-side">
                    <div className={`mem-mode-main-text mem-note-row ${currentCard?.card_type === 'multipleChoice' ? 'is-mcq' : ''}`}>
                      {currentCard?.card_type === 'multipleChoice' && mcq ? (
                        <RichDocInline
                          doc={mcq.questionDoc}
                          plainFallback={mcq.question || currentCard.front}
                        />
                      ) : (
                        renderCardMainText()
                      )}
                    </div>

                    {currentCard?.card_type === 'clozeRich' ? (
                      <>
                        {renderClozeRichContent()}
                        <button
                          className="mem-mode-ghost-btn mem-mode-reveal-all-btn"
                          onClick={revealAllCloze}
                        >
                          빈칸 전체 공개
                        </button>
                      </>
                    ) : currentCard?.card_type === 'multipleChoice' && mcq ? (
                      <>
                        <div className="mem-mode-mcq-options">
                          {mcq.choices.map((choice, idx) => {
                            const isSelected = selectedMcqIndex === idx;
                            const answered = selectedMcqIndex !== null;
                            const isCorrect = mcq.correctIndex === idx;
                            const isWrongSelected = answered && isSelected && !isCorrect;

                            const className = [
                              'mem-mode-mcq-option',
                              isSelected ? 'selected' : '',
                              answered && isCorrect ? 'correct' : '',
                              isWrongSelected ? 'wrong' : ''
                            ].filter(Boolean).join(' ');

                            return (
                              <button
                                key={`mem-mcq-${idx}`}
                                type="button"
                                className={className}
                                onClick={() => setSelectedMcqIndex(idx)}
                              >
                                <span className="mem-mode-mcq-number">{idx + 1}</span>
                                <span>{choice}</span>
                              </button>
                            );
                          })}
                        </div>
                        {selectedMcqIndex !== null && Number.isInteger(mcq.correctIndex) && (
                          <div className="mem-mode-mcq-result">
                            {selectedMcqIndex === mcq.correctIndex
                              ? `정답입니다 · ${mcq.correctIndex + 1}번`
                              : `오답입니다 · 정답은 ${mcq.correctIndex + 1}번`}
                          </div>
                        )}
                        {mcq.hint && (
                          <div className="mem-mode-mcq-hint-wrap">
                            <button
                              type="button"
                              className="mem-mode-ghost-btn mem-mode-mcq-hint-btn"
                              onClick={() => setShowMcqHint((prev) => !prev)}
                            >
                              {showMcqHint ? '힌트 숨기기' : '힌트 보기'}
                            </button>
                            {showMcqHint && (
                              <div className="mem-mode-mcq-hint-note">
                                <RichDocInline doc={mcq.hintDoc} plainFallback={mcq.hint} />
                              </div>
                            )}
                          </div>
                        )}
                      </>
                    ) : (
                      renderCardSubText() && (
                        <div className="mem-mode-sub-text">{renderCardSubText()}</div>
                      )
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {flash && (
            <div className={`mem-mode-flash is-${flash.kind}`}>{flash.text}</div>
          )}

          <div className="mem-mode-footer">
            <div className="mem-mode-answer-btns">
              <button
                className="mem-mode-answer-btn wrong"
                onClick={() => handleSetStatus(0)}
                disabled={saving}
              >
                안외움
              </button>
              <button
                className="mem-mode-answer-btn correct"
                onClick={() => handleSetStatus(1)}
                disabled={saving}
              >
                외움
              </button>
            </div>
            <div className="mem-mode-save-exit-row">
              <button
                type="button"
                className="mem-mode-save-exit-btn"
                onClick={handleSaveProgressAndExit}
                disabled={saving}
              >
                진행 저장하고 나가기
              </button>
            </div>
            <div className="mem-mode-nav-row">
              <button
                className="mem-mode-ghost-btn"
                onClick={goPrev}
                disabled={index === 0}
              >
                ← 이전
              </button>
              <button
                className="mem-mode-ghost-btn"
                onClick={goNext}
                disabled={index >= cards.length - 1}
              >
                다음 →
              </button>
              <button
                type="button"
                className="mem-mode-ghost-btn"
                onClick={() => {
                  clearMemorizationSession();
                  onMemSessionPreviewRefresh?.();
                  setPhase('select');
                }}
              >
                팩 다시 선택
              </button>
            </div>
          </div>
        </>
      )}

      {showExitSummary && (
        <div className="game-mode-exit-overlay">
          <div className="game-mode-exit-modal">
            <h3>{summaryMode === 'complete' ? '학습 완료' : '현재 학습 현황'}</h3>
            <p className="mem-mode-summary-message">
              {summaryMode === 'complete'
                ? '마지막 카드까지 학습을 마쳤습니다.'
                : '지금까지의 진행 상태입니다.'}
            </p>
            <div className="game-mode-exit-stats">
              <div className="game-mode-exit-stat"><span>진행</span><strong>{currentPosition} / {totalCards}</strong></div>
              <div className="game-mode-exit-stat"><span>외움</span><strong>{stats.memorized}</strong></div>
              <div className="game-mode-exit-stat"><span>안외움</span><strong>{stats.notMemorized}</strong></div>
              <div className="game-mode-exit-stat"><span>미지정</span><strong>{stats.untouched}</strong></div>
              <div className="game-mode-exit-stat"><span>처리율</span><strong>{completionRate}%</strong></div>
            </div>
            <div className="game-mode-exit-actions">
              <button
                className="mem-mode-ghost-btn"
                onClick={() => setShowExitSummary(false)}
                disabled={summaryMode === 'complete'}
              >
                계속 학습
              </button>
              <button type="button" className="mem-mode-primary-btn" onClick={handleConfirmExitFromSummary}>종료</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default MemorizationGameMode;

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
  decksContainingSelectedPacks,
  STUDY_ALGORITHMS
} from '../../utils/memGameModePrefs';
import { isCardDueForSm2Review, formatSm2IntervalDays, easeFactorToMemScore100 } from '../../utils/sm2Due';
import RichDocBlockList from '../RichDocBlockList';

const PACK_TYPE_LABEL = {
  basic: 'Basic',
  word: 'Word',
  clozeRich: 'Cloze',
  multipleChoice: 'MCQ'
};

const ALGO_OPTIONS = [
  {
    id: STUDY_ALGORITHMS.sm2,
    label: 'SM2',
    desc: '간격 반복 · 복습 일정 자동',
    locked: false
  },
  {
    id: STUDY_ALGORITHMS.simple,
    label: '단순 암기',
    desc: '외움 / 안외움만 기록',
    locked: false
  },
  {
    id: STUDY_ALGORITHMS.ml,
    label: '머신러닝',
    desc: 'Pro 전용 · 맞춤 복습',
    locked: true
  }
];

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
  const [studyAlgorithm, setStudyAlgorithm] = useState(STUDY_ALGORITHMS.simple);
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
  /** word 카드: 발음·뜻·예문 뜻 개별 공개 */
  const [wordRevealed, setWordRevealed] = useState(() => new Set());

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

    const algo = prefs?.studyAlgorithm;
    if (algo === STUDY_ALGORITHMS.sm2 || algo === STUDY_ALGORITHMS.simple) {
      setStudyAlgorithm(algo);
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
    writeMemGameSelectPrefs({
      selectedPackIds,
      reviewScope,
      studyAlgorithm,
      hideImages,
      shuffleOrder
    });
  }, [phase, prefsGateOpen, selectedPackIds, reviewScope, studyAlgorithm, hideImages, shuffleOrder]);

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
        const sessionAlgo = session.studyAlgorithm;
        if (sessionAlgo === STUDY_ALGORITHMS.sm2 || sessionAlgo === STUDY_ALGORITHMS.simple) {
          setStudyAlgorithm(sessionAlgo);
        }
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

    if (phase !== 'play' || !currentCard || currentCard.card_type !== 'word') {
      setWordRevealed(new Set());
      return;
    }
    setWordRevealed(new Set());
  }, [index, phase, currentCard?.id, currentCard?.card_type]);

  useEffect(() => {
    if (!flash) return;
    const timer = setTimeout(() => setFlash(null), 1600);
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
      const filtered = studyAlgorithm === STUDY_ALGORITHMS.sm2
        ? loaded.filter((card) => isCardDueForSm2Review(card))
        : reviewScope === 'notMemorized'
          ? loaded.filter((card) => card.memorization_status === 0)
          : loaded;

      if (filtered.length === 0) {
        alert(
          studyAlgorithm === STUDY_ALGORITHMS.sm2
            ? '선택한 팩에 복습 예정 카드가 없습니다.'
            : reviewScope === 'notMemorized'
              ? '선택한 팩에 "안외움" 상태 카드가 없습니다.'
              : '선택한 팩에 카드가 없습니다.'
        );
        return;
      }
      clearMemorizationSession();
      onMemSessionPreviewRefresh?.();
      const ordered = shuffleOrder
        ? [...filtered].sort(() => Math.random() - 0.5)
        : [...filtered];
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

  const toggleWordField = (key) => {
    setWordRevealed((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const renderWordRevealRow = (key, lineClass, label, text) => {
    if (!text) return null;
    if (wordRevealed.has(key)) {
      return (
        <div className={`mem-mode-word-note-line mem-note-row ${lineClass}`} key={key}>
          <span className="mem-mode-word-note-text">{text}</span>
        </div>
      );
    }
    return (
      <button
        key={key}
        type="button"
        className="mem-mode-word-blank mem-note-row"
        onClick={() => toggleWordField(key)}
        aria-label={`${label} 공개`}
      >
        <span className="mem-mode-word-blank-label">{label}</span>
        <span className="mem-mode-word-blank-slot" aria-hidden="true" />
      </button>
    );
  };

  const renderWordMemSwitch = (key, label, disabled) => (
    <label
      key={key}
      className={`mem-mode-word-switch${disabled ? ' is-disabled' : ''}`}
    >
      <span className="mem-mode-word-switch-label">{label}</span>
      <button
        type="button"
        role="switch"
        className={`mem-mode-word-switch-track${wordRevealed.has(key) ? ' is-on' : ''}`}
        aria-checked={wordRevealed.has(key)}
        aria-label={`${label} ${wordRevealed.has(key) ? '숨기기' : '보기'}`}
        disabled={disabled}
        onClick={() => toggleWordField(key)}
      >
        <span className="mem-mode-word-switch-thumb" aria-hidden="true" />
      </button>
    </label>
  );

  const renderWordMemContent = () => {
    if (!currentCard || currentCard.card_type !== 'word') return null;
    const word = (currentCard.word || currentCard.front || '').trim();
    const pronounce = (currentCard.pronounce || '').trim();
    const mean = (currentCard.mean || '').trim();
    const example = (currentCard.example || '').trim();
    const exampleMean = (currentCard.example_mean || '').trim();

    return (
      <div className="mem-mode-word-note-stack">
        <div className="mem-mode-word-note-line mem-note-row mem-mode-word-note-line--head">
          <span className="mem-mode-word-note-text">{word}</span>
        </div>
        {renderWordRevealRow('pronounce', 'mem-mode-word-note-line--pronounce', '발음', pronounce)}
        {renderWordRevealRow('mean', 'mem-mode-word-note-line--mean', '뜻', mean)}
        {renderWordRevealRow('example', 'mem-mode-word-note-line--example', '예문', example)}
        {renderWordRevealRow('example_mean', 'mem-mode-word-note-line--example-mean', '예문 뜻', exampleMean)}
      </div>
    );
  };

  const renderWordSwitchesInFooter = () => {
    if (!currentCard || currentCard.card_type !== 'word') return null;
    const pronounce = (currentCard.pronounce || '').trim();
    const mean = (currentCard.mean || '').trim();
    const example = (currentCard.example || '').trim();
    const exampleMean = (currentCard.example_mean || '').trim();
    return (
      <div
        className="mem-mode-word-switches mem-mode-word-switches--footer"
        role="group"
        aria-label="단어 정보 표시"
      >
        {renderWordMemSwitch('pronounce', '발음', !pronounce)}
        {renderWordMemSwitch('mean', '뜻', !mean)}
        {renderWordMemSwitch('example', '예문', !example)}
        {renderWordMemSwitch('example_mean', '예문 뜻', !exampleMean)}
      </div>
    );
  };

  const renderCardSubText = () => {
    if (!currentCard) return '';
    if (currentCard.card_type === 'word') return '';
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
      if (studyAlgorithm === STUDY_ALGORITHMS.sm2) {
        const quality = status;
        const updated = await cardAPI.review(currentCard.id, quality);
        setCards((prev) => prev.map((c, i) => (i === index ? { ...c, ...updated } : c)));
        setFlash({
          text: quality === 1
            ? `정답 · ${formatSm2IntervalDays(updated?.interval)} 복습`
            : quality === 2
              ? `애매함 · ${formatSm2IntervalDays(updated?.interval)} 복습`
              : '모름 · 오늘 다시 복습',
          kind: quality === 0 ? 'bad' : quality === 2 ? 'neutral' : 'ok'
        });
      } else {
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
      }
      if (onStatusChanged) onStatusChanged();
      if (index < cards.length - 1) {
        setIndex((prev) => prev + 1);
      } else {
        setSummaryMode('complete');
        setShowExitSummary(true);
      }
    } catch (err) {
      console.error('[MemorizationGameMode] 답변 저장 실패:', err);
      alert('저장에 실패했어요. 콘솔을 확인해주세요.');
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
      studyAlgorithm,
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
  const isSm2Mode = studyAlgorithm === STUDY_ALGORITHMS.sm2;
  const algoStartLabel = isSm2Mode ? 'SM2' : '단순 암기';
  const sm2CardMetrics = currentCard && isSm2Mode ? {
    interval: currentCard.interval ?? 1,
    easeScore100: easeFactorToMemScore100(Number(currentCard.ease_factor ?? 2.5)),
    efRaw: Number(currentCard.ease_factor ?? 2.5)
  } : null;

  const hasStudyCardImage = !hideImages && !!currentImagePath;
  const isWordCardSolo = phase === 'play' && currentCard?.card_type === 'word' && !hasStudyCardImage;

  const handleAlgoSelect = (algoId, locked) => {
    if (locked) return;
    setStudyAlgorithm(algoId);
  };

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
          <div className="mem-mode-inner mem-mode-inner--study">
            <div className="mem-mode-select-panel">
              <div className="mem-mode-select-title-row">
                <h3>암기 테스트</h3>
                <span className="mem-mode-select-hint">팩 선택 · 복수 선택 가능</span>
              </div>

              <div className="mem-mode-select-shell mem-note-paper">
                <div className="mem-note-paper-margin" aria-hidden="true" />
                <div className="mem-note-paper-rows">
                  <section className="mem-mode-select-section">
                    <h4 className="mem-mode-select-section-title">알고리즘</h4>
                    <div className="mem-mode-algo-grid" role="radiogroup" aria-label="학습 알고리즘">
                      {ALGO_OPTIONS.map((opt) => {
                        const selected = studyAlgorithm === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            disabled={opt.locked}
                            className={`mem-mode-algo-card${selected ? ' is-selected' : ''}${opt.locked ? ' is-locked' : ''}`}
                            onClick={() => handleAlgoSelect(opt.id, opt.locked)}
                          >
                            {opt.locked ? (
                              <span className="mem-mode-algo-lock" aria-hidden title="Pro 전용">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                  <rect x="5" y="11" width="14" height="10" rx="2" />
                                  <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                                </svg>
                              </span>
                            ) : null}
                            <span className="mem-mode-algo-label">{opt.label}</span>
                            <span className="mem-mode-algo-desc">{opt.desc}</span>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {studyAlgorithm === STUDY_ALGORITHMS.sm2 ? (
                    <div className="mem-note-row mem-mode-sm2-hint">
                      SM2: 복습 일정이 된 카드만 불러옵니다. (단순 암기의 「전체/안외움」 필터는 사용하지 않습니다.)
                    </div>
                  ) : (
                    <>
                      <section className="mem-mode-select-section mem-mode-select-section--compact">
                        <h4 className="mem-mode-select-section-title">학습 범위</h4>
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
                      </section>
                    </>
                  )}

                  <section className="mem-mode-select-section mem-mode-select-section--compact">
                    <h4 className="mem-mode-select-section-title">옵션</h4>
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
                  </section>

                  <section className="mem-mode-select-section mem-mode-select-section--packs">
                    <h4 className="mem-mode-select-section-title">팩</h4>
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
                  </section>
                </div>

                <div className="mem-mode-select-actions">
                  <button
                    className="mem-mode-primary-btn"
                    disabled={
                      loading
                      || selectedPackIds.length === 0
                      || (studyAlgorithm !== STUDY_ALGORITHMS.sm2 && !reviewScope)
                    }
                    onClick={loadSelectedCards}
                  >
                    {loading
                      ? '로딩 중...'
                      : studyAlgorithm === STUDY_ALGORITHMS.sm2
                        ? `시작 · SM2 · 복습 예정 · ${selectedPackIds.length}팩`
                        : reviewScope === 'notMemorized'
                          ? `시작 · 단순 암기 · 안외움만 · ${selectedPackIds.length}팩`
                          : `시작 · 단순 암기 · 전체 · ${selectedPackIds.length}팩`}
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
            <div className={`mem-mode-inner mem-mode-inner--study${isWordCardSolo ? ' mem-mode-inner--word-solo' : ''}`}>
              <div className={`mem-mode-stats-bar${isSm2Mode ? ' mem-mode-stats-bar--sm2' : ''}`}>
                {isSm2Mode ? (
                  sm2CardMetrics ? (
                    <div className="mem-mode-sm2-metrics mem-mode-sm2-metrics--minimal" aria-label="현재 카드 SM2 지표">
                      <span className="mem-mode-sm2-metric-inline">
                        <span className="mem-mode-sm2-metric-k">다음 복습</span>
                        <span className="mem-mode-sm2-metric-v">{sm2CardMetrics.interval}일 뒤</span>
                      </span>
                      <span className="mem-mode-sm2-metric-sep" aria-hidden="true" />
                      <span className="mem-mode-sm2-metric-inline">
                        <span className="mem-mode-sm2-metric-k">난이도</span>
                        <span
                          className="mem-mode-sm2-metric-v"
                          title={`ease factor ${sm2CardMetrics.efRaw.toFixed(2)} · 난이도는 높을수록 어려움`}
                        >
                          {sm2CardMetrics.easeScore100}점
                        </span>
                      </span>
                    </div>
                  ) : null
                ) : (
                  <>
                    <span className="mem-mode-stat is-ok">외움 {stats.memorized}</span>
                    <span className="mem-mode-stat is-bad">안외움 {stats.notMemorized}</span>
                    <span className="mem-mode-stat is-neutral">미지정 {stats.untouched}</span>
                  </>
                )}
              </div>

              {!isSm2Mode && currentStatus && (
              <div className="mem-mode-progress-row">
                  <span className={`mem-mode-status-chip is-${currentStatus.kind}`}>
                    {currentStatus.text}
                  </span>
              </div>
              )}

              <div className="mem-mode-card-body mem-note-paper mem-note-paper--play">
                <div className="mem-note-paper-margin" aria-hidden="true" />
                <div
                  className={[
                    'mem-note-paper-rows',
                    'mem-mode-content-wrap',
                    hasStudyCardImage ? 'has-image' : '',
                    isWordCardSolo ? 'mem-mode-content-wrap--word-solo' : ''
                  ].filter(Boolean).join(' ')}
                >
                  {!hideImages && currentImagePath && (
                    <div className="mem-mode-image-side">
                      <img
                        src={currentImagePath}
                        alt="카드 이미지"
                        className="mem-mode-card-image"
                      />
                    </div>
                  )}

                  <div className={`mem-mode-content-side${currentCard?.card_type === 'word' ? ' mem-mode-content-side--word' : ''}`}>
                    {currentCard?.card_type === 'word' ? (
                      renderWordMemContent()
                    ) : (
                      <>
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
                      </>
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
            <div className={`mem-mode-answer-btns${isSm2Mode ? ' mem-mode-answer-btns--sm2' : ''}`}>
              <button
                className="mem-mode-answer-btn wrong"
                onClick={() => handleSetStatus(0)}
                disabled={saving}
              >
                {isSm2Mode ? '모름' : '안외움'}
              </button>
              {isSm2Mode && (
                <button
                  type="button"
                  className="mem-mode-answer-btn hesitant"
                  onClick={() => handleSetStatus(2)}
                  disabled={saving}
                >
                  애매
                </button>
              )}
              <button
                className="mem-mode-answer-btn correct"
                onClick={() => handleSetStatus(1)}
                disabled={saving}
              >
                {isSm2Mode ? '알고 있음' : '외움'}
              </button>
            </div>
            {renderWordSwitchesInFooter()}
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

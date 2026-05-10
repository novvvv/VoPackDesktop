import React, { useState, useEffect, useCallback, useRef } from 'react';
import { deckAPI, packAPI, cardAPI, csvAPI } from './api';
import { formatDate } from './utils';
import { clearMemorizationSession, getMemorizationSessionPreview } from './utils/memorizationSession';
import Sidebar from './components/layout/Sidebar';
import RightSidebar from './components/layout/RightSidebar';
import MainContent from './components/layout/MainContent';
import Dashboard from './components/layout/Dashboard';
import MemorizationStatusView from './components/layout/MemorizationStatusView';
import GameMode from './components/study/GameMode';
import DeckEditModal from './components/modals/DeckEditModal';
import DeckAddModal from './components/modals/DeckAddModal';
import QuickAddModal from './components/modals/QuickAddModal';
import LoginModal from './components/modals/LoginModal';

function App() {
  // 뷰 상태: 'dashboard' | 'main'
  const [currentView, setCurrentView] = useState('dashboard');
  // 다크모드 상태
  const [isDarkMode, setIsDarkMode] = useState(() => {
    // 로컬스토리지에서 테마 불러오기
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') === 'dark';
    }
    return false;
  });

  const [decks, setDecks] = useState([]); // 모든 덱 모록
  const [selectedDeckId, setSelectedDeckId] = useState(null); // 선택된 덱 ID
  const [selectedDeck, setSelectedDeck] = useState(null);  // 선택된 덱 상세 정보
  const [packs, setPacks] = useState([]); // 선택된 덱의 Pack 목록
  const [selectedPackId, setSelectedPackId] = useState(null); // 선택된 Pack ID
  const [selectedPack, setSelectedPack] = useState(null); // 선택된 Pack 상세 정보
  const [cards, setCards] = useState([]); // 선택된 Pack의 Card 목록

  // 게임 모드 관련 state
  const [isGameMode, setIsGameMode] = useState(false); // 게임 모드 여부
  const [isMemorizationGameMode, setIsMemorizationGameMode] = useState(false); // 암기 게임 모드 여부
  const [resumeMemorizationGame, setResumeMemorizationGame] = useState(false);
  const [memSessionPreview, setMemSessionPreview] = useState(() => getMemorizationSessionPreview());

  // 빠른 단어 추가 모달 관련 state
  const [showQuickAddModal, setShowQuickAddModal] = useState(false);

  // 로그인 모달 관련 state
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userInfo, setUserInfo] = useState(null);

  // 덱 모달 관련 state
  const [showDeckEditModal, setShowDeckEditModal] = useState(false);
  const [showDeckAddModal, setShowDeckAddModal] = useState(false);
  const [selectedDeckForEdit, setSelectedDeckForEdit] = useState(null);

  // RightSidebar 통계 갱신용 트리거 (카드 변경 시 +1)
  const [statsRefreshTrigger, setStatsRefreshTrigger] = useState(0);
  const [isLeftSidebarVisible, setIsLeftSidebarVisible] = useState(true);
  const [isRightSidebarVisible, setIsRightSidebarVisible] = useState(true);
  const [deckMemorizationStats, setDeckMemorizationStats] = useState({});

  // 통계 갱신 함수
  const refreshStats = () => setStatsRefreshTrigger(prev => prev + 1);

  const refreshMemSessionPreview = useCallback(() => {
    setMemSessionPreview(getMemorizationSessionPreview());
  }, []);

  useEffect(() => {
    refreshMemSessionPreview();
  }, [statsRefreshTrigger, refreshMemSessionPreview]);

  useEffect(() => {
    async function loadDeckMemorizationStats() {
      if (!decks || decks.length === 0) {
        setDeckMemorizationStats({});
        return;
      }
      try {
        const entries = await Promise.all(
          decks.map(async (deck) => {
            const deckCards = await cardAPI.getByDeckId(deck.id);
            const total = deckCards.length;
            const memorized = deckCards.filter((card) => card.memorization_status === 1).length;
            const rate = total > 0 ? Math.round((memorized / total) * 100) : 0;
            return [deck.id, { total, memorized, rate }];
          })
        );
        setDeckMemorizationStats(Object.fromEntries(entries));
      } catch (error) {
        console.error('덱 암기 통계 로드 실패:', error);
      }
    }
    loadDeckMemorizationStats();
  }, [decks, statsRefreshTrigger]);

  // ** 다크모드 토글 시 body에 data-theme 속성 설정 **
  useEffect(() => {
    document.body.setAttribute('data-theme', isDarkMode ? 'dark' : 'light');
    localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  // ** 다크모드 토글 핸들러 **
  function handleThemeToggle() {
    setIsDarkMode(prev => !prev);
  }

  // ** 대시보드로 이동 **
  function handleGoToDashboard() {
    setCurrentView('dashboard');
  }

  // ** 컴포넌트가 처음 마운트 되었을때 덱 목록 loadDecks() 로드 ** 
  useEffect(() => {
    loadDecks();
  }, []);

  // ** selectedDeckId가 변경될 떄마다 덱 정보 호출 loadDeckData ** 
  useEffect(() => {
    if (selectedDeckId && typeof selectedDeckId === 'number') {
      loadDeckData(selectedDeckId);

      // 덱이 변경되면 Pack 선택 초기화
      setSelectedPackId(null);
      setSelectedPack(null);
      setCards([]);

    }
  }, [selectedDeckId]);

  // [method] loadCards : packId로 해당 팩의 카드 목록 로드 
  const loadCards = useCallback(async (packId) => {
    try {
      const pack = await packAPI.getById(packId);
      const cardsData = await cardAPI.getByPackId(packId);
      setSelectedPack(pack);
      setCards(cardsData);
    }
    catch (error) {
      // TODO: 추후에 랜더링 페이지 제작 
      console.error('카드 로드 실패:', error);
    }
  }, []);

  // ** selectedPackId가 변경될 때마다 카드 정보 호출 loadCards **
  useEffect(() => {
    if (selectedPackId) {
      loadCards(selectedPackId);
    }
  }, [selectedPackId]);

  // ** 즐겨찾기 선택 시 자동으로 카드 로드 **
  useEffect(() => {
    if (selectedDeckId === 'favorites') {
      const loadFavorites = async () => {
        try {
          const favoriteCards = await cardAPI.getFavorites();
          setCards(favoriteCards);
        } catch (error) {
          console.error('즐겨찾기 로드 실패:', error);
        }
      };
      loadFavorites();
    }
  }, [selectedDeckId]);

  // ** CSV 동기화 완료 시 카드 목록 자동 갱신 **
  const selectedPackIdRef = useRef(selectedPackId);
  useEffect(() => { selectedPackIdRef.current = selectedPackId; }, [selectedPackId]);

  useEffect(() => {
    const unsubscribe = csvAPI.onSynced(async (packId) => {
      const currentPackId = selectedPackIdRef.current;
      if (currentPackId && currentPackId === packId) {
        await loadCards(packId);
        refreshStats();
      }
    });
    return unsubscribe;
  }, [loadCards]);

  async function loadDecks() {
    try {
      const decksData = await deckAPI.getAll();
      console.log('덱 목록:', decksData);
      setDecks(decksData);

      if (decksData.length > 0) {
        setSelectedDeckId(decksData[0].id);
      }
    }
    catch (error) {
      console.error('덱 목록 로드 실패:', error);
    }
  }

  async function loadDeckData(deckId) {
    try {
      const deck = await deckAPI.getById(deckId);
      const packsData = await packAPI.getByDeckId(deckId);
      setSelectedDeck(deck);
      setPacks(packsData);
    } catch (error) {
      console.error('덱 데이터 로드 실패:', error);
    }
  }

  function handleDeckSelect(deckId) {
    setSelectedDeckId(deckId);
    setCurrentView('main'); // 덱 선택 시 메인 뷰로 전환
  }

  // [method::handler] handlePackSelect : Pack Handler 
  function handlePackSelect(packId) {
    setSelectedPackId(packId);
  }

  // [method::handler] handlerBackToPacks : Pack Table로 돌아가기 핸들러 
  function handleBackToPacks() {
    setSelectedPackId(null);
    setSelectedPack(null);
    setCards([]);
  }

  // [method::handler] handleFavoritesClick : 즐겨찾기 클릭 핸들러
  function handleFavoritesClick() {
    // 상태를 먼저 업데이트 (useEffect가 자동으로 카드 로드)
    setCurrentView('main');
    setSelectedDeckId('favorites');
    setSelectedDeck(null);
    setPacks([]);
    setSelectedPackId(null);
    setSelectedPack(null);
    // cards는 useEffect에서 자동으로 로드됨
  }

  function handleMemorizationViewClick() {
    setCurrentView('main');
    setSelectedDeckId('memorization-status');
    setSelectedDeck(null);
    setPacks([]);
    setSelectedPackId(null);
    setSelectedPack(null);
    setCards([]);
  }

  // [method::handler] handleStartGame : 게임 시작 핸들러
  function handleStartGame() {
    setIsMemorizationGameMode(false);
    setResumeMemorizationGame(false);
    setIsGameMode(true);
    setCurrentView('dashboard');
  }

  function handleStartMemorizationGame() {
    const preview = getMemorizationSessionPreview();
    if (preview) {
      const ok = window.confirm(
        `진행중인 암기 학습이 있습니다 (${preview.at}/${preview.total}).\n\n새로 시작하면 진행 기록이 초기화됩니다.\n정말 새로 시작할까요?`
      );
      if (!ok) {
        handleResumeMemorizationGame();
        return;
      }
      clearMemorizationSession();
      refreshMemSessionPreview();
    }
    setIsGameMode(false);
    setResumeMemorizationGame(false);
    setIsMemorizationGameMode(true);
    setCurrentView('dashboard');
  }

  function handleResumeMemorizationGame() {
    if (!decks || decks.length === 0) {
      alert('먼저 덱을 추가해주세요.');
      return;
    }
    setIsGameMode(false);
    setResumeMemorizationGame(true);
    setIsMemorizationGameMode(true);
    setCurrentView('dashboard');
  }

  function handleResumeMemorizationConsumed() {
    setResumeMemorizationGame(false);
  }

  // [method::handler] handleExitGame : 게임 종료 핸들러
  async function handleExitGame() {
    setIsGameMode(false);

    // 통계 즉시 갱신
    refreshStats();

    // 게임 종료 후 카드 목록 새로고침 (SM2 데이터 반영)
    if (selectedPackId) {
      await loadCards(selectedPackId);
    }

    // 통계 다시 갱신 (데이터 로드 후)
    refreshStats();
  }

  async function handleExitMemorizationGame() {
    setIsMemorizationGameMode(false);
    setResumeMemorizationGame(false);
    refreshMemSessionPreview();
    refreshStats();
    if (selectedPackId) {
      await loadCards(selectedPackId);
    }
  }

  // [method] loadCardsForPacks : 여러 Pack의 카드들을 한번에 로드
  async function loadCardsForPacks(packIds) {
    const allCards = [];
    for (const packId of packIds) {
      const cardsData = await cardAPI.getByPackId(packId);
      allCards.push(...cardsData);
    }
    return allCards;
  }

  // [method::handler] handleCardAdd : Card 추가 핸들러
  async function handleCardAdd(packId, front, back, cardType, word, pronounce, mean, example, exampleMean, imagePath = null, skipCreate = false, title = null, contentJson = null, cardSchemaVersion = 1) {
    try {
      // skipCreate가 true이면 카드 생성은 건너뛰고 목록만 갱신 (CardAddModal에서 이미 생성한 경우)
      let newCard;
      if (!skipCreate) {
        newCard = await cardAPI.create(packId, front, back, cardType, word, pronounce, mean, example, exampleMean, null, title, contentJson, cardSchemaVersion);

        // 이미지가 선택되어 있으면 업로드
        if (imagePath && newCard?.id) {
          try {
            const uploadResult = await cardAPI.uploadImage(imagePath, newCard.id);
            if (uploadResult.success) {
              const uploadedImagePath = uploadResult.imagePath;
              // 카드 업데이트로 이미지 경로 저장
              await cardAPI.update(newCard.id, newCard.front, newCard.back, newCard.card_type,
                newCard.word, newCard.pronounce, newCard.mean, newCard.example, newCard.example_mean, uploadedImagePath, newCard.title, newCard.content_json, newCard.card_schema_version || 1);
            }
          } catch (error) {
            console.error('이미지 업로드 실패:', error);
            // 이미지 업로드 실패해도 카드는 생성됨
          }
        }
      }
      // Card 추가 후 현재 Pack의 카드 목록 다시 로드
      if (selectedPackId === packId) {
        await loadCards(packId);
      }
      // RightSidebar 통계 갱신
      refreshStats();
    } catch (error) {
      console.error('Card 추가 실패:', error);
      throw error;
    }
  }

  // [method::handler] handleCardUpdate : Card 수정 핸들러
  async function handleCardUpdate(cardId, front, back, cardType, word, pronounce, mean, example, exampleMean, imagePath = null, title = null, contentJson = null, cardSchemaVersion = 1) {
    try {
      await cardAPI.update(cardId, front, back, cardType, word, pronounce, mean, example, exampleMean, imagePath, title, contentJson, cardSchemaVersion);
      // Card 수정 후 현재 Pack의 카드 목록 다시 로드
      if (selectedPackId) {
        await loadCards(selectedPackId);
      }
      // 즐겨찾기 뷰인 경우 즐겨찾기 목록 다시 로드
      if (selectedDeckId === 'favorites') {
        const favoriteCards = await cardAPI.getFavorites();
        setCards(favoriteCards);
      }
    } catch (error) {
      console.error('Card 수정 실패:', error);
      throw error;
    }
  }

  // [method::handler] handleCardDelete : Card 삭제 핸들러
  async function handleCardDelete(cardId) {
    try {
      await cardAPI.delete(cardId);
      // Card 삭제 후 현재 Pack의 카드 목록 다시 로드
      if (selectedPackId) {
        await loadCards(selectedPackId);
      }
      // 즐겨찾기 뷰인 경우 즐겨찾기 목록 다시 로드
      if (selectedDeckId === 'favorites') {
        const favoriteCards = await cardAPI.getFavorites();
        setCards(favoriteCards);
      }
      // RightSidebar 통계 갱신
      refreshStats();
    } catch (error) {
      console.error('Card 삭제 실패:', error);
      throw error;
    }
  }

  // [method::handler] handlePackAdd : Pack 추가 핸들러
  async function handlePackAdd(deckId, name, description, type) {
    try {
      console.log('Pack 생성 요청:', { deckId, name, description, type }); // 디버깅용
      const newPack = await packAPI.create(deckId, name, description, type);
      console.log('Pack 생성 결과:', newPack); // 디버깅용
      // Pack 추가 후 현재 덱의 Pack 목록 다시 로드
      if (selectedDeckId === deckId) {
        await loadDeckData(deckId);
      }
    } catch (error) {
      console.error('Pack 추가 실패:', error);
      throw error;
    }
  }

  // [method::handler] handlePackUpdate : Pack 수정 핸들러
  async function handlePackUpdate(packId, name, description, type) {
    try {
      await packAPI.update(packId, name, description, type);
      // Pack 수정 후 현재 덱의 Pack 목록 다시 로드
      if (selectedDeckId) {
        await loadDeckData(selectedDeckId);
      }
    } catch (error) {
      console.error('Pack 수정 실패:', error);
      throw error;
    }
  }

  // [method::handler] handlePackDelete : Pack 삭제 핸들러
  async function handlePackDelete(packId) {
    try {
      await packAPI.delete(packId);
      // Pack 삭제 후 현재 덱의 Pack 목록 다시 로드
      if (selectedDeckId) {
        await loadDeckData(selectedDeckId);
        // 삭제한 Pack이 선택되어 있었다면 선택 해제
        if (selectedPackId === packId) {
          handleBackToPacks();
        }
      }
    } catch (error) {
      console.error('Pack 삭제 실패:', error);
      throw error;
    }
  }

  // [method::handler] handleCSVConnect : CSV 파일 연결 핸들러
  async function handleCSVConnect(packId, csvPath = null) {
    try {
      // csvPath가 제공되지 않으면 파일 선택 다이얼로그 표시
      let selectedPath = csvPath;
      if (!selectedPath) {
        selectedPath = await csvAPI.selectFile();
        if (!selectedPath) {
          return; // 사용자가 취소한 경우
        }
      }


      // CSV 연결
      const result = await csvAPI.connect(packId, selectedPath);
      console.log('CSV 연결 결과:', result);

      if (result.success) {
        // Pack 목록 새로고침 (CSV 경로 포함)
        await loadDeckData(selectedDeckId);
        // 선택된 Pack이면 카드 목록도 새로고침
        if (selectedPackId === packId) {
          await loadCards(packId);
        }
        alert('CSV 파일이 연결되었습니다. 파일이 변경되면 자동으로 동기화됩니다.');
      } else {
        console.error('CSV 연결 실패 상세:', result.error);
        alert(`CSV 연결 실패: ${result.error || '알 수 없는 오류'}`);
      }
    } catch (error) {
      console.error('CSV 연결 실패 (catch):', error);
      alert(`CSV 연결에 실패했습니다: ${error.message || error}`);
    }
  }

  // [method::handler] handleCSVDisconnect : CSV 파일 연결 해제 핸들러
  async function handleCSVDisconnect(packId) {
    try {
      const result = await csvAPI.disconnect(packId);
      if (result.success) {
        await loadDeckData(selectedDeckId);
        alert('CSV 파일 연결이 해제되었습니다.');
      }
    } catch (error) {
      console.error('CSV 연결 해제 실패:', error);
      alert('CSV 연결 해제에 실패했습니다.');
    }
  }

  // [method::handler] handleDeckEditClick : 덱 편집 모달 열기
  async function handleDeckEditClick(deckId) {
    try {
      const deck = await deckAPI.getById(deckId);
      setSelectedDeckForEdit(deck);
      setShowDeckEditModal(true);
    } catch (error) {
      console.error('Deck 로드 실패:', error);
      alert('Deck 정보를 불러오는데 실패했습니다.');
    }
  }

  // [method::handler] handleDeckAddClick : 덱 추가 모달 열기
  function handleDeckAddClick() {
    setShowDeckAddModal(true);
  }

  // [method::handler] handleDeckAdd : 덱 추가
  async function handleDeckAdd(name, description) {
    try {
      await deckAPI.create(name, description);
      await loadDecks();
    } catch (error) {
      console.error('Deck 추가 실패:', error);
      throw error;
    }
  }

  // [method::handler] handleDeckUpdate : 덱 수정
  async function handleDeckUpdate(deckId, name, description) {
    try {
      await deckAPI.update(deckId, name, description);
      await loadDecks();
      // 현재 선택된 덱이면 상세 정보도 새로고침
      if (selectedDeckId === deckId) {
        await loadDeckData(deckId);
      }
    } catch (error) {
      console.error('Deck 수정 실패:', error);
      throw error;
    }
  }

  // [method::handler] handleDeckDelete : 덱 삭제
  async function handleDeckDelete(deckId) {
    try {
      await deckAPI.delete(deckId);
      await loadDecks();
      // 삭제된 덱이 선택되어 있었다면 선택 해제
      if (selectedDeckId === deckId) {
        setSelectedDeckId(null);
        setSelectedDeck(null);
        setPacks([]);
        setSelectedPackId(null);
        setSelectedPack(null);
        setCards([]);
        setCurrentView('dashboard');
      }
    } catch (error) {
      console.error('Deck 삭제 실패:', error);
      throw error;
    }
  }

  return (
    <>
      <button
        className="side-toggle-btn left"
        onClick={() => setIsLeftSidebarVisible((prev) => !prev)}
        title={isLeftSidebarVisible ? '좌측 패널 숨기기' : '좌측 패널 보기'}
      >
        {isLeftSidebarVisible ? '◀' : '▶'}
      </button>
      <button
        className="side-toggle-btn right"
        onClick={() => setIsRightSidebarVisible((prev) => !prev)}
        title={isRightSidebarVisible ? '우측 패널 숨기기' : '우측 패널 보기'}
      >
        {isRightSidebarVisible ? '▶' : '◀'}
      </button>

      {isLeftSidebarVisible && (
        <Sidebar
          decks={decks}
          selectedDeckId={selectedDeckId}
          onDeckSelect={handleDeckSelect}
          onStartGame={handleStartGame}
          onStartMemorizationGame={handleStartMemorizationGame}
          onMemorizationViewClick={handleMemorizationViewClick}
          onStoreClick={() => console.log('상점 메뉴 클릭')}
          onLogoClick={handleGoToDashboard}
          onDeckEdit={handleDeckEditClick}
          onDeckAdd={handleDeckAddClick}
          onFavoritesClick={handleFavoritesClick}
          deckMemorizationStats={deckMemorizationStats}
        />
      )}
      {currentView === 'dashboard' ? (
        <Dashboard
          onStoreClick={() => console.log('상점 클릭')}
          onSettingsClick={() => console.log('설정 클릭')}
          isDarkMode={isDarkMode}
          onThemeToggle={handleThemeToggle}
          decks={decks}
          isGameMode={isGameMode}
          isMemorizationGameMode={isMemorizationGameMode}
          onExitGame={handleExitGame}
          onExitMemorizationGame={handleExitMemorizationGame}
          onCardReviewed={refreshStats}
          onMemorizationStatusChanged={refreshStats}
          resumeMemorizationGame={resumeMemorizationGame}
          onResumeMemorizationConsumed={handleResumeMemorizationConsumed}
          onMemSessionPreviewRefresh={refreshMemSessionPreview}
          memSessionPreview={memSessionPreview}
          onResumeMemorization={handleResumeMemorizationGame}
        />
      ) : (
        selectedDeckId === 'memorization-status' ? (
          <MemorizationStatusView
            refreshTrigger={statsRefreshTrigger}
            memSessionPreview={memSessionPreview}
            onResumeMemorization={handleResumeMemorizationGame}
          />
        ) : (
          <MainContent
            deck={selectedDeck}
            packs={packs}
            selectedPack={selectedPack}
            cards={cards}
            selectedDeckId={selectedDeckId}
            onPackSelect={handlePackSelect}
            onBackToPacks={handleBackToPacks}
            onCardAdd={handleCardAdd}
            onCardUpdate={handleCardUpdate}
            onCardDelete={handleCardDelete}
            onPackAdd={handlePackAdd}
            onPackUpdate={handlePackUpdate}
            onPackDelete={handlePackDelete}
            onCSVConnect={handleCSVConnect}
            onCSVDisconnect={handleCSVDisconnect}
            onCSVRefresh={async () => {
              // Pack 목록 새로고침
              if (selectedDeckId) {
                await loadDeckData(selectedDeckId);
              }
            }}
            memSessionPreview={memSessionPreview}
            onResumeMemorization={handleResumeMemorizationGame}
          />
        )
      )}
      {isRightSidebarVisible && (
        <RightSidebar
          decks={decks}
          refreshTrigger={statsRefreshTrigger}
          onQuickAddClick={() => setShowQuickAddModal(true)}
          onLoginClick={() => setShowLoginModal(true)}
          isLoggedIn={isLoggedIn}
          userInfo={userInfo}
        />
      )}

      {showQuickAddModal && (
        <QuickAddModal
          decks={decks}
          onClose={() => setShowQuickAddModal(false)}
          onCardAdded={async (packId, front, back, cardType, word, pronounce, mean, example, exampleMean) => {
            await handleCardAdd(packId, front, back, cardType, word, pronounce, mean, example, exampleMean);
            setShowQuickAddModal(false);
          }}
        />
      )}

      {showLoginModal && (
        <LoginModal
          onClose={() => setShowLoginModal(false)}
          onLogin={(userData) => {
            setIsLoggedIn(true);
            setUserInfo(userData);
            // TODO: 토큰을 안전하게 저장 (electron-store 또는 keytar 사용)
            localStorage.setItem('auth_token', userData.token); // Login Token
            localStorage.setItem('user_email', userData.email); // Email 
            setShowLoginModal(false);
          }}
        />
      )}

      {showDeckEditModal && selectedDeckForEdit && (
        <DeckEditModal
          deckId={selectedDeckForEdit.id}
          deck={selectedDeckForEdit}
          onClose={() => {
            setShowDeckEditModal(false);
            setSelectedDeckForEdit(null);
          }}
          onSave={handleDeckUpdate}
          onDelete={handleDeckDelete}
        />
      )}

      {showDeckAddModal && (
        <DeckAddModal
          onClose={() => setShowDeckAddModal(false)}
          onSave={handleDeckAdd}
        />
      )}
    </>
  );
}

export default App;


import React, { useState, useEffect } from 'react';
import { deckAPI, packAPI, cardAPI, csvAPI } from './api';
import { formatDate } from './utils';
import Sidebar from './components/layout/Sidebar';
import RightSidebar from './components/layout/RightSidebar';
import MainContent from './components/layout/MainContent';
import Dashboard from './components/layout/Dashboard';
import StudyMode from './components/study/StudyMode';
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

  // 학습 모드 관련 state
  const [isStudyMode, setIsStudyMode] = useState(false); // 학습 모드 여부
  const [studyDeckId, setStudyDeckId] = useState(null); // 학습할 덱 ID
  const [studyPacks, setStudyPacks] = useState([]); // 학습할 덱의 Pack 목록

  // 게임 모드 관련 state
  const [isGameMode, setIsGameMode] = useState(false); // 게임 모드 여부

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

  // 통계 갱신 함수
  const refreshStats = () => setStatsRefreshTrigger(prev => prev + 1);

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
    if (selectedDeckId) {
      loadDeckData(selectedDeckId);

      // 덱이 변경되면 Pack 선택 초기화
      setSelectedPackId(null);
      setSelectedPack(null);
      setCards([]);

    }
  }, [selectedDeckId]);

  // ** selectedPackId가 변경될 때마다 카드 정보 호출 loadCards **
  useEffect(() => {
    if (selectedPackId) {
      loadCards(selectedPackId);
    }
  }, [selectedPackId]);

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


  // [method] loadCards : packId로 해당 팩의 카드 목록 로드 
  async function loadCards(packId) {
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

  // [method::handler] handleStartStudy : 학습 시작 핸들러
  function handleStartStudy() {
    setIsStudyMode(true);
  }

  // [method::handler] handleExitStudy : 학습 종료 핸들러
  async function handleExitStudy() {
    setIsStudyMode(false);
    setStudyDeckId(null);
    setStudyPacks([]);

    // 학습 종료 후 카드 목록 새로고침 (SM2 데이터 반영)
    if (selectedPackId) {
      await loadCards(selectedPackId);
    }
    // RightSidebar 통계 갱신
    refreshStats();
  }

  // [method::handler] handleStartGame : 게임 시작 핸들러
  function handleStartGame() {
    setIsGameMode(true);
  }

  // [method::handler] handleExitGame : 게임 종료 핸들러
  async function handleExitGame() {
    setIsGameMode(false);

    // 게임 종료 후 카드 목록 새로고침 (SM2 데이터 반영)
    if (selectedPackId) {
      await loadCards(selectedPackId);
    }
    // RightSidebar 통계 갱신
    refreshStats();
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
  async function handleCardAdd(packId, front, back, cardType, word, pronounce, mean, example, exampleMean) {
    try {
      await cardAPI.create(packId, front, back, cardType, word, pronounce, mean, example, exampleMean);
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
  async function handleCardUpdate(cardId, front, back, cardType, word, pronounce, mean, example, exampleMean) {
    try {
      await cardAPI.update(cardId, front, back, cardType, word, pronounce, mean, example, exampleMean);
      // Card 수정 후 현재 Pack의 카드 목록 다시 로드
      if (selectedPackId) {
        await loadCards(selectedPackId);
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
      <Sidebar
        decks={decks}
        selectedDeckId={selectedDeckId}
        onDeckSelect={handleDeckSelect}
        onStartStudy={handleStartStudy}
        onStartGame={handleStartGame}
        onStoreClick={() => console.log('상점 메뉴 클릭')}
        onLogoClick={handleGoToDashboard}
        onDeckEdit={handleDeckEditClick}
        onDeckAdd={handleDeckAddClick}
      />
      {currentView === 'dashboard' ? (
        <Dashboard
          onStoreClick={() => console.log('상점 클릭')}
          onSettingsClick={() => console.log('설정 클릭')}
          isDarkMode={isDarkMode}
          onThemeToggle={handleThemeToggle}
          onStudyStart={handleStartStudy}
          decks={decks}
          isGameMode={isGameMode}
          onExitGame={handleExitGame}
          onCardReviewed={refreshStats}
        />
      ) : (
        <MainContent
          deck={selectedDeck}
          packs={packs}
          selectedPack={selectedPack}
          cards={cards}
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
        />
      )}
      {isStudyMode && (
        <StudyMode
          decks={decks}
          onExit={handleExitStudy}
          onCardReviewed={refreshStats}
        />
      )}
      <RightSidebar
        decks={decks}
        refreshTrigger={statsRefreshTrigger}
        onQuickAddClick={() => setShowQuickAddModal(true)}
        onLoginClick={() => setShowLoginModal(true)}
        isLoggedIn={isLoggedIn}
        userInfo={userInfo}
      />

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


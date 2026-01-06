import React, { useState, useEffect } from 'react';
import { deckAPI, packAPI, cardAPI } from './api';
import { formatDate } from './utils';
import Sidebar from './components/Sidebar';
import MainContent from './components/MainContent';

function App() {

  const [decks, setDecks] = useState([]); // 모든 덱 모록
  const [selectedDeckId, setSelectedDeckId] = useState(null); // 선택된 덱 ID
  const [selectedDeck, setSelectedDeck] = useState(null);  // 선택된 덱 상세 정보
  const [packs, setPacks] = useState([]); // 선택된 덱의 Pack 목록
  const [selectedPackId, setSelectedPackId] = useState(null); // 선택된 Pack ID
  const [selectedPack, setSelectedPack] = useState(null); // 선택된 Pack 상세 정보
  const [cards, setCards] = useState([]); // 선택된 Pack의 Card 목록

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

  return (
    <>
      <Sidebar 
        decks={decks} 
        selectedDeckId={selectedDeckId}
        onDeckSelect={handleDeckSelect}
      />
      <MainContent 
        deck={selectedDeck}
        packs={packs}
        selectedPack={selectedPack}
        cards={cards}
        onPackSelect={handlePackSelect}
        onBackToPacks={handleBackToPacks}
      />
    </>
  );
}

export default App;


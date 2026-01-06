// 브라우저 환경에서는 전역 변수 사용, Node.js 환경에서는 require 사용
const deckAPI = typeof window !== 'undefined' ? window.deckAPI : require('./api').deckAPI;
const packAPI = typeof window !== 'undefined' ? window.packAPI : require('./api').packAPI;

// UI 업데이트 함수
async function loadDecks() {
  try {
    const decks = await deckAPI.getAll();
    updateSidebar(decks);
    
    // 덱이 있으면 첫 번째 덱 자동 선택
    if (decks.length > 0) {
      await selectDeck(decks[0].id);
    } else {
      // 덱이 없을 때 빈 상태 표시
      showEmptyState();
    }
    
    return decks;
  } catch (error) {
    console.error('덱 목록 로드 실패:', error);
  }
}

function updateSidebar(decks) {
  const sidebarSection = document.querySelector('.sidebar-section');
  const existingItems = sidebarSection.querySelectorAll('.file-item');
  existingItems.forEach(item => item.remove());

  decks.forEach(deck => {
    const deckItem = document.createElement('div');
    deckItem.className = 'file-item';
    deckItem.dataset.deckId = deck.id; // data 속성 추가
    deckItem.innerHTML = `
      <span class="file-icon">📄</span>
      <span>${deck.name}</span>
    `;
    deckItem.onclick = () => selectDeck(deck.id);
    sidebarSection.appendChild(deckItem);
  });
}

async function selectDeck(deckId) {
  try {
    const deck = await deckAPI.getById(deckId);
    const packs = await packAPI.getByDeckId(deckId);
    
    updateMainContent(deck, packs);
    updateActiveDeck(deckId);
  } catch (error) {
    console.error('덱 선택 실패:', error);
  }
}

function updateMainContent(deck, packs) {
  const contentTitle = document.querySelector('.content-title');
  const contentMeta = document.querySelector('.content-header');
  
  contentTitle.textContent = deck.name;
  
  // 메타 정보 업데이트
  const metaHTML = `
    <div class="content-meta">${deck.description || ''}</div>
    <div class="content-meta">생성일자 : ${formatDate(deck.created_at)}</div>
    <div class="content-meta">수정일자 : ${formatDate(deck.updated_at)}</div>
  `;
  
  // 기존 메타 정보 제거 (title 제외)
  const existingMeta = contentMeta.querySelectorAll('.content-meta');
  existingMeta.forEach(meta => meta.remove());
  
  contentMeta.insertAdjacentHTML('beforeend', metaHTML);
}

function updateActiveDeck(deckId) {
  const allItems = document.querySelectorAll('.file-item');
  allItems.forEach(item => {
    item.classList.remove('active');
    // data-deck-id 속성으로 정확하게 찾기
    if (item.dataset.deckId === String(deckId)) {
      item.classList.add('active');
    }
  });
}

function showEmptyState() {
  const contentTitle = document.querySelector('.content-title');
  const contentBody = document.querySelector('.content-body');
  
  contentTitle.textContent = '덱이 없습니다';
  if (contentBody) {
    contentBody.innerHTML = '<p>새로운 덱을 생성해주세요.</p>';
  }
}

function formatDate(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('ko-KR');
}

// 앱 초기화
document.addEventListener('DOMContentLoaded', () => {
  loadDecks();
});

module.exports = {
  loadDecks,
  selectDeck,
  updateSidebar,
  updateMainContent
};


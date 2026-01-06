const { ipcRenderer } = require('electron');

// ========================
// API 함수들
// ========================

// Deck 관련 API
const deckAPI = {
  getAll: () => ipcRenderer.invoke('deck:getAll'),
  getById: (id) => ipcRenderer.invoke('deck:getById', id),
  create: (name, description) => ipcRenderer.invoke('deck:create', name, description),
  update: (id, name, description) => ipcRenderer.invoke('deck:update', id, name, description),
  delete: (id) => ipcRenderer.invoke('deck:delete', id)
};

// Pack 관련 API
const packAPI = {
  getByDeckId: (deckId) => ipcRenderer.invoke('pack:getByDeckId', deckId),
  getById: (id) => ipcRenderer.invoke('pack:getById', id),
  create: (deckId, name, description) => ipcRenderer.invoke('pack:create', deckId, name, description),
  update: (id, name, description) => ipcRenderer.invoke('pack:update', id, name, description),
  delete: (id) => ipcRenderer.invoke('pack:delete', id)
};

// Card 관련 API
const cardAPI = {
  getByPackId: (packId) => ipcRenderer.invoke('card:getByPackId', packId),
  getById: (id) => ipcRenderer.invoke('card:getById', id),
  create: (packId, front, back, cardType) => ipcRenderer.invoke('card:create', packId, front, back, cardType),
  update: (id, front, back, cardType) => ipcRenderer.invoke('card:update', id, front, back, cardType),
  delete: (id) => ipcRenderer.invoke('card:delete', id)
};

// ========================
// UI 함수들
// ========================

async function loadDecks() {
  try {
    const decks = await deckAPI.getAll();
    console.log('덱 목록:', decks);
    updateSidebar(decks);
    
    if (decks.length > 0) {
      await selectDeck(decks[0].id);
    } else {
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
    deckItem.dataset.deckId = deck.id;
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
  const contentDescription = document.querySelector('.content-description');
  const packsContainer = document.querySelector('.packs-container');
  const contentMetaRow = document.querySelector('.content-meta-row');
  
  // Title 설정
  contentTitle.textContent = deck.name;
  
  // Description 설정
  if (deck.description) {
    contentDescription.textContent = deck.description;
    contentDescription.style.display = 'block';
  } else {
    contentDescription.textContent = '';
    contentDescription.style.display = 'none';
  }
  
  // Pack 표 생성
  packsContainer.innerHTML = '';
  if (packs && packs.length > 0) {
    const table = document.createElement('table');
    table.className = 'packs-table';
    
    // 헤더
    const thead = document.createElement('thead');
    thead.innerHTML = `
      <tr>
        <th>Pack</th>
        <th>Description</th>
        <th>Date</th>
      </tr>
    `;
    table.appendChild(thead);
    
    // 바디
    const tbody = document.createElement('tbody');
    packs.forEach(pack => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>
          <div class="pack-name-wrapper">
            <span class="edit-icon" data-pack-id="${pack.id}">⚙</span>
            <span class="pack-name">${pack.name}</span>
          </div>
        </td>
        <td>${pack.description || ''}</td>
        <td>${formatDate(pack.created_at)}</td>
      `;
      
      // 수정 아이콘 클릭 이벤트
      const editIcon = row.querySelector('.edit-icon');
      editIcon.onclick = (e) => {
        e.stopPropagation();
        console.log('Pack 수정:', pack.id);
        // TODO: Pack 수정 팝업 구현
      };
      
      tbody.appendChild(row);
    });
    
    // 추가 행
    const addRow = document.createElement('tr');
    addRow.className = 'add-pack-row';
    addRow.innerHTML = `
      <td><span class="add-icon">+</span> Pack 추가</td>
      <td></td>
      <td></td>
    `;
    addRow.onclick = () => {
      console.log('Pack 추가 클릭');
      // TODO: Pack 추가 기능 구현
    };
    tbody.appendChild(addRow);
    
    table.appendChild(tbody);
    packsContainer.appendChild(table);
  } else {
    // Pack이 없을 때도 추가 행만 표시
    const table = document.createElement('table');
    table.className = 'packs-table';
    
    const thead = document.createElement('thead');
    thead.innerHTML = `
      <tr>
        <th>Pack</th>
        <th>Description</th>
        <th>Date</th>
      </tr>
    `;
    table.appendChild(thead);
    
    const tbody = document.createElement('tbody');
    const addRow = document.createElement('tr');
    addRow.className = 'add-pack-row';
    addRow.innerHTML = `
      <td><span class="add-icon">+</span> Pack 추가</td>
      <td></td>
      <td></td>
    `;
    addRow.onclick = () => {
      console.log('Pack 추가 클릭');
      // TODO: Pack 추가 기능 구현
    };
    tbody.appendChild(addRow);
    table.appendChild(tbody);
    packsContainer.appendChild(table);
  }
  
  // 기존 메타 정보 제거
  contentMetaRow.innerHTML = '';
  
  // 메타 정보 생성 (날짜)
  const createdDate = document.createElement('div');
  createdDate.className = 'content-meta';
  createdDate.textContent = formatDate(deck.created_at);
  contentMetaRow.appendChild(createdDate);
}

function updateActiveDeck(deckId) {
  const allItems = document.querySelectorAll('.file-item');
  allItems.forEach(item => {
    item.classList.remove('active');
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
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}.${month}.${day}`;
}

// ========================
// 앱 초기화
// ========================
document.addEventListener('DOMContentLoaded', () => {
  console.log('앱 초기화 시작');
  loadDecks();
});


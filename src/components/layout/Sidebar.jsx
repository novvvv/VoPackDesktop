import React from 'react';

function Sidebar({ decks, selectedDeckId, onDeckSelect, onStartGame, onStartMemorizationGame, onMemorizationViewClick, onLogoClick, onDeckEdit, onDeckAdd, onFavoritesClick, deckMemorizationStats = {} }) {

  const handleEditClick = (e, deckId) => {
    e.stopPropagation();
    if (onDeckEdit) {
      onDeckEdit(deckId);
    }
  };

  const handleLogoClick = () => {
    if (onLogoClick) {
      onLogoClick();
    }
  };

  const handleAddDeckClick = () => {
    if (onDeckAdd) {
      onDeckAdd();
    }
  };

  return (
    <div className="sidebar">
      <div className="sidebar-header" onClick={handleLogoClick}>
        <div className="logo-text">
          냥키
        </div>
      </div>

      <div className="sidebar-section">
        <div className="section-title">Deck</div>
        {decks.map(deck => (
          <div
            key={deck.id}
            className={`file-item ${selectedDeckId === deck.id ? 'active' : ''}`}
            onClick={() => onDeckSelect(deck.id)}
          >
            <div className="deck-name-block">
              <span className="deck-name">{deck.name}</span>
              <span className="deck-mem-rate">
                암기율 {deckMemorizationStats[deck.id]?.rate ?? 0}% · {deckMemorizationStats[deck.id]?.memorized ?? 0}/{deckMemorizationStats[deck.id]?.total ?? 0}
              </span>
            </div>
            <div className="deck-actions">
              <span
                className="deck-menu-icon"
                onClick={(e) => handleEditClick(e, deck.id)}
                title="Deck 설정"
              >
                ⋯
              </span>
            </div>
          </div>
        ))}
        <div className="file-item add-deck-item" onClick={handleAddDeckClick}>
          <span className="add-deck-text">+ Deck 추가</span>
        </div>
        <div
          className="file-item game-mode-item"
          onClick={() => {
            // 덱이 있으면 게임모드 시작, 없으면 알림
            if (decks && decks.length > 0) {
              if (onStartGame) {
                onStartGame();
              }
            } else {
              alert('게임할 덱이 없습니다. 먼저 덱을 추가해주세요.');
            }
          }}
        >
          <span className="game-mode-text">게임모드</span>
        </div>
        <div
          className="file-item game-mode-item"
          onClick={() => {
            if (decks && decks.length > 0) {
              if (onStartMemorizationGame) {
                onStartMemorizationGame();
              }
            } else {
              alert('게임할 덱이 없습니다. 먼저 덱을 추가해주세요.');
            }
          }}
        >
          <span className="game-mode-text">암기 게임모드</span>
        </div>
        <div
          className={`file-item ${selectedDeckId === 'memorization-status' ? 'active' : ''}`}
          onClick={() => {
            if (onMemorizationViewClick) {
              onMemorizationViewClick();
            }
          }}
        >
          <span className="deck-name">암기 상태 보기</span>
        </div>
      </div>

      <div className="sidebar-section">
        <div className="section-title">즐겨찾기</div>
        <div
          className={`file-item ${selectedDeckId === 'favorites' ? 'active' : ''}`}
          onClick={() => {
            if (onFavoritesClick) {
              onFavoritesClick();
            }
          }}
        >
          <span className="deck-name">⭐ 즐겨찾기</span>
        </div>
      </div>
    </div>
  );
}

export default Sidebar;


import React from 'react';

function Sidebar({ decks, selectedDeckId, onDeckSelect, onStartStudy, onStartGame, onLogoClick, onDeckEdit, onDeckAdd }) {

  const handleStudyClick = (e, deckId) => {
    e.stopPropagation();
    onStartStudy(deckId);
  };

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
          NyangKi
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
            <span className="deck-name">{deck.name}</span>
            <div className="deck-actions">
              <span
                className="deck-menu-icon"
                onClick={(e) => handleEditClick(e, deck.id)}
                title="Deck 설정"
              >
                ⋯
              </span>
              <button
                className="study-btn"
                onClick={(e) => handleStudyClick(e, deck.id)}
                title="학습 시작"
              >
                ▶
              </button>
            </div>
          </div>
        ))}
        <div className="file-item add-deck-item" onClick={handleAddDeckClick}>
          <span className="add-deck-text">+ Deck 추가</span>
        </div>
        <div
          className="file-item auto-study-item"
          onClick={() => {
            // 덱이 있으면 첫 번째 덱으로 학습 시작, 없으면 알림
            if (decks && decks.length > 0) {
              onStartStudy(decks[0].id);
            } else {
              alert('학습할 덱이 없습니다. 먼저 덱을 추가해주세요.');
            }
          }}
        >
          <span className="auto-study-text">자동 학습</span>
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
      </div>
    </div>
  );
}

export default Sidebar;


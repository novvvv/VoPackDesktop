import React from 'react';

function Sidebar({ decks, selectedDeckId, onDeckSelect, onStartStudy, onStoreClick, onLogoClick, onDeckEdit, onDeckAdd }) {
  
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

  const handleStoreClick = () => {
    if (onStoreClick) {
      onStoreClick();
    } else {
      console.log('상점 메뉴 클릭');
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
          VoPack Desktop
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
      </div>

      <div className="sidebar-footer">
        <div 
          className="sidebar-menu-item"
          onClick={handleStoreClick}
        >
          <span>상점</span>
        </div>
      </div>
    </div>
  );
}

export default Sidebar;


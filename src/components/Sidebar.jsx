import React from 'react';

function Sidebar({ decks, selectedDeckId, onDeckSelect }) {
  return (
    <div className="sidebar">
      <div className="sidebar-header">
        VoPack Desktop
      </div>
      
      <div className="sidebar-section">
        <div className="section-title">Deck</div>
        {decks.map(deck => (
          <div
            key={deck.id}
            className={`file-item ${selectedDeckId === deck.id ? 'active' : ''}`}
            onClick={() => onDeckSelect(deck.id)}
          >
            <span className="file-icon">📄</span>
            <span>{deck.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Sidebar;


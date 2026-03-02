import React from 'react';
import GameMode from '../study/GameMode';

function Dashboard({ onStoreClick, onSettingsClick, isDarkMode, onThemeToggle, decks, isGameMode, onExitGame, onCardReviewed }) {
  return (
    <div className="dashboard-v2">
      <img
        src="./assets/cat/Nyangki_2.png"
        alt="Nyangki"
        className="dashboard-image"
      />
      
      {isGameMode && (
        <GameMode
          decks={decks}
          onExit={onExitGame}
          onCardReviewed={onCardReviewed}
        />
      )}
    </div>
  );
}

export default Dashboard;

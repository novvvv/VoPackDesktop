import React from 'react';
import GameMode from '../study/GameMode';

function Dashboard({ onStoreClick, onSettingsClick, isDarkMode, onThemeToggle, onStudyStart, decks, isGameMode, onExitGame, onCardReviewed }) {
  return (
    <div className="dashboard-v2">
      <img
        src="./assets/black.png"
        alt="Black"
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

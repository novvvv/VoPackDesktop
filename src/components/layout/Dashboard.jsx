import React from 'react';
import GameMode from '../study/GameMode';
import MemorizationGameMode from '../study/MemorizationGameMode';
import MemorizationResumeBar from '../MemorizationResumeBar';

function Dashboard({ onStoreClick, onSettingsClick, isDarkMode, onThemeToggle, decks, isGameMode, isMemorizationGameMode, onExitGame, onExitMemorizationGame, onCardReviewed, onMemorizationStatusChanged, resumeMemorizationGame, onResumeMemorizationConsumed, onMemSessionPreviewRefresh, memSessionPreview, onResumeMemorization }) {
  return (
    <div className="dashboard-v2">
      {!isGameMode && !isMemorizationGameMode && (
        <div className="dashboard-center-slot">
          <MemorizationResumeBar preview={memSessionPreview} onResume={onResumeMemorization} />
        </div>
      )}
      {isGameMode && (
        <GameMode
          decks={decks}
          onExit={onExitGame}
          onCardReviewed={onCardReviewed}
        />
      )}
      {isMemorizationGameMode && (
        <MemorizationGameMode
          decks={decks}
          onExit={onExitMemorizationGame}
          onStatusChanged={onMemorizationStatusChanged}
          resumeRequested={!!resumeMemorizationGame}
          onResumeConsumed={onResumeMemorizationConsumed}
          onMemSessionPreviewRefresh={onMemSessionPreviewRefresh}
        />
      )}
    </div>
  );
}

export default Dashboard;

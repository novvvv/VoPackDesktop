import React, { useState, useEffect } from 'react';
import { cardAPI, packAPI } from '../api';

function RightSidebar({ decks }) {
  const [dueCardsCount, setDueCardsCount] = useState(0);
  const [totalCardsCount, setTotalCardsCount] = useState(0);
  const [loading, setLoading] = useState(true);

  // 전체 덱의 학습해야 할 단어 개수 계산
  useEffect(() => {
    const calculateDueCards = async () => {
      if (!decks || decks.length === 0) {
        setDueCardsCount(0);
        setTotalCardsCount(0);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        let totalDue = 0;
        let totalCards = 0;

        // 모든 덱의 모든 팩에서 학습해야 할 카드 수 계산
        for (const deck of decks) {
          const packs = await packAPI.getByDeckId(deck.id);
          for (const pack of packs) {
            const dueCards = await cardAPI.getDueCards(pack.id);
            const allCards = await cardAPI.getByPackId(pack.id);
            totalDue += dueCards.length;
            totalCards += allCards.length;
          }
        }

        setDueCardsCount(totalDue);
        setTotalCardsCount(totalCards);
      } catch (error) {
        console.error('학습할 단어 계산 실패:', error);
      } finally {
        setLoading(false);
      }
    };

    calculateDueCards();

    // 주기적으로 업데이트 (30초마다)
    const interval = setInterval(calculateDueCards, 30000);
    return () => clearInterval(interval);
  }, [decks]);

  const progressPercentage = totalCardsCount > 0 
    ? (dueCardsCount / totalCardsCount) * 100 
    : 0;

  return (
    <div className="sidebar right-sidebar">
      <div className="sidebar-section">
        {/* 프로필 이미지 영역 */}
        {/* <div className="right-sidebar-profile" onClick={handleSelectImage}>
          {profileImage ? (
            <img 
              src={profileImage} 
              alt="Profile" 
              className="right-sidebar-profile-image" 
            />
          ) : (
            <div className="right-sidebar-profile-placeholder">
              <span className="right-sidebar-profile-plus">+</span>
              <span className="right-sidebar-profile-text">프로필 이미지 추가</span>
            </div>
          )}
        </div> */}

        {/* 학습할 단어 프로그레스바 */}
        <div className="right-sidebar-progress">
          <div className="progress-row">
            <div className="progress-label">학습할 단어</div>
            {loading ? (
              <span className="progress-loading">계산 중...</span>
            ) : (
              <div className="progress-values">
                <span className="progress-current">{dueCardsCount.toLocaleString()}</span>
                <span className="progress-separator">/</span>
                <span className="progress-total">{totalCardsCount.toLocaleString()}</span>
              </div>
            )}
          </div>
          <div className="progress-bar-container">
            <div 
              className="progress-bar-fill" 
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default RightSidebar;

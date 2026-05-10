import React, { useState, useEffect, useCallback } from 'react';
import { cardAPI, packAPI } from '../../api';

// @Param refreshTrigger - 이벤트 기반으로 통계를 즉시 갱신하기 위한 트리거
// @Param decks - deckAPI.getAll()로 모든 덱을 불러옴
function RightSidebar({ decks, refreshTrigger, onLoginClick, isLoggedIn, userInfo }) {
  const [todayAddedCount, setTodayAddedCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const [todayGoal, setTodayGoal] = useState(20);
  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [goalInputValue, setGoalInputValue] = useState('');

  const [userProfile] = useState({
    name: '도이',
    email: 'novslog@gmail.com',
    avatar: null,
  });

  const calculateStats = useCallback(async () => {
    if (!decks || decks.length === 0) {
      setTodayAddedCount(0);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      let todayAdded = 0;

      const today = new Date();
      const todayYear = today.getFullYear();
      const todayMonth = String(today.getMonth() + 1).padStart(2, '0');
      const todayDay = String(today.getDate()).padStart(2, '0');
      const todayStr = `${todayYear}-${todayMonth}-${todayDay}`;

      const getDateOnly = (dateString) => {
        if (!dateString) return null;
        const date = new Date(dateString);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      };

      for (const deck of decks) {
        const packs = await packAPI.getByDeckId(deck.id);
        for (const pack of packs) {
          const allCards = await cardAPI.getByPackId(pack.id);

          const todayAddedCards = allCards.filter((card) => {
            if (!card.created_at) return false;
            const cardDate = getDateOnly(card.created_at);
            return cardDate === todayStr;
          });
          todayAdded += todayAddedCards.length;
        }
      }

      setTodayAddedCount(todayAdded);
    } catch (error) {
      console.error('통계 계산 실패:', error);
    } finally {
      setLoading(false);
    }
  }, [decks]);

  useEffect(() => {
    const savedGoal = localStorage.getItem('todayGoal');
    if (savedGoal) {
      const parsedGoal = parseInt(savedGoal, 10);
      if (!isNaN(parsedGoal) && parsedGoal > 0) {
        setTodayGoal(parsedGoal);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('todayGoal', todayGoal.toString());
  }, [todayGoal]);

  useEffect(() => {
    calculateStats();
  }, [decks, refreshTrigger, calculateStats]);

  const todayProgressPercentage = (todayAddedCount / todayGoal) * 100;

  const handleGoalClick = () => {
    setIsEditingGoal(true);
    setGoalInputValue(todayGoal.toString());
  };

  const handleGoalSave = () => {
    const newGoal = parseInt(goalInputValue, 10);
    if (!isNaN(newGoal) && newGoal > 0 && newGoal <= 10000) {
      setTodayGoal(newGoal);
      setIsEditingGoal(false);
    } else {
      setGoalInputValue(todayGoal.toString());
      setIsEditingGoal(false);
    }
  };

  const handleGoalCancel = () => {
    setGoalInputValue(todayGoal.toString());
    setIsEditingGoal(false);
  };

  const handleGoalKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleGoalSave();
    } else if (e.key === 'Escape') {
      handleGoalCancel();
    }
  };

  return (
    <div className="sidebar right-sidebar">
      <div className="sidebar-section">
        <div className="profile-section">
          <div className="profile-avatar">
            {userProfile.avatar ? (
              <img src={userProfile.avatar} alt={userProfile.name} />
            ) : (
              <div className="profile-avatar-placeholder">
                {userProfile.name.charAt(0)}
              </div>
            )}
          </div>
          <div className="profile-info">
            <div className="profile-name-row">
              <div className="profile-name">{userProfile.name}</div>
              <div className="profile-badge">
                <span className="badge-icon">👑</span>
                <span className="badge-text">VVIP</span>
              </div>
            </div>
            <div className="profile-email">{userProfile.email}</div>
          </div>
        </div>

        <div className="right-sidebar-divider"></div>

        <div className="right-sidebar-progress">
          <div className="progress-row">
            <div className="progress-label">오늘 추가한 단어</div>
            {loading ? (
              <span className="progress-loading">...</span>
            ) : (
              <div className="progress-values">
                <span className="progress-current">{todayAddedCount.toLocaleString()}</span>
                <span className="progress-separator">/</span>
                {isEditingGoal ? (
                  <input
                    type="number"
                    min="1"
                    max="10000"
                    value={goalInputValue}
                    onChange={(e) => setGoalInputValue(e.target.value)}
                    onBlur={handleGoalSave}
                    onKeyDown={handleGoalKeyDown}
                    autoFocus
                    className="goal-input"
                    style={{
                      width: '60px',
                      textAlign: 'center',
                      border: '1px solid #4a90e2',
                      borderRadius: '4px',
                      padding: '2px 4px',
                      fontSize: 'inherit',
                      fontFamily: 'inherit',
                      backgroundColor: 'var(--bg-primary)',
                      color: 'var(--text-primary)',
                      outline: 'none'
                    }}
                  />
                ) : (
                  <span
                    className="progress-total goal-editable"
                    onClick={handleGoalClick}
                    title="클릭하여 목표값 변경"
                    style={{
                      cursor: 'pointer',
                      userSelect: 'none',
                      transition: 'opacity 0.2s'
                    }}
                    onMouseEnter={(e) => { e.target.style.opacity = '0.7'; }}
                    onMouseLeave={(e) => { e.target.style.opacity = '1'; }}
                  >
                    {todayGoal.toLocaleString()}
                  </span>
                )}
              </div>
            )}
          </div>
          <div className="progress-bar-container">
            <div
              className="progress-bar-fill"
              style={{ width: `${Math.min(todayProgressPercentage, 100)}%` }}
            />
          </div>
        </div>

        <div className="right-sidebar-divider"></div>

        <div className="recommend-section" style={{ marginTop: '16px' }}>
          {isLoggedIn && userInfo ? (
            <div className="recommend-card">
              <div className="recommend-content">
                <div className="recommend-title">{userInfo.email}</div>
                <div className="recommend-description">로그인됨</div>
              </div>
              <div className="recommend-arrow">✓</div>
            </div>
          ) : (
            <div
              className="recommend-card"
              onClick={onLoginClick}
              style={{ cursor: 'pointer' }}
            >
              <div className="recommend-content">
                <div className="recommend-title">로그인</div>
                <div className="recommend-description">계정에 로그인하세요</div>
              </div>
              <div className="recommend-arrow">→</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default RightSidebar;

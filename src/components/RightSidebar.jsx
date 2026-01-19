import React, { useState, useEffect } from 'react';
import { cardAPI, packAPI } from '../api';

function RightSidebar({ decks }) {
  const [todayReviewedCount, setTodayReviewedCount] = useState(0);
  const [todayTotalDueCount, setTodayTotalDueCount] = useState(0);
  const [todayAddedCount, setTodayAddedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const todayGoal = 20; // 오늘 목표 단어 수

  // 통계 계산
  useEffect(() => {
    const calculateStats = async () => {
      if (!decks || decks.length === 0) {
        setTodayReviewedCount(0);
        setTodayTotalDueCount(0);
        setTodayAddedCount(0);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        let currentDue = 0;
        let todayReviewed = 0;
        let todayAdded = 0;

        // 오늘 날짜 (로컬 시간 기준 YYYY-MM-DD 형식)
        const today = new Date();
        const todayYear = today.getFullYear();
        const todayMonth = String(today.getMonth() + 1).padStart(2, '0');
        const todayDay = String(today.getDate()).padStart(2, '0');
        const todayStr = `${todayYear}-${todayMonth}-${todayDay}`;

        // 날짜를 로컬 시간 기준으로 비교하는 헬퍼 함수
        const getLocalDateString = (dateString) => {
          if (!dateString) return null;
          const date = new Date(dateString);
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const day = String(date.getDate()).padStart(2, '0');
          return `${year}-${month}-${day}`;
        };

        // 모든 덱의 모든 팩에서 통계 계산
        for (const deck of decks) {
          const packs = await packAPI.getByDeckId(deck.id);
          for (const pack of packs) {
            const dueCards = await cardAPI.getDueCards(pack.id);
            const allCards = await cardAPI.getByPackId(pack.id);
            
            currentDue += dueCards.length;
            
            // 오늘 복습 완료한 카드 수 계산 (last_reviewed_at이 오늘인 카드)
            const todayReviewedCards = allCards.filter(card => {
              if (!card.last_reviewed_at) return false;
              const reviewDate = getLocalDateString(card.last_reviewed_at);
              return reviewDate === todayStr;
            });
            todayReviewed += todayReviewedCards.length;
            
            // 오늘 추가한 카드 수 계산 (로컬 시간 기준)
            const todayAddedCards = allCards.filter(card => {
              if (!card.created_at) return false;
              const cardDate = getLocalDateString(card.created_at);
              return cardDate === todayStr;
            });
            todayAdded += todayAddedCards.length;
          }
        }

        setTodayReviewedCount(todayReviewed);
        // 오늘 총 복습해야 할 카드 = 현재 due + 오늘 이미 복습 완료한 카드
        setTodayTotalDueCount(currentDue + todayReviewed);
        setTodayAddedCount(todayAdded);
      } catch (error) {
        console.error('통계 계산 실패:', error);
      } finally {
        setLoading(false);
      }
    };

    calculateStats();

    // 주기적으로 업데이트 (30초마다)
    const interval = setInterval(calculateStats, 30000);
    return () => clearInterval(interval);
  }, [decks]);

  // 오늘 복습 진행률 프로그레스바
  const reviewProgressPercentage = todayTotalDueCount > 0 
    ? (todayReviewedCount / todayTotalDueCount) * 100 
    : 0;

  // 오늘 추가한 단어 프로그레스바
  const todayProgressPercentage = (todayAddedCount / todayGoal) * 100;

  // 작성자 블로그 바로가기
  const handleBlogClick = () => {
    window.open('https://github.com/novvvv', '_blank'); // 추후 실제 블로그 URL로 변경
  };

  // 상점 바로가기
  const handleShopClick = () => {
    console.log('상점 바로가기 클릭');
    // 추후 상점 기능 추가 예정
  };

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

        {/* 오늘 복습 진행률 프로그레스바 */}
        <div className="right-sidebar-progress">
          <div className="progress-row">
            <div className="progress-label">오늘 복습할 단어</div>
            {loading ? (
              <span className="progress-loading">...</span>
            ) : (
              <div className="progress-values">
                <span className="progress-current">{todayReviewedCount.toLocaleString()}</span>
                <span className="progress-separator">/</span>
                <span className="progress-total">{todayTotalDueCount.toLocaleString()}</span>
              </div>
            )}
          </div>
          <div className="progress-bar-container">
            <div 
              className="progress-bar-fill" 
              style={{ width: `${reviewProgressPercentage}%` }}
            />
          </div>
        </div>

        {/* 오늘 추가한 단어 프로그레스바 */}
        <div className="right-sidebar-progress">
          <div className="progress-row">
            <div className="progress-label">오늘 추가한 단어</div>
            {loading ? (
              <span className="progress-loading">...</span>
            ) : (
              <div className="progress-values">
                <span className="progress-current">{todayAddedCount.toLocaleString()}</span>
                <span className="progress-separator">/</span>
                <span className="progress-total">{todayGoal.toLocaleString()}</span>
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

        {/* 구분선 */}
        <div className="right-sidebar-divider"></div>

        {/* 배너 섹션 */}
        <div className="right-sidebar-banners">
          <div className="right-sidebar-banner" onClick={handleBlogClick}>
            <div className="banner-icon"></div>
            <div className="banner-text">개발자 블로그 바로가기</div>
          </div>
          <div className="right-sidebar-banner" onClick={handleShopClick}>
            <div className="banner-text">상점</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RightSidebar;

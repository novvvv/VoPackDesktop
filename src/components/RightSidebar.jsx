import React, { useState, useEffect, useCallback } from 'react';
import { cardAPI, packAPI } from '../api';

// @Param refreshTrigger - 이벤트 기반으로 통계를 즉시 갱신하기 위한 트리거 
// @Param decks - deckAPI.getAll()로 모든 덱을 불러옴
function RightSidebar({ decks, refreshTrigger }) {
  const [todayReviewedCount, setTodayReviewedCount] = useState(0); // 오늘 복습 완료한 카드 수 (정답 맞춘 카드)
  const [todayTotalDueCount, setTodayTotalDueCount] = useState(0); // 오늘 총 복습해야 할 카드 수 "현재 due 카드 수" 
  // ** "due 카드 수"란, SM2알고리즘을 도입해 현재 복습해야 할 카드를 의미 ** 
  const [todayAddedCount, setTodayAddedCount] = useState(0); // 오늘 새로 추가한 카드수 "오늘 추가한 단어" 프로그레스바의 분자 
  const [loading, setLoading] = useState(true); // 통계 계산 중 여부 

  // * "오늘 추가한 단어" (목표 단어) 관련 상태 변수
  const [todayGoal, setTodayGoal] = useState(20); // 오늘 목표 단어 수
  const [isEditingGoal, setIsEditingGoal] = useState(false); // 목표값 편집 모드
  const [goalInputValue, setGoalInputValue] = useState(''); // 편집 중인 목표값

  // 통계 계산 함수
  const calculateStats = useCallback(async () => {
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

      // 날짜 문자열에서 YYYY-MM-DD 부분만 추출 (Date 객체 변환 없이 직접 파싱)
      const getDateOnly = (dateString) => {
        if (!dateString) return null;
        // 'YYYY-MM-DD HH:MM:SS' 또는 'YYYY-MM-DDTHH:MM:SS' 형식에서 앞 10자만 추출
        return dateString.substring(0, 10);
      };

      // 모든 덱의 모든 팩에서 통계 계산
      for (const deck of decks) {
        const packs = await packAPI.getByDeckId(deck.id);
        for (const pack of packs) {
          const dueCards = await cardAPI.getDueCards(pack.id);
          const allCards = await cardAPI.getByPackId(pack.id);

          currentDue += dueCards.length;

          // 오늘 복습 완료한 카드 수 계산 
          // (last_reviewed_at이 오늘이고, 더 이상 due가 아닌 카드만 = 정답 맞춘 카드)
          const now = new Date();
          const todayReviewedAndDone = allCards.filter(card => {
            if (!card.last_reviewed_at) return false;
            const reviewDate = getDateOnly(card.last_reviewed_at);
            if (reviewDate !== todayStr) return false;

            // 더 이상 due가 아닌지 확인 (정답을 맞춰서 다음 복습이 미래인 경우)
            if (!card.next_review_at) return true;
            const nextReview = new Date(card.next_review_at);
            return nextReview > now;
          });
          todayReviewed += todayReviewedAndDone.length;

          // 오늘 추가한 카드 수 계산
          const todayAddedCards = allCards.filter(card => {
            if (!card.created_at) return false;
            const cardDate = getDateOnly(card.created_at);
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
  }, [decks]);

  // localStorage에서 목표값 불러오기
  useEffect(() => {
    const savedGoal = localStorage.getItem('todayGoal');
    if (savedGoal) {
      const parsedGoal = parseInt(savedGoal, 10);
      if (!isNaN(parsedGoal) && parsedGoal > 0) {
        setTodayGoal(parsedGoal);
      }
    }
  }, []);

  // 목표값 변경 시 localStorage에 저장
  useEffect(() => {
    localStorage.setItem('todayGoal', todayGoal.toString());
  }, [todayGoal]);

  // decks 변경 또는 refreshTrigger 변경 시 통계 재계산 (폴링 제거)
  useEffect(() => {
    calculateStats();
  }, [decks, refreshTrigger, calculateStats]);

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

  // 목표값 편집 시작
  const handleGoalClick = () => {
    setIsEditingGoal(true);
    setGoalInputValue(todayGoal.toString());
  };

  // 목표값 저장
  const handleGoalSave = () => {
    const newGoal = parseInt(goalInputValue, 10);
    if (!isNaN(newGoal) && newGoal > 0 && newGoal <= 10000) {
      setTodayGoal(newGoal);
      setIsEditingGoal(false);
    } else {
      // 유효하지 않은 값이면 원래 값으로 복원
      setGoalInputValue(todayGoal.toString());
      setIsEditingGoal(false);
    }
  };

  // 목표값 편집 취소
  const handleGoalCancel = () => {
    setGoalInputValue(todayGoal.toString());
    setIsEditingGoal(false);
  };

  // 목표값 입력 필드 키 이벤트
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
                    onMouseEnter={(e) => e.target.style.opacity = '0.7'}
                    onMouseLeave={(e) => e.target.style.opacity = '1'}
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

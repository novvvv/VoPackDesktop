import React, { useState, useEffect, useCallback } from 'react';
import { cardAPI, packAPI } from '../../api';

// @Param refreshTrigger - 이벤트 기반으로 통계를 즉시 갱신하기 위한 트리거 
// @Param decks - deckAPI.getAll()로 모든 덱을 불러옴
function RightSidebar({ decks, refreshTrigger, onQuickAddClick, onLoginClick, isLoggedIn, userInfo }) {
  const [todayReviewedCount, setTodayReviewedCount] = useState(0); // 오늘 복습 완료한 카드 수 (정답 맞춘 카드)
  const [todayTotalDueCount, setTodayTotalDueCount] = useState(0); // 오늘 총 복습해야 할 카드 수 "현재 due 카드 수" 
  // ** "due 카드 수"란, SM2알고리즘을 도입해 현재 복습해야 할 카드를 의미 ** 
  const [todayAddedCount, setTodayAddedCount] = useState(0); // 오늘 새로 추가한 카드수 "오늘 추가한 단어" 프로그레스바의 분자 
  const [loading, setLoading] = useState(true); // 통계 계산 중 여부 

  // * "오늘 추가한 단어" (목표 단어) 관련 상태 변수
  const [todayGoal, setTodayGoal] = useState(20); // 오늘 목표 단어 수
  const [isEditingGoal, setIsEditingGoal] = useState(false); // 목표값 편집 모드
  const [goalInputValue, setGoalInputValue] = useState(''); // 편집 중인 목표값

  // 주간 streak 더미 데이터 (7일: 월~일)
  const [weeklyStreak] = useState([
    { day: '월', date: 1, completed: true },
    { day: '화', date: 2, completed: true },
    { day: '수', date: 3, completed: false },
    { day: '목', date: 4, completed: true },
    { day: '금', date: 5, completed: true },
    { day: '토', date: 6, completed: false },
    { day: '일', date: 7, completed: true },
  ]);

  // 연속 학습 일수 더미 데이터
  const [currentStreak] = useState(5);

  // 현재 주차 계산 함수
  const getCurrentWeekInfo = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const day = now.getDate();

    // 해당 월의 첫 번째 날
    const firstDay = new Date(year, month - 1, 1);
    // 첫 번째 날이 속한 주의 시작일 (일요일)
    const firstDayOfWeek = firstDay.getDay();

    // 현재 날짜까지의 일수
    const daysFromStart = day - 1;

    // 주차 계산: (첫 주의 남은 일수 + 현재까지의 일수) / 7 + 1
    const weekNumber = Math.ceil((firstDayOfWeek + daysFromStart) / 7);

    return { year, month, weekNumber };
  };

  const weekInfo = getCurrentWeekInfo();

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

      // 날짜 문자열에서 로컬 시간 기준 YYYY-MM-DD 추출
      // (ISO 문자열의 UTC 시간대 문제 해결)
      const getDateOnly = (dateString) => {
        if (!dateString) return null;
        // Date 객체로 파싱하여 로컬 시간 기준 날짜 추출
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

  // 프로필 더미 데이터
  const [userProfile] = useState({
    name: '도이',
    email: 'novslog@gmail.com',
    avatar: null, // 추후 이미지 추가 가능
  });

  // 추천 항목 데이터
  const [recommendItems] = useState([
    {
      id: 1,
      type: 'blog',
      title: '개발자 블로그',
      description: '기술 블로그와 개발 일지',
      url: 'https://github.com/novvvv',
    },
    {
      id: 2,
      type: 'app',
      title: '단어 추가',
      description: '빠르게 단어 추가하기',
      url: '#',
      isQuickAdd: true,
    },
    {
      id: 3,
      type: 'membership',
      title: 'Premium 멤버십',
      description: '실시간 동기화 및 고급 기능',
      url: '#',
      isMembership: true,
    },
  ]);

  // 추천 항목 클릭 핸들러
  const handleRecommendClick = (item) => {
    if (item.isQuickAdd) {
      if (onQuickAddClick) {
        onQuickAddClick();
      }
    } else if (item.url && item.url !== '#') {
      window.open(item.url, '_blank');
    } else if (item.isMembership) {
      // 멤버십 페이지로 이동 또는 모달 열기
      console.log('멤버십 페이지로 이동');
    }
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
        {/* 프로필 섹션 */}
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

        {/* 구분선 */}
        <div className="right-sidebar-divider"></div>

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

        {/* 주간 Streak */}
        <div className="weekly-streak-container">
          <div className="weekly-streak-header">
            <div className="weekly-streak-label">주간 학습</div>
            <div className="streak-count-text">연속 {currentStreak}일 학습중</div>
          </div>
          <div className="week-info-text">
            {weekInfo.year}년 {weekInfo.month}월 {weekInfo.weekNumber}주차
          </div>
          <div className="weekly-streak-grid">
            {weeklyStreak.map((item, index) => (
              <div
                key={index}
                className={`weekly-streak-day ${item.completed ? 'completed' : ''}`}
                title={`${item.day}요일 ${item.completed ? '학습 완료' : '학습 안함'}`}
              >
                <div className="streak-day-label">{item.day}</div>
                <div className="streak-day-box"></div>
              </div>
            ))}
          </div>
        </div>

        {/* 구분선 */}
        <div className="right-sidebar-divider"></div>

        {/* 추천 섹션 */}
        <div className="recommend-section">
          <div className="recommend-label">추천</div>
          <div className="recommend-container">
            {recommendItems.map((item) => (
              <div
                key={item.id}
                className={`recommend-card ${item.isMembership ? 'membership-card' : ''}`}
                onClick={() => handleRecommendClick(item)}
              >
                <div className="recommend-content">
                  <div className="recommend-title">{item.title}</div>
                  <div className="recommend-description">{item.description}</div>
                </div>
                <div className="recommend-arrow">→</div>
              </div>
            ))}
          </div>
        </div>

        {/* 로그인/사용자 정보 */}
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

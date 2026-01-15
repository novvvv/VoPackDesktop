import React, { useState, useEffect } from 'react';
import { galleryAPI, systemAPI } from '../api';

// 더미 데이터
const dummyUserData = {
  name: '도이',
  email: 'novslog@gmail.com',
  streak: 12,
  totalCards: 847,
  reviewedToday: 45
};

const dummyWeeklyData = [
  { day: '월', cards: 32 },
  { day: '화', cards: 45 },
  { day: '수', cards: 28 },
  { day: '목', cards: 51 },
  { day: '금', cards: 38 },
  { day: '토', cards: 22 },
  { day: '일', cards: 45 }
];

// GitHub 스타일 학습 기록 더미 데이터 생성 (1년치)
const generateStudyHistory = () => {
  const today = new Date();
  const data = [];
  
  // 1년 전부터 오늘까지
  for (let i = 364; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    
    // 랜덤 학습량 (0-4 레벨)
    // 주말에는 학습량이 적고, 최근에 더 많이 학습한 패턴
    const dayOfWeek = date.getDay();
    const recency = (364 - i) / 364; // 최근일수록 1에 가까움
    
    let level = 0;
    const random = Math.random();
    
    if (random < 0.25) {
      level = 0; // 학습 안함
    } else if (random < 0.45) {
      level = 1; // 적은 학습
    } else if (random < 0.70) {
      level = 2; // 보통 학습
    } else if (random < 0.90) {
      level = 3; // 많은 학습
    } else {
      level = 4; // 매우 많은 학습
    }
    
    // 주말에는 학습량 감소
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      level = Math.max(0, level - 1);
    }
    
    data.push({
      date: date.toISOString().split('T')[0],
      level,
      count: level * 15 // 대략적인 카드 수
    });
  }
  
  return data;
};

const dummyStudyHistory = generateStudyHistory();

// 최근 12주 데이터만 사용
const recentStudyHistory = dummyStudyHistory.slice(-84); // 12주 x 7일 = 84일

function Dashboard({ onStoreClick, onSettingsClick, isDarkMode, onThemeToggle, onStudyStart, decks }) {
  const maxCards = Math.max(...dummyWeeklyData.map(d => d.cards));
  
  // 슬라이드 상태
  const [currentSlide, setCurrentSlide] = useState(0);
  const [touchStart, setTouchStart] = useState(null);
  const [touchEnd, setTouchEnd] = useState(null);
  
  // 현재 시각 상태
  const [currentTime, setCurrentTime] = useState(new Date());
  
  // 갤러리 이미지 상태
  const [gallery1Image, setGallery1Image] = useState(null);
  
  // localStorage에서 이미지 로드
  useEffect(() => {
    const savedImage = localStorage.getItem('dashboard_gallery1_image');
    if (savedImage) {
      setGallery1Image(savedImage);
    }
  }, []);
  
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    
    return () => clearInterval(timer);
  }, []);
  
  // 이미지 선택 핸들러
  const handleSelectImage = async () => {
    try {
      const result = await galleryAPI.selectImage();
      if (result && result.data) {
        setGallery1Image(result.data);
        localStorage.setItem('dashboard_gallery1_image', result.data);
      }
    } catch (error) {
      console.error('이미지 선택 실패:', error);
    }
  };
  
  // 시간 포맷팅
  const formatTime = (date) => {
    return date.toLocaleTimeString('ko-KR', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    });
  };
  
  const formatDate = (date) => {
    return date.toLocaleDateString('ko-KR', { 
      year: 'numeric',
      month: 'long', 
      day: 'numeric',
      weekday: 'long'
    });
  };

  // 터치 이벤트 핸들러
  const minSwipeDistance = 50;

  const onTouchStart = (e) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;

    if (isLeftSwipe && currentSlide < 2) {
      setCurrentSlide(currentSlide + 1);
    }
    if (isRightSwipe && currentSlide > 0) {
      setCurrentSlide(currentSlide - 1);
    }
  };

  // 마우스 드래그 핸들러
  const [mouseStart, setMouseStart] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  const onMouseDown = (e) => {
    setIsDragging(true);
    setMouseStart(e.clientX);
  };

  const onMouseMove = (e) => {
    if (!isDragging || mouseStart === null) return;
    const distance = mouseStart - e.clientX;
    if (Math.abs(distance) > minSwipeDistance) {
      if (distance > 0 && currentSlide < 2) {
        setCurrentSlide(currentSlide + 1);
        setIsDragging(false);
        setMouseStart(null);
      } else if (distance < 0 && currentSlide > 0) {
        setCurrentSlide(currentSlide - 1);
        setIsDragging(false);
        setMouseStart(null);
      }
    }
  };

  const onMouseUp = () => {
    setIsDragging(false);
    setMouseStart(null);
  };

  // 학습 시작 핸들러
  const handleStudyStart = (deckId) => {
    if (onStudyStart && deckId) {
      onStudyStart(deckId);
    }
  };

  // 블로그 열기 핸들러
  const handleOpenBlog = async () => {
    try {
      await systemAPI.openExternal('https://novslog.github.io');
    } catch (error) {
      console.error('블로그 열기 실패:', error);
    }
  };

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1 className="dashboard-title">Overview</h1>
        {/* <p className="dashboard-subtitle">오늘도 꾸준히 학습해보세요</p> */}
      </div>

      <div 
        className="dashboard-slider-container"
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
      >
        <div 
          className="dashboard-slider"
          style={{ transform: `translateX(-${currentSlide * 100}%)` }}
        >
          {/* 슬라이드 1: 기존 대시보드 */}
          <div className="dashboard-slide">
            <div className="dashboard-grid">
              {/* 사용자 프로필 카드 */}
              <div className="dashboard-card profile-card">
                <div className="profile-avatar"></div>
                <div className="profile-info">
                  <h3 className="profile-name">{dummyUserData.name}</h3>
                  <p className="profile-email">{dummyUserData.email}</p>
                </div>
                <div className="profile-streak">
                  <span className="streak-count">{dummyUserData.streak}일 연속</span>
                </div>
              </div>

              {/* 통계 카드들 */}
              <div className="dashboard-card stat-card">
                <div className="stat-content">
                  <div className="stat-value">{dummyUserData.totalCards}</div>
                  <div className="stat-label">전체 카드</div>
                </div>
              </div>

              <div className="dashboard-card stat-card">
                <div className="stat-content">
                  <div className="stat-value">{dummyUserData.reviewedToday}</div>
                  <div className="stat-label">오늘 학습</div>
                </div>
              </div>

              {/* 주간 학습 그래프 */}
              <div className="dashboard-card chart-card">
                <h3 className="card-title">주간 학습 현황</h3>
                <div className="chart-container">
                  {dummyWeeklyData.map((data, idx) => (
                    <div key={idx} className="chart-bar-group">
                      <div className="chart-bar-wrapper">
                        <div 
                          className="chart-bar" 
                          style={{ height: `${(data.cards / maxCards) * 100}%` }}
                        >
                          <span className="chart-bar-value">{data.cards}</span>
                        </div>
                      </div>
                      <span className="chart-bar-label">{data.day}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* GitHub 스타일 학습 기록 (축소 버전) */}
              <div className="dashboard-card contribution-card">
                <h3 className="card-title">학습 기록</h3>
                <div className="contribution-container">
                  <div className="contribution-graph">
                    {/* 12주 x 7일 그리드 */}
                    {Array.from({ length: 12 }, (_, weekIdx) => (
                      <div key={weekIdx} className="contribution-week">
                        {Array.from({ length: 7 }, (_, dayIdx) => {
                          const dataIdx = weekIdx * 7 + dayIdx;
                          const data = recentStudyHistory[dataIdx];
                          return (
                            <div
                              key={dayIdx}
                              className={`contribution-cell level-${data?.level || 0}`}
                              title={data ? `${data.date}: ${data.count}장 학습` : ''}
                            />
                          );
                        })}
                      </div>
                    ))}
                  </div>
                  <div className="contribution-legend">
                    <span className="legend-text">Less</span>
                    <div className="legend-cells">
                      <div className="contribution-cell level-0" />
                      <div className="contribution-cell level-1" />
                      <div className="contribution-cell level-2" />
                      <div className="contribution-cell level-3" />
                      <div className="contribution-cell level-4" />
                    </div>
                    <span className="legend-text">More</span>
                  </div>
                </div>
              </div>

              {/* 갤러리 1 - 최근학습/주간학습과 같은 높이 */}
              <div className="dashboard-card gallery-card-large">
                <div className="gallery-single" onClick={handleSelectImage}>
                  {gallery1Image ? (
                    <img src={gallery1Image} alt="Gallery 1" className="gallery-image" />
                  ) : (
                    <div className="gallery-placeholder">
                      <span className="gallery-plus">+</span>
                    </div>
                  )}
                </div>
              </div>

              {/* 현재 시각 */}
              <div className="dashboard-card time-card">
                <div className="time-display">
                  <div className="time-value">{formatTime(currentTime)}</div>
                  <div className="time-date">{formatDate(currentTime)}</div>
                </div>
              </div>

              {/* 상점 */}
              <div className="dashboard-card store-card" onClick={onStoreClick}>
                <div className="store-content">
                  <div className="store-title">상점</div>
                  <div className="store-description">새로운 덱과 테마를 둘러보세요</div>
                </div>
              </div>

              {/* 설정 */}
              <div className="dashboard-card settings-card" onClick={onSettingsClick}>
                <div className="store-content">
                  <div className="store-title">설정</div>
                  <div className="store-description">앱 설정을 변경하세요</div>
                </div>
              </div>

              {/* 다크모드 토글 */}
              <div className="dashboard-card theme-toggle-card" onClick={onThemeToggle}>
                <div className="theme-toggle-content">
                  <div className="theme-toggle-icon">{isDarkMode ? '☀' : '☽'}</div>
                  <div className="theme-toggle-label">{isDarkMode ? '라이트 모드' : '다크 모드'}</div>
                </div>
              </div>
            </div>
          </div>

          {/* 슬라이드 2: 작성자 블로그 + 학습 시작 */}
          <div className="dashboard-slide">
            <div className="dashboard-grid">
              {/* 작성자 블로그 바로가기 */}
              <div className="dashboard-card blog-card" onClick={handleOpenBlog}>
                <div className="blog-content">
                  <div className="blog-icon"></div>
                  <div className="blog-info">
                    <div className="blog-title">작성자 블로그</div>
                    <div className="blog-description">novslog.github.io</div>
                  </div>
                  <div className="blog-arrow">→</div>
                </div>
              </div>

              {/* 학습 시작 */}
              {decks && decks.length > 0 ? (
                decks.map(deck => (
                  <div 
                    key={deck.id} 
                    className="dashboard-card study-start-card" 
                    onClick={() => handleStudyStart(deck.id)}
                  >
                    <div className="study-start-content">
                      <div className="study-start-icon"></div>
                      <div className="study-start-info">
                        <div className="study-start-title">자동 학습 시작</div>
                        <div className="study-start-description">{deck.name}</div>
                      </div>
                      <div className="study-start-arrow">→</div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="dashboard-card study-start-card">
                  <div className="study-start-content">
                    <div className="study-start-icon">📚</div>
                    <div className="study-start-info">
                      <div className="study-start-title">학습 시작</div>
                      <div className="study-start-description">덱이 없습니다</div>
                    </div>
                  </div>
                </div>
              )}

              {/* 빈 카드들로 레이아웃 채우기 */}
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={`empty-${idx}`} className="dashboard-card empty-card"></div>
              ))}
            </div>
          </div>

          {/* 슬라이드 3: 빈 화면 */}
          <div className="dashboard-slide">
            <div className="dashboard-grid">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div key={`empty-${idx}`} className="dashboard-card empty-card"></div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 인디케이터 */}
      <div className="dashboard-indicators">
        {[0, 1, 2].map((index) => (
          <button
            key={index}
            className={`dashboard-indicator ${currentSlide === index ? 'active' : ''}`}
            onClick={() => setCurrentSlide(index)}
            aria-label={`슬라이드 ${index + 1}`}
          />
        ))}
      </div>
    </div>
  );
}

export default Dashboard;

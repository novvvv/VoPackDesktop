import React, { useState, useEffect } from 'react';
import { galleryAPI } from '../api';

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

const dummyRecentDecks = [
  { name: 'TOEIC 필수 단어', lastStudied: '2시간 전', progress: 72 },
  { name: 'JLPT N2 한자', lastStudied: '어제', progress: 45 },
  { name: '중국어 HSK 4급', lastStudied: '3일 전', progress: 28 }
];

function Dashboard({ onStoreClick, onSettingsClick, isDarkMode, onThemeToggle }) {
  const maxCards = Math.max(...dummyWeeklyData.map(d => d.cards));
  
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

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1 className="dashboard-title">Overview</h1>
        {/* <p className="dashboard-subtitle">오늘도 꾸준히 학습해보세요</p> */}
      </div>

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

        {/* 최근 학습 덱 */}
        <div className="dashboard-card recent-card">
          <h3 className="card-title">최근 학습</h3>
          <div className="recent-list">
            {dummyRecentDecks.map((deck, idx) => (
              <div key={idx} className="recent-item">
                <div className="recent-item-info">
                  <span className="recent-item-name">{deck.name}</span>
                  <span className="recent-item-time">{deck.lastStudied}</span>
                </div>
                <div className="recent-item-progress">
                  <div className="progress-bar">
                    <div 
                      className="progress-fill" 
                      style={{ width: `${deck.progress}%` }}
                    ></div>
                  </div>
                  <span className="progress-text">{deck.progress}%</span>
                </div>
              </div>
            ))}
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
  );
}

export default Dashboard;

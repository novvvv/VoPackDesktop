import React, { useState, useEffect } from 'react';
import { galleryAPI, systemAPI, cardAPI, packAPI } from '../api';
import WeeklyAddedWordsChart from './WeeklyAddedWordsChart';

function Dashboard({ onStoreClick, onSettingsClick, isDarkMode, onThemeToggle, onStudyStart, decks }) {
  // 전체 단어 수 (더미 데이터, 추후 실제 데이터로 교체)
  const [totalWords, setTotalWords] = useState(847);

  // 프로필 이미지 상태
  const [profileImage, setProfileImage] = useState(null);

  // 현재 시각 상태
  const [currentTime, setCurrentTime] = useState(new Date());

  // localStorage에서 프로필 이미지 로드
  useEffect(() => {
    const savedProfileImage = localStorage.getItem('dashboard_profile_image');
    if (savedProfileImage) {
      setProfileImage(savedProfileImage);
    }
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // 프로필 이미지 선택 핸들러
  const handleSelectProfileImage = async () => {
    try {
      const result = await galleryAPI.selectImage();
      if (result && result.data) {
        setProfileImage(result.data);
        localStorage.setItem('dashboard_profile_image', result.data);
      }
    } catch (error) {
      console.error('프로필 이미지 선택 실패:', error);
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
      month: 'short',
      day: 'numeric',
      weekday: 'short'
    });
  };

  return (
    <div className="dashboard-v2">
      {/* 상단: 그래프 영역 (50%) */}
      <div className="dashboard-chart-area">
        <WeeklyAddedWordsChart />
      </div>

      {/* 하단: 카드 그리드 영역 (50%) */}
      <div className="dashboard-cards-area">

        {/* 프로필 사진 카드 (1:2 비율) */}
        <div className="dash-card photo-card" onClick={handleSelectProfileImage}>
          {profileImage ? (
            <img src={profileImage} alt="Profile" className="photo-img" />
          ) : (
            <div className="photo-placeholder">
              <span className="photo-plus">+</span>
            </div>
          )}
        </div>

        {/* 시간 카드 */}
        <div className="dash-card time-card">
          <span className="time-value">{formatTime(currentTime)}</span>
          <span className="time-date">{formatDate(currentTime)}</span>
        </div>

        {/* 전체 단어 */}
        <div className="dash-card stat-card">
          <span className="stat-value">{totalWords.toLocaleString()}</span>
          <span className="stat-label">전체 단어</span>
        </div>

        {/* 자동 학습 */}
        <div className="dash-card action-card" onClick={() => onStudyStart && onStudyStart()}>
          <span className="action-icon">▶</span>
          <span className="action-label">자동 학습</span>
        </div>

        {/* 단어 추가 */}
        <div className="dash-card action-card">
          <span className="action-icon">+</span>
          <span className="action-label">단어 추가</span>
        </div>

      </div>
    </div>
  );
}

export default Dashboard;

import React from 'react';

// 주간 추가한 단어 더미 데이터
const dummyWeeklyAddedData = [
  { day: '월', added: 15 },
  { day: '화', added: 23 },
  { day: '수', added: 18 },
  { day: '목', added: 31 },
  { day: '금', added: 27 },
  { day: '토', added: 12 },
  { day: '일', added: 19 }
];

function WeeklyAddedWordsChart() {
  const maxAdded = Math.max(...dummyWeeklyAddedData.map(d => d.added), 1);

  return (
    <div className="weekly-added-chart-container">
      <div className="weekly-added-chart-header">
        <h3 className="weekly-added-chart-title">주간 추가한 단어</h3>
      </div>
      <div className="weekly-added-chart-content">
        {dummyWeeklyAddedData.map((data, idx) => (
          <div key={idx} className="weekly-added-bar-group">
            <div className="weekly-added-bar-wrapper">
              <div 
                className="weekly-added-bar" 
                style={{ height: `${(data.added / maxAdded) * 100}%` }}
              >
                <span className="weekly-added-bar-value">{data.added}</span>
              </div>
            </div>
            <span className="weekly-added-bar-label">{data.day}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default WeeklyAddedWordsChart;

import React from 'react';

export default function MemorizationResumeBar({ preview, onResume }) {
  if (!preview || !onResume) return null;
  return (
    <div className="mem-session-resume-bar">
      <button type="button" className="mem-session-resume-btn" onClick={onResume}>
        암기 학습 이어하기
        <span className="mem-session-resume-meta">{preview.at}/{preview.total}</span>
      </button>
    </div>
  );
}

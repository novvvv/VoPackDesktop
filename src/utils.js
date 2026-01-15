export function formatDate(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}.${month}.${day}`;
}

/**
 * 다음 복습 시간을 포맷팅하는 함수
 * 오늘이면 "오늘 (N분 후)" 또는 "오늘 (N시간 후)" 형식으로 표시
 * 오늘이 아니면 날짜만 표시
 */
export function formatNextReviewTime(nextReviewAtString) {
  if (!nextReviewAtString) return '오늘';
  
  const now = new Date();
  const nextReviewAt = new Date(nextReviewAtString);
  const diffMs = nextReviewAt.getTime() - now.getTime();
  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  
  // 같은 날인지 확인
  const isToday = 
    nextReviewAt.getFullYear() === now.getFullYear() &&
    nextReviewAt.getMonth() === now.getMonth() &&
    nextReviewAt.getDate() === now.getDate();
  
  if (isToday) {
    // 오늘이면서 과거이거나 현재 시간과 가까운 경우
    if (diffMinutes <= 0) {
      return '지금';
    } else if (diffMinutes < 60) {
      return `오늘 (${diffMinutes}분 후)`;
    } else {
      return `오늘 (${diffHours}시간 후)`;
    }
  } else if (diffDays === 1) {
    return '내일';
  } else if (diffDays > 0 && diffDays <= 7) {
    return `${diffDays}일 후`;
  } else {
    // 일주일 이상이면 날짜만 표시
    return formatDate(nextReviewAtString);
  }
}


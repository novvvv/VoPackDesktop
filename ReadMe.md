파일구조

src
/renderer.jsx : React Entry Point
/App.jsx (Main Component) : 전역 상태 관리 및 데이터 로드
/api.js : IPC API 함수
/utils.js : 유틸리티 함수

src/components
/Sidebar.jsx : 왼쪽 사이드바 컴포넌트
/MainContent.jsx : 오른쪽 메인 컨텐츠 컴포넌트

style.css : Css 전역 스타일
main.js : Electron Main Process

State Flow
App.jsx -> Sidebar (덱 목록 표시)
-> App.handleDeckSelect() -> App.loadDeckData() -> MainContent (덱 정보 + Pack Table)

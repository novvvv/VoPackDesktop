💡 Description <br>
KR: Poznan University of Technology의 Piotr Wozniak이 제안한 SM2 (Spaced Repetition) 알고리즘을 기반으로 제작된 외국어 학습 데스크탑 애플리케이션 입니다. 현재 개발 중인 Vopack (Mobile), Jp RAG Blog 등 전체 일본어 학습 서비스군을 통합 관리하는 중심 허브 역할을 목표로 합니다.

JP: Poznan University of Technology の Piotr Wozniak 氏が提唱した SM2 (Spaced Repetition) アルゴリズムに基づき制作された、外国語学習用デスクトップアプリケーションです。現在開発中の Vopack (Mobile) や Jp RAG Blog など、日本語学習サービス群を統合管理する中心的なハブとしての役割を目指しています。

✨ File Structure ✨

Services<br>
sm2Service.js - SM2 알고리즘의 핵심 로직을 담당합니다. <br>

- calculateSM2 - 사용자의 학습 성취도에 따라서 **EaseFactor(EF) 망각 계수**를 동적으로 계산하여 다음 복습 주기를 설정합니다.

Models<br>
card.js - 학습 카드 (Card Entity)의 데이터 처리 및 상태 관리를 담당합니다. <br>

- review: 카드 복습 처리 메소드 SM2 알고리즘 기반 <br>
- getDueCards: 특정 팩의 복습할 카드 목록을 조회한다.

**Todo** : 현재는 로컬 데이터라 상관 없지만 추후에 클라우드 연동 시 배치 업데이트 적용 <br>

Handlers <br>
cardHandlers.js: Electron의 IPC(Inter-Process Communication) 핸들러를 정의합니다. <br>
Renderer 프로세스(UI)의 요청을 받아 Backend(Service/Model) 로직으로 연결하는 역할을 수행합니다.

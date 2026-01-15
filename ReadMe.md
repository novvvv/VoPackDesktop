File Structure

<span style='background-color:#f1f8ff'>Services</span> <br>
sm2Service.js - SM2 알고리즘 적용 코드

<span style='background-color:#f1f8ff'> model </span><br>
card.js - Card Entity 관련 CRUD 메소드 <br>
review method - 카드 복습 처리 메소드 SM2 알고리즘 기반 <br>
**Todo** : 현재는 로컬 데이터라 상관 없지만 추후에 클라우드 연동 시 배치 업데이트 적용 <br>
getDueCards method - 특정 팩의 복습할 카드 목록을 조회한다.

<span style='background-color:#f1f8ff'> handlers </span><br>
... IPC Handler 정의 <br>
cardHandlers.js

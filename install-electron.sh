#!/bin/bash
# Electron 바이너리 강제 설치 스크립트

cd "$(dirname "$0")"

echo "Electron 바이너리 설치 중..."
node node_modules/electron/install.js

if [ $? -eq 0 ]; then
    echo "Electron 설치 완료!"
    echo "이제 'npm start' 또는 'npm run dev'를 실행하세요."
else
    echo "Electron 설치 실패. 다음 명령을 시도해보세요:"
    echo "  rm -rf node_modules/electron"
    echo "  npm install electron --save-dev"
fi

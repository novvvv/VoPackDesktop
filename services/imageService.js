const fs = require('fs');
const path = require('path');

// 이미지 저장 경로 (프로젝트 루트의 assets/card-images/)
const IMAGE_BASE_DIR = path.join(__dirname, '..', 'assets', 'card-images');

/**
 * 이미지 저장 폴더 초기화 (없으면 생성)
 */
function ensureImageDirectory() {
    if (!fs.existsSync(IMAGE_BASE_DIR)) {
        fs.mkdirSync(IMAGE_BASE_DIR, { recursive: true });
        console.log('이미지 저장 폴더 생성:', IMAGE_BASE_DIR);
    }
}

/**
 * 이미지 파일 저장
 * @param {string} sourcePath - 원본 이미지 파일 경로 (사용자가 선택한 파일) 또는 base64 데이터 URL
 * @param {number} cardId - 카드 ID
 * @returns {string} 저장된 이미지의 상대 경로 (예: "card-images/card_1_1234567890.png")
 */
function saveCardImage(sourcePath, cardId) {
    // 이미지 폴더 확인/생성
    ensureImageDirectory();

    // base64 데이터 URL인지 확인
    if (sourcePath.startsWith('data:image/')) {
        // base64 데이터 URL 처리
        const matches = sourcePath.match(/^data:image\/(\w+);base64,(.+)$/);
        if (!matches) {
            throw new Error('잘못된 이미지 데이터 형식입니다.');
        }

        const ext = `.${matches[1]}`;
        const base64Data = matches[2];

        // 파일명 생성: card_{cardId}_{timestamp}.{ext}
        const timestamp = Date.now();
        const filename = `card_${cardId}_${timestamp}${ext}`;
        const destPath = path.join(IMAGE_BASE_DIR, filename);

        // base64를 버퍼로 변환하여 파일 저장
        const buffer = Buffer.from(base64Data, 'base64');
        fs.writeFileSync(destPath, buffer);
        console.log(`이미지 저장 완료 (base64): ${destPath}`);

        // 상대 경로 반환
        return `card-images/${filename}`;
    }

    // 일반 파일 경로 처리
    if (!fs.existsSync(sourcePath)) {
        throw new Error('이미지 파일이 존재하지 않습니다.');
    }

    // 원본 파일 확장자 추출
    const ext = path.extname(sourcePath).toLowerCase();
    const allowedExts = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];

    if (!allowedExts.includes(ext)) {
        throw new Error('지원하지 않는 이미지 형식입니다. (jpg, png, gif, webp만 가능)');
    }

    // 파일명 생성: card_{cardId}_{timestamp}.{ext}
    const timestamp = Date.now();
    const filename = `card_${cardId}_${timestamp}${ext}`;
    const destPath = path.join(IMAGE_BASE_DIR, filename);

    // 파일 복사
    fs.copyFileSync(sourcePath, destPath);
    console.log(`이미지 저장 완료: ${destPath}`);

    // 상대 경로 반환 (DB에 저장할 경로)
    return `card-images/${filename}`;
}

/**
 * 이미지 파일 삭제
 * @param {string} imagePath - 이미지 상대 경로 (예: "card-images/card_1_1234567890.png")
 */
function deleteCardImage(imagePath) {
    if (!imagePath) {
        return; // 경로가 없으면 무시
    }

    // 상대 경로를 절대 경로로 변환
    const fullPath = path.join(__dirname, '..', 'assets', imagePath);

    if (fs.existsSync(fullPath)) {
        try {
            fs.unlinkSync(fullPath);
            console.log(`이미지 삭제 완료: ${fullPath}`);
        } catch (error) {
            console.error('이미지 삭제 실패:', error);
        }
    }
}

/**
 * 이미지 파일 경로가 유효한지 확인
 * @param {string} imagePath - 이미지 상대 경로
 * @returns {boolean} 파일이 존재하면 true
 */
function imageExists(imagePath) {
    if (!imagePath) {
        return false;
    }

    const fullPath = path.join(__dirname, '..', 'assets', imagePath);
    return fs.existsSync(fullPath);
}

/**
 * 이미지 파일의 절대 경로 반환 (렌더러에서 사용)
 * @param {string} imagePath - 이미지 상대 경로
 * @returns {string|null} 절대 경로 또는 null
 */
function getImageAbsolutePath(imagePath) {
    if (!imagePath || !imageExists(imagePath)) {
        return null;
    }

    return path.join(__dirname, '..', 'assets', imagePath);
}

/**
 * 카드 삭제 시 관련 이미지도 삭제
 * @param {number} cardId - 카드 ID
 * @param {string} imagePath - 이미지 경로 (선택적, 있으면 바로 삭제)
 */
function deleteCardImageByCardId(cardId, imagePath = null) {
    // imagePath가 제공되면 바로 삭제
    if (imagePath) {
        deleteCardImage(imagePath);
        return;
    }

    // imagePath가 없으면 cardId로 검색해서 삭제
    ensureImageDirectory();
    const files = fs.readdirSync(IMAGE_BASE_DIR);
    const pattern = new RegExp(`^card_${cardId}_`);

    files.forEach(file => {
        if (pattern.test(file)) {
            const filePath = path.join(IMAGE_BASE_DIR, file);
            try {
                fs.unlinkSync(filePath);
                console.log(`카드 ${cardId}의 이미지 삭제: ${file}`);
            } catch (error) {
                console.error(`이미지 삭제 실패 (${file}):`, error);
            }
        }
    });
}

module.exports = {
    saveCardImage,
    deleteCardImage,
    deleteCardImageByCardId,
    imageExists,
    getImageAbsolutePath,
    ensureImageDirectory
};

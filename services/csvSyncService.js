const chokidar = require('chokidar');
const fs = require('fs');
const Papa = require('papaparse');
const Card = require('../models/Card');

// CSV 파일 감시자 관리 (packId -> watcher)
const csvWatchers = new Map();

/**
 * CSV 파일을 파싱하여 카드 데이터 배열로 변환
 * CSV 형식: Front,Back,Type,Date 또는 front,back,type,date 등
 */
function parseCSV(csvPath) {
  if (!fs.existsSync(csvPath)) {
    throw new Error('CSV 파일이 존재하지 않습니다.');
  }

  const csvContent = fs.readFileSync(csvPath, 'utf-8');

  return new Promise((resolve, reject) => {
    Papa.parse(csvContent, {
      header: true,
      skipEmptyLines: true,
      encoding: 'UTF-8',
      complete: (results) => {
        // CSV 헤더 확인 (Front, Back, Type, Image 또는 Word 타입 필드 등)
        const headers = Object.keys(results.data[0] || {});
        const uuidKey = headers.find(h => h.toLowerCase().trim() === 'uuid');
        const idKey = headers.find(h => h.toLowerCase().trim() === 'id'); // 하위 호환성용
        const frontKey = headers.find(h => h.toLowerCase().trim() === 'front') || headers[0];
        const backKey = headers.find(h => h.toLowerCase().trim() === 'back') || headers[1];
        const typeKey = headers.find(h => h.toLowerCase().trim() === 'type');
        const imageKey = headers.find(h => h.toLowerCase().trim() === 'image' || h.toLowerCase().trim() === 'image_path');

        // Word 타입 필드
        const wordKey = headers.find(h => h.toLowerCase().trim() === 'word');
        const pronounceKey = headers.find(h => h.toLowerCase().trim() === 'pronounce');
        const meanKey = headers.find(h => h.toLowerCase().trim() === 'mean');
        const exampleKey = headers.find(h => h.toLowerCase().trim() === 'example');
        const exampleMeanKey = headers.find(h => h.toLowerCase().trim() === 'example_mean' || h.toLowerCase().trim() === 'example mean');

        // 필터링: front 또는 word가 있는 행만
        const filterKey = wordKey || frontKey;

        const cards = results.data
          .filter(row => row[filterKey]) // Front 또는 Word가 비어있지 않은 행만
          .map(row => ({
            uuid: uuidKey && row[uuidKey] ? String(row[uuidKey]).trim() : null, // UUID 우선
            id: idKey && row[idKey] ? parseInt(row[idKey], 10) : null, // 하위 호환성용 (UUID 없을 때만 사용)
            front: String(row[frontKey] || row[wordKey] || '').trim(),
            back: String(row[backKey] || '').trim(),
            card_type: typeKey ? String(row[typeKey] || 'basic').trim() : (wordKey ? 'word' : 'basic'),
            image_path: imageKey ? String(row[imageKey] || '').trim() || null : null,
            // Word 타입 필드
            word: wordKey ? String(row[wordKey] || '').trim() : null,
            pronounce: pronounceKey ? String(row[pronounceKey] || '').trim() : null,
            mean: meanKey ? String(row[meanKey] || '').trim() : null,
            example: exampleKey ? String(row[exampleKey] || '').trim() : null,
            example_mean: exampleMeanKey ? String(row[exampleMeanKey] || '').trim() : null
          }));

        resolve(cards);
      },
      error: (error) => {
        reject(error);
      }
    });
  });
}

/**
 * CSV 데이터를 Pack의 카드로 업데이트
 * ID 기반 매칭으로 UPDATE/INSERT/DELETE 수행 (SM2 데이터 보존)
 */
async function syncCardsFromCSV(packId, cards) {
  if (isWritingCSV) {
    return; // 앱이 CSV 쓰는 중이면 무시
  }

  try {
    // 기존 카드 조회
    const existingCards = Card.getByPackId(packId);
    const existingCardsByUuid = new Map(); // uuid -> card 매핑
    const existingCardsById = new Map(); // id -> card 매핑 (하위 호환성용)
    const existingCardsByContent = new Map(); // (word || front) -> card 매핑 (UUID/ID 없을 때 사용, 첫 번째만)

    existingCards.forEach(card => {
      if (card.uuid) {
        existingCardsByUuid.set(card.uuid, card);
      }
      existingCardsById.set(card.id, card);
      // UUID/ID 없을 때 매칭용 (같은 내용의 첫 번째 카드만 저장)
      const contentKey = card.word || card.front;
      if (!existingCardsByContent.has(contentKey)) {
        existingCardsByContent.set(contentKey, card);
      }
    });

    const csvCardUuids = new Set(); // CSV에 있는 카드 UUID들
    let updatedCount = 0;
    let insertedCount = 0;
    let needsUuidUpdate = false; // CSV에 UUID를 추가해야 하는지

    // CSV 데이터 처리
    for (const csvCard of cards) {
      const isWordType = csvCard.card_type === 'word' || csvCard.word;
      let existingCard = null;

      // UUID 우선, 없으면 ID로 매칭 (하위 호환성)
      if (csvCard.uuid) {
        existingCard = existingCardsByUuid.get(csvCard.uuid);
        csvCardUuids.add(csvCard.uuid);
      } else if (csvCard.id) {
        existingCard = existingCardsById.get(csvCard.id);
        // ID로 매칭된 경우 UUID 추가 필요
        if (existingCard && existingCard.uuid) {
          csvCardUuids.add(existingCard.uuid);
          needsUuidUpdate = true;
        }
      }

      if (existingCard) {
        // 기존 카드 업데이트 (텍스트만, SM2 데이터 보존)
        Card.update(
          existingCard.id,
          csvCard.front,
          csvCard.back || null,
          csvCard.card_type || 'basic',
          csvCard.word || null,
          csvCard.pronounce || null,
          csvCard.mean || null,
          csvCard.example || null,
          csvCard.example_mean || null,
          csvCard.image_path || null
        );
        updatedCount++;
      } else {
        // 새 카드 추가
        let newCard;
        if (isWordType) {
          newCard = Card.create(
            packId,
            csvCard.word || csvCard.front,
            null,
            'word',
            csvCard.word || csvCard.front,
            csvCard.pronounce || null,
            csvCard.mean || null,
            csvCard.example || null,
            csvCard.example_mean || null,
            csvCard.image_path || null
          );
        } else {
          newCard = Card.create(
            packId,
            csvCard.front,
            csvCard.back,
            csvCard.card_type || 'basic',
            null, null, null, null, null,
            csvCard.image_path || null
          );
        }
        csvCardUuids.add(newCard.uuid);
        needsUuidUpdate = true;
        insertedCount++;
      }
    }

    // DB에만 있고 CSV에 없는 카드 삭제 (CSV에 UUID가 있는 경우만)
    const hasUuidsInCSV = cards.some(c => c.uuid);
    if (hasUuidsInCSV) {
      for (const existingCard of existingCards) {
        if (existingCard.uuid && !csvCardUuids.has(existingCard.uuid)) {
          Card.delete(existingCard.id);
        }
      }
    }

    // CSV에 UUID가 없었는데 추가된 경우, CSV 파일 업데이트 필요
    if (needsUuidUpdate) {
      const csvPath = getCSVPathForPack(packId);
      if (csvPath) {
        // 다음 동기화를 위해 CSV 파일에 UUID 추가
        // (syncCardsToCSV가 자동으로 호출될 것)
        setTimeout(() => {
          syncCardsToCSV(packId, csvPath);
        }, 2000); // 2초 후 CSV 업데이트 (무한 루프 방지)
      }
    }

    console.log(`Pack ${packId}: ${updatedCount}개 업데이트, ${insertedCount}개 추가, SM2 데이터 보존됨 (UUID 기반)`);
    return { success: true, updated: updatedCount, inserted: insertedCount };
  } catch (error) {
    console.error('CSV 동기화 실패:', error);
    throw error;
  }
}

/**
 * CSV 파일 감시 시작
 */
function watchCSVFile(csvPath, packId) {
  // 이미 감시 중이면 중지
  if (csvWatchers.has(packId)) {
    unwatchCSVFile(packId);
  }

  if (!fs.existsSync(csvPath)) {
    throw new Error('CSV 파일이 존재하지 않습니다.');
  }

  console.log(`CSV 파일 감시 시작: ${csvPath} (Pack ${packId})`);

  // NOde.js 파일/디렉토리 변경 감지 
  const watcher = chokidar.watch(csvPath, {
    persistent: true,
    ignoreInitial: false,
    awaitWriteFinish: {
      stabilityThreshold: 500, // 500ms 안정화 대기 (Excel 저장 완료 대기)
      pollInterval: 100
    }
  });

  // 중복 동기화 방지용 타이머
  const syncTimers = new Map();

  watcher.on('change', async (path) => {
    console.log(`CSV 파일 변경 감지: ${path}`);

    // 이전 타이머가 있으면 취소 (디바운스)
    if (syncTimers.has(packId)) {
      clearTimeout(syncTimers.get(packId));
    }

    const timer = setTimeout(async () => {
      try {
        // CSV 파싱
        const cards = await parseCSV(csvPath);

        // 카드 동기화
        await syncCardsFromCSV(packId, cards);

        console.log(`✅ Pack ${packId} 동기화 완료: ${cards.length}개 카드`);

        // 프론트엔드에 동기화 완료 알림 (카드 목록 자동 갱신용)
        try {
          const { BrowserWindow } = require('electron');
          BrowserWindow.getAllWindows().forEach(win => {
            if (!win.isDestroyed()) {
              win.webContents.send('csv:synced', { packId });
            }
          });
        } catch (e) { /* 윈도우 없으면 무시 */ }

        syncTimers.delete(packId);
      } catch (error) {
        console.error(`❌ CSV 동기화 오류 (Pack ${packId}):`, error.message);
        syncTimers.delete(packId);
      }
    }, 1000); // 1초 대기

    syncTimers.set(packId, timer);
  });

  // 파일 삭제/이동 감지
  watcher.on('unlink', (path) => {
    console.log(`⚠️ CSV 파일이 삭제되거나 이동됨: ${path} (Pack ${packId})`);
    console.log(`CSV 연동이 끊어졌습니다. 설정에서 새 경로를 지정해주세요.`);

    // 감시 중지 및 DB에서 경로 제거
    unwatchCSVFile(packId);
    const Pack = require('../models/Pack');
    Pack.removeCSVPath(packId);
  });

  watcher.on('error', (error) => {
    console.error(`CSV 파일 감시 오류 (Pack ${packId}):`, error);
  });

  csvWatchers.set(packId, watcher);
  return watcher;
}

/**
 * CSV 파일 감시 중지
 */
function unwatchCSVFile(packId) {
  const watcher = csvWatchers.get(packId);
  if (watcher) {
    watcher.close();
    csvWatchers.delete(packId);
    console.log(`CSV 파일 감시 중지: Pack ${packId}`);
  }
}

/**
 * 초기 로드: CSV 파일에서 카드 가져오기 (감시 시작 전)
 */
async function loadCardsFromCSV(csvPath, packId) {
  const cards = await parseCSV(csvPath);
  await syncCardsFromCSV(packId, cards);
  return cards;
}

// CSV 쓰기 중인지 여부 (무한 루프 방지)
let isWritingCSV = false;

/**
 * DB의 카드 데이터를 CSV 파일로 저장 (DB → CSV 동기화)
 */
function syncCardsToCSV(packId, csvPath) {
  if (isWritingCSV) {
    return; // 이미 쓰기 중이면 무시
  }

  try {
    isWritingCSV = true;

    // Pack 정보 조회 (타입 확인용)
    const Pack = require('../models/Pack');
    const pack = Pack.getById(packId);
    if (!pack) {
      throw new Error('Pack을 찾을 수 없습니다.');
    }

    // DB에서 카드 조회
    const cards = Card.getByPackId(packId);

    let csvData;

    // Pack 타입에 따라 다른 컬럼 구조
    if (pack.type === 'word') {
      // Word 타입: uuid, word, pronounce, mean, example, example_mean, type, image, date
      csvData = cards.map(card => ({
        uuid: card.uuid || '',
        word: card.word || card.front || '',
        pronounce: card.pronounce || '',
        mean: card.mean || '',
        example: card.example || '',
        example_mean: card.example_mean || '',
        type: card.card_type || 'word',
        image: card.image_path || '',
        date: card.created_at || ''
      }));
    } else {
      // Basic 타입: uuid, front, back, type, image, date
      csvData = cards.map(card => ({
        uuid: card.uuid || '',
        front: card.front || '',
        back: card.back || '',
        type: card.card_type || 'basic',
        image: card.image_path || '',
        date: card.created_at || ''
      }));
    }

    // CSV 문자열 생성
    const csvString = Papa.unparse(csvData, {
      header: true,
      newline: '\n'
    });

    // 파일 감시 일시 중지
    const watcher = csvWatchers.get(packId);
    if (watcher) {
      watcher.unwatch(csvPath);
    }

    // CSV 파일에 저장
    fs.writeFileSync(csvPath, csvString, 'utf-8');
    console.log(`✅ CSV 파일 저장 완료: ${csvPath} (${cards.length}개 카드)`);

    // 파일 감시 재개 (약간의 딜레이 후)
    setTimeout(() => {
      if (watcher) {
        watcher.add(csvPath);
      }
      isWritingCSV = false;
    }, 1000);

  } catch (error) {
    console.error('CSV 파일 저장 실패:', error);
    isWritingCSV = false;
    throw error;
  }
}

/**
 * Pack의 CSV 경로 조회
 */
function getCSVPathForPack(packId) {
  const Pack = require('../models/Pack');
  const pack = Pack.getById(packId);
  return pack?.csv_path || null;
}

/**
 * 카드 변경 시 CSV 동기화 (DB → CSV)
 */
function onCardChanged(packId) {
  const csvPath = getCSVPathForPack(packId);
  if (csvPath && fs.existsSync(csvPath)) {
    syncCardsToCSV(packId, csvPath);
  }
}

/**
 * Pack의 카드 데이터를 기반으로 CSV 파일 생성
 * Pack 타입에 따라 다른 컬럼 구조로 생성
 */
async function generateCSVFile(packId, csvPath) {
  try {
    const Pack = require('../models/Pack');
    const pack = Pack.getById(packId);
    if (!pack) {
      throw new Error('Pack을 찾을 수 없습니다.');
    }

    console.log(`📝 CSV 파일 생성 시작 - Pack ID: ${packId}, 타입: ${pack.type}`);

    // DB에서 카드 조회
    const cards = Card.getByPackId(packId);
    console.log(`📋 카드 개수: ${cards.length}개`);

    let csvData;

    // Pack 타입에 따라 다른 컬럼 구조 (ID 포함)
    if (pack.type === 'word') {
      console.log('✅ Word 타입 CSV 생성');
      // Word 타입: uuid, word, pronounce, mean, example, example_mean, image
      csvData = cards.map(card => ({
        uuid: card.uuid || '',
        word: card.word || card.front || '',
        pronounce: card.pronounce || '',
        mean: card.mean || '',
        example: card.example || '',
        example_mean: card.example_mean || '',
        type: card.card_type || 'word',
        image: card.image_path || '',
        date: card.created_at || ''
      }));
    } else {
      console.log('✅ Basic 타입 CSV 생성');
      // Basic 타입: uuid, front, back, type, image
      csvData = cards.map(card => ({
        uuid: card.uuid || '',
        front: card.front || '',
        back: card.back || '',
        type: card.card_type || 'basic',
        image: card.image_path || '',
        date: card.created_at || ''
      }));
    }

    // CSV 문자열 생성
    const csvString = Papa.unparse(csvData, {
      header: true,
      newline: '\n'
    });

    // CSV 파일에 저장
    fs.writeFileSync(csvPath, csvString, 'utf-8');
    console.log(`✅ CSV 파일 생성 완료: ${csvPath} (${cards.length}개 카드, 타입: ${pack.type})`);

    return { success: true, count: cards.length, path: csvPath };
  } catch (error) {
    console.error('CSV 파일 생성 실패:', error);
    throw error;
  }
}

module.exports = {
  watchCSVFile,
  unwatchCSVFile,
  loadCardsFromCSV,
  parseCSV,
  syncCardsToCSV,
  onCardChanged,
  generateCSVFile
};

import React, { useState, useEffect } from 'react';
import { formatDate, formatNextReviewTime } from '../utils';
import CardAddModal from './CardAddModal';
import CardEditModal from './CardEditModal';
import PackAddModal from './PackAddModal';
import PackEditModal from './PackEditModal';
import { packAPI, cardAPI } from '../api';

function MainContent({ deck, packs, selectedPack, cards, onPackSelect, onBackToPacks, onCardAdd, onCardUpdate, onCardDelete, onPackAdd, onPackUpdate, onPackDelete, onCSVConnect, onCSVDisconnect, onCSVRefresh }) {
  const [showCardAddModal, setShowCardAddModal] = useState(false);
  const [showCardEditModal, setShowCardEditModal] = useState(false);
  const [selectedCardForEdit, setSelectedCardForEdit] = useState(null);
  const [showPackAddModal, setShowPackAddModal] = useState(false);
  const [showPackEditModal, setShowPackEditModal] = useState(false);
  const [selectedPackForEdit, setSelectedPackForEdit] = useState(null);
  if (!deck) {
    return (
      <div className="main-content">
        <div className="content-header">
          <div className="content-title">덱을 선택해주세요</div>
          <div className="content-description"></div>
          <div className="packs-container"></div>
          <div className="content-meta-row"></div>
        </div>
        <div className="content-body"></div>
      </div>
    );
  }

  // Pack이 선택된 경우 - Card 테이블 표시
  if (selectedPack) {
    return (
      <div className="main-content">
        {/* 상단 Breadcrumb 바 */}
        <div className="breadcrumb-bar">
          <div className="breadcrumb">
            <span className="breadcrumb-item clickable" onClick={onBackToPacks}>
              {deck.name}
            </span>
            <span className="breadcrumb-separator">{'>'}</span>
            <span className="breadcrumb-item current">
              {selectedPack.name}
            </span>
          </div>
        </div>
        <div className="content-header">
          <div className="content-title">
            {selectedPack.name}
          </div>
          {selectedPack.description && (
            <div className="content-description">{selectedPack.description}</div>
          )}
          <div className="packs-container">
            <CardsTable
              cards={cards}
              packType={selectedPack?.type || 'basic'}
              onAddClick={() => setShowCardAddModal(true)}
              onEditClick={async (cardId) => {
                try {
                  const card = await cardAPI.getById(cardId);
                  setSelectedCardForEdit(card);
                  setShowCardEditModal(true);
                } catch (error) {
                  console.error('Card 로드 실패:', error);
                  alert('Card 정보를 불러오는데 실패했습니다.');
                }
              }}
            />
          </div>
          <div className="content-meta-row">
            <div className="content-meta">{formatDate(selectedPack.created_at)}</div>
          </div>
        </div>
        <div className="content-body"></div>

        {showCardAddModal && (
          <CardAddModal
            packId={selectedPack.id}
            onClose={() => setShowCardAddModal(false)}
            onSave={onCardAdd}
          />
        )}

        {showCardEditModal && selectedCardForEdit && (
          <CardEditModal
            cardId={selectedCardForEdit.id}
            card={selectedCardForEdit}
            onClose={() => {
              setShowCardEditModal(false);
              setSelectedCardForEdit(null);
            }}
            onSave={onCardUpdate}
            onDelete={onCardDelete}
          />
        )}
      </div>
    );
  }

  // Pack이 선택되지 않은 경우 - Pack 테이블 표시
  return (
    <div className="main-content">
      <div className="content-header">
        <div className="content-title">{deck.name}</div>
        {deck.description && (
          <div className="content-description">{deck.description}</div>
        )}
        <div className="packs-container">
          <PacksTable
            packs={packs}
            onPackSelect={onPackSelect}
            onAddClick={() => setShowPackAddModal(true)}
            onEditClick={async (packId) => {
              try {
                const pack = await packAPI.getById(packId);
                setSelectedPackForEdit(pack);
                setShowPackEditModal(true);
              } catch (error) {
                console.error('Pack 로드 실패:', error);
                alert('Pack 정보를 불러오는데 실패했습니다.');
              }
            }}
          />
        </div>
        <div className="content-meta-row">
          <div className="content-meta">{formatDate(deck.created_at)}</div>
        </div>
      </div>
      <div className="content-body"></div>

      {showPackAddModal && (
        <PackAddModal
          deckId={deck.id}
          onClose={() => setShowPackAddModal(false)}
          onSave={onPackAdd}
        />
      )}

      {showPackEditModal && selectedPackForEdit && (
        <PackEditModal
          packId={selectedPackForEdit.id}
          pack={selectedPackForEdit}
          onClose={() => {
            setShowPackEditModal(false);
            setSelectedPackForEdit(null);
          }}
          onSave={onPackUpdate}
          onDelete={onPackDelete}
          onCSVConnect={onCSVConnect}
          onCSVDisconnect={onCSVDisconnect}
          onCSVRefresh={onCSVRefresh}
        />
      )}
    </div>
  );
}

function PacksTable({ packs, onPackSelect, onAddClick, onEditClick }) {

  // [method::ClickListener] handlePackCick : 팩 행 클릭 시 onPackSelect 호출
  const handlePackClick = (packId) => {
    if (onPackSelect) {
      onPackSelect(packId);
    }
  };

  return (
    <table className="packs-table">
      <thead>
        <tr>
          <th>Pack</th>
          <th>Description</th>
          <th>Type</th>
          <th>Date</th>
        </tr>
      </thead>
      <tbody>
        {packs.map(pack => (
          <tr key={pack.id} onClick={() => handlePackClick(pack.id)}>
            <td>
              <div className="pack-name-wrapper">
                <span className="pack-name">{pack.name}</span>
              </div>
            </td>
            <td>{pack.description || ''}</td>
            <td>{pack.type === 'word' ? 'Word' : 'Basic'}</td>
            <td>
              <div className="date-cell-wrapper">
                <span className="date-text">{formatDate(pack.created_at)}</span>
                <div className="date-right-content">
                  <span
                    className="menu-icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEditClick(pack.id);
                    }}
                    title="Pack 설정"
                  >
                    ⋯
                  </span>
                  <span className={`csv-status-indicator ${!pack.csv_path ? 'disconnected' :
                    pack.csv_exists === false ? 'broken' : 'connected'
                    }`} title={
                      !pack.csv_path ? 'CSV 연동 안됨' :
                        pack.csv_exists === false ? 'CSV 파일을 찾을 수 없음 (재연동 필요)' : 'CSV 연동됨'
                    }></span>
                </div>
              </div>
            </td>
          </tr>
        ))}
        <tr className="add-pack-row" onClick={onAddClick}>
          <td><span className="add-icon">+</span> Pack 추가</td>
          <td></td>
          <td></td>
          <td></td>
        </tr>
      </tbody>
    </table>
  );
}

function CardsTable({ cards, packType, onAddClick, onEditClick }) {
  const ITEMS_PER_PAGE = 15;
  const [currentPage, setCurrentPage] = useState(1);

  // 전체 페이지 수 계산
  const totalPages = Math.max(1, Math.ceil(cards.length / ITEMS_PER_PAGE));

  // 현재 페이지에 표시할 카드 계산
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const currentCards = cards.slice(startIndex, endIndex);

  // 페이지 변경 핸들러
  const handlePageChange = (page) => {
    setCurrentPage(page);
    // 페이지 변경 시 상단으로 스크롤
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // cards가 변경되면 첫 페이지로 리셋
  useEffect(() => {
    setCurrentPage(1);
  }, [cards.length]);

  return (
    <div>
      <table className="packs-table">
        <thead>
          <tr>
            {packType === 'word' ? (
              <>
                <th>순번</th>
                <th>단어</th>
                <th>발음</th>
                <th>의미</th>
                <th>예문</th>
                <th>Date</th>
                <th>복습 일자</th>
              </>
            ) : (
              <>
                <th>순번</th>
                <th>Front</th>
                <th>Back</th>
                <th>Type</th>
                <th>Date</th>
                <th>복습 일자</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {currentCards.map((card, index) => (
            <tr key={card.id}>
              {packType === 'word' ? (
                <>
                  <td>{startIndex + index + 1}</td>
                  <td>
                    <div className="pack-name-wrapper">
                      <span className="pack-name">{card.word || card.front}</span>
                    </div>
                  </td>
                  <td>{card.pronounce || ''}</td>
                  <td>{card.mean || ''}</td>
                  <td>{card.example || ''}</td>
                  <td>
                    <div className="date-cell-wrapper">
                      <span className="date-text">{formatDate(card.created_at)}</span>
                      <span
                        className="menu-icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditClick(card.id);
                        }}
                        title="Card 설정"
                      >
                        ⋯
                      </span>
                    </div>
                  </td>
                  <td>
                    <span className="review-date-text">
                      {formatNextReviewTime(card.next_review_at)}
                    </span>
                  </td>
                </>
              ) : (
                <>
                  <td>{startIndex + index + 1}</td>
                  <td>
                    <div className="pack-name-wrapper">
                      <span className="pack-name">{card.front}</span>
                    </div>
                  </td>
                  <td>{card.back || ''}</td>
                  <td>{card.card_type || 'basic'}</td>
                  <td>
                    <div className="date-cell-wrapper">
                      <span className="date-text">{formatDate(card.created_at)}</span>
                      <span
                        className="menu-icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditClick(card.id);
                        }}
                        title="Card 설정"
                      >
                        ⋯
                      </span>
                    </div>
                  </td>
                  <td>
                    <span className="review-date-text">
                      {formatNextReviewTime(card.next_review_at)}
                    </span>
                  </td>
                </>
              )}
            </tr>
          ))}
          <tr className="add-pack-row" onClick={onAddClick}>
            <td><span className="add-icon">+</span> Card 추가</td>
            {packType === 'word' ? (
              <>
                <td></td>
                <td></td>
                <td></td>
                <td></td>
                <td></td>
                <td></td>
              </>
            ) : (
              <>
                <td></td>
                <td></td>
                <td></td>
                <td></td>
                <td></td>
              </>
            )}
          </tr>
        </tbody>
      </table>

      {/* 페이지네이션 */}
      {totalPages > 1 && (
        <div className="pagination">
          <button
            className="pagination-btn"
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
          >
            ← 이전
          </button>

          <div className="pagination-info">
            {currentPage} / {totalPages} (총 {cards.length}개)
          </div>

          <button
            className="pagination-btn"
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
          >
            다음 →
          </button>
        </div>
      )}
    </div>
  );
}

export default MainContent;


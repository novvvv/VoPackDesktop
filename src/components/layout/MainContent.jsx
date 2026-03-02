import React, { useState, useEffect, useCallback } from 'react';
import { formatDate, formatNextReviewTime } from '../../utils';
import CardAddModal from '../modals/CardAddModal';
import CardEditModal from '../modals/CardEditModal';
import PackAddModal from '../modals/PackAddModal';
import PackEditModal from '../modals/PackEditModal';
import { packAPI, cardAPI } from '../../api';

function MainContent({ deck, packs, selectedPack, cards, selectedDeckId, onPackSelect, onBackToPacks, onCardAdd, onCardUpdate, onCardDelete, onPackAdd, onPackUpdate, onPackDelete, onCSVConnect, onCSVDisconnect, onCSVRefresh }) {
  const [showCardAddModal, setShowCardAddModal] = useState(false);
  const [showCardEditModal, setShowCardEditModal] = useState(false);
  const [selectedCardForEdit, setSelectedCardForEdit] = useState(null);
  const [showPackAddModal, setShowPackAddModal] = useState(false);
  const [showPackEditModal, setShowPackEditModal] = useState(false);
  const [selectedPackForEdit, setSelectedPackForEdit] = useState(null);
  const [deckStats, setDeckStats] = useState({ totalCards: 0, dueCards: 0, masteredCards: 0 });

  // 덱 통계 로드
  useEffect(() => {
    if (deck && packs.length > 0) {
      loadDeckStats();
    }
  }, [deck, packs]);

  const loadDeckStats = async () => {
    try {
      let totalCards = 0;
      let dueCards = 0;
      let masteredCards = 0;

      for (const pack of packs) {
        const packCards = await cardAPI.getByPackId(pack.id);
        totalCards += packCards.length;

        const packDueCards = await cardAPI.getDueCards(pack.id);
        dueCards += packDueCards.length;

        // 마스터된 카드 (interval이 30일 이상)
        masteredCards += packCards.filter(c => c.interval >= 30).length;
      }

      setDeckStats({ totalCards, dueCards, masteredCards });
    } catch (error) {
      console.error('덱 통계 로드 실패:', error);
    }
  };
  // 즐겨찾기 뷰 (selectedDeckId가 'favorites'일 때)
  if (selectedDeckId === 'favorites') {
    // 카드가 없는 경우
    if (!cards || cards.length === 0) {
      return (
        <div className="main-content">
          <div className="content-header">
            <div className="content-title">즐겨찾기</div>
            <div className="content-description">즐겨찾기한 단어가 없습니다</div>
            <div className="packs-container"></div>
          </div>
          <div className="content-body"></div>
        </div>
      );
    }

    return (
      <div className="main-content">
        <div className="content-header">
          <div className="content-title">즐겨찾기</div>
          <div className="content-description">{cards.length}개의 단어가 저장되어 있습니다</div>
          <div className="packs-container">
            <CardsTable
              cards={cards}
              packType="word"
              onAddClick={() => {}}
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
        </div>
        <div className="content-body"></div>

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

        {/* 덱 통계 */}
        <div className="deck-stats">
          <div className="deck-stat-item">
            <span className="deck-stat-label">총 카드</span>
            <span className="deck-stat-value">{deckStats.totalCards}</span>
          </div>
          <div className="deck-stat-item">
            <span className="deck-stat-label">복습 대기</span>
            <span className="deck-stat-value">{deckStats.dueCards}</span>
          </div>
          <div className="deck-stat-item">
            <span className="deck-stat-label">팩</span>
            <span className="deck-stat-value">{packs.length}</span>
          </div>
        </div>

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
          <th>Status</th>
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
            <td>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className={`csv-status-tag ${!pack.csv_path ? 'disconnected' : pack.csv_exists === false ? 'broken' : 'connected'}`}>
                  {!pack.csv_path ? 'Disconnected' : pack.csv_exists === false ? 'Broken' : 'Connected'}
                </span>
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
              </div>
            </td>
          </tr>
        ))}
        <tr className="add-pack-row" onClick={onAddClick}>
          <td><span className="add-icon">+</span> Pack 추가</td>
          <td></td>
          <td></td>
        </tr>
      </tbody>
    </table>
  );
}

function CardsTable({ cards, packType, onAddClick, onEditClick }) {
  const ITEMS_PER_PAGE = 10;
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
      {/* 페이지네이션 - 상단 */}
      {totalPages > 1 && (
        <div className="pagination pagination-top">
          <div className="pagination-info">
            {currentPage} / {totalPages} (총 {cards.length}개)
          </div>
          <button
            className="pagination-btn"
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
          >
            ←
          </button>
          <button
            className="pagination-btn"
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
          >
            →
          </button>
        </div>
      )}

      <table className="packs-table">
        <thead>
          <tr>
            {packType === 'word' ? (
              <>
                <th className="narrow">#</th>
                <th>단어</th>
                <th>의미</th>
                <th>Date</th>
                <th>복습</th>
              </>
            ) : (
              <>
                <th className="narrow">#</th>
                <th>Front</th>
                <th>Back</th>
                <th>Date</th>
                <th>복습</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {currentCards.map((card, index) => (
            <tr key={card.id}>
              {packType === 'word' ? (
                <>
                  <td className="narrow">{startIndex + index + 1}</td>
                  <td>
                    <div className="pack-name-wrapper">
                      <span className="pack-name">{card.word || card.front}</span>
                    </div>
                  </td>
                  <td>{card.mean || ''}</td>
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
                  <td className="narrow">{startIndex + index + 1}</td>
                  <td>
                    <div className="pack-name-wrapper">
                      <span className="pack-name">{card.front}</span>
                    </div>
                  </td>
                  <td>{card.back || ''}</td>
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
            <td className="narrow"><span className="add-icon">+</span></td>
            <td>Card 추가</td>
            <td></td>
            <td></td>
            <td></td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export default MainContent;


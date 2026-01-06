import React from 'react';
import { formatDate } from '../utils';

function MainContent({ deck, packs, selectedPack, cards, onPackSelect, onBackToPacks }) {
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
        <div className="content-header">
          <button 
            className="back-button"
            onClick={onBackToPacks}
            title="Pack 목록으로 돌아가기"
          >
            ←
          </button>
          <div className="content-title">
            {deck.name} :: {selectedPack.name}
          </div>
          {selectedPack.description && (
            <div className="content-description">{selectedPack.description}</div>
          )}
          <div className="packs-container">
            <CardsTable cards={cards} />
          </div>
          <div className="content-meta-row">
            <div className="content-meta">{formatDate(selectedPack.created_at)}</div>
          </div>
        </div>
        <div className="content-body"></div>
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
          <PacksTable packs={packs} onPackSelect={onPackSelect} />
        </div>
        <div className="content-meta-row">
          <div className="content-meta">{formatDate(deck.created_at)}</div>
        </div>
      </div>
      <div className="content-body"></div>
    </div>
  );
}

function PacksTable({ packs, onPackSelect }) {

  const handleEditClick = (packId, e) => {
    e.stopPropagation();
    console.log('Pack 수정:', packId);
    // TODO: Pack 수정 팝업 구현
  };

  const handleAddClick = () => {
    console.log('Pack 추가 클릭');
    // TODO: Pack 추가 기능 구현
  };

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
          <th>Date</th>
        </tr>
      </thead>
      <tbody>
        {packs.map(pack => (
          <tr key={pack.id} onClick={() => handlePackClick(pack.id)}>
            <td>
              <div className="pack-name-wrapper">
                <span 
                  className="edit-icon" 
                  onClick={(e) => handleEditClick(pack.id, e)}
                >
                  ⚙
                </span>
                <span className="pack-name">{pack.name}</span>
              </div>
            </td>
            <td>{pack.description || ''}</td>
            <td>{formatDate(pack.created_at)}</td>
          </tr>
        ))}
        <tr className="add-pack-row" onClick={handleAddClick}>
          <td><span className="add-icon">+</span> Pack 추가</td>
          <td></td>
          <td></td>
        </tr>
      </tbody>
    </table>
  );
}

function CardsTable({ cards }) {
  const handleEditClick = (cardId, e) => {
    e.stopPropagation();
    console.log('Card 수정:', cardId);
    // TODO: Card 수정 팝업 구현
  };

  const handleAddClick = () => {
    console.log('Card 추가 클릭');
    // TODO: Card 추가 기능 구현
  };

  return (
    <table className="packs-table">
      <thead>
        <tr>
          <th>Front</th>
          <th>Back</th>
          <th>Type</th>
          <th>Date</th>
        </tr>
      </thead>
      <tbody>
        {cards.map(card => (
          <tr key={card.id}>
            <td>
              <div className="pack-name-wrapper">
                <span 
                  className="edit-icon" 
                  onClick={(e) => handleEditClick(card.id, e)}
                >
                  ⚙
                </span>
                <span className="pack-name">{card.front}</span>
              </div>
            </td>
            <td>{card.back || ''}</td>
            <td>{card.card_type || 'basic'}</td>
            <td>{formatDate(card.created_at)}</td>
          </tr>
        ))}
        <tr className="add-pack-row" onClick={handleAddClick}>
          <td><span className="add-icon">+</span> Card 추가</td>
          <td></td>
          <td></td>
          <td></td>
        </tr>
      </tbody>
    </table>
  );
}

export default MainContent;


import React, { useState, useEffect, useMemo } from 'react';
import { formatDate, formatNextReviewTime } from '../../utils';
import CardAddModal from '../modals/CardAddModal';
import CardEditModal from '../modals/CardEditModal';
import PackAddModal from '../modals/PackAddModal';
import PackEditModal from '../modals/PackEditModal';
import { packAPI, cardAPI, systemAPI } from '../../api';
import { parseDoc, plainTextFromDoc } from '../../utils/clozeRichContent';
import { buildDeckWordSm2MasteryDailySeries } from '../../utils/deckWordSm2Series';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import MemorizationResumeBar from '../MemorizationResumeBar';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

const PACK_TYPE_LABEL = {
  basic: 'Basic',
  word: 'Word',
  clozeRich: 'Cloze',
  multipleChoice: 'MCQ'
};

/** 로컬 YYYY-MM-DD */
function ymdLocal(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseYMDLocal(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function minYmd(a, b) {
  return a <= b ? a : b;
}

function maxYmd(a, b) {
  return a >= b ? a : b;
}

/** start..end (YYYY-MM-DD) inclusive, 로컬 달력 기준 */
function enumerateDaysInclusive(startStr, endStr) {
  const out = [];
  let cur = parseYMDLocal(startStr);
  const end = parseYMDLocal(endStr);
  if (cur > end) return out;
  while (cur <= end) {
    out.push(ymdLocal(cur));
    cur = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() + 1);
  }
  return out;
}

function MainContent({ deck, packs, selectedPack, cards, selectedDeckId, onPackSelect, onBackToPacks, onCardAdd, onCardUpdate, onCardDelete, onPackAdd, onPackUpdate, onPackDelete, onCSVConnect, onCSVDisconnect, onCSVRefresh, memSessionPreview, onResumeMemorization }) {
  const [showCardAddModal, setShowCardAddModal]   = useState(false);
  const [showCardEditModal, setShowCardEditModal] = useState(false);
  const [selectedCardForEdit, setSelectedCardForEdit] = useState(null);
  const [showPackAddModal, setShowPackAddModal]   = useState(false);
  const [showPackEditModal, setShowPackEditModal] = useState(false);
  const [selectedPackForEdit, setSelectedPackForEdit] = useState(null);
  const [deckStats, setDeckStats] = useState({ totalCards: 0, dueCards: 0 });
  const [deckChartData, setDeckChartData] = useState({ labels: [], dailyEntries: [] });
  const [deckSm2ChartData, setDeckSm2ChartData] = useState({ dailyEntries: [], wordCount: 0 });

  useEffect(() => {
    if (deck && packs.length > 0) loadDeckStats();
  }, [deck, packs]);

  const loadDeckStats = async () => {
    try {
      let totalCards = 0, dueCards = 0;
      const byDay = {};
      const allWordCards = [];

      for (const pack of packs) {
        const packCards = await cardAPI.getByPackId(pack.id);
        totalCards += packCards.length;
        packCards.forEach((card) => {
          const dayKey = card.created_at ? String(card.created_at).slice(0, 10) : 'unknown';
          byDay[dayKey] = (byDay[dayKey] || 0) + 1;
          if (card.card_type === 'word') allWordCards.push(card);
        });
        const packDue = await cardAPI.getDueCards(pack.id);
        dueCards += packDue.length;
      }

      setDeckStats({ totalCards, dueCards });

      const sortedDays = Object.keys(byDay).filter((k) => k !== 'unknown').sort();

      const now = new Date();
      const todayStr = ymdLocal(now);
      const yesterdayStr = ymdLocal(
        new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
      );

      let rangeStart;
      let rangeEnd;
      if (sortedDays.length === 0) {
        rangeStart = yesterdayStr;
        rangeEnd = todayStr;
      } else {
        const firstData = sortedDays[0];
        const lastData = sortedDays[sortedDays.length - 1];
        // 축 시작: 최소 한 칸 전날 포함 → 오늘만 데이터여도 선 그래프가 보임
        rangeStart = minYmd(firstData, yesterdayStr);
        // 축 끝: 최신 카드일과 오늘 중 더 늦은 날까지 (빈 날도 0으로 채움)
        rangeEnd = maxYmd(lastData, todayStr);
      }

      const filledDays = enumerateDaysInclusive(rangeStart, rangeEnd);
      setDeckChartData({
        labels: filledDays.map((d) => d.slice(5)),
        rawLabels: filledDays,
        dailyEntries: filledDays.map((d) => ({ date: d, count: byDay[d] || 0 })),
      });

      setDeckSm2ChartData(buildDeckWordSm2MasteryDailySeries(allWordCards));
    } catch (err) {
      console.error('덱 통계 로드 실패:', err);
    }
  };

  const openCardEdit = async (cardId) => {
    try {
      const card = await cardAPI.getById(cardId);
      setSelectedCardForEdit(card);
      setShowCardEditModal(true);
    } catch {
      alert('Card 정보를 불러오는데 실패했습니다.');
    }
  };

  const openPackEdit = async (packId) => {
    try {
      const pack = await packAPI.getById(packId);
      setSelectedPackForEdit(pack);
      setShowPackEditModal(true);
    } catch {
      alert('Pack 정보를 불러오는데 실패했습니다.');
    }
  };

  /* ── 즐겨찾기 뷰 ── */
  if (selectedDeckId === 'favorites') {
    return (
      <div className="mc-scroll">
        <div className="mc-page">
          <MemorizationResumeBar preview={memSessionPreview} onResume={onResumeMemorization} />
          <div className="mc-page-title">즐겨찾기</div>
          {cards.length === 0
            ? <p className="mc-empty">즐겨찾기한 단어가 없습니다</p>
            : <CardsTable cards={cards} packType="word" onAddClick={() => {}} onEditClick={openCardEdit} />
          }
          {showCardEditModal && selectedCardForEdit && (
            <CardEditModal cardId={selectedCardForEdit.id} card={selectedCardForEdit}
              onClose={() => { setShowCardEditModal(false); setSelectedCardForEdit(null); }}
              onSave={onCardUpdate} onDelete={onCardDelete} />
          )}
        </div>
      </div>
    );
  }

  /* ── 덱 미선택 ── */
  if (!deck) {
    return (
      <div className="mc-scroll">
        <div className="mc-page">
          <MemorizationResumeBar preview={memSessionPreview} onResume={onResumeMemorization} />
          <p className="mc-empty">왼쪽에서 덱을 선택해주세요</p>
        </div>
      </div>
    );
  }

  /* ── 카드 목록 뷰 (팩 선택된 경우) ── */
  if (selectedPack) {
    return (
      <div className="mc-scroll">
        <div className="mc-page">
          <MemorizationResumeBar preview={memSessionPreview} onResume={onResumeMemorization} />

          {/* 브레드크럼 */}
          <div className="mc-breadcrumb">
            <button type="button" className="mc-bc-btn" onClick={onBackToPacks}>{deck.name}</button>
            <span className="mc-bc-sep">/</span>
            <span className="mc-bc-cur">{selectedPack.name}</span>
          </div>

          {/* 팩 제목 */}
          <div className="mc-section-head">
            <div className="mc-section-head-left">
              <h1 className="mc-pack-title">{selectedPack.name}</h1>
            </div>
          </div>
          {selectedPack.description && (
            <p className="mc-pack-desc">{selectedPack.description}</p>
          )}

          {/* 카드 목록 */}
          <CardsTable
            cards={cards}
            packType={selectedPack?.type || 'basic'}
            onAddClick={() => setShowCardAddModal(true)}
            onEditClick={openCardEdit}
          />

          {showCardAddModal && (
            <CardAddModal packId={selectedPack.id}
              onClose={() => setShowCardAddModal(false)} onSave={onCardAdd} />
          )}
          {showCardEditModal && selectedCardForEdit && (
            <CardEditModal cardId={selectedCardForEdit.id} card={selectedCardForEdit}
              onClose={() => { setShowCardEditModal(false); setSelectedCardForEdit(null); }}
              onSave={onCardUpdate} onDelete={onCardDelete} />
          )}
        </div>
      </div>
    );
  }

  /* ── 팩 목록 뷰 (덱 선택, 팩 미선택) ── */
  const deckInitial = (deck.name || '?').trim().charAt(0).toUpperCase();
  return (
    <div className="mc-scroll">
      <div className="mc-page">
        <MemorizationResumeBar preview={memSessionPreview} onResume={onResumeMemorization} />

        {/* 덱 헤더 (이니셜 + 제목 + 통계) */}
        <header className="mc-hero">
          <div className="mc-hero-top">
            <div className="mc-hero-id">
              <div className="mc-hero-icon" aria-hidden="true">{deckInitial}</div>
              <div className="mc-hero-text">
                <h1 className="mc-hero-title">{deck.name}</h1>
                <p className="mc-hero-sub">
                  {formatDate(deck.created_at)}에 만들어진 덱
                  {deck.description ? ` · ${deck.description}` : ''}
                </p>
              </div>
            </div>
          </div>

          <div className="mc-stats">
            <div className="mc-stat-card">
              <span className="mc-stat-label">총 카드</span>
              <span className="mc-stat-num">{deckStats.totalCards}</span>
            </div>
            <div className="mc-stat-card">
              <span className="mc-stat-label">팩</span>
              <span className="mc-stat-num">{packs.length}</span>
            </div>
            <div className={`mc-stat-card${deckStats.dueCards > 0 ? ' mc-stat-card--accent' : ''}`}>
              <span className="mc-stat-label">복습 대기</span>
              <span className="mc-stat-num">{deckStats.dueCards}</span>
            </div>
          </div>
        </header>

        <div className="mc-deck-charts">
          <DeckInsightCharts chartData={deckChartData} />
          <DeckSm2MasteryCharts chartData={deckSm2ChartData} />
        </div>

        {/* 팩 목록 */}
        <PacksGrid
          packs={packs}
          onPackSelect={onPackSelect}
          onAddClick={() => setShowPackAddModal(true)}
          onEditClick={openPackEdit}
        />

        {showPackAddModal && (
          <PackAddModal deckId={deck.id}
            onClose={() => setShowPackAddModal(false)} onSave={onPackAdd} />
        )}
        {showPackEditModal && selectedPackForEdit && (
          <PackEditModal packId={selectedPackForEdit.id} pack={selectedPackForEdit}
            onClose={() => { setShowPackEditModal(false); setSelectedPackForEdit(null); }}
            onSave={onPackUpdate} onDelete={onPackDelete}
            onCSVConnect={onCSVConnect} onCSVDisconnect={onCSVDisconnect} onCSVRefresh={onCSVRefresh} />
        )}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════
   차트
══════════════════════════════════════════ */
const PERIODS = [
  { key: '1w', label: '1주' },
  { key: '1m', label: '1달' },
  { key: '3m', label: '3달' },
  { key: 'all', label: '전체' }
];
const GROUPS = [
  { key: 'day',   label: '일' },
  { key: 'week',  label: '주' },
  { key: 'month', label: '월' }
];

function DeckInsightCharts({ chartData }) {
  const [period, setPeriod] = useState('all');
  const [group,  setGroup]  = useState('day');

  const filteredEntries = useMemo(() => {
    const entries = chartData.dailyEntries || [];
    if (!entries.length || period === 'all') return entries;
    const days = period === '1w' ? 7 : period === '1m' ? 30 : 90;
    const cutoff = new Date(Date.now() - days * 86400000);
    const sliced = entries.filter(item => new Date(item.date) >= cutoff);
    return sliced.length > 0 ? sliced : entries;
  }, [chartData, period]);

  const aggregated = useMemo(() => {
    const pad2 = n => String(n).padStart(2, '0');
    const getWeekStart = dateStr => {
      const d = new Date(dateStr);
      const diff = d.getDay() === 0 ? -6 : 1 - d.getDay();
      d.setDate(d.getDate() + diff);
      return d.toISOString().slice(0, 10);
    };
    const map = new Map();
    filteredEntries.forEach(entry => {
      if (!entry?.date) return;
      let key = entry.date, label = entry.date.slice(5);
      if (group === 'week') {
        key = getWeekStart(entry.date);
        const wd = new Date(key);
        label = `${pad2(wd.getMonth()+1)}.${pad2(wd.getDate())}주`;
      } else if (group === 'month') {
        key = entry.date.slice(0,7);
        label = key.replace('-', '.');
      }
      const prev = map.get(key);
      if (prev) prev.value += entry.count || 0;
      else map.set(key, { key, label, value: entry.count || 0 });
    });
    return Array.from(map.values())
      .sort((a,b) => a.key > b.key ? 1 : -1)
      .map(item => ({ label: item.label, value: item.value }));
  }, [filteredEntries, group]);

  const periodTotal = aggregated.reduce((s, i) => s + i.value, 0);
  const peak        = aggregated.reduce((m, i) => Math.max(m, i.value), 0);
  const average     = aggregated.length ? periodTotal / aggregated.length : 0;

  const lineData = {
    labels: aggregated.map(i => i.label),
    datasets: [{
      data: aggregated.map(i => i.value),
      borderColor: '#3D3D3D',
      borderWidth: 1.6,
      tension: 0.4,
      cubicInterpolationMode: 'monotone',
      pointRadius: 0,
      pointHoverRadius: 5,
      pointHoverBackgroundColor: '#2D2D2D',
      pointHoverBorderColor: '#FAF9F7',
      pointHoverBorderWidth: 2,
      fill: true,
      backgroundColor: (ctx) => {
        const { ctx: c, chartArea } = ctx.chart;
        if (!chartArea) return 'rgba(122,100,32,0.08)';
        const gradient = c.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
        gradient.addColorStop(0, 'rgba(122,100,32,0.16)');
        gradient.addColorStop(1, 'rgba(122,100,32,0)');
        return gradient;
      }
    }]
  };

  const lineOptions = {
    responsive: true, maintainAspectRatio: false,
    interaction: { intersect: false, mode: 'index' },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#2D2D2D', titleColor: 'rgba(250,249,247,0.6)',
        bodyColor: '#FAF9F7', bodyFont: { size: 12, weight: '600' },
        padding: 10, cornerRadius: 6, displayColors: false,
        callbacks: {
          title: items => items[0]?.label ?? '',
          label:  item  => `${item.raw}장 추가`
        }
      }
    },
    scales: {
      x: {
        grid: { display: false, drawBorder: false },
        border: { display: false },
        ticks: { color: '#9B9B9B', font: { size: 10, weight: '500' }, maxTicksLimit: 9, maxRotation: 0 }
      },
      y: {
        beginAtZero: true,
        ticks: { stepSize: 1, color: '#9B9B9B', font: { size: 10 }, maxTicksLimit: 5 },
        grid: { color: 'rgba(45,45,45,0.06)', drawBorder: false },
        border: { display: false }
      }
    }
  };

  return (
    <div className="mc-chart-panel">
      <div className="mc-chart-top">
        <div className="mc-chart-kpi">
          <span className="mc-chart-kpi-num">{periodTotal.toLocaleString()}</span>
          <span className="mc-chart-kpi-unit">장 추가</span>
        </div>
        <div className="mc-chart-controls">
          <div className="mc-tab-group">
            {PERIODS.map(p => (
              <button key={p.key} type="button"
                className={`mc-tab-btn${period === p.key ? ' is-active' : ''}`}
                onClick={() => setPeriod(p.key)}>{p.label}</button>
            ))}
          </div>
          <div className="mc-tab-group mc-tab-group--pill">
            {GROUPS.map(g => (
              <button key={g.key} type="button"
                className={`mc-tab-btn${group === g.key ? ' is-active' : ''}`}
                onClick={() => setGroup(g.key)}>{g.label}</button>
            ))}
          </div>
        </div>
      </div>
      <div className="mc-chart-area">
        {aggregated.length > 0
          ? <Line data={lineData} options={lineOptions} />
          : <span className="mc-chart-empty">카드를 추가하면 추이가 표시됩니다</span>
        }
      </div>
      <div className="mc-chart-stats">
        <div className="mc-chart-stat">
          <span className="mc-chart-stat-label">평균</span>
          <span className="mc-chart-stat-val">{average.toFixed(1)}장</span>
        </div>
        <div className="mc-chart-stat">
          <span className="mc-chart-stat-label">최대</span>
          <span className="mc-chart-stat-val">{peak}장</span>
        </div>
        <div className="mc-chart-stat">
          <span className="mc-chart-stat-label">구간</span>
          <span className="mc-chart-stat-val">{aggregated.length}개</span>
        </div>
      </div>
    </div>
  );
}

function DeckSm2MasteryCharts({ chartData }) {
  const [period, setPeriod] = useState('all');
  const [group, setGroup] = useState('day');

  const wordCount = chartData?.wordCount ?? 0;

  const filteredEntries = useMemo(() => {
    const entries = chartData.dailyEntries || [];
    if (!entries.length || period === 'all') return entries;
    const days = period === '1w' ? 7 : period === '1m' ? 30 : 90;
    const cutoff = new Date(Date.now() - days * 86400000);
    const sliced = entries.filter((item) => new Date(item.date) >= cutoff);
    return sliced.length > 0 ? sliced : entries;
  }, [chartData, period]);

  const aggregated = useMemo(() => {
    const pad2 = (n) => String(n).padStart(2, '0');
    const getWeekStart = (dateStr) => {
      const d = new Date(dateStr);
      const diff = d.getDay() === 0 ? -6 : 1 - d.getDay();
      d.setDate(d.getDate() + diff);
      return d.toISOString().slice(0, 10);
    };
    const map = new Map();
    filteredEntries.forEach((entry) => {
      if (!entry?.date) return;
      let key = entry.date;
      let label = entry.date.slice(5);
      if (group === 'week') {
        key = getWeekStart(entry.date);
        const wd = new Date(key);
        label = `${pad2(wd.getMonth() + 1)}.${pad2(wd.getDate())}주`;
      } else if (group === 'month') {
        key = entry.date.slice(0, 7);
        label = key.replace('-', '.');
      }
      const prev = map.get(key);
      if (prev) {
        prev.sumAll += entry.scoreAll;
        prev.cnt += 1;
      } else {
        map.set(key, {
          key,
          label,
          sumAll: entry.scoreAll,
          cnt: 1,
        });
      }
    });
    return Array.from(map.values())
      .sort((a, b) => (a.key > b.key ? 1 : -1))
      .map((item) => ({
        label: item.label,
        avgAll: item.cnt ? Math.round(item.sumAll / item.cnt) : 0,
      }));
  }, [filteredEntries, group]);

  const lastScore = aggregated.length ? aggregated[aggregated.length - 1].avgAll : 0;
  const periodAvg = aggregated.length
    ? Math.round(aggregated.reduce((s, i) => s + i.avgAll, 0) / aggregated.length)
    : 0;
  const peak = aggregated.reduce((m, i) => Math.max(m, i.avgAll), 0);

  const lineData = {
    labels: aggregated.map((i) => i.label),
    datasets: [
      {
        data: aggregated.map((i) => i.avgAll),
        borderColor: '#2A6B6B',
        borderWidth: 1.6,
        tension: 0.4,
        cubicInterpolationMode: 'monotone',
        pointRadius: 0,
        pointHoverRadius: 5,
        pointHoverBackgroundColor: '#1f4f4f',
        pointHoverBorderColor: '#FAF9F7',
        pointHoverBorderWidth: 2,
        fill: true,
        backgroundColor: (ctx) => {
          const { ctx: c, chartArea } = ctx.chart;
          if (!chartArea) return 'rgba(42,107,107,0.08)';
          const gradient = c.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
          gradient.addColorStop(0, 'rgba(42,107,107,0.14)');
          gradient.addColorStop(1, 'rgba(42,107,107,0)');
          return gradient;
        },
      },
    ],
  };

  const lineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { intersect: false, mode: 'index' },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#2D2D2D',
        titleColor: 'rgba(250,249,247,0.6)',
        bodyColor: '#FAF9F7',
        bodyFont: { size: 12, weight: '600' },
        padding: 10,
        cornerRadius: 6,
        displayColors: false,
        callbacks: {
          title: (items) => items[0]?.label ?? '',
          label: (item) => `암기율 ${item.raw}%`,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false, drawBorder: false },
        border: { display: false },
        ticks: { color: '#9B9B9B', font: { size: 10, weight: '500' }, maxTicksLimit: 9, maxRotation: 0 },
      },
      y: {
        min: 0,
        max: 100,
        ticks: {
          stepSize: 20,
          color: '#9B9B9B',
          font: { size: 10 },
          maxTicksLimit: 6,
          callback: (value) => `${value}%`,
        },
        grid: { color: 'rgba(45,45,45,0.06)', drawBorder: false },
        border: { display: false },
      },
    },
  };

  return (
    <div className="mc-chart-panel mc-chart-panel--sm2">
      <div className="mc-chart-top">
        <div className="mc-chart-kpi">
          <span className="mc-chart-kpi-num">{lastScore}%</span>
          <span className="mc-chart-kpi-unit">암기율 · 단어 {wordCount.toLocaleString()}장 (미복습 포함)</span>
        </div>
        <div className="mc-chart-controls">
          <div className="mc-tab-group">
            {PERIODS.map((p) => (
              <button
                key={p.key}
                type="button"
                className={`mc-tab-btn${period === p.key ? ' is-active' : ''}`}
                onClick={() => setPeriod(p.key)}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="mc-tab-group mc-tab-group--pill">
            {GROUPS.map((g) => (
              <button
                key={g.key}
                type="button"
                className={`mc-tab-btn${group === g.key ? ' is-active' : ''}`}
                onClick={() => setGroup(g.key)}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="mc-chart-area">
        {aggregated.length > 0 && wordCount > 0 ? (
          <Line data={lineData} options={lineOptions} />
        ) : (
          <span className="mc-chart-empty">단어 카드를 추가하면 암기 추이가 표시됩니다</span>
        )}
      </div>
      <div className="mc-chart-stats">
        <div className="mc-chart-stat">
          <span className="mc-chart-stat-label">구간 평균</span>
          <span className="mc-chart-stat-val">{periodAvg}%</span>
        </div>
        <div className="mc-chart-stat">
          <span className="mc-chart-stat-label">최고</span>
          <span className="mc-chart-stat-val">{peak}%</span>
        </div>
        <div className="mc-chart-stat">
          <span className="mc-chart-stat-label">구간</span>
          <span className="mc-chart-stat-val">{aggregated.length}개</span>
        </div>
      </div>
      <p className="mc-chart-footnote">
        미복습 단어는 낮은 고정 암기율로 포함하고, 복습한 단어는 ease(SM2)를 0~100%로 반영합니다. 100%에 가까울수록
        덱 전체가 거의 다 외운 상태에 가깝다는 뜻입니다. 과거 날짜는 «그날까지 복습됨» 여부와 현재 ease로 근사한 값이라
        실제와 다를 수 있습니다.
      </p>
    </div>
  );
}

/* ══════════════════════════════════════════
   팩 목록 (모노톤, 페이지네이션)
══════════════════════════════════════════ */
const PACKS_PER_PAGE = 8;

function PacksGrid({ packs, onPackSelect, onAddClick, onEditClick }) {
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(packs.length / PACKS_PER_PAGE));
  const start = (page - 1) * PACKS_PER_PAGE;
  const visible = packs.slice(start, start + PACKS_PER_PAGE);

  useEffect(() => { setPage(1); }, [packs.length]);

  return (
    <section className="mc-section">
      <div className="mc-section-head-row">
        <h2 className="mc-section-title">팩 <span className="mc-section-count">{packs.length}</span></h2>
        <button type="button" className="mc-add-btn" onClick={onAddClick}>＋ 새 팩</button>
      </div>

      <ul className="mc-pl">
        {visible.map((pack) => {
          const csvStatus = !pack.csv_path ? 'none' : pack.csv_exists === false ? 'broken' : 'connected';
          return (
            <li key={pack.id} className="mc-pl-row" onClick={() => onPackSelect?.(pack.id)}>
              <span className="mc-pl-name">{pack.name}</span>
              {pack.description && <span className="mc-pl-desc">{pack.description}</span>}
              <span className="mc-pl-trail">
                {csvStatus === 'connected' && (
                  <span className="mc-csv-tag mc-csv-tag--on" title="CSV 연결됨">
                    <span className="mc-csv-tag-dot" />Connected
                  </span>
                )}
                {csvStatus === 'broken' && (
                  <span className="mc-csv-tag mc-csv-tag--err" title="CSV 파일 없음">
                    <span className="mc-csv-tag-dot" />Broken
                  </span>
                )}
                {csvStatus === 'none' && (
                  <span className="mc-csv-tag mc-csv-tag--off">
                    <span className="mc-csv-tag-dot" />Unconnected
                  </span>
                )}
                <button type="button" className="mc-row-menu"
                  onClick={(e) => { e.stopPropagation(); onEditClick(pack.id); }}
                  aria-label="설정">⋯</button>
              </span>
            </li>
          );
        })}
        {packs.length === 0 && (
          <li className="mc-pl-empty">아직 팩이 없습니다. 위 버튼으로 추가하세요.</li>
        )}
      </ul>

      {totalPages > 1 && (
        <Pagination page={page} totalPages={totalPages} onChange={setPage} />
      )}
    </section>
  );
}

function Pagination({ page, totalPages, onChange }) {
  const goPrev = () => onChange(Math.max(1, page - 1));
  const goNext = () => onChange(Math.min(totalPages, page + 1));
  const pages = [];
  for (let i = 1; i <= totalPages; i++) pages.push(i);
  return (
    <nav className="mc-pager" aria-label="페이지 이동">
      <button type="button" className="mc-pager-arrow" onClick={goPrev} disabled={page === 1} aria-label="이전">‹</button>
      {pages.map((p) => (
        <button key={p} type="button"
          className={`mc-pager-num${p === page ? ' is-active' : ''}`}
          onClick={() => onChange(p)}>{p}</button>
      ))}
      <button type="button" className="mc-pager-arrow" onClick={goNext} disabled={page === totalPages} aria-label="다음">›</button>
    </nav>
  );
}

/* ══════════════════════════════════════════
   카드 목록
══════════════════════════════════════════ */
function CardThumbnail({ imagePath }) {
  const [src, setSrc] = useState(null);
  useEffect(() => {
    let cancelled = false;
    setSrc(null);
    if (!imagePath) return;
    systemAPI.getImageAbsolutePath(imagePath)
      .then(res => { if (!cancelled && res?.success && res.path) setSrc(`file://${res.path}`); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [imagePath]);
  if (!src) return null;
  return <img className="mc-card-thumb" src={src} alt="" loading="lazy" />;
}

function CardsTable({ cards, packType, onAddClick, onEditClick }) {
  const ITEMS_PER_PAGE = 15;
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages  = Math.max(1, Math.ceil(cards.length / ITEMS_PER_PAGE));
  const startIndex  = (currentPage - 1) * ITEMS_PER_PAGE;
  const currentCards = cards.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  useEffect(() => { setCurrentPage(1); }, [cards.length]);

  const getPrimary = card => {
    if (packType === 'word')      return card.word  || card.front || '';
    if (packType === 'clozeRich') return card.title || card.front || '';
    return card.front || '';
  };

  const getSecondary = card => {
    if (packType === 'word') return card.mean || '';
    if (packType === 'clozeRich') {
      const plain = plainTextFromDoc(parseDoc(card.content_json));
      return plain.length > 60 ? `${plain.slice(0,60)}…` : plain;
    }
    if (packType === 'multipleChoice') {
      try {
        const p = card.content_json ? JSON.parse(card.content_json) : null;
        if (p?.choices) return p.choices.filter(Boolean).slice(0,2).map((c,i) => `${i+1}. ${c}`).join('  ·  ');
      } catch { /* ignore */ }
      return '';
    }
    return card.back || '';
  };

  return (
    <section className="mc-section">
      <div className="mc-section-head-row">
        <h2 className="mc-section-title">카드 <span className="mc-section-count">{cards.length}</span></h2>
        {totalPages > 1 && (
          <div className="mc-pagination">
            <button className="mc-pag-btn" onClick={() => setCurrentPage(p => Math.max(1, p-1))}
              disabled={currentPage === 1}>‹</button>
            <span className="mc-pag-info">{currentPage} / {totalPages}</span>
            <button className="mc-pag-btn" onClick={() => setCurrentPage(p => Math.min(totalPages, p+1))}
              disabled={currentPage === totalPages}>›</button>
          </div>
        )}
        <button type="button" className="mc-add-btn" onClick={onAddClick}>＋ 새 카드</button>
      </div>

      <table className="mc-tbl">
        <colgroup>
          <col style={{ width: '40px' }} />
          <col style={{ width: '40px' }} />
          <col />
          <col style={{ width: '70px' }} />
          <col style={{ width: '90px' }} />
          <col style={{ width: '40px' }} />
        </colgroup>
        <thead>
          <tr>
            <th>#</th>
            <th></th>
            <th>내용</th>
            <th>추가</th>
            <th>다음</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {currentCards.map((card, idx) => (
            <tr key={card.id} onClick={() => onEditClick(card.id)}>
              <td className="mc-td-num">{startIndex + idx + 1}</td>
              <td className="mc-td-thumb">
                <CardThumbnail imagePath={card.image_path} />
              </td>
              <td>
                <span className="mc-td-name">{getPrimary(card)}</span>
                {getSecondary(card) && (
                  <span className="mc-td-desc"> · {getSecondary(card)}</span>
                )}
              </td>
              <td className="mc-td-dim">{formatDate(card.created_at)}</td>
              <td className="mc-td-dim">{formatNextReviewTime(card.next_review_at)}</td>
              <td className="mc-td-center">
                <button type="button" className="mc-row-menu"
                  onClick={e => { e.stopPropagation(); onEditClick(card.id); }}>⋯</button>
              </td>
            </tr>
          ))}
          {currentCards.length === 0 && (
            <tr className="mc-tr-empty">
              <td colSpan={6}>아직 카드가 없습니다. 위 버튼으로 추가하세요.</td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  );
}

export default MainContent;

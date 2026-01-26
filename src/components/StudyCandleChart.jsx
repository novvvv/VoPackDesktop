import React, { useState, useEffect, useMemo } from 'react';

/**
 * 캔들차트 스타일 일간 학습 통계 그래프
 * 
 * 각 캔들 의미:
 * - 시가(open): 하루 시작 시 due 카드 수
 * - 종가(close): 하루 끝 남은 due 카드 수  
 * - 고가(high): 하루 중 최대 due (새 카드 추가 시점)
 * - 저가(low): 하루 중 최소 due (복습 완료 시점)
 * - 양봉(녹색): due 카드가 줄어듦 (학습 성과!)
 * - 음봉(빨간색): due 카드가 늘어남
 */

// 최근 30일간의 학습 데이터 생성 (더미)
const generateCandleData = () => {
    const data = [];
    const today = new Date();
    let prevClose = 80; // 이전 종가

    for (let i = 29; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);

        const dayOfWeek = date.getDay();
        const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

        // 시가: 전날 종가 기준
        const open = prevClose;

        // 하루 중 변동 시뮬레이션
        const dailyReviewed = isWeekend
            ? Math.floor(Math.random() * 20) + 5
            : Math.floor(Math.random() * 40) + 15;

        const dailyAdded = Math.floor(Math.random() * 15) + (isWeekend ? 0 : 5);

        // 저가: 복습 완료 시점 (시가에서 복습한 만큼 빠짐)
        const low = Math.max(5, open - dailyReviewed);

        // 고가: 새 카드 추가 시점
        const high = open + dailyAdded;

        // 종가: 최종 남은 due 카드
        const close = low + dailyAdded;

        prevClose = close;

        data.push({
            date: date.toISOString().split('T')[0],
            dayLabel: ['일', '월', '화', '수', '목', '금', '토'][dayOfWeek],
            dateNum: date.getDate(),
            open,
            close,
            high,
            low,
            isPositive: close <= open, // 양봉: due가 줄어듦
        });
    }

    return data;
};

// 이동평균 계산
const calculateMA = (data, period) => {
    return data.map((_, idx, arr) => {
        if (idx < period - 1) return null;
        const slice = arr.slice(idx - period + 1, idx + 1);
        const avg = slice.reduce((sum, d) => sum + d.close, 0) / period;
        return avg;
    });
};

function StudyCandleChart({ decks }) {
    const [chartData, setChartData] = useState([]);
    const [hoveredIndex, setHoveredIndex] = useState(null);

    useEffect(() => {
        setChartData(generateCandleData());
    }, [decks]);

    // 이동평균선 계산
    const ma5 = useMemo(() => calculateMA(chartData, 5), [chartData]);
    const ma20 = useMemo(() => calculateMA(chartData, 20), [chartData]);

    if (chartData.length === 0) {
        return (
            <div className="candle-chart-container">
                <div className="candle-chart-loading">로딩 중...</div>
            </div>
        );
    }

    // 스케일 계산
    const allValues = chartData.flatMap(d => [d.high, d.low]);
    const minValue = Math.min(...allValues) * 0.9;
    const maxValue = Math.max(...allValues) * 1.1;
    const valueRange = maxValue - minValue;

    // Y축 가격을 픽셀로 변환
    const toY = (value) => ((maxValue - value) / valueRange) * 100;

    // Y축 눈금
    const yTicks = [];
    const tickStep = Math.ceil(valueRange / 5 / 10) * 10;
    for (let v = Math.floor(minValue / tickStep) * tickStep; v <= maxValue; v += tickStep) {
        if (v >= minValue) yTicks.push(v);
    }

    // SVG 포인트 생성 (이동평균선용)
    const createMAPath = (maData) => {
        const points = maData
            .map((val, idx) => {
                if (val === null) return null;
                const x = (idx + 0.5) / chartData.length * 100;
                const y = toY(val);
                return `${x},${y}`;
            })
            .filter(p => p !== null);

        return points.length > 1 ? `M ${points.join(' L ')}` : '';
    };

    return (
        <div className="candle-chart-container">
            {/* 헤더 */}
            <div className="candle-chart-header">
                <div className="candle-chart-title-row">
                    <span className="candle-chart-title">일간 학습 현황</span>
                    <div className="candle-ma-legend">
                        <span className="ma-item ma5">MA5</span>
                        <span className="ma-item ma20">MA20</span>
                    </div>
                </div>
                {hoveredIndex !== null && chartData[hoveredIndex] && (
                    <div className="candle-ohlc-display">
                        <span className="ohlc-date">{chartData[hoveredIndex].date}</span>
                        <span className="ohlc-item">시 <b>{chartData[hoveredIndex].open}</b></span>
                        <span className="ohlc-item">고 <b className="high">{chartData[hoveredIndex].high}</b></span>
                        <span className="ohlc-item">저 <b className="low">{chartData[hoveredIndex].low}</b></span>
                        <span className="ohlc-item">종 <b>{chartData[hoveredIndex].close}</b></span>
                    </div>
                )}
            </div>

            {/* 차트 영역 */}
            <div className="candle-chart-main">
                {/* Y축 */}
                <div className="candle-y-axis">
                    {yTicks.reverse().map((tick, idx) => (
                        <div key={idx} className="y-tick" style={{ top: `${toY(tick)}%` }}>
                            <span className="y-tick-label">{tick}</span>
                        </div>
                    ))}
                </div>

                {/* 메인 차트 */}
                <div className="candle-chart-area">
                    {/* 그리드 라인 */}
                    <svg className="candle-grid-svg" preserveAspectRatio="none">
                        {yTicks.map((tick, idx) => (
                            <line
                                key={idx}
                                x1="0%"
                                y1={`${toY(tick)}%`}
                                x2="100%"
                                y2={`${toY(tick)}%`}
                                className="grid-line"
                            />
                        ))}
                    </svg>

                    {/* 이동평균선 */}
                    <svg className="candle-ma-svg" preserveAspectRatio="none">
                        <path d={createMAPath(ma5)} className="ma-line ma5-line" />
                        <path d={createMAPath(ma20)} className="ma-line ma20-line" />
                    </svg>

                    {/* 캔들스틱들 */}
                    <div className="candle-sticks">
                        {chartData.map((candle, idx) => {
                            const candleWidth = 100 / chartData.length;
                            const bodyTop = toY(Math.max(candle.open, candle.close));
                            const bodyBottom = toY(Math.min(candle.open, candle.close));
                            const bodyHeight = Math.max(bodyBottom - bodyTop, 0.5);
                            const wickTop = toY(candle.high);
                            const wickBottom = toY(candle.low);

                            return (
                                <div
                                    key={idx}
                                    className="candle-stick-wrapper"
                                    style={{ width: `${candleWidth}%` }}
                                    onMouseEnter={() => setHoveredIndex(idx)}
                                    onMouseLeave={() => setHoveredIndex(null)}
                                >
                                    {/* 위 꼬리 */}
                                    <div
                                        className={`candle-wick ${candle.isPositive ? 'positive' : 'negative'}`}
                                        style={{
                                            top: `${wickTop}%`,
                                            height: `${bodyTop - wickTop}%`,
                                        }}
                                    />

                                    {/* 몸통 */}
                                    <div
                                        className={`candle-body ${candle.isPositive ? 'positive' : 'negative'}`}
                                        style={{
                                            top: `${bodyTop}%`,
                                            height: `${bodyHeight}%`,
                                        }}
                                    />

                                    {/* 아래 꼬리 */}
                                    <div
                                        className={`candle-wick ${candle.isPositive ? 'positive' : 'negative'}`}
                                        style={{
                                            top: `${bodyBottom}%`,
                                            height: `${wickBottom - bodyBottom}%`,
                                        }}
                                    />
                                </div>
                            );
                        })}
                    </div>

                    {/* X축 라벨 */}
                    <div className="candle-x-axis">
                        {chartData.map((candle, idx) => {
                            // 5일마다 라벨 표시
                            if (idx % 5 !== 0 && idx !== chartData.length - 1) return null;
                            const left = ((idx + 0.5) / chartData.length) * 100;
                            return (
                                <span
                                    key={idx}
                                    className="x-tick-label"
                                    style={{ left: `${left}%` }}
                                >
                                    {candle.dateNum}
                                </span>
                            );
                        })}
                    </div>
                </div>
            </div>

        </div>
    );
}

export default StudyCandleChart;

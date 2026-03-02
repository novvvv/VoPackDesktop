import React, { useState, useRef, useEffect } from 'react';

function ImageCropModal({ imageSrc, onSave, onCancel, cropSize = 200 }) {
  const [scale, setScale] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageDimensions, setImageDimensions] = useState({ width: 0, height: 0 });
  const canvasRef = useRef(null);
  const imageRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    if (imageSrc) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        setImageDimensions({ width: img.width, height: img.height });
        setImageLoaded(true);
        
        // 초기 스케일 계산 (컨테이너에 맞추기)
        const containerSize = 400;
        const scaleX = containerSize / img.width;
        const scaleY = containerSize / img.height;
        const initialScale = Math.min(scaleX, scaleY) * 0.8; // 약간 작게
        
        setScale(initialScale);
        setOffsetX(0);
        setOffsetY(0);
      };
      img.onerror = () => {
        console.error('이미지 로드 실패');
        alert('이미지를 불러올 수 없습니다.');
      };
      img.src = imageSrc;
    }
  }, [imageSrc]);

  const handleZoom = (delta) => {
    setScale(prev => {
      const newScale = Math.max(0.3, Math.min(3, prev + delta));
      return newScale;
    });
  };

  const handleMouseDown = (e) => {
    if (e.target === containerRef.current || e.target.closest('.crop-overlay')) {
      setIsDragging(true);
      setDragStart({
        x: e.clientX - offsetX,
        y: e.clientY - offsetY
      });
    }
  };

  const handleMouseMove = (e) => {
    if (isDragging) {
      setOffsetX(e.clientX - dragStart.x);
      setOffsetY(e.clientY - dragStart.y);
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, dragStart]);

  const handleSave = () => {
    if (!imageLoaded || !imageRef.current || !canvasRef.current) {
      alert('이미지가 로드되지 않았습니다.');
      return;
    }

    const img = imageRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    // 컨테이너 크기
    const containerSize = 400;
    const centerX = containerSize / 2;
    const centerY = containerSize / 2;
    
    // 화면상의 크롭 영역 (컨테이너 기준)
    const cropLeft = centerX - cropSize / 2;
    const cropTop = centerY - cropSize / 2;
    
    // 이미지의 실제 위치와 크기 (스케일 적용)
    const scaledWidth = imageDimensions.width * scale;
    const scaledHeight = imageDimensions.height * scale;
    const imageLeft = centerX + offsetX - scaledWidth / 2;
    const imageTop = centerY + offsetY - scaledHeight / 2;
    
    // 크롭 영역이 이미지와 겹치는 부분 계산
    const cropX = Math.max(0, cropLeft - imageLeft);
    const cropY = Math.max(0, cropTop - imageTop);
    const cropWidth = Math.min(cropSize, scaledWidth - cropX);
    const cropHeight = Math.min(cropSize, scaledHeight - cropY);
    
    // 원본 이미지 좌표로 변환
    const sourceX = cropX / scale;
    const sourceY = cropY / scale;
    const sourceWidth = cropWidth / scale;
    const sourceHeight = cropHeight / scale;
    
    // Canvas 설정
    canvas.width = cropSize;
    canvas.height = cropSize;
    
    // 배경을 흰색으로 채우기
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, cropSize, cropSize);
    
    // 이미지 그리기
    try {
      ctx.drawImage(
        img,
        sourceX, sourceY, sourceWidth, sourceHeight,
        0, 0, cropSize, cropSize
      );
      
      // Canvas를 Data URL로 변환
      const dataURL = canvas.toDataURL('image/png');
      onSave(dataURL);
    } catch (error) {
      console.error('이미지 크롭 실패:', error);
      alert('이미지 저장에 실패했습니다.');
    }
  };

  const containerSize = 400;
  const centerX = containerSize / 2;
  const centerY = containerSize / 2;
  const scaledWidth = imageDimensions.width * scale;
  const scaledHeight = imageDimensions.height * scale;

  return (
    <div className="modal-overlay" onClick={(e) => {
      // 오버레이 클릭 시에만 닫기 (모달 내용 클릭은 무시)
      if (e.target === e.currentTarget) {
        onCancel();
      }
    }}>
      <div className="modal-content" style={{ maxWidth: '600px', width: '90%' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>이미지 크기 조정</h2>
          <button className="modal-close-btn" onClick={onCancel}>✕</button>
        </div>

        <div style={{ padding: '20px' }}>
          <div
            ref={containerRef}
            className="crop-container"
            style={{
              width: `${containerSize}px`,
              height: `${containerSize}px`,
              margin: '0 auto',
              position: 'relative',
              border: '1px solid var(--border-light)',
              borderRadius: '8px',
              overflow: 'hidden',
              backgroundColor: '#f5f5f5',
              cursor: isDragging ? 'grabbing' : 'grab'
            }}
            onMouseDown={handleMouseDown}
          >
            {imageLoaded && imageSrc && (
              <>
                <img
                  ref={imageRef}
                  src={imageSrc}
                  alt="크롭 대상"
                  style={{
                    position: 'absolute',
                    left: `${centerX + offsetX - scaledWidth / 2}px`,
                    top: `${centerY + offsetY - scaledHeight / 2}px`,
                    width: `${scaledWidth}px`,
                    height: `${scaledHeight}px`,
                    objectFit: 'contain',
                    pointerEvents: 'none',
                    userSelect: 'none'
                  }}
                />
                {/* 크롭 영역 표시 */}
                <div
                  className="crop-overlay"
                  style={{
                    position: 'absolute',
                    left: `${centerX - cropSize / 2}px`,
                    top: `${centerY - cropSize / 2}px`,
                    width: `${cropSize}px`,
                    height: `${cropSize}px`,
                    border: '3px solid var(--accent-primary)',
                    boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.5)',
                    boxSizing: 'border-box',
                    pointerEvents: 'none'
                  }}
                />
              </>
            )}
            {!imageLoaded && (
              <div style={{ 
                position: 'absolute', 
                top: '50%', 
                left: '50%', 
                transform: 'translate(-50%, -50%)',
                color: 'var(--text-muted)'
              }}>
                이미지 로딩 중...
              </div>
            )}
          </div>

          {/* 컨트롤 */}
          <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleZoom(-0.1);
                }}
                style={{
                  padding: '8px 16px',
                  border: '1px solid var(--border-light)',
                  borderRadius: '6px',
                  background: 'var(--bg-secondary)',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
              >
                축소
              </button>
              <span style={{ fontSize: '14px', color: 'var(--text-primary)', minWidth: '80px', textAlign: 'center', fontWeight: '500' }}>
                {Math.round(scale * 100)}%
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleZoom(0.1);
                }}
                style={{
                  padding: '8px 16px',
                  border: '1px solid var(--border-light)',
                  borderRadius: '6px',
                  background: 'var(--bg-secondary)',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
              >
                확대
              </button>
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center' }}>
              이미지를 드래그하여 위치를 조정하세요
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="modal-cancel-btn"
            onClick={(e) => {
              e.stopPropagation();
              onCancel();
            }}
          >
            취소
          </button>
          <button
            type="button"
            className="modal-save-btn"
            onClick={(e) => {
              e.stopPropagation();
              handleSave();
            }}
            disabled={!imageLoaded}
          >
            저장
          </button>
        </div>

        <canvas ref={canvasRef} style={{ display: 'none' }} />
      </div>
    </div>
  );
}

export default ImageCropModal;

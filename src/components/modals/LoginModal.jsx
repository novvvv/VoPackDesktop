import React, { useState } from 'react';

function LoginModal({ onClose, onLogin }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!email || !password) {
            setError('이메일과 비밀번호를 입력해주세요');
            return;
        }

        setIsLoading(true);
        try {
            // TODO: Spring 서버와 연동
            // const response = await fetch('http://localhost:8080/api/auth/login', {
            //   method: 'POST',
            //   headers: { 'Content-Type': 'application/json' },
            //   body: JSON.stringify({ email, password })
            // });

            // 임시: 실제 로그인 로직은 Spring 연동 시 구현
            console.log('로그인 시도:', { email, password });

            if (onLogin) {
                onLogin({ email, token: 'temp_token' });
            }
            onClose();
        } catch (err) {
            setError('로그인에 실패했습니다. 다시 시도해주세요.');
            console.error('로그인 오류:', err);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.25)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99999
        }} onClick={onClose}>
            <div style={{
                background: 'var(--bg-primary)',
                width: '100%',
                maxWidth: '360px',
                display: 'flex',
                flexDirection: 'column'
            }} onClick={e => e.stopPropagation()}>

                {/* 헤더 */}
                <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '12px 16px'
                }}>
                    <span style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)' }}>
                        로그인
                    </span>
                    <button
                        onClick={onClose}
                        style={{
                            background: 'none',
                            border: 'none',
                            fontSize: '12px',
                            color: 'var(--text-muted)',
                            cursor: 'pointer',
                            padding: 0
                        }}
                    >
                        ✕ 취소
                    </button>
                </div>

                {/* 폼 */}
                <form onSubmit={handleSubmit} style={{ padding: '24px 16px' }}>
                    {error && (
                        <div style={{
                            padding: '8px 12px',
                            marginBottom: '16px',
                            fontSize: '12px',
                            color: '#ff4444',
                            background: 'rgba(255, 68, 68, 0.1)',
                            borderRadius: '4px'
                        }}>
                            {error}
                        </div>
                    )}

                    {/* 이메일 입력 */}
                    <div style={{ marginBottom: '20px' }}>
                        <label style={{
                            display: 'block',
                            fontSize: '12px',
                            color: 'var(--text-muted)',
                            marginBottom: '6px'
                        }}>
                            이메일
                        </label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="이메일을 입력하세요"
                            style={{
                                width: '100%',
                                padding: '10px 12px',
                                fontSize: '13px',
                                color: 'var(--text-primary)',
                                background: 'var(--bg-secondary)',
                                border: '1px solid var(--border-light)',
                                borderRadius: '4px',
                                outline: 'none'
                            }}
                            disabled={isLoading}
                        />
                    </div>

                    {/* 비밀번호 입력 */}
                    <div style={{ marginBottom: '24px' }}>
                        <label style={{
                            display: 'block',
                            fontSize: '12px',
                            color: 'var(--text-muted)',
                            marginBottom: '6px'
                        }}>
                            비밀번호
                        </label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="비밀번호를 입력하세요"
                            style={{
                                width: '100%',
                                padding: '10px 12px',
                                fontSize: '13px',
                                color: 'var(--text-primary)',
                                background: 'var(--bg-secondary)',
                                border: '1px solid var(--border-light)',
                                borderRadius: '4px',
                                outline: 'none'
                            }}
                            disabled={isLoading}
                        />
                    </div>

                    {/* 로그인 버튼 */}
                    <button
                        type="submit"
                        disabled={isLoading}
                        style={{
                            width: '100%',
                            padding: '12px',
                            fontSize: '13px',
                            fontWeight: 500,
                            color: 'white',
                            background: isLoading ? 'var(--text-muted)' : 'var(--accent-primary)',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: isLoading ? 'not-allowed' : 'pointer',
                            marginBottom: '12px'
                        }}
                    >
                        {isLoading ? '로그인 중...' : '로그인'}
                    </button>

                    {/* 회원가입 링크 */}
                    <div style={{ textAlign: 'center' }}>
                        <button
                            type="button"
                            onClick={() => {
                                console.log('회원가입 클릭');
                                // TODO: 회원가입 모달로 전환
                            }}
                            style={{
                                background: 'none',
                                border: 'none',
                                fontSize: '12px',
                                color: 'var(--text-muted)',
                                cursor: 'pointer',
                                textDecoration: 'underline'
                            }}
                        >
                            계정이 없으신가요? 회원가입
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default LoginModal;

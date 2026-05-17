import hljs from 'highlight.js/lib/common';

/** highlightAuto 후보 (번들에 등록된 언어만) */
const HL_AUTO_LANGS = [
  'c',
  'cpp',
  'python',
  'javascript',
  'typescript',
  'java',
  'bash',
  'json',
  'go',
  'rust',
  'sql',
  'csharp',
  'kotlin',
  'swift',
  'ruby',
  'php',
  'css',
  'xml',
  'yaml',
  'markdown',
  'plaintext'
];

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * 연속 텍스트 구간에 구문 하이라이트 적용 (HTML 문자열).
 * 빈칸(cloze) 구간은 호출부에서 분리해 처리한다.
 */
export function highlightCodeFragment(source) {
  const code = source ?? '';
  if (!code) return '';
  if (!code.trim()) return escapeHtml(code);
  try {
    const { value } = hljs.highlightAuto(code, HL_AUTO_LANGS);
    return value;
  } catch {
    return escapeHtml(code);
  }
}

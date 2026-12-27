/* 소리 파일 하나를 가져옴. 공개판은 묶음에서 꺼내므로 release/store.js 로 바꿔 끼움 */
export const bytes = file => fetch(new URL('../../sound/' + file, import.meta.url)).then(r => { if (!r.ok) throw new Error(file); return r.arrayBuffer(); });

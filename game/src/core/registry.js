/* 조립판. 게임의 부품이 이름으로 꽂히는 곳이라, 프로토타입에서 빼거나 바꿔 끼울 수 있음
   FOES   적의 종류. foes/ 와 boss/ 의 파일이 스스로 등록
   STEPS  한 프레임의 규칙. play/step.js
   TIME   시간의 빠르기. 화면의 시간을 받아 곱할 값을 돌려줌. 비어 있으면 그대로 흐름(src/loop.js)
   LAYERS 화면을 그리는 층. view/draw.js */
export const FOES = {};
export const STEPS = {};
export const TIME = {};
export const LAYERS = { ground: {}, depth: {}, air: {}, screen: {} };

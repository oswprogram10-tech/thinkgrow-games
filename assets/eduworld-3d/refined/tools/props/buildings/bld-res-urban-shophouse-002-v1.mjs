import { P } from './_rb.mjs'; import { shophouse } from './_shop.mjs';
export default (row) => shophouse(row, { wall: [244, 232, 200], seed: 1, houseNo: '27-1', menuTitle: '오늘의 세일', core: [150, 190, 210], vend: 2.55, gaps: [1.9],
  shops: [
    { x0: -2.8, x1: -1.0, kind: 'pharmacy', name: '온누리 약국', sub: '건강을 지키는 동네약국', bg: '#dfeee8', fg: '#3f7d63', awn: ['#bfe3d2', '#fffaf0'] },
    { x0: -0.9, x1: 1.15, kind: 'market', name: '동네 슈퍼', sub: '신선식품 · 생활용품', bg: '#fbe3c4', fg: '#b0653f', awn: ['#f2b9a0', '#fffaf0'] }] });

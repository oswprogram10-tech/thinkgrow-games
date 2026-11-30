import { terminal } from './_tt.mjs';
import { PALETTE as P } from '../../style.mjs';
export default (row) => terminal(row, { wall: P.sky, seed: 96, roof: [140, 160, 172], accent: P.teal, canopy: P.mint, sign: '버스 환승센터', signSize: 56, sign2: '도시버스 환승', wh: 2.6, canopyY: 2.5, boardTitle: '노선도', map: true, bigBoard: true, strips: ['1번 · 5번 · 12번', '마을01 · 급행3'], stopSign: [[-4.2, P.teal], [-2.05, P.blush], [2.05, P.butter], [4.2, P.lilac]] });

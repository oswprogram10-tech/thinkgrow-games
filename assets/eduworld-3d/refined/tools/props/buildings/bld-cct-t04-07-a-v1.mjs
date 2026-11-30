import { terminal } from './_tt.mjs';
import { PALETTE as P } from '../../style.mjs';
export default (row) => terminal(row, { wall: P.white, seed: 93, roof: [160, 196, 190], accent: P.teal, canopy: P.mint, sign: '○○역', sign2: '경전철 · 3호선', wh: 3.2, canopyY: 2.75, platform: true, boardTitle: '경전철 시간표', rows: [['06:00','종점행','3분'],['06:08','종점행','8분'],['06:15','시청행','12분'],['06:22','종점행','15분'],['06:30','시청행','20분']], strips: ['3호선 승강장', '개표구'], stopSign: [[-4.1, P.teal]] });

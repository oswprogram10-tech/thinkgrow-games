import { terminal } from './_tt.mjs';
import { PALETTE as P } from '../../style.mjs';
export default (row) => terminal(row, { wall: P.butter, seed: 92, roof: [138, 150, 172], accent: P.navy, canopy: P.sky, sign: '○○역', sign2: '일반철도 · 도시역', wh: 3.2, canopyY: 2.75, turret: true, depBoard: true, bigBoard: true, boardTitle: '열차시각표', rows: [['06:12','서울','1번'],['08:40','대전','1번'],['11:05','부산','2번'],['14:30','서울','2번'],['17:55','광주','1번']], strips: ['매표소', '승강장 ↑'], ticket: true, frontWin: [-1.9], stopSign: [[4.2]] });

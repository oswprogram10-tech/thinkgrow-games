import { terminal } from './_tt.mjs';
import { PALETTE as P } from '../../style.mjs';
export default (row) => terminal(row, { wall: P.peach, seed: 95, roof: [150, 142, 150], accent: P.clay, canopy: P.sand, sign: '시외버스터미널', signSize: 56, sign2: '전국 어디든', wh: 2.6, canopyY: 2.5, boardTitle: '배차 시간표', rows: [['06:10','서울행','12번'],['07:30','대전행','5번'],['09:00','부산행','8번'],['10:40','광주행','3번'],['13:20','춘천행','6번']], strips: ['매표소', '승차장 1·2번'], ticket: true, bays: true, frontWin: [-1.9], stopSign: [[-2.05, P.clay], [2.05, P.teal]] });

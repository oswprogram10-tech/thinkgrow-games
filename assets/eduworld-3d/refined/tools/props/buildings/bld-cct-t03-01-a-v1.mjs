import { terminal } from './_tt.mjs';
import { PALETTE as P } from '../../style.mjs';
export default (row) => terminal(row, { wall: P.cream, roof: [150, 160, 170], accent: P.teal, canopy: P.sage, sign: '○○역', sign2: '소규모 지방역사', wh: 3.2, canopyY: 2.75, gable: true, clock: 3.5, boardTitle: '열차시각표', rows: [['06:12','서울','1번'],['08:40','대전','1번'],['11:05','부산','2번'],['14:30','서울','2번'],['17:55','광주','1번']], strips: ['매표소', '대합실'], ticket: true, ticketX: 1.9, frontWin: [-1.9] });

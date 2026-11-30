import { shelter } from './_shelter.mjs';
import { PALETTE as P } from '../../style.mjs';
export default (row) => shelter(row, { accent: P.sage, roof: P.sage, sign: '마을버스', board: '마을버스 시간표', rows: [['마을 01', '8분'], ['마을 02', '12분'], ['마을 05', '15분'], ['순환', '20분']] });

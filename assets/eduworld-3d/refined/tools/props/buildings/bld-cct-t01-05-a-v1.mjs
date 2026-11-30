import { shelter } from './_shelter.mjs';
import { PALETTE as P } from '../../style.mjs';
export default (row) => shelter(row, { accent: P.sky, roof: P.navy, frame: P.steel, sign: '간선급행', board: '간선급행 BRT', rows: [['급행 1', '3분'], ['급행 2', '5분'], ['급행 7', '7분'], ['심야', '15분']] });

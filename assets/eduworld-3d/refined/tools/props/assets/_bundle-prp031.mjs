// The six marine facilities keep the original coordinates and +z fronts.
// All use one deterministic set of six textures, including the Korean print atlas.
import { allParts } from '../../kit.mjs';
import { M, TAG, surfaces } from './_bundle-prp031-textures.mjs';
import { rb, small, cy, beam, rod, hose, ring, tag, bolt, foot, pull, gauge, panel, foundation, manifold } from './_bundle-prp031-geometry.mjs';

function slide(row) {
  foundation(row, TAG.slide);
  for (const x of [-1.6, -0.4]) for (const z of [-0.55, 0.55]) {
    rb(M.teal, x, 1.44, z, 0.10, 2.72, 0.10, 0.024);
    foot(x, z);
    rb(M.steel, x, 0.34, z, 0.11, 0.12, 0.11, 0.012);
    bolt(x, 2.65, z + 0.058, 'z');
  }
  for (const z of [-0.55, 0.55]) {
    beam(M.cream, [-1.6,0.2,z], [-0.4,2.65,z], 0.045);
    beam(M.cream, [-0.4,0.2,z], [-1.6,2.65,z], 0.045);
    beam(M.cream, [-0.68,2.98,z], [1.39,0.62,z], 0.09);
    for (let n = 0; n < 4; n++) {
      const x = -0.5 + n * 0.5, y = 2.68 - n * 0.7;
      beam(M.teal, [x,y+0.03,z], [x-0.14,y+0.35,z], 0.034);
      bolt(x, y, z + Math.sign(z) * 0.055, 'z', 0.018);
    }
  }
  rb(M.cream, -1, 2.86, 0, 1.35, 0.12, 1.25, 0.035);
  rb(M.cream, -1, 2.925, 0, 1.5, 0.05, 1.4, 0.018);
  tag(TAG.queue, -1, 2.85, 0.635, 0.91, 0.18);
  for (let n = 0; n < 4; n++) {
    const x = -0.5 + n * 0.5, y = 2.68 - n * 0.7;
    rb(M.butter, x, y, 0, 0.70, 0.16, 1, 0.035);
    tag(TAG.grip, x, y + 0.081, 0, 0.44, 0.68, 'up');
    small(M.cream, x + 0.30, y + 0.083, 0, 0.035, 0.004, 0.92);
    tag([TAG.one,TAG.two,TAG.three,TAG.four][n], x, y - 0.005, 0.507, 0.18, 0.09);
  }
  // The original's high end of the diagonal slide handrail is its tallest point.
  for (const z of [-0.55, 0.55]) {
    rb(M.butter, -0.68, row.h - 0.032, z, 0.13, 0.064, 0.13, 0.026);
  }
  rb(M.butter, 1.43, 0.20, 0, 0.50, 0.24, 1.03, 0.035);
  tag(TAG.hazard, 1.43, 0.322, 0, 0.41, 0.85, 'up');
  // A compact rescue-equipment locker under the tower leaves the open frame visible.
  rb(M.cream, -1.03, 0.40, -0.30, 0.57, 0.48, 0.28, 0.035);
  tag(TAG.rescue, -1.03, 0.47, -0.153, 0.49, 0.22);
  pull(-1.03, 0.28, -0.15, 0.19);
  for(const y of [0.31,0.37,0.43]) small(M.teal,-1.03,y,-0.443,0.34,0.018,0.005);
  tag(TAG.service,-1.03,0.54,-0.443,0.35,0.10,'-z');
}

function intake(row) {
  foundation(row, TAG.intake);
  manifold();
  for (const x of [0.35, 1.85]) {
    rb(M.teal, x, 0.94, -0.3, 0.075, 1.72, 0.60, 0.019);
    foot(x, -0.3, 0.18, 0.64);
    for (const y of [0.20, 0.80, 1.40]) bolt(x, y, 0.01, 'z', 0.018);
  }
  for (let tier = 0; tier < 3; tier++) {
    const shelf = 0.185 + tier * 0.60, y = 0.41 + tier * 0.60;
    rb(M.cream, 1.1, shelf, -0.30, 1.50, 0.07, 0.60, 0.016);
    rb(M.teal, 1.1, shelf + 0.045, -0.585, 1.46, 0.035, 0.027, 0.006);
    for (let col = 0; col < 3; col++) {
      const x = 0.68 + col * 0.42;
      for (const z of [-0.44, -0.30, -0.16]) {
        rb(M.mint, x, y, z, 0.33, 0.36, 0.035, 0.012);
        small(M.cream, x, y + 0.155, z + 0.019, 0.29, 0.015, 0.007);
      }
      tag(TAG.mesh, x, y - 0.015, -0.140, 0.275, 0.265);
      pull(x, y + 0.14, -0.135, 0.11);
      tag(TAG.one + col, x, shelf + 0.005, 0.007, 0.20, 0.055);
    }
  }
  // Low sill and back cross braces make the open, three-level cartridge rack believable.
  rb(M.teal, 1.1, 0.12, -0.30, 1.44, 0.07, 0.49, 0.015);
  beam(M.cream, [0.39,0.24,-0.61], [1.81,1.70,-0.61], 0.025);
  beam(M.cream, [1.81,0.24,-0.61], [0.39,1.70,-0.61], 0.025);
  rb(M.cream,1.1,0.76,0.026,0.72,0.155,0.035,0.012);
  tag(TAG.filter, 1.1, 0.76, 0.045, 0.68, 0.14);
  rb(M.cream,1.1,0.56,-0.643,0.49,0.18,0.025,0.012);
  tag(TAG.service,1.1,0.56,-0.657,0.46,0.16,'-z');
  panel(-0.20, 0.38, -0.15, 0.32, 0.43);
  rb(M.teal, -0.20, 0.16, -0.15, 0.07, 0.16, 0.07, 0.015);
}

function drainage(row) {
  foundation(row, TAG.drain);
  manifold();
  for (const x of [0.15, 2.05]) {
    rb(M.cream, x, 1.14, -0.30, 0.18, 2.12, 0.30, 0.025);
    foot(x, -0.30, 0.30, 0.44);
    rb(M.steel, x + (x < 1 ? 0.095 : -0.095), 1.05, -0.30, 0.035, 1.78, 0.15, 0.008);
    for (const y of [0.36, 1.0, 1.8, 2.1]) bolt(x, y, -0.141, 'z', 0.023);
  }
  rb(M.teal, 1.10, 2.30, -0.30, 2.10, 0.20, 0.35, 0.028);
  tag(TAG.gate, 1.10, 2.30, -0.118, 0.89, 0.15);
  rb(M.rubber, 1.1, 0.99, -0.306, 1.68, 1.36, 0.105, 0.025);
  rb(M.mint, 1.1, 1.0, -0.24, 1.60, 1.30, 0.070, 0.022);
  rb(M.mint,1.1,1.0,-0.377,1.60,1.30,0.035,0.019);
  for(const y of [0.48,1.52]) {
    rb(M.teal,1.1,y,-0.405,1.54,0.042,0.025,0.009);
    for(const x of [0.40,1.8]) bolt(x,y,-0.428,'z',0.018);
  }
  tag(TAG.service,1.1,0.85,-0.397,0.56,0.22,'-z');
  for (const y of [0.48, 1.0, 1.52]) {
    rb(M.teal, 1.1, y, -0.192, 1.54, 0.042, 0.035, 0.009);
    for (const x of [0.40,1.8]) bolt(x,y,-0.168,'z',0.018);
  }
  for (const x of [0.48,1.72]) rb(M.teal, x, 1.0, -0.19, 0.035, 1.22, 0.035, 0.008);
  rb(M.steel, 1.1, 0.325, -0.30, 1.72, 0.045, 0.18, 0.009);
  cy(M.steel, 1.1, 1.94, -0.30, 0.027, 0.54, 'y', 10);
  for (let n = 0; n < 6; n++) cy(M.navy, 1.1, 1.74 + n * 0.074, -0.30, 0.032, 0.011, 'y', 8);
  cy(M.teal, 1.1, 2.16, -0.30, 0.09, 0.11, 'y', 12);
  ring(M.butter,1.1,2.14,-0.30,0.14,0.018,'y',16);
  rod(M.butter,[0.96,2.14,-0.30],[1.24,2.14,-0.30],0.012,6);
  tag(TAG.lock, 1.1, 0.79, -0.148, 0.55, 0.20);
  rb(M.teal, 2.20, 0.29, -0.30, 0.30, 0.42, 0.30, 0.025);
  panel(2.20, 0.31, -0.126, 0.27, 0.31);
  hose(M.rubber, [[2.22,0.48,-0.32],[2.28,0.65,-0.39],[2.15,0.72,-0.48],[2.1,2.15,-0.49],[1.2,2.18,-0.49]], 0.017, 6);
  tag(TAG.hazard, 1.1, 0.089, 0.20, 1.57, 0.13, 'up');
}

function pto(row) {
  foundation(row, TAG.pto);
  rb(M.concrete, 0, 0.20, 0, 3, 0.20, 1.40, 0.036, {res: 0.9, uv: 1.3});
  for (const z of [-0.53,0.53]) rb(M.teal, 0, 0.33, z, 2.8, 0.07, 0.12, 0.017);
  for (const x of [-1.23,1.23]) for (const z of [-0.53,0.53]) bolt(x,0.375,z,'y',0.026);
  // Preserve the long horizontal actuator and the tall accumulator at its right end.
  cy(M.cream, -0.35, 0.70, 0, 0.22, 1.70, 'x', 20, 0.015);
  for (const x of [-1.17,0.47]) {
    cy(M.teal, x, 0.70, 0, 0.235, 0.075, 'x', 16);
    for (const s of [-1,1]) cy(M.steel, x, 0.70+s*0.17, 0, 0.025, 0.086, 'x', 6);
  }
  cy(M.steel, 0.80, 0.70, 0, 0.10, 1.0, 'x', 16);
  for (const x of [-0.99,0.26]) {
    rb(M.teal, x, 0.45, 0, 0.23, 0.26, 0.54, 0.026);
    ring(M.steel, x,0.70,0,0.23,0.021,'x',16);
  }
  cy(M.cream, 1, 0.91, 0.20, 0.30, 1.22, 'y', 20, 0.016);
  cy(M.teal, 1, 0.35, 0.20, 0.36, 0.09, 'y', 20);
  for (const y of [0.45,1.10]) {
    cy(M.teal, 1, y, 0.20, 0.319, 0.04, 'y', 20);
    bolt(1,y,0.53,'z',0.021);
  }
  cy(M.teal, 1, 1.66, 0.20, 0.10, 0.28, 'y', 16);
  cy(M.steel, 1, row.h-0.014, 0.20, 0.105, 0.028, 'y', 16);
  hose(M.teal, [[1.31,0.31,0.49],[1.31,1.51,0.49],[1.28,1.59,0.45],[1.08,1.62,0.27]], 0.026, 8);
  hose(M.rubber, [[0.40,0.78,0.15],[0.50,0.92,0.28],[0.55,1.01,0.43],[0.69,1.04,0.47],[0.78,1.08,0.43]], 0.028, 8);
  hose(M.rubber, [[-0.9,0.66,-0.19],[-0.98,0.45,-0.34],[-0.3,0.41,-0.41],[0.50,0.42,-0.39],[0.85,0.50,-0.07]],0.021,6);
  gauge(1,1.27,0.515,0.10);
  tag(TAG.pressure, 1,0.83,0.507,0.38,0.18);
  tag(TAG.test, -0.42,0.70,0.227,0.53,0.21);
  panel(-0.57,0.50,0.55,0.38,0.29);
  tag(TAG.hazard, 0,0.307,0.64,1.90,0.09,'up');
  for(const a of [Math.PI/4,3*Math.PI/4,5*Math.PI/4,7*Math.PI/4]) {
    bolt(-1.216,0.70+Math.cos(a)*0.165,Math.sin(a)*0.165,'x',0.019);
  }
  cy(M.steel,-0.85,0.70,-0.23,0.053,0.07,'z',10);
  tag(TAG.hose,-0.32,0.42,-0.46,0.39,0.12,'-z');
}

function helideck(row) {
  foundation(row, TAG.heli, true);
  // The original round deck is centred, with ten steps at x=1.5 leading in from +z.
  for (const x of [-0.96,0.96]) for (const z of [-0.90,0.90]) {
    rb(M.teal,x,0.44,z,0.10,0.72,0.10,0.022);
    foot(x,z,0.21,0.21);
    beam(M.steel,[x,0.15,z],[x*0.3,0.79,z],0.028);
  }
  cy(M.teal,0,0.86,0,1.60,0.12,'y',48,0.009);
  ring(M.butter,0,0.924,0,1.43,0.016,'y',48);
  for (let n = 0; n < 16; n++) {
    const a = n*Math.PI*2/16,x=Math.sin(a)*1.5,z=Math.cos(a)*1.5;
    cy(M.cream,x,1.21,z,0.025,0.58,'y',8);
    cy(M.butter,x,1.488,z,0.036,0.024,'y',8);
    cy(M.steel,x,0.94,z,0.062,0.028,'y',8);
  }
  // Rope-height perimeter rails leave a clear gap at the original stair opening.
  ring(M.cream,0,1.41,0,1.50,0.018,'y',40,0.48,Math.PI*2-0.12);
  ring(M.steel,0,1.17,0,1.50,0.009,'y',40,0.48,Math.PI*2-0.12);
  for (let n = 0; n < 10; n++) {
    const y=0.13+n*0.08,z=1-n*0.13;
    rb(M.cream,1.50,y,z,0.80,0.10,0.16,0.015);
    tag(TAG.grip,1.50,y+0.051,z,0.64,0.094,'up');
    small(M.butter,1.50,y+0.053,z+0.067,0.73,0.004,0.02);
  }
  for (const x of [1.10,1.90]) {
    rod(M.teal,[x,0.64,1.08],[x,1.40,-0.27],0.029,10);
    for (const [y,z] of [[0.24,0.91],[0.64,0.26],[0.88,-0.20]]) rod(M.steel,[x,y,z],[x,y+0.42,z],0.018,8);
  }
  // Match the slightly offset original H, using paint directly on the deck.
  for (const x of [-0.40,0.10]) rb(M.ivory,x,0.927,0,0.095,0.012,1.0,0.004);
  rb(M.ivory,-0.15,0.927,0,0.56,0.012,0.095,0.004);
  tag(TAG.deck,-0.2,0.928,-0.86,0.78,0.26,'up');
  tag(TAG.careful,1.50,0.089,1.20,0.70,0.24,'up');
  for (const a of [0.7,2.6,3.9,5.3]) {
    const x=Math.cos(a)*1.21,z=Math.sin(a)*1.21;
    ring(M.steel,x,0.94,z,0.055,0.009,'y',10);
  }
  ring(M.clay,-0.574,1.17,1.414,0.125,0.034,'z',20);
  for(let n=0;n<4;n++) ring(M.cream,-0.574,1.17,1.414,0.125,0.035,'z',3,n*Math.PI/2-0.16,n*Math.PI/2+0.16);
  beam(M.butter,[-0.574,1.40,1.386],[-0.574,1.28,1.414],0.025);
}

function mooring(row) {
  foundation(row,TAG.mooring);
  rb(M.concrete,0,0.33,0,1.60,0.50,1.0,0.04,{res:0.75});
  rb(M.teal,0,0.60,0,1.42,0.05,0.83,0.023);
  for (const x of [-0.61,0.61]) for (const z of [-0.31,0.31]) bolt(x,0.64,z,'y',0.032);
  cy(M.cream,0,0.99,0,0.14,0.76,'y',16,0.01);
  cy(M.teal,0,0.66,0,0.22,0.09,'y',16);
  cy(M.steel,0,1.12,0,0.147,0.07,'y',16);
  rod(M.cream,[0,1.4,0],[0.80,1.4,0.2],0.14,16);
  cy(M.teal,0.11,1.40,0.025,0.168,0.09,'y',16);
  bolt(0.11,1.46,0.025,'y',0.048);
  beam(M.steel,[0.08,0.89,0.03],[0.75,1.31,0.19],0.075);
  rb(M.teal,1,1.40,0.30,0.60,0.80,0.16,0.045);
  rb(M.rubber,1,1.40,0.402,0.51,0.69,0.058,0.045);
  rb(M.mint,1,1.40,0.438,0.45,0.60,0.031,0.035);
  tag(TAG.rubber,1,1.40,0.455,0.405,0.555);
  for (const x of [0.75,1.25]) for (const y of [1.07,1.73]) bolt(x,y,0.39,'z',0.02);
  rb(M.cream,1,1.40,0.19,0.31,0.46,0.07,0.022);
  tag(TAG.vacuum,1,1.49,0.151,0.26,0.13,'-z');
  gauge(0.18,1.05,0.15,0.075);
  hose(M.rubber,[[0.27,0.72,-0.14],[0.36,0.79,-0.18],[0.35,1.10,-0.21],[0.59,1.30,-0.14],[0.85,1.32,0.13]],0.022,8);
  hose(M.teal,[[0.10,1.23,-0.08],[0.40,1.51,-0.05],[0.67,1.52,0.03],[0.90,1.45,0.13]],0.017,6);
  panel(-0.47,0.44,0.518,0.36,0.29);
  tag(TAG.hazard,0.40,0.627,0.40,0.50,0.10,'up');
  tag(TAG.berth,0,0.34,-0.507,0.81,0.25,'-z');
  small(M.butter,1,1.772,0.30,0.21,0.028,0.12);
  for(const y of [1.25,1.29,1.33]) small(M.teal,1,y,0.151,0.20,0.013,0.005);
  for(const x of [0.85,1.15]) {
    cy(M.steel,x,1.15,0.145,0.026,0.027,'z',8);
    small(M.ivory,x,1.65,0.456,0.07,0.012,0.003);
  }
}

const MAKERS = {
  'fac-mf-529-v1': slide,
  'fac-mf-169-v1': intake,
  'fac-mf-170-v1': drainage,
  'fac-mf-540-v1': pto,
  'fac-mf-536-v1': helideck,
  'fac-mf-521-v1': mooring,
};

export default async function make(row) {
  if (!MAKERS[row.short]) throw Error(`Unexpected marine asset: ${row.short}`);
  MAKERS[row.short](row);
  const points=allParts().reduce((n,p)=>n+p.positions.length/3,0);
  if(points>10000) throw Error(`${row.short}: ${points} points exceeds 10000`);
  return {...await surfaces(),bake:{far:0.26,strength:0.43}};
}

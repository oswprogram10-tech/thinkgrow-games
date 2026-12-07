import { original } from './_bundle-bld025-source.mjs';

for (const n of [15, 16, 17, 18]) {
  const short = `fac-mf-0${n}-v1`;
  console.log(`\n${short}`);
  const parts = original(short);
  parts.forEach((p, i) => console.log(i, `m${p.source}:${p.first}`, p.positions.length / 3,
    p.color.map((x) => +x.toFixed(4)).join(','),
    p.box.min.map((x) => +x.toFixed(4)).join(','), p.box.max.map((x) => +x.toFixed(4)).join(',')));
}

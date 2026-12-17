import { width } from "./flight-physics.js";

const deck = 285;
function formation() {
  return Array.from({length: 24}, (_, i) => ({
    x: 104 + i % 8 * 56, y: 35 + Math.floor(i / 8) * 46,
  }));
}
export function freshCookies() {
  return { sled: 300, target: 300, score: 0, wave: 1, direction: 1,
    cookies: formation(), shots: [], drops: [], sparks: [], fire: 0, drop: 1, time: 0 };
}

export function advanceCookies(s, dt) {
  s.time += dt;
  s.sled = Math.max(38, Math.min(width - 38,
    s.sled + Math.max(-520 * dt, Math.min(520 * dt, s.target - s.sled))));
  const speed = Math.min(212, 55 + 12 * (s.wave - 1) + 2 * (24 - s.cookies.length));
  const dx = speed * dt * s.direction;
  const turn = s.cookies.some(c => c.x + dx < 28 || c.x + dx > width - 28);
  if (turn) s.direction *= -1;
  for (const c of s.cookies) {
    if (turn) c.y += 14;
    else c.x += dx;
    if (c.y + 17 >= deck - 14) return false;
  }
  s.fire -= dt;
  if (s.fire <= 0) {
    s.shots.push({x: s.sled, y: deck - 18});
    s.fire += .26;
  }
  s.drop -= dt;
  if (s.drop <= 0) {
    // Only the bottom cookie in a column can throw a peppermint.
    const front = s.cookies.filter(c => !s.cookies.some(b => b.x === c.x && b.y > c.y));
    const from = front.reduce((a,b) => Math.abs(a.x-s.sled) < Math.abs(b.x-s.sled) ? a : b);
    s.drops.push({x: from.x, y: from.y + 20});
    s.drop += Math.max(.55, 1.45 - s.wave * .1);
  }
  for (const p of s.drops) {
    p.y += dt * Math.min(260, 125 + s.wave * 10);
    if (Math.abs(p.y - deck) < 16 && Math.abs(p.x - s.sled) < 30) return false;
  }
  s.drops = s.drops.filter(p => p.y < 320);
  s.sparks = s.sparks.filter(p => (p.age += dt) < .24);
  s.shots = s.shots.filter(p => {
    p.y -= dt * 365;
    const i = s.cookies.findIndex(c => Math.abs(c.x - p.x) < 19 && Math.abs(c.y - p.y) < 20);
    if (i < 0) return p.y > 0;
    const [cookie] = s.cookies.splice(i, 1);
    s.sparks.push({...cookie, age: 0});
    s.score++;
    return false;
  });
  if (!s.cookies.length) {
    s.wave++;
    s.cookies = formation();
    s.drops = [];
    s.shots = [];
    s.drop = 1;
  }
  return true;
}

export function cookieArt(die) {
  const ginger = die(
    "M-7 -6A9 9 0 1 1 7 -6L15 -10Q22 -8 17 -2L9 2L15 12Q15 20 7 17L0 9L-7 17Q-15 20 -15 12L-9 2L-17 -2Q-22 -8 -15 -10Z",
    "M-5 -13h3M2 -13h3M-4 -9Q0 -5 4 -9M-2 -2h4M-2 3h4M-13 -8l3 7M13 -8l-3 7M-13 10l7 4M13 10l-7 4");
  const sleigh = die(
    "M-31 -15Q-24 -16 -17 -6H17Q23 -13 31 -9Q27 4 16 5H13V10H23Q30 10 30 5Q36 15 21 15H-29V10H-18V5Q-28 4 -31 -15ZM-12 5V10H7V5Z",
    "M-21 -1H21M-14 -6V4M14 -6V4");
  const mint = die("M-8 0a8 8 0 1 0 16 0a8 8 0 1 0 -16 0",
    "M0 -8Q-6 0 0 0Q6 0 0 8M-8 0Q0 6 0 0Q0 -6 8 0");
  return (ctx,s,hideFrame=false) => {
    function stamp(sprite,x,y) {ctx.drawImage(sprite,0,0,240,144,x-40,y-24,80,48);}
    if (!s) return stamp(ginger,0,0);
    ctx.beginPath();
    ctx.roundRect(4,4,592,312,12);
    ctx.lineWidth = 1.5;
    if (!hideFrame) ctx.stroke();
    for (const c of s.cookies) {
      ctx.save();
      ctx.translate(c.x,c.y);
      ctx.rotate(.13 * Math.sin(s.time * 6 + c.y));
      stamp(ginger,0,0);
      ctx.restore();
    }
    stamp(sleigh,s.sled,deck);
    for (const d of s.drops) stamp(mint,d.x,d.y);
    function dot(x,y,r) {
      ctx.beginPath();
      ctx.arc(x,y,r,0,2*Math.PI);
      ctx.fill();
    }
    for (const p of s.shots) dot(p.x,p.y,5);
    for (const p of s.sparks) for (let i=0;i<6;i++)
      dot(p.x+Math.cos(i*1.047)*p.age*110,p.y+Math.sin(i*1.047)*p.age*110,3-p.age*10);
  };
}

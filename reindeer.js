import { deerX, ground, width } from "./flight-physics";

export function runnerArt(die, ink) {
  const press = (path, detail) => die(path, ink, detail, 105);
  const gift = press(
    "M-23 0V-33H-26V-41H-5C-35 -46 -12 -70 0 -45C14 -70 34 -46 5 -41H26V-33H23V0Z",
    "M-24 -33H24 M-4 -41V0 M4 -41V0 M-18 -42H18 M0 -42Q-13 -58 -14 -49Q-13 -45 0 -42Q13 -58 14 -49Q13 -45 0 -42",
  );
  const tree = press(
    "M-5 0V-10H-30L-15 -31H-24L-10 -51H-17L-3 -73L-7 -78L-2 -79L0 -85L3 -79L8 -78L3 -73L17 -51H10L24 -31H15L30 -10H5V0Z",
    "M-16 -51Q0 -47 16 -51M-21 -31Q0 -25 21 -31 M-9 -61Q1 -52 10 -62 M-16 -42Q-3 -32 14 -45 M-22 -21Q-5 -11 21 -23 M0 -71V-77",
  );
  const cane = press(
    "M-17 -42C-17 -70 18 -71 18 -44V0H6V-44C6 -55 -6 -54 -6 -42Z",
    "M6 -6L18 -13M6 -18L18 -25M6 -30L18 -37M6 -42L17 -49M4 -49L9 -60M-3 -49L-9 -60M-6 -44L-16 -49",
  );
  const gingerbread = press(
    "M-9 -35C-24 -62 24 -62 9 -35L21 -38C31 -40 31 -27 23 -26L12 -23L21 -9C26 1 13 4 9 -2L0 -13L-9 -2C-13 4 -26 1 -21 -9L-12 -23L-23 -26C-31 -27 -31 -40 -21 -38Z",
    "M-6 -46h3M3 -46h3M-6 -42Q0 -36 6 -42M-2 -29h4M-2 -22h4 M-18 -37l2 10M18 -37l-2 10M-17 -13l9 7M17 -13l-9 7",
  );
  const body = press(
    "M-27 -5Q-35 -6 -37 -16Q-30 -15 -26 -11C-19 -17 -5 -9 9 -14Q14 -17 17 -29L10 -35Q16 -36 21 -33Q27 -37 30 -31L37 -29Q39 -23 29 -23L25 -22C23 0 16 9 4 6Q-8 3 -19 7Q-32 7 -27 -5Z",
    "M25 -30h2M34 -27h3M14 -22L24 -18M13 -19L23 -15M-22 -10Q-15 -13 -6 -10M-16 -8h2M-9 -6h2M-4 -9h2",
  );
  const antlers = press(
    "M22 -32Q14 -41 7 -42Q-3 -43 -5 -54Q0 -46 6 -46L4 -56Q8 -48 11 -45L17 -42Q12 -50 15 -57Q15 -45 23 -38Q27 -45 22 -54Q29 -49 27 -44Q32 -48 31 -55Q36 -44 25 -39L24 -33Z",
  );
  const thigh = press("M-6 -4Q0 -8 5 -3L3 15Q0 19 -3 15Z");
  const shin = press("M-2 -2H2L1 13L5 17H-2Z");
  const items = { gift, tree, cane, gingerbread };
  const glint = press("M0 -7Q1 -1 6 0Q1 1 0 7Q-1 1 -6 0Q-1 -1 0 -7Z");
  return (c, run) => {
    const stamp = (image, x = 0, y = 0) =>
      c.drawImage(image, x - 40, y - 105, 80, 240);
    c.fillStyle = ink ? "#8c2229" : "#51433988";
    c.fillRect(0, ground, width, 1.6);
    if (!ink) {
      c.fillStyle = "#fffe";
      c.fillRect(0, ground + 1.6, width, 1.6);
    }
    for (let i = 0; i < 9; i++) {
      const x = ((((i * 137 - run.distance * 0.18) % 650) + 650) % 650) - 25;
      c.globalAlpha = 0.52;
      stamp(glint, x, 35 + ((i * 57) % 106));
    }
    c.globalAlpha = 1;
    for (const item of run.items) stamp(items[item.kind], item.x, ground);
    c.save();
    const phase = run.distance / 17;
    const air = Math.min(1, run.lift / 42);
    c.translate(
      deerX,
      ground - 38 - run.lift - (1 - air) * Math.abs(Math.sin(phase)) * 2,
    );
    c.scale(1.16, 1.16);
    c.rotate(-run.speed * 0.00032);
    function leg(front, far) {
      c.save();
      c.translate(front ? 15 : -21, 0);
      const swing = Math.sin(phase + (front ? 0 : Math.PI) + (far ? 1.35 : 0));
      const stride = run.distance ? swing * 0.62 : far ? 0.22 : -0.15;
      const tuck = front ? -0.92 : 1.1;
      c.rotate(stride * (1 - air) + air * (tuck + (far ? 0.2 : 0)));
      stamp(thigh);
      c.translate(0, 15);
      c.rotate(
        (front ? 1 : -1) * (air * 1.25 + (1 - air) * Math.max(0, swing) * 0.53),
      );
      stamp(shin);
      c.restore();
    }
    leg(true, true);
    leg(false, true);
    stamp(antlers);
    stamp(body);
    leg(true, false);
    leg(false, false);
    c.restore();
  };
}

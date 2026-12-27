import React from "react";
import { interpolate, Easing } from "remotion";
import { C, Chip, FONT, KineticText, PopIn, Sfx, useAt, useScene, useT } from "./ui";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const INK = "#11151d";
const WAVE = "#28d6ba";
const ECHO = "#ffc400";
const CAR = "#e8553a";

/** Parksensor (Ultraschall-Einparkhilfe).
 *  mode "echo":   Draufsicht. Sensor im Stoßfänger schickt Ultraschall los (send_at) → Welle trifft den Pfosten (hit_at)
 *                 → Echo kommt zurück, Stoppuhr stoppt (echo_at) → Rechnung Zeit × Schall ÷ 2 = Abstand (calc_at)
 *  mode "piepen": Auto setzt auf eine Wand zu. Piepen beginnt bei 160 cm (start_at) → schneller (mid_at)
 *                 → sehr schnell (near_at) → Dauerton unter 20 cm, Auto hält (stop_at)
 *  mode "toter":  Seitenansicht mit Schallkegel. Niedriger Stein (low_at) → hängende Schranke (high_at)
 *                 → Schnee auf dem Sensor (dirt_at) → selbst hinschauen (look_at)
 *  optional: steps (Texte der Schritt-Chips) */
export const ParksensorScene: React.FC<{ s: any }> = ({ s }) => {
  const { v } = useScene();
  const at = useAt();
  const t = useT();
  const mode: "echo" | "piepen" | "toter" = s.mode || "echo";
  const conf = {
    echo: { c: [s.send_at, s.hit_at, s.echo_at, s.calc_at], f: [0.1, 0.3, 0.5, 0.75], st: ["Sensor sendet Ultraschall", "Welle trifft den Pfosten", "Echo zurück: Uhr stoppt", "Zeit wird zu Abstand"], sfx: ["pop", "tick", "ding", "data"], good: [2, 3], bad: [] },
    piepen: { c: [s.start_at, s.mid_at, s.near_at, s.stop_at], f: [0.1, 0.35, 0.6, 0.8], st: ["Ab 160 cm: es piept", "Näher: schneller", "Ganz nah: sehr schnell", "Unter 20 cm: Dauerton"], sfx: [null, null, null, null], good: [], bad: [3] },
    toter: { c: [s.low_at, s.high_at, s.dirt_at, s.look_at], f: [0.15, 0.4, 0.62, 0.85], st: ["Zu niedrig: nicht gesehen", "Hängt zu hoch: nicht gesehen", "Schnee auf dem Sensor", "Selbst hinschauen!"], sfx: ["pop", "pop", "pop", "ding"], good: [3], bad: [0, 1, 2] },
  }[mode] as { c: any[]; f: number[]; st: string[]; sfx: (string | null)[]; good: number[]; bad: number[] };
  const times = conf.c.map((c: any, i: number) => at(c, conf.f[i]));
  const steps: string[] = s.steps || conf.st;
  let cur = -1;
  times.forEach((x, i) => { if (t >= x) cur = i; });
  const n = times.length;
  const good = conf.good.includes(cur), bad = conf.bad.includes(cur);
  const SW = 1440, SH = 700;
  const scale = v ? 0.68 : 0.88;

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
      {s.title && <KineticText text={s.title} at={0} size={v ? 64 : 62} />}
      <div style={{ height: 80 }}>
        {cur >= 0 && <PopIn key={cur} at={times[cur]} sfx={null}><Chip bg={good ? C.green : bad ? C.red : C.yellow} fg={good || bad ? C.white : C.ink} size={40}><span style={{ opacity: 0.6 }}>{cur + 1}/{n} · </span>{steps[cur]}</Chip></PopIn>}
      </div>
      {/* Im Querformat leicht nach links, damit Lupo rechts unten nichts verdeckt */}
      <div style={{ width: SW * scale, height: SH * scale, position: "relative", left: v ? 0 : -110 }}>
        <svg width={SW} height={SH} viewBox={`0 0 ${SW} ${SH}`} style={{ transform: `scale(${scale})`, transformOrigin: "top left", overflow: "hidden" }}>
          {mode === "echo" ? <Echo t={t} T={times} /> : mode === "piepen" ? <Piepen t={t} T={times} /> : <Toter t={t} T={times} />}
        </svg>
      </div>
      {times.map((x, i) => t >= x && conf.sfx[i] && <Sfx key={i} at={x} name={conf.sfx[i] as string} vol={0.4} />)}
      {mode === "piepen" && <Beeps T={times} />}
    </div>
  );
};

type TP = { t: number; T: number[] };

const Txt: React.FC<{ x: number; y: number; size?: number; fill?: string; anchor?: "start" | "middle" | "end"; opacity?: number; children: React.ReactNode }> = ({ x, y, size = 30, fill = C.white, anchor = "middle", opacity = 1, children }) => (
  <text x={x} y={y} textAnchor={anchor} fontFamily={FONT} fontWeight={900} fontSize={size} fill={fill} opacity={opacity}>{children}</text>
);

const on = (t: number, x: number, len = 0.5) => interpolate(t, [x, x + len], [0, 1], clamp);

const Frame: React.FC<{ id: string; children: React.ReactNode }> = ({ id, children }) => (
  <g>
    <rect x={20} y={20} width={1400} height={660} rx={34} fill="#14213a" stroke="#9fb2cc" strokeWidth={6} />
    <clipPath id={id}><rect x={20} y={20} width={1400} height={660} rx={34} /></clipPath>
    <g clipPath={`url(#${id})`}>{children}</g>
  </g>
);

/** Auto von oben, Heck (mit Sensoren) zeigt nach rechts, Heck-Kante bei x=0 */
const CarTop: React.FC<{ lit?: number[] }> = ({ lit = [] }) => (
  <g>
    <rect x={-430} y={-120} width={430} height={240} rx={60} fill={CAR} stroke={INK} strokeWidth={6} />
    <rect x={-330} y={-96} width={190} height={192} rx={30} fill="#1d3354" stroke={INK} strokeWidth={5} />
    <rect x={-120} y={-92} width={70} height={184} rx={20} fill="#2a4a72" stroke={INK} strokeWidth={5} />
    <rect x={-24} y={-116} width={30} height={232} rx={14} fill="#2b3346" stroke={INK} strokeWidth={4} />
    {[-78, -26, 26, 78].map((y, i) => <circle key={i} cx={-9} cy={y} r={9} fill={lit.includes(i) ? WAVE : "#8a93a6"} stroke={INK} strokeWidth={3} />)}
  </g>
);

// ---------------------------------------------------------------- Echo-Prinzip
const Echo: React.FC<TP> = ({ t, T }) => {
  const [tA, tB, tC, tD] = T;
  const SX = 420, SY = 376, PX = 1060; // Sensor und Pfosten
  const out = interpolate(t, [tA, tB], [0, 1], clamp);
  const back = interpolate(t, [tB, tC], [0, 1], clamp);
  const ms = interpolate(t, [tA, tC], [0, 5.9], clamp);
  const running = t >= tA && t < tC;
  const wave = (cx: number, r: number, dir: 1 | -1, col: string, o: number, k: number) => {
    if (r <= 4) return null;
    const a = 0.6;
    const x1 = cx + dir * r * Math.cos(a), y1 = SY - r * Math.sin(a), y2 = SY + r * Math.sin(a);
    return <path key={k} d={`M${x1} ${y1} A${r} ${r} 0 0 ${dir === 1 ? 1 : 0} ${x1} ${y2}`} fill="none" stroke={col} strokeWidth={8} strokeLinecap="round" opacity={o} />;
  };
  const D = PX - 30 - SX;
  return (
    <Frame id="psecho">
      {/* Boden-Raster */}
      {Array.from({ length: 18 }).map((_, i) => <path key={i} d={`M${40 + i * 80} 40 V660`} stroke="#1f2f4d" strokeWidth={2} />)}
      <g transform={`translate(${SX + 9} ${SY})`}><CarTop lit={t >= tA && t < tC ? [1] : t >= tC ? [1] : []} /></g>
      {/* Pfosten */}
      <circle cx={PX} cy={SY} r={34} fill="#c9ced7" stroke={INK} strokeWidth={6} />
      <circle cx={PX} cy={SY} r={14} fill="#8a93a6" />
      <Txt x={PX} y={SY + 90} size={30} fill={C.soft}>Pfosten</Txt>
      {/* Ultraschall hin */}
      {t >= tA && t < tB + 0.3 && [0, 1, 2].map((k) => wave(SX, Math.max(0, out * D - k * 36), 1, WAVE, (1 - k * 0.3) * (1 - on(t, tB, 0.3)), k))}
      {/* Echo zurück */}
      {t >= tB && t < tC + 0.3 && [0, 1, 2].map((k) => wave(PX - 30, Math.max(0, back * D - k * 36), -1, ECHO, (1 - k * 0.3) * (1 - on(t, tC, 0.3)), k + 3))}
      {t >= tB && t < tB + 0.5 && <circle cx={PX} cy={SY} r={40 + 60 * on(t, tB, 0.5)} fill="none" stroke={ECHO} strokeWidth={6} opacity={1 - on(t, tB, 0.5)} />}
      <Txt x={SX + 220} y={SY - 150} size={32} fill={WAVE} opacity={on(t, tA, 0.4) * (1 - on(t, tB, 0.3))}>Ultraschall, unhörbar</Txt>
      <Txt x={SX + 380} y={SY - 150} size={32} fill={ECHO} opacity={on(t, tB, 0.4) * (1 - on(t, tC + 0.6, 0.3))}>Echo</Txt>
      {/* Stoppuhr */}
      <g transform="translate(1250 150)">
        <circle r={92} fill="#0e1830" stroke={running ? WAVE : t >= tC ? C.green : "#9fb2cc"} strokeWidth={8} />
        <rect x={-16} y={-118} width={32} height={22} rx={6} fill="#9fb2cc" />
        <path d={`M0 0 L${Math.sin(ms * 1.06) * 66} ${-Math.cos(ms * 1.06) * 66}`} stroke={C.white} strokeWidth={6} strokeLinecap="round" />
        <Txt x={0} y={150} size={44} fill={t >= tC ? C.green : C.white}>{ms.toFixed(1).replace(".", ",")} ms</Txt>
      </g>
      {/* Rechnung */}
      <g opacity={on(t, tD, 0.5)}>
        <path d={`M${SX + 20} 560 H${PX - 40}`} stroke={C.white} strokeWidth={5} />
        <path d={`M${SX + 20} 540 v40 M${PX - 40} 540 v40`} stroke={C.white} strokeWidth={5} />
        <rect x={SX + 230} y={520} width={200} height={70} rx={16} fill={C.green} />
        <Txt x={SX + 330} y={570} size={40} fill={C.ink}>1,0 m</Txt>
        <rect x={150} y={600} width={1140} height={66} rx={18} fill="#0e1830" stroke={C.green} strokeWidth={4} />
        <Txt x={720} y={646} size={34} fill={C.white}>5,9 ms × 340 m/s ÷ 2 (hin und zurück) ≈ 1 m</Txt>
      </g>
    </Frame>
  );
};

// ---------------------------------------------------------------- Piepen beim Rückwärtsfahren
const distAt = (t: number, T: number[]) => {
  const [tA, tB, tC, tD] = T;
  return interpolate(t, [tA - 1.2, tA, tB, tC, tD], [210, 160, 80, 40, 20], clamp);
};
const gap = (d: number) => 0.13 + ((d - 20) / 140) * 0.75;

/** Piepzeiten: je näher, desto kürzer die Abstände; ab stop_at Dauerton */
const beepTimes = (T: number[]) => {
  const out: number[] = [];
  let x = T[0];
  while (x < T[3] - 0.1 && out.length < 120) { out.push(x); x += gap(distAt(x, T)); }
  return out;
};

const Beeps: React.FC<{ T: number[] }> = ({ T }) => {
  const list = React.useMemo(() => beepTimes(T), [T[0], T[1], T[2], T[3]]);
  return (
    <>
      {list.map((x, i) => <Sfx key={i} at={x} name="beep" vol={0.28} />)}
      <Sfx at={T[3]} name="tone" vol={0.25} />
    </>
  );
};

const Piepen: React.FC<TP> = ({ t, T }) => {
  const [tA, , , tD] = T;
  const d = distAt(t, T);
  const WALL = 1120, PX = 3.4; // Pixel pro Zentimeter
  const bx = WALL - d * PX;
  const list = React.useMemo(() => beepTimes(T), [T[0], T[1], T[2], T[3]]);
  const last = list.filter((x) => x <= t).pop();
  const flash = t >= tD ? 1 : last !== undefined ? 1 - on(t, last, 0.1) : 0;
  const col = d > 100 ? C.green : d > 40 ? C.yellow : C.red;
  const segs = 8;
  const lit = t < tA ? 0 : Math.ceil(interpolate(d, [20, 160], [segs, 1], clamp));
  return (
    <Frame id="pspiep">
      {/* Parkplatz */}
      <rect x={20} y={20} width={1400} height={660} fill="#232c3d" />
      {[120, 600].map((y) => <path key={y} d={`M40 ${y} H${WALL}`} stroke="#f7f4ed" strokeWidth={6} strokeDasharray="40 30" opacity={0.5} />)}
      {/* Wand */}
      <rect x={WALL} y={20} width={300} height={660} fill="#5a6378" />
      {Array.from({ length: 12 }).map((_, i) => <path key={i} d={`M${WALL} ${40 + i * 56} h300 M${WALL + (i % 2 ? 60 : 0)} ${40 + i * 56} v56 M${WALL + 150 + (i % 2 ? 60 : 0)} ${40 + i * 56} v56`} stroke="#3e4658" strokeWidth={4} />)}
      <g transform={`translate(${bx} 360)`}><CarTop lit={flash > 0.3 ? [0, 1, 2, 3] : []} /></g>
      {/* Schallkeulen */}
      {t >= tA && [0, 1].map((k) => {
        const p = ((t - tA) * 1.6 + k * 0.5) % 1;
        const r = 20 + p * Math.max(30, WALL - bx - 10);
        return <path key={k} d={`M${bx + r * 0.8} ${360 - r * 0.6} A${r} ${r} 0 0 1 ${bx + r * 0.8} ${360 + r * 0.6}`} fill="none" stroke={WAVE} strokeWidth={6} opacity={0.6 * (1 - p)} />;
      })}
      {/* Abstandsanzeige */}
      <g transform="translate(60 50)">
        <rect width={360} height={150} rx={24} fill="#0e1830" stroke="#9fb2cc" strokeWidth={4} />
        <Txt x={180} y={58} size={30} fill={C.soft}>Abstand</Txt>
        <Txt x={180} y={124} size={64} fill={t < tA ? C.muted : col}>{Math.round(d)} cm</Txt>
      </g>
      <g transform="translate(60 500)">
        <rect width={460} height={150} rx={24} fill="#0e1830" stroke="#9fb2cc" strokeWidth={4} />
        {Array.from({ length: segs }).map((_, i) => {
          const c = i < 3 ? C.green : i < 6 ? C.yellow : C.red;
          return <rect key={i} x={24 + i * 52} y={24} width={40} height={60} rx={8} fill={i < lit ? c : "#1c2a44"} />;
        })}
        {/* Lautsprecher */}
        <path d="M34 106 h18 l20 -14 v40 l-20 -14 h-18 z" fill={C.white} />
        {[0, 1, 2].map((k) => <path key={k} d={`M${86 + k * 14} ${98 - k * 6} q10 14 0 28`} transform={`translate(0 ${k * 0})`} fill="none" stroke={col} strokeWidth={5} strokeLinecap="round" opacity={flash} />)}
        <Txt x={300} y={126} size={34} fill={t >= tD ? C.red : t >= tA ? C.white : C.muted}>{t >= tD ? "DAUERTON" : t >= tA ? "PIEP" : "STILL"}</Txt>
      </g>
      {t >= tD && <Txt x={WALL - 160} y={250} size={40} fill={C.red} opacity={on(t, tD, 0.3)}>STOPP!</Txt>}
    </Frame>
  );
};

// ---------------------------------------------------------------- Tote Winkel (Seitenansicht)
const Toter: React.FC<TP> = ({ t, T }) => {
  const [tA, tB, tC, tD] = T;
  const SX = 440, SY = 470, G = 600;
  const snow = on(t, tC, 0.6);
  const coneO = (0.32 + 0.08 * Math.sin(t * 5)) * (1 - 0.85 * snow);
  const flick = snow > 0.5 ? (Math.sin(t * 23) > 0.3 ? 0.4 : 1) : 1;
  const X = (x: number, y: number, ok: boolean, o: number) => (
    <g transform={`translate(${x} ${y})`} opacity={o}>
      <circle r={34} fill={ok ? C.green : C.red} stroke={INK} strokeWidth={4} />
      {ok ? <path d="M-15 0 L-4 12 L16 -12" stroke="#fff" strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        : <path d="M-12 -12 L12 12 M12 -12 L-12 12" stroke="#fff" strokeWidth={8} strokeLinecap="round" />}
    </g>
  );
  return (
    <Frame id="pstoter">
      <rect x={20} y={20} width={1400} height={G - 20} fill="#1d3354" />
      <rect x={20} y={G} width={1400} height={100} fill="#3a4254" />
      <path d={`M20 ${G} H1420`} stroke="#9fb2cc" strokeWidth={4} />
      {/* Auto seitlich, Heck rechts */}
      <path d={`M-40 ${G - 40} V430 Q-40 400 0 395 L120 390 L230 280 Q250 262 280 262 H360 Q390 262 405 290 L440 380 Q455 392 455 420 V${G - 40} Z`} fill={CAR} stroke={INK} strokeWidth={6} />
      <path d="M150 385 L245 292 Q255 282 270 282 H352 Q372 282 382 300 L410 385 Z" fill="#2a4a72" stroke={INK} strokeWidth={5} />
      {[90, 350].map((x) => <g key={x}><circle cx={x} cy={G - 40} r={52} fill="#11151d" /><circle cx={x} cy={G - 40} r={22} fill="#8a93a6" /></g>)}
      <rect x={430} y={SY - 30} width={30} height={60} rx={10} fill="#2b3346" stroke={INK} strokeWidth={4} />
      <circle cx={SX + 12} cy={SY} r={10} fill={snow > 0.5 ? C.muted : WAVE} />
      {/* Schallkegel */}
      <path d={`M${SX + 20} ${SY} L1420 ${SY - 260} L1420 ${SY + 160} Z`} fill={WAVE} opacity={coneO * flick} />
      <Txt x={1100} y={SY - 10} size={30} fill={WAVE} opacity={1 - on(t, tA - 0.2, 0.3)}>Schallkegel des Sensors</Txt>
      {/* 1: niedriger Stein dicht am Auto */}
      <g opacity={on(t, tA, 0.4)}>
        <rect x={560} y={G - 46} width={90} height={46} rx={10} fill="#c9ced7" stroke={INK} strokeWidth={5} />
        {X(605, G - 100, false, on(t, tA + 0.3, 0.3))}
      </g>
      {/* 2: Schranke hängt über dem Kegel */}
      <g opacity={on(t, tB, 0.4)}>
        <rect x={1300} y={150} width={30} height={G - 150} fill="#c9ced7" stroke={INK} strokeWidth={4} />
        <rect x={820} y={150} width={500} height={34} rx={10} fill="#f7f4ed" stroke={INK} strokeWidth={4} />
        {[0, 1, 2, 3].map((i) => <rect key={i} x={850 + i * 120} y={150} width={50} height={34} fill={C.red} />)}
        {X(870, 100, false, on(t, tB + 0.3, 0.3))}
      </g>
      {/* 3: Schnee auf dem Sensor */}
      <g opacity={snow}>
        <path d={`M424 ${SY - 44} Q470 ${SY - 64} 490 ${SY - 20} Q500 ${SY + 20} 470 ${SY + 44} Q430 ${SY + 56} 424 ${SY + 30} Z`} fill="#f2f6fb" stroke="#b9c6d8" strokeWidth={4} />
        {X(520, SY - 110, false, on(t, tC + 0.3, 0.3))}
      </g>
      {/* 4: selbst hinschauen */}
      <g opacity={on(t, tD, 0.5)}>
        <rect x={500} y={40} width={440} height={90} rx={22} fill={C.green} />
        <Txt x={720} y={100} size={42} fill={C.white}>Spiegel + Schulterblick</Txt>
      </g>
    </Frame>
  );
};

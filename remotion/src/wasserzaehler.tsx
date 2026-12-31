import React from "react";
import { interpolate } from "remotion";
import { C, Chip, FONT, KineticText, PopIn, Sfx, useAt, useScene, useT } from "./ui";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const INK = "#11151d";
const WATER = "#2f7fd8";
const WATER2 = "#5aa6f0";
const BRASS = "#d0a64a";
const NORD = "#e8553a";
const SUED = "#4c8cf0";

/** Wasserzähler.
 *  mode "fluegel": Schnitt. Wasser strömt durchs Rohr in die Kammer (water_at) → Flügelrad dreht sich (spin_at)
 *                  → Magnet am Rad nimmt durch die dichte Wand den Magneten im trockenen Zählwerk mit (magnet_at)
 *                  → Ziffernrollen zählen (count_at)
 *  mode "leck":    Alle Hähne zu (close_at), Sternrad steht kurz still → dreht sich trotzdem (star_at)
 *                  → Spülkasten tropft (drip_at) → Installateur (fix_at)
 *  mode "schall":  Ultraschall-Laufzeit. Sensoren senden (send_at) → mit der Strömung schneller (with_at)
 *                  → gegen die Strömung langsamer (against_at) → Unterschied = Tempo = Menge (diff_at)
 *  optional: steps (Texte der Schritt-Chips) */
export const WasserzaehlerScene: React.FC<{ s: any }> = ({ s }) => {
  const { v } = useScene();
  const at = useAt();
  const t = useT();
  const mode: "fluegel" | "leck" | "schall" = s.mode || "fluegel";
  const conf = {
    fluegel: { c: [s.water_at, s.spin_at, s.magnet_at, s.count_at], f: [0.08, 0.3, 0.55, 0.8], st: ["Wasser strömt in die Kammer", "Das Flügelrad dreht sich", "Ein Magnet nimmt die Drehung mit", "Rollen zählen die Liter"], sfx: ["whoosh", "tick", "data", "ding"], good: [3], bad: [] },
    leck: { c: [s.close_at, s.star_at, s.drip_at, s.fix_at], f: [0.1, 0.4, 0.65, 0.85], st: ["Alle Hähne zu", "Rädchen dreht sich trotzdem", "Oft: der Spülkasten", "Sonst: Installateur fragen"], sfx: ["tick", "whoosh", "pop", "ding"], good: [3], bad: [1] },
    schall: { c: [s.send_at, s.with_at, s.against_at, s.diff_at], f: [0.12, 0.35, 0.55, 0.78], st: ["Sensoren senden Schall", "Mit der Strömung: schneller", "Gegen die Strömung: langsamer", "Unterschied ergibt die Menge"], sfx: ["data", "pop", "pop", "ding"], good: [3], bad: [] },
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
          {mode === "fluegel" ? <Fluegel t={t} T={times} /> : mode === "leck" ? <Leck t={t} T={times} /> : <Schall t={t} T={times} />}
        </svg>
      </div>
      {times.map((x, i) => t >= x && conf.sfx[i] && <Sfx key={i} at={x} name={conf.sfx[i] as string} vol={0.4} />)}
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

/** Drehwinkel (rad) mit sanftem Anlauf: w = Endgeschwindigkeit (rad/s) */
const angle = (t: number, start: number, w: number, ramp = 0.8) => {
  const x = Math.max(0, t - start);
  return w * (x - ramp * (1 - Math.exp(-x / ramp)));
};

/** Wasserteilchen, die in einem Rohrabschnitt von x1 nach x2 wandern */
const Flow: React.FC<{ x1: number; x2: number; y: number; h: number; t: number; o: number; speed?: number; dir?: 1 | -1 }> = ({ x1, x2, y, h, t, o, speed = 160, dir = 1 }) => {
  const L = x2 - x1;
  const gap = 70;
  const k = Math.ceil(L / gap) + 1;
  return (
    <g opacity={o}>
      {Array.from({ length: k * 2 }).map((_, i) => {
        const row = i % 2;
        const base = Math.floor(i / 2) * gap + (row ? gap / 2 : 0);
        let px = (base + dir * t * speed) % L;
        if (px < 0) px += L;
        const yy = y - h / 4 + row * (h / 2);
        return <path key={i} d={`M${x1 + px} ${yy} l${dir * 26} 0`} stroke={WATER2} strokeWidth={6} strokeLinecap="round" opacity={0.85} />;
      })}
    </g>
  );
};

/** Flügelrad von oben: n Schaufeln */
const Impeller: React.FC<{ cx: number; cy: number; r: number; ang: number; hl?: number }> = ({ cx, cy, r, ang, hl = 0 }) => (
  <g transform={`translate(${cx} ${cy}) rotate(${(ang * 180) / Math.PI})`}>
    {Array.from({ length: 8 }).map((_, i) => (
      <path key={i} d={`M0 0 Q ${r * 0.55} ${-r * 0.22} ${r} ${-r * 0.08} L ${r} ${r * 0.1} Q ${r * 0.5} ${r * 0.05} 0 0 Z`}
        transform={`rotate(${i * 45})`} fill="#e9edf3" stroke={hl > 0.5 ? C.yellow : INK} strokeWidth={hl > 0.5 ? 5 : 3} />
    ))}
    <circle r={r * 0.2} fill="#9fb2cc" stroke={INK} strokeWidth={4} />
  </g>
);

/** Stabmagnet (dreht mit ang) */
const Magnet: React.FC<{ cx: number; cy: number; len: number; ang: number; o?: number }> = ({ cx, cy, len, ang, o = 1 }) => (
  <g transform={`translate(${cx} ${cy}) rotate(${(ang * 180) / Math.PI})`} opacity={o}>
    <rect x={-len / 2} y={-16} width={len / 2} height={32} rx={8} fill={NORD} stroke={INK} strokeWidth={3} />
    <rect x={0} y={-16} width={len / 2} height={32} rx={8} fill={SUED} stroke={INK} strokeWidth={3} />
    <Txt x={-len / 4} y={10} size={24}>N</Txt>
    <Txt x={len / 4} y={10} size={24}>S</Txt>
  </g>
);

/** Sternrädchen (Leckanzeiger) */
const Star: React.FC<{ cx: number; cy: number; r: number; ang: number; color?: string }> = ({ cx, cy, r, ang, color = C.red }) => {
  const pts: string[] = [];
  for (let i = 0; i < 12; i++) {
    const a = ang + (i / 12) * Math.PI * 2;
    const rr = i % 2 ? r * 0.42 : r;
    pts.push(`${cx + Math.cos(a) * rr} ${cy + Math.sin(a) * rr}`);
  }
  return (
    <g>
      <circle cx={cx} cy={cy} r={r + 10} fill="#f7f4ed" stroke={INK} strokeWidth={4} />
      <polygon points={pts.join(" ")} fill={color} stroke={INK} strokeWidth={3} />
      <circle cx={cx} cy={cy} r={r * 0.18} fill={INK} />
    </g>
  );
};

/** Rollenzählwerk: 5 schwarze Stellen (m³) + 2 rote (100 l, 10 l). units = Zehn-Liter-Schritte */
const Rollers: React.FC<{ x: number; y: number; units: number; id: string; dw?: number; dh?: number }> = ({ x, y, units, id, dw = 64, dh = 92 }) => {
  const digits = 7;
  const gapC = 26; // Platz für das Komma
  const frac = units - Math.floor(units);
  return (
    <g>
      {Array.from({ length: digits }).map((_, i) => {
        const p = digits - 1 - i; // Stellenwert in Zehn-Liter-Schritten
        const val = Math.floor(units / Math.pow(10, p));
        const d = val % 10;
        // nur die letzte Rolle läuft sichtbar weiter; höhere Rollen drehen, wenn alle darunter auf 9 stehen
        const lowerAll9 = p === 0 ? true : Math.floor(units % Math.pow(10, p)) === Math.pow(10, p) - 1;
        const off = lowerAll9 ? frac * dh : 0;
        const red = i >= 5;
        const xx = x + i * (dw + 8) + (red ? gapC : 0);
        return (
          <g key={i}>
            <clipPath id={`${id}c${i}`}><rect x={xx} y={y} width={dw} height={dh} rx={10} /></clipPath>
            <rect x={xx} y={y} width={dw} height={dh} rx={10} fill={red ? "#b3261e" : "#1b1f2a"} stroke={INK} strokeWidth={3} />
            <g clipPath={`url(#${id}c${i})`}>
              <Txt x={xx + dw / 2} y={y + dh * 0.72 - off} size={dh * 0.66} fill={C.white}>{d}</Txt>
              <Txt x={xx + dw / 2} y={y + dh * 1.72 - off} size={dh * 0.66} fill={C.white}>{(d + 1) % 10}</Txt>
            </g>
          </g>
        );
      })}
      <circle cx={x + 5 * (dw + 8) + gapC / 2 - 4} cy={y + dh - 8} r={7} fill={C.white} />
    </g>
  );
};

// ---------------------------------------------------------------- Flügelrad + Magnetkupplung
const Fluegel: React.FC<TP> = ({ t, T }) => {
  const [tA, tB, tC, tD] = T;
  const CX = 470, CY = 470, R = 150;
  const flowO = on(t, tA, 0.5);
  const ang = angle(t, tB, 3.2);
  const magO = on(t, tC, 0.4);
  const hlWall = on(t, tC, 0.3);
  const units = 123456 + Math.max(0, t - tD) * 2.2;
  const counting = t >= tD;
  return (
    <Frame id="wzfl">
      {/* Rohr */}
      <rect x={20} y={CY - 55} width={1400 - 560} height={110} fill={on(t, tA, 0.4) > 0.5 ? WATER : "#24324f"} opacity={0.9} />
      <rect x={20} y={CY - 63} width={840} height={10} fill="#9fb2cc" />
      <rect x={20} y={CY + 53} width={840} height={10} fill="#9fb2cc" />
      <Flow x1={20} x2={CX - R - 10} y={CY} h={110} t={t} o={flowO} />
      <Flow x1={CX + R + 10} x2={860} y={CY} h={110} t={t} o={flowO * on(t, tB, 0.4)} />
      <Txt x={150} y={CY + 120} size={28} fill={C.soft} opacity={flowO}>Wasser rein</Txt>
      <Txt x={760} y={CY + 120} size={28} fill={C.soft} opacity={flowO * on(t, tB, 0.4)}>Wasser raus</Txt>
      {/* Messkammer (nass) */}
      <circle cx={CX} cy={CY} r={R + 14} fill="#9fb2cc" stroke={INK} strokeWidth={5} />
      <circle cx={CX} cy={CY} r={R} fill={flowO > 0.5 ? WATER : "#24324f"} />
      {/* Strahlen in die Kammer (Mehrstrahl) */}
      {Array.from({ length: 6 }).map((_, i) => {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        return <path key={i} d={`M${CX + Math.cos(a) * R} ${CY + Math.sin(a) * R} L${CX + Math.cos(a + 0.5) * R * 0.75} ${CY + Math.sin(a + 0.5) * R * 0.75}`} stroke={WATER2} strokeWidth={6} strokeLinecap="round" opacity={flowO * 0.8} />;
      })}
      <Impeller cx={CX} cy={CY} r={R - 22} ang={ang} hl={on(t, tB, 0.3) * (1 - on(t, tC, 0.3))} />
      {/* Magnet auf dem Rad */}
      <Magnet cx={CX} cy={CY} len={150} ang={ang} o={0.35 + 0.65 * magO} />
      {/* dichte Wand */}
      <rect x={CX - 230} y={262} width={460} height={20} rx={6} fill={hlWall > 0.5 ? C.yellow : "#6c7890"} stroke={INK} strokeWidth={3} />
      <Txt x={CX + 250} y={280} size={26} fill={hlWall > 0.5 ? C.yellow : C.muted} anchor="start">dichte Wand</Txt>
      {/* trockenes Zählwerk */}
      <rect x={CX - 230} y={56} width={460} height={196} rx={24} fill="#e9e4d6" stroke={INK} strokeWidth={5} />
      <Txt x={CX - 210} y={96} size={26} fill={INK} anchor="start">trocken</Txt>
      <Magnet cx={CX} cy={170} len={150} ang={ang} o={magO} />
      {/* Feldlinien */}
      <g opacity={magO * (0.5 + 0.5 * Math.sin(t * 6))}>
        {[-60, -20, 20, 60].map((dx) => (
          <path key={dx} d={`M${CX + dx} 200 C ${CX + dx * 1.6} 290 ${CX + dx * 1.6} 360 ${CX + dx} 440`} fill="none" stroke={C.yellow} strokeWidth={4} strokeDasharray="10 10" />
        ))}
      </g>
      {/* Zahnräder zum Zählwerk */}
      <g opacity={magO}>
        {[0, 1].map((i) => {
          const gx = CX + 120 + i * 56, gy = 120 + i * 40, r = 30 - i * 6;
          const ga = (i ? -1 : 1) * ang * (i ? 1.6 : 1);
          return (
            <g key={i} transform={`translate(${gx} ${gy}) rotate(${(ga * 180) / Math.PI})`}>
              {Array.from({ length: 10 }).map((_, k) => <rect key={k} x={-5} y={-r - 8} width={10} height={12} fill={BRASS} transform={`rotate(${k * 36})`} />)}
              <circle r={r} fill={BRASS} stroke={INK} strokeWidth={3} />
              <circle r={6} fill={INK} />
            </g>
          );
        })}
      </g>
      {/* Anzeige rechts */}
      <g transform="translate(900 70)">
        <rect width={500} height={330} rx={26} fill="#0e1830" stroke={counting ? C.green : "#9fb2cc"} strokeWidth={5} />
        <Txt x={250} y={56} size={30} fill={C.soft}>Zählwerk</Txt>
        <Rollers x={22} y={90} units={units} id="wzr" dw={52} dh={84} />
        <Txt x={160} y={230} size={26} fill={C.muted}>Kubikmeter</Txt>
        <Txt x={420} y={230} size={26} fill="#ff8a80">Liter</Txt>
        <Star cx={250} cy={282} r={26} ang={ang * 2.5} />
      </g>
      <g opacity={on(t, tD, 0.4)}>
        <rect x={900} y={430} width={500} height={80} rx={20} fill={C.green} />
        <Txt x={1150} y={484} size={36} fill={C.white}>Liter für Liter gezählt</Txt>
      </g>
    </Frame>
  );
};

// ---------------------------------------------------------------- Leck-Test
const Tap: React.FC<{ x: number; y: number; label: string; open: number; t: number; kind?: "hahn" | "wc"; leak?: number }> = ({ x, y, label, open, t, kind = "hahn", leak = 0 }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-90} y={-70} width={180} height={190} rx={22} fill="#0e1830" stroke={leak > 0.5 ? C.red : "#9fb2cc"} strokeWidth={leak > 0.5 ? 6 : 4} />
    {kind === "hahn" ? (
      <g>
        <path d="M-40 -30 H20 Q40 -30 40 -10 V10" fill="none" stroke="#c9ced7" strokeWidth={16} strokeLinecap="round" />
        <rect x={-20} y={-56} width={30} height={14} rx={6} fill={open > 0.5 ? C.red : C.green} transform={`rotate(${open > 0.5 ? 0 : 90} -5 -49)`} />
        {open > 0.02 && Array.from({ length: 3 }).map((_, i) => {
          const yy = 24 + ((t * 160 + i * 25) % 70);
          return <path key={i} d={`M40 ${yy} v16`} stroke={WATER2} strokeWidth={8} strokeLinecap="round" opacity={open} />;
        })}
      </g>
    ) : (
      <g>
        <rect x={-50} y={-50} width={100} height={46} rx={8} fill={leak > 0.5 ? "#ffd2cc" : "#e9edf3"} stroke={INK} strokeWidth={3} />
        <path d="M-46 6 H46 Q46 60 0 66 Q-46 60 -46 6 Z" fill="#e9edf3" stroke={INK} strokeWidth={3} />
        {leak > 0.02 && Array.from({ length: 2 }).map((_, i) => {
          const yy = 2 + ((t * 70 + i * 22) % 40);
          return <circle key={i} cx={-20 + i * 30} cy={yy} r={6} fill={WATER2} opacity={leak} />;
        })}
      </g>
    )}
    <Txt x={0} y={108} size={26} fill={C.soft}>{label}</Txt>
  </g>
);

const Leck: React.FC<TP> = ({ t, T }) => {
  const [tA, tB, tC, tD] = T;
  const open = 1 - on(t, tA, 0.3);
  // Sternrad: schnell (Hähne offen) → steht (alles zu) → langsam (Leck)
  const fastAng = angle(Math.min(t, tA), -2, 6, 0.2);
  const leakAng = angle(t, tB, 1.6, 0.5);
  const ang = fastAng + leakAng;
  const still = t >= tA + 0.3 && t < tB;
  const leak = t >= tB;
  const MX = 980, MY = 360;
  return (
    <Frame id="wzleck">
      {/* Entnahmestellen */}
      <Tap x={150} y={200} label="Küche" open={open} t={t} />
      <Tap x={370} y={200} label="Bad" open={open} t={t} />
      <Tap x={260} y={440} label="WC" open={0} t={t} kind="wc" leak={on(t, tC, 0.4)} />
      <g opacity={on(t, tA, 0.4)}>
        <rect x={460} y={420} width={170} height={60} rx={16} fill={C.green} />
        <Txt x={545} y={462} size={30} fill={C.white}>alles zu</Txt>
      </g>
      {on(t, tC, 0.4) > 0.02 && (
        <g opacity={on(t, tC, 0.4)}>
          <rect x={395} y={510} width={250} height={60} rx={16} fill={C.red} />
          <Txt x={520} y={552} size={28} fill={C.white}>Spülkasten tropft</Txt>
        </g>
      )}
      {/* Leitung zum Zähler */}
      <path d={`M640 ${MY} H${MX - 230}`} stroke={leak ? WATER : "#3a4660"} strokeWidth={22} />
      {/* Zähler */}
      <circle cx={MX} cy={MY} r={250} fill="#2b3346" stroke={INK} strokeWidth={6} />
      <circle cx={MX} cy={MY} r={225} fill="#f7f4ed" stroke={leak ? C.red : still ? C.green : "#9fb2cc"} strokeWidth={8} />
      <Txt x={MX} y={MY - 150} size={28} fill={INK}>m³</Txt>
      <Rollers x={MX - 180} y={MY - 120} units={23456 + (leak ? (t - tB) * 0.4 : 0)} id="wzl" dw={42} dh={70} />
      <Star cx={MX} cy={MY + 70} r={62} ang={ang} color={leak ? C.red : still ? "#8a93a6" : C.red} />
      {leak && <circle cx={MX} cy={MY + 70} r={95 + 8 * Math.sin(t * 8)} fill="none" stroke={C.red} strokeWidth={5} opacity={0.6} />}
      {still && <Txt x={MX} y={MY + 296} size={30} fill={C.green}>steht still = dicht</Txt>}
      {leak && <Txt x={MX} y={MY + 296} size={30} fill={C.red}>dreht sich trotzdem!</Txt>}
      {/* Installateur */}
      <g opacity={on(t, tD, 0.4)} transform="translate(60 590)">
        <rect width={590} height={70} rx={18} fill="#0e1830" stroke={C.green} strokeWidth={4} />
        <path d="M40 48 l30 -30 m-8 -6 a14 14 0 1 0 20 20" fill="none" stroke={C.yellow} strokeWidth={8} strokeLinecap="round" />
        <Txt x={340} y={47} size={30} fill={C.white}>Nichts gefunden? Installateur!</Txt>
      </g>
    </Frame>
  );
};

// ---------------------------------------------------------------- Ultraschall
const Schall: React.FC<TP> = ({ t, T }) => {
  const [tA, tB, tC, tD] = T;
  const Y1 = 150, Y2 = 450;
  const A = { x: 360, y: Y1 }, B = { x: 1000, y: Y2 };
  const P = 2.2; // Zyklus: hin (schnell) und zurück (langsam)
  const fwd = 0.75, back = 1.0;
  const ph = t >= tA ? (t - tA) % P : -1;
  let pulse: { x: number; y: number; dir: 1 | -1 } | null = null;
  if (ph >= 0 && ph < fwd) {
    const k = ph / fwd;
    pulse = { x: A.x + (B.x - A.x) * k, y: A.y + (B.y - A.y) * k, dir: 1 };
  } else if (ph >= fwd + 0.2 && ph < fwd + 0.2 + back) {
    const k = (ph - fwd - 0.2) / back;
    pulse = { x: B.x + (A.x - B.x) * k, y: B.y + (A.y - B.y) * k, dir: -1 };
  }
  const barW = 470; const BX0 = 300;
  return (
    <Frame id="wzschall">
      {/* Rohr */}
      <rect x={20} y={Y1 + 20} width={1400} height={Y2 - Y1 - 40} fill={WATER} opacity={0.85} />
      <rect x={20} y={Y1 + 8} width={1400} height={12} fill="#9fb2cc" />
      <rect x={20} y={Y2 - 20} width={1400} height={12} fill="#9fb2cc" />
      <Flow x1={20} x2={1420} y={(Y1 + Y2) / 2} h={240} t={t} o={0.9} speed={120} />
      <Txt x={1300} y={Y1 - 20} size={28} fill={C.soft}>Strömung →</Txt>
      {/* Schallweg */}
      <path d={`M${A.x} ${A.y + 20} L${B.x} ${B.y - 20}`} stroke={C.white} strokeWidth={3} strokeDasharray="12 12" opacity={on(t, tA - 0.3, 0.4) * 0.6} />
      {/* Sensoren */}
      {[A, B].map((p, i) => (
        <g key={i}>
          <rect x={p.x - 90} y={i ? p.y - 8 : p.y - 70} width={180} height={78} rx={14} fill="#2b3346" stroke={C.accent} strokeWidth={5} />
          <Txt x={p.x} y={i ? p.y + 42 : p.y - 22} size={28} fill={C.accent}>Sensor {i ? "B" : "A"}</Txt>
        </g>
      ))}
      {/* Schallpuls */}
      {pulse && (
        <g>
          {[0, 1, 2].map((k) => (
            <circle key={k} cx={pulse!.x} cy={pulse!.y} r={18 + k * 16} fill="none" stroke={pulse!.dir === 1 ? C.green : C.yellow} strokeWidth={5 - k} opacity={1 - k * 0.3} />
          ))}
        </g>
      )}
      {/* Laufzeiten */}
      <g transform="translate(60 560)">
        <g opacity={on(t, tB, 0.4)}>
          <Txt x={0} y={30} size={26} fill={C.green} anchor="start">mit der Strömung</Txt>
          <rect x={BX0} y={8} width={barW * 0.75} height={28} rx={10} fill={C.green} />
        </g>
        <g opacity={on(t, tC, 0.4)}>
          <Txt x={0} y={82} size={26} fill={C.yellow} anchor="start">gegen die Strömung</Txt>
          <rect x={BX0} y={60} width={barW} height={28} rx={10} fill={C.yellow} />
        </g>
        <g opacity={on(t, tD, 0.4)}>
          <path d={`M${BX0 + barW * 0.75} 0 V96 M${BX0 + barW} 0 V96`} stroke={C.white} strokeWidth={4} strokeDasharray="6 6" />
          <rect x={BX0 + barW + 30} y={14} width={460} height={68} rx={18} fill={C.accent} />
          <Txt x={BX0 + barW + 260} y={60} size={30} fill={C.ink}>Unterschied → Menge</Txt>
        </g>
      </g>
    </Frame>
  );
};

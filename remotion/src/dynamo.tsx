import React from "react";
import { interpolate } from "remotion";
import { C, Chip, FONT, KineticText, PopIn, Sfx, useAt, useScene, useT } from "./ui";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const INK = "#11151d";
const NORD = "#e8553a";
const SUED = "#4c8cf0";
const CU = "#d98b3a";
const LAMP = "#fff2b0";

/** Nabendynamo (Fahrradlicht).
 *  mode "innen": Schnitt durch die Nabe. Gehäuse mit Magnetring dreht sich (spin_at) → Spule auf der Achse steht still (fixed_at)
 *                → Wechselspannung auf dem Messgerät (wave_at) → Lampe leuchtet (light_at)
 *  mode "tempo": Tacho. Langsam (slow_at) → 15 km/h, Nennleistung 6 V / 3 W (nominal_at) → doppelt so schnell, doppelt so viele
 *                Wechsel (fast_at) → Spule bremst den Strom, Lampe bleibt heil (limit_at)
 *  mode "stand": Fahrrad fährt, Kondensator lädt (charge_at) → rote Ampel, Rad steht (stop_at) → Licht bleibt an (glow_at)
 *                → nach rund 4 Minuten aus (off_at)
 *  optional: steps (Texte der Schritt-Chips) */
export const DynamoScene: React.FC<{ s: any }> = ({ s }) => {
  const { v } = useScene();
  const at = useAt();
  const t = useT();
  const mode: "innen" | "tempo" | "stand" = s.mode || "innen";
  const conf = {
    innen: { c: [s.spin_at, s.fixed_at, s.wave_at, s.light_at], f: [0.1, 0.3, 0.55, 0.8], st: ["Gehäuse und Magnete drehen sich", "Die Spule steht still", "Es entsteht Wechselstrom", "Die Lampe leuchtet"], sfx: ["whoosh", "tick", "data", "ding"], good: [3], bad: [] },
    tempo: { c: [s.slow_at, s.nominal_at, s.fast_at, s.limit_at], f: [0.1, 0.35, 0.6, 0.8], st: ["Langsam: wenig Strom", "Rund 15 km/h: 6 Volt, 3 Watt", "Schneller: mehr Wechsel", "Die Spule bremst den Strom"], sfx: ["pop", "ding", "whoosh", "ding"], good: [1, 3], bad: [] },
    stand: { c: [s.charge_at, s.stop_at, s.glow_at, s.off_at], f: [0.1, 0.35, 0.6, 0.85], st: ["Fahren: Speicher lädt", "Rote Ampel: Rad steht", "Licht bleibt trotzdem an", "Nach ein paar Minuten aus"], sfx: ["data", "thud", "ding", "pop"], good: [2], bad: [] },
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
          {mode === "innen" ? <Innen t={t} T={times} /> : mode === "tempo" ? <Tempo t={t} T={times} /> : <Stand t={t} T={times} />}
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

/** Drehwinkel (rad) mit sanftem Anlauf: w = Endgeschwindigkeit (rad/s), Anlauf ~0,8 s */
const angle = (t: number, start: number, w: number) => {
  const x = Math.max(0, t - start);
  return w * (x - 0.8 * (1 - Math.exp(-x / 0.8)));
};

/** Messgerät mit Wechselspannung. phase in rad, k = Wellen auf der Breite, amp 0..1 */
const Scope: React.FC<{ x: number; y: number; w: number; h: number; phase: number; k: number; amp: number; label?: string; o?: number }> = ({ x, y, w, h, phase, k, amp, label, o = 1 }) => {
  const pts: string[] = [];
  for (let i = 0; i <= 120; i++) {
    const px = (i / 120) * (w - 40);
    const py = -Math.sin((i / 120) * k * Math.PI * 2 - phase) * amp * (h / 2 - 30);
    pts.push(`${i ? "L" : "M"}${x + 20 + px} ${y + h / 2 + py}`);
  }
  return (
    <g opacity={o}>
      <rect x={x} y={y} width={w} height={h} rx={22} fill="#0e1830" stroke="#9fb2cc" strokeWidth={4} />
      <path d={`M${x + 20} ${y + h / 2} H${x + w - 20}`} stroke="#2a3a5c" strokeWidth={3} />
      <path d={pts.join(" ")} fill="none" stroke={C.accent} strokeWidth={6} strokeLinejoin="round" />
      {label && <Txt x={x + w / 2} y={y + h + 44} size={30} fill={C.soft}>{label}</Txt>}
    </g>
  );
};

const Bulb: React.FC<{ x: number; y: number; glow: number; r?: number }> = ({ x, y, glow, r = 60 }) => (
  <g transform={`translate(${x} ${y})`}>
    {glow > 0.02 && <circle r={r * 2.3} fill={LAMP} opacity={0.22 * glow} />}
    {glow > 0.02 && [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
      const a = (i / 8) * Math.PI * 2;
      return <path key={i} d={`M${Math.cos(a) * r * 1.3} ${Math.sin(a) * r * 1.3} L${Math.cos(a) * r * 1.8} ${Math.sin(a) * r * 1.8}`} stroke={LAMP} strokeWidth={8} strokeLinecap="round" opacity={glow} />;
    })}
    <circle r={r} fill={glow > 0.02 ? LAMP : "#3a4660"} opacity={0.35 + 0.65 * Math.max(glow, 0.0)} stroke={INK} strokeWidth={5} />
    <rect x={-r * 0.45} y={r * 0.85} width={r * 0.9} height={r * 0.6} rx={8} fill="#8a93a6" stroke={INK} strokeWidth={4} />
  </g>
);

/** Nabe im Schnitt: Magnetring (dreht mit ang), Klauenpol-Spule (steht) */
const Hub: React.FC<{ cx: number; cy: number; ang: number; hl: number; R?: number }> = ({ cx, cy, ang, hl, R = 230 }) => {
  const N = 16;
  const seg = (Math.PI * 2) / N;
  const arc = (r1: number, r2: number, a1: number, a2: number) => {
    const p = (r: number, a: number) => `${cx + Math.cos(a) * r} ${cy + Math.sin(a) * r}`;
    return `M${p(r2, a1)} A${r2} ${r2} 0 0 1 ${p(r2, a2)} L${p(r1, a2)} A${r1} ${r1} 0 0 0 ${p(r1, a1)} Z`;
  };
  return (
    <g>
      {/* Speichen (drehen mit) */}
      {Array.from({ length: 12 }).map((_, i) => {
        const a = ang + (i / 12) * Math.PI * 2;
        return <path key={i} d={`M${cx + Math.cos(a) * R} ${cy + Math.sin(a) * R} L${cx + Math.cos(a) * (R + 400)} ${cy + Math.sin(a) * (R + 400)}`} stroke="#9fb2cc" strokeWidth={4} opacity={0.5} />;
      })}
      {/* Gehäuse */}
      <circle cx={cx} cy={cy} r={R} fill="#c9ced7" stroke={INK} strokeWidth={6} />
      {/* Magnetring: wechselnde Pole */}
      {Array.from({ length: N }).map((_, i) => (
        <path key={i} d={arc(R - 62, R - 14, ang + i * seg + 0.02, ang + (i + 1) * seg - 0.02)} fill={i % 2 ? SUED : NORD} stroke={INK} strokeWidth={2} />
      ))}
      {Array.from({ length: N }).map((_, i) => {
        const a = ang + (i + 0.5) * seg;
        return <Txt key={i} x={cx + Math.cos(a) * (R - 38)} y={cy + Math.sin(a) * (R - 38) + 9} size={24} fill={C.white}>{i % 2 ? "S" : "N"}</Txt>;
      })}
      {/* Luftspalt */}
      <circle cx={cx} cy={cy} r={R - 70} fill="#14213a" />
      {/* Klauen (stehen still) */}
      {Array.from({ length: N }).map((_, i) => {
        const a = (i + 0.5) * seg;
        return <path key={i} d={arc(R - 118, R - 76, a - seg * 0.3, a + seg * 0.3)} fill={i % 2 ? "#6c7890" : "#8a96ad"} stroke={hl > 0.5 ? C.yellow : INK} strokeWidth={hl > 0.5 ? 4 : 2} />;
      })}
      {/* Spule (Kupfer) */}
      <circle cx={cx} cy={cy} r={R - 124} fill={CU} stroke={hl > 0.5 ? C.yellow : INK} strokeWidth={hl > 0.5 ? 7 : 5} />
      {Array.from({ length: 7 }).map((_, i) => <circle key={i} cx={cx} cy={cy} r={R - 132 - i * 8} fill="none" stroke="#a8652a" strokeWidth={3} />)}
      {/* Achse */}
      <circle cx={cx} cy={cy} r={34} fill="#4a556d" stroke={INK} strokeWidth={5} />
      <circle cx={cx} cy={cy} r={12} fill="#2b3346" />
    </g>
  );
};

// ---------------------------------------------------------------- Innenleben
const Innen: React.FC<TP> = ({ t, T }) => {
  const [tA, tB, tC, tD] = T;
  const ang = angle(t, tA, 1.4);
  const HX = 400, HY = 340;
  const hl = on(t, tB, 0.3) * (1 - on(t, tC + 0.4, 0.3));
  const amp = on(t, tC, 0.6);
  return (
    <Frame id="dyinnen">
      <Hub cx={HX} cy={HY} ang={ang} hl={hl} R={215} />
      <Txt x={HX} y={70} size={30} fill={C.soft} opacity={on(t, tA, 0.4)}>dreht mit dem Rad</Txt>
      {/* Label: Spule steht still */}
      <g opacity={hl}>
        <rect x={HX - 170} y={HY + 236} width={340} height={64} rx={18} fill={C.yellow} />
        <Txt x={HX} y={HY + 280} size={32} fill={C.ink}>Spule steht still</Txt>
      </g>
      {/* Kabel zum Messgerät und zur Lampe */}
      <path d={`M${HX + 34} ${HY} C ${HX + 260} ${HY} 700 200 760 200`} fill="none" stroke={amp > 0.1 ? C.accent : "#3a4660"} strokeWidth={6} opacity={0.3 + 0.7 * on(t, tB, 0.4)} />
      <Scope x={760} y={90} w={600} h={240} phase={ang * 8} k={3} amp={amp} label="Spannung: plus, minus, plus …" o={on(t, tC - 0.2, 0.4)} />
      <path d={`M1060 ${90 + 240 + 60} V470`} stroke={on(t, tD, 0.3) > 0.5 ? C.accent : "#3a4660"} strokeWidth={6} opacity={on(t, tC, 0.4)} />
      <Bulb x={1060} y={540} glow={on(t, tD, 0.4)} r={52} />
      <Txt x={1260} y={560} size={30} fill={LAMP} opacity={on(t, tD + 0.2, 0.4)}>Licht!</Txt>
    </Frame>
  );
};

// ---------------------------------------------------------------- Tempo
const speedAt = (t: number, T: number[]) => {
  const [tA, tB, tC] = T;
  return interpolate(t, [tA - 0.6, tA, tB, tC, tC + 1.5], [0, 6, 15, 24, 30], clamp);
};

const Tempo: React.FC<TP> = ({ t, T }) => {
  const [tA, tB, tC, tD] = T;
  const kmh = speedAt(t, T);
  // Phase = Integral der Geschwindigkeit (numerisch grob, aber stetig)
  let phase = 0;
  const steps = 60;
  for (let i = 0; i < steps; i++) phase += speedAt(tA - 0.6 + ((t - tA + 0.6) * (i + 0.5)) / steps, T) * ((t - tA + 0.6) / steps);
  phase = Math.max(0, phase) * 1.1;
  // Spannung: steigt erst, dann flacht sie ab (Spule bremst bei hoher Frequenz)
  const amp = Math.min(1, kmh / 15) * (kmh > 15 ? 1 + 0.12 * Math.min(1, (kmh - 15) / 15) : 1) * 0.85;
  const k = 1 + kmh / 6;
  const watt = kmh <= 15 ? (kmh / 15) * 3 : 3 + 0.5 * ((kmh - 15) / 15);
  const glow = Math.min(1, kmh / 12);
  const lim = on(t, tD, 0.4);
  const G = { x: 270, y: 320, r: 190 };
  const a = interpolate(kmh, [0, 40], [-Math.PI * 1.25, Math.PI * 0.25], clamp);
  return (
    <Frame id="dytempo">
      {/* Tacho */}
      <g>
        <circle cx={G.x} cy={G.y} r={G.r} fill="#0e1830" stroke="#9fb2cc" strokeWidth={6} />
        {Array.from({ length: 9 }).map((_, i) => {
          const b = -Math.PI * 1.25 + (i / 8) * Math.PI * 1.5;
          return (
            <g key={i}>
              <path d={`M${G.x + Math.cos(b) * (G.r - 18)} ${G.y + Math.sin(b) * (G.r - 18)} L${G.x + Math.cos(b) * (G.r - 46)} ${G.y + Math.sin(b) * (G.r - 46)}`} stroke={C.soft} strokeWidth={5} />
              {i % 2 === 0 && <Txt x={G.x + Math.cos(b) * (G.r - 80)} y={G.y + Math.sin(b) * (G.r - 80) + 10} size={28} fill={C.muted}>{i * 5}</Txt>}
            </g>
          );
        })}
        <path d={`M${G.x} ${G.y} L${G.x + Math.cos(a) * (G.r - 40)} ${G.y + Math.sin(a) * (G.r - 40)}`} stroke={C.red} strokeWidth={9} strokeLinecap="round" />
        <circle cx={G.x} cy={G.y} r={16} fill={C.red} />
        <Txt x={G.x} y={G.y + G.r + 80} size={56} fill={C.white}>{Math.round(kmh)} km/h</Txt>
      </g>
      {/* Spannung */}
      <Scope x={540} y={60} w={560} h={250} phase={phase} k={k} amp={amp} label={kmh > 20 ? "Mehr Wechsel pro Sekunde" : "Wechselspannung"} />
      {/* Leistung */}
      <g transform="translate(540 400)">
        <rect width={560} height={130} rx={22} fill="#0e1830" stroke="#9fb2cc" strokeWidth={4} />
        <Txt x={30} y={56} size={30} fill={C.soft} anchor="start">Leistung</Txt>
        <rect x={30} y={76} width={500} height={30} rx={10} fill="#1c2a44" />
        <rect x={30} y={76} width={(Math.min(watt, 4) / 4) * 500} height={30} rx={10} fill={watt >= 2.95 ? C.green : C.yellow} />
        <path d={`M${30 + (3 / 4) * 500} 66 v50`} stroke={C.white} strokeWidth={4} strokeDasharray="6 6" />
        <Txt x={530} y={56} size={34} fill={watt >= 2.95 ? C.green : C.white} anchor="end">{watt.toFixed(1).replace(".", ",")} W</Txt>
      </g>
      <g opacity={on(t, tB, 0.4)}>
        <rect x={540} y={560} width={560} height={70} rx={18} fill={C.green} />
        <Txt x={820} y={608} size={36} fill={C.white}>Nennwert: 6 Volt, 3 Watt</Txt>
      </g>
      {/* Lampe */}
      <Bulb x={1270} y={250} glow={glow} r={56} />
      <g opacity={lim}>
        <rect x={1130} y={430} width={280} height={150} rx={22} fill="#0e1830" stroke={C.green} strokeWidth={5} />
        <Txt x={1270} y={490} size={30} fill={C.green}>Spule bremst</Txt>
        <Txt x={1270} y={540} size={28} fill={C.white}>Lampe bleibt heil</Txt>
      </g>
    </Frame>
  );
};

// ---------------------------------------------------------------- Standlicht
const Wheel: React.FC<{ x: number; y: number; ang: number; r?: number; hub?: boolean }> = ({ x, y, ang, r = 120, hub }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={r} fill="none" stroke={INK} strokeWidth={16} />
    <circle r={r} fill="none" stroke="#4a556d" strokeWidth={6} />
    {Array.from({ length: 8 }).map((_, i) => {
      const a = ang + (i / 8) * Math.PI * 2;
      return <path key={i} d={`M0 0 L${Math.cos(a) * r} ${Math.sin(a) * r}`} stroke="#9fb2cc" strokeWidth={3} />;
    })}
    <circle r={hub ? 26 : 14} fill={hub ? CU : "#8a93a6"} stroke={INK} strokeWidth={4} />
  </g>
);

const Stand: React.FC<TP> = ({ t, T }) => {
  const [tA, tB, tC, tD] = T;
  // Fahrt bis stop_at, dann steht das Rad
  const moving = t < tB;
  const vel = interpolate(t, [tB - 1.0, tB], [1, 0], clamp);
  let ang = 0;
  // Winkel: konstante Fahrt bis tB-1, dann Ausrollen
  const tm = Math.min(t, tB - 1.0);
  ang = Math.max(0, tm) * 5 + (t > tB - 1.0 ? (Math.min(t, tB) - (tB - 1.0)) * 5 * (1 - 0.5 * (Math.min(t, tB) - (tB - 1.0))) : 0);
  const shift = moving ? (Math.max(0, tm) * 140 + (t > tB - 1.0 ? (Math.min(t, tB) - (tB - 1.0)) * 70 : 0)) % 200 : ((tB - 1.0) * 140 + 35) % 200;
  // Speicher
  const charge = Math.min(1, on(t, tA, 1.6)) * (t < tC ? 1 : 1 - interpolate(t, [tC, tD], [0, 1], clamp));
  const lightO = t < tD ? (t >= tB ? Math.max(0.25, charge) : 1) : 1 - on(t, tD, 0.4);
  const minutes = interpolate(t, [tC, tD], [0, 4], clamp);
  const mm = Math.floor(minutes), ss = Math.floor((minutes - mm) * 60);
  const BX = 520, BY = 470;
  return (
    <Frame id="dystand">
      {/* Straße */}
      <rect x={20} y={600} width={1400} height={80} fill="#3a4254" />
      {Array.from({ length: 9 }).map((_, i) => <rect key={i} x={20 + i * 200 - shift} y={636} width={110} height={10} fill="#f7f4ed" opacity={0.5} />)}
      {/* Ampel */}
      <g transform="translate(1180 120)">
        <rect x={-6} y={180} width={12} height={300} fill="#4a556d" />
        <rect x={-50} y={0} width={100} height={200} rx={20} fill="#2b3346" stroke={INK} strokeWidth={5} />
        <circle cy={50} r={32} fill={t >= tB - 1.2 ? C.red : "#4a2a2a"} />
        <circle cy={140} r={32} fill={t < tB - 1.2 ? C.green : "#1f3a2c"} />
      </g>
      {/* Lichtkegel */}
      <path d={`M${BX + 300} ${BY - 170} L${BX + 640} ${BY - 260} L${BX + 640} ${BY + 10} Z`} fill={LAMP} opacity={0.35 * lightO} />
      {/* Fahrrad (Seitenansicht, fährt nach rechts) */}
      <Wheel x={BX - 40} y={BY} ang={ang} />
      <Wheel x={BX + 260} y={BY} ang={ang} hub />
      <path d={`M${BX - 40} ${BY} L${BX + 80} ${BY - 150} L${BX + 230} ${BY - 150} L${BX + 260} ${BY} M${BX + 80} ${BY - 150} L${BX + 110} ${BY} L${BX - 40} ${BY} M${BX + 110} ${BY} L${BX + 230} ${BY - 150} M${BX + 230} ${BY - 150} L${BX + 220} ${BY - 200} h40 M${BX + 80} ${BY - 150} L${BX + 70} ${BY - 185}`} fill="none" stroke={C.green} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
      <rect x={BX + 36} y={BY - 198} width={80} height={18} rx={9} fill={INK} />
      {/* Scheinwerfer und Rücklicht */}
      <path d={`M${BX + 250} ${BY - 175} H${BX + 272}`} stroke={INK} strokeWidth={6} />
      <rect x={BX + 270} y={BY - 186} width={34} height={30} rx={8} fill={lightO > 0.1 ? LAMP : "#4a556d"} stroke={INK} strokeWidth={4} />
      <path d={`M${BX + 60} ${BY - 182} L${BX + 30} ${BY - 172}`} stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <rect x={BX + 4} y={BY - 184} width={28} height={22} rx={6} fill={lightO > 0.1 ? C.red : "#4a2a2a"} stroke={INK} strokeWidth={4} />
      {lightO > 0.1 && <circle cx={BX + 18} cy={BY - 173} r={34} fill={C.red} opacity={0.25 * lightO} />}
      <Txt x={BX + 260} y={BY + 170} size={26} fill={CU} opacity={1 - on(t, tB, 0.4)}>Nabendynamo</Txt>
      {/* Speicher-Anzeige */}
      <g transform="translate(60 60)">
        <rect width={380} height={150} rx={22} fill="#0e1830" stroke="#9fb2cc" strokeWidth={4} />
        <Txt x={190} y={50} size={30} fill={C.soft}>Kondensator</Txt>
        <rect x={30} y={76} width={320} height={40} rx={12} fill="#1c2a44" />
        <rect x={30} y={76} width={320 * charge} height={40} rx={12} fill={t >= tC ? C.yellow : C.accent} />
        <Txt x={190} y={142} size={22} fill={C.muted}>{t < tB ? "lädt beim Fahren" : "gibt Strom ab"}</Txt>
      </g>
      {/* Uhr */}
      <g transform="translate(480 60)" opacity={on(t, tC, 0.4)}>
        <rect width={300} height={150} rx={22} fill="#0e1830" stroke={t >= tD ? C.muted : C.yellow} strokeWidth={4} />
        <Txt x={150} y={50} size={30} fill={C.soft}>Standzeit</Txt>
        <Txt x={150} y={118} size={56} fill={t >= tD ? C.muted : C.yellow}>{mm}:{String(ss).padStart(2, "0")}</Txt>
      </g>
      {t >= tD && <Txt x={BX + 120} y={BY - 260} size={38} fill={C.soft} opacity={on(t, tD, 0.4)}>Licht aus</Txt>}
    </Frame>
  );
};

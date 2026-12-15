import React from "react";
import { interpolate, Easing } from "remotion";
import { C, Chip, FONT, KineticText, PopIn, Sfx, useAt, useScene, useT } from "./ui";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
/** Stützstellen streng steigend machen (Cues können eng beieinander liegen) */
const mono = (xs: number[]) => xs.reduce<number[]>((o, x, i) => { o.push(i ? Math.max(x, o[i - 1] + 0.01) : x); return o; }, []);
const INK = "#11151d";
const COOL = "#4fa3ff";
const MILD = "#8fd3ff";
const HOT = "#ff5a3c";
const WARM = "#ffab4a";

/** Wärmepumpe.
 *  mode "kreislauf": links Außengerät im Schnee, rechts Haus mit Heizkörper, dazwischen der Kältemittel-Kreislauf.
 *                    Verdampfer nimmt Wärme aus der Luft auf (evap_at) → Verdichter drückt das Gas zusammen, es wird heiß (press_at)
 *                    → Verflüssiger gibt die Wärme ans Heizwasser ab (heat_at) → Ventil senkt den Druck, es wird wieder kalt (relax_at)
 *  mode "abtauen":   Außengerät vereist (ice_at) → Kreislauf läuft kurz rückwärts, Lüfter steht (reverse_at)
 *                    → Eis schmilzt, Wasserdampf steigt auf (steam_at)
 *  optional: steps (Texte, 4 bzw. 3) */
export const WaermepumpeScene: React.FC<{ s: any }> = ({ s }) => {
  const { v } = useScene();
  const at = useAt();
  const t = useT();
  const ab = s.mode === "abtauen";
  const cues = ab ? [s.ice_at, s.reverse_at, s.steam_at] : [s.evap_at, s.press_at, s.heat_at, s.relax_at];
  const fr = ab ? [0.12, 0.45, 0.75] : [0.08, 0.35, 0.6, 0.82];
  const times = cues.map((c, i) => at(c, fr[i]));
  const steps: string[] = s.steps || (ab
    ? ["Feuchte Luft wird zu Eis", "Kreislauf läuft rückwärts", "Eis weg: Es dampft"]
    : ["Verdampfen: Wärme rein", "Verdichten: richtig heiß", "Verflüssigen: Wärme raus", "Entspannen: wieder kalt"]);
  let cur = -1;
  times.forEach((x, i) => { if (t >= x) cur = i; });
  const n = times.length;
  const good = cur === n - 1;

  const SW = 1440, SH = 700;
  const scale = v ? 0.68 : 0.88;

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
      {s.title && <KineticText text={s.title} at={0} size={v ? 64 : 62} />}
      <div style={{ height: 80 }}>
        {cur >= 0 && <PopIn key={cur} at={times[cur]} sfx={null}><Chip bg={good ? C.green : C.yellow} fg={good ? C.white : C.ink} size={40}><span style={{ opacity: 0.6 }}>{cur + 1}/{n} · </span>{steps[cur]}</Chip></PopIn>}
      </div>
      {/* Im Querformat leicht nach links, damit Lupo rechts unten nichts verdeckt */}
      <div style={{ width: SW * scale, height: SH * scale, position: "relative", left: v ? 0 : -110 }}>
        <svg width={SW} height={SH} viewBox={`0 0 ${SW} ${SH}`} style={{ transform: `scale(${scale})`, transformOrigin: "top left", overflow: "hidden" }}>
          {ab ? <Abtauen t={t} T={times} /> : <Kreislauf t={t} T={times} cur={cur} />}
        </svg>
      </div>
      {times.map((x, i) => t >= x && (
        <Sfx key={i} at={x} name={ab ? ["tick", "whoosh", "ding"][i] : ["whoosh", "thud", "data", "ding"][i]} vol={0.4} />
      ))}
    </div>
  );
};

type TP = { t: number; T: number[] };

const Txt: React.FC<{ x: number; y: number; size?: number; fill?: string; anchor?: "start" | "middle" | "end"; children: React.ReactNode }> = ({ x, y, size = 30, fill = C.white, anchor = "middle", children }) => (
  <text x={x} y={y} textAnchor={anchor} fontFamily={FONT} fontWeight={900} fontSize={size} fill={fill}>{children}</text>
);

const Snow: React.FC<{ t: number; x: number; y: number; w: number; h: number; n?: number }> = ({ t, x, y, w, h, n = 22 }) => (
  <g>
    {Array.from({ length: n }).map((_, i) => {
      const ph = (t * (0.07 + (i % 4) * 0.02) + i * 0.137) % 1;
      return <circle key={i} cx={x + 12 + ((i * 97) % (w - 24)) + Math.sin(t + i) * 6} cy={y + 10 + ph * (h - 20)} r={3 + (i % 3)} fill="#fff" opacity={0.55 * Math.sin(ph * Math.PI)} />;
    })}
  </g>
);

const Fan: React.FC<{ x: number; y: number; r: number; rot: number }> = ({ x, y, r, rot }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill="#2a3347" stroke={INK} strokeWidth={5} />
    <g transform={`rotate(${rot} ${x} ${y})`}>
      {[0, 90, 180, 270].map((a) => (
        <path key={a} transform={`rotate(${a} ${x} ${y})`} d={`M${x} ${y} Q${x + r * 0.55} ${y - r * 0.5} ${x + r * 0.2} ${y - r * 0.88} Q${x - r * 0.2} ${y - r * 0.6} ${x} ${y} Z`} fill="#c3ccda" />
      ))}
    </g>
    <circle cx={x} cy={y} r={r * 0.16} fill="#e9eef5" stroke={INK} strokeWidth={4} />
    {[0.45, 0.72].map((k) => <circle key={k} cx={x} cy={y} r={r * k} fill="none" stroke={INK} strokeWidth={2.5} opacity={0.6} />)}
  </g>
);

const Arrow: React.FC<{ x: number; y: number; len: number; col: string; ph: number; flip?: boolean }> = ({ x, y, len, col, ph, flip }) => (
  <g transform={`translate(${x + (flip ? -1 : 1) * ph * 26},${y}) scale(${flip ? -1 : 1},1)`} opacity={Math.sin(Math.min(1, ph) * Math.PI)}>
    <path d={`M0 0 q ${len / 4} -14 ${len / 2} 0 t ${len / 2} 0`} fill="none" stroke={col} strokeWidth={8} strokeLinecap="round" />
    <path d={`M${len - 4} -15 l 20 15 l -20 15 z`} fill={col} />
  </g>
);

const Kreislauf: React.FC<TP & { cur: number }> = ({ t, T, cur }) => {
  const [tA, tB, tC, tD] = T;
  const on = (x: number) => interpolate(t, [x, x + 0.5], [0, 1], clamp);
  const a = on(tA), b = on(tB), c = on(tC), d = on(tD);
  const heat = interpolate(t, mono([tC, tC + 1.8]), [0, 1], clamp);
  // Kreislauf: L = Verdampfer, R = Verflüssiger
  const L = 400, R = 960, TOP = 150, BOT = 590, MX = 680;
  const len = { l: BOT - TOP, t: R - L };
  const total = 2 * (len.l + len.t);
  const pos = (u: number): { x: number; y: number; col: string; gas: boolean } => {
    let q = (((u % 1) + 1) % 1) * total;
    if (q < len.l) return { x: L, y: BOT - q, col: q < len.l * 0.5 ? COOL : MILD, gas: q > len.l * 0.5 };
    q -= len.l;
    if (q < len.t) return { x: L + q, y: TOP, col: L + q < MX ? MILD : HOT, gas: true };
    q -= len.t;
    if (q < len.l) return { x: R, y: TOP + q, col: q < len.l * 0.5 ? HOT : WARM, gas: q < len.l * 0.5 };
    q -= len.l;
    return { x: R - q, y: BOT, col: R - q > MX ? WARM : COOL, gas: false };
  };
  const pipe = (dd: string, col: string, k: number) => (
    <g>
      <path d={dd} fill="none" stroke={INK} strokeWidth={34} strokeLinecap="round" strokeLinejoin="round" />
      <path d={dd} fill="none" stroke="#4a556d" strokeWidth={24} strokeLinecap="round" strokeLinejoin="round" />
      <path d={dd} fill="none" stroke={col} strokeWidth={24} strokeLinecap="round" strokeLinejoin="round" opacity={0.55 * k} />
    </g>
  );
  const ring = (x: number, y: number, w: number, h: number, i: number) => cur === i && (
    <rect x={x} y={y} width={w} height={h} rx={26} fill="none" stroke={C.yellow} strokeWidth={7} opacity={0.6 + 0.4 * Math.sin(t * 6)} />
  );
  const squeeze = 1 - 0.35 * b * (0.5 + 0.5 * Math.sin(t * 8));

  return (
    <g>
      {/* Draußen */}
      <rect x={10} y={20} width={560} height={660} rx={30} fill="#12264a" stroke="#3b5b8f" strokeWidth={4} />
      <Snow t={t} x={10} y={20} w={560} h={640} />
      <path d="M14 640 q 140 -34 280 -8 t 272 -6 L566 650 q 0 28 -28 28 L42 678 q -28 0 -28 -28 Z" fill="#e8f1fb" />
      <Txt x={40} y={72} size={36} fill={MILD} anchor="start">Draußen: kalt</Txt>
      {/* Drinnen */}
      <path d="M790 160 L1110 24 L1430 160 Z" fill="#8a4b3a" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      <rect x={812} y={160} width={596} height={520} fill="#3a2c2a" stroke={INK} strokeWidth={5} />
      <rect x={812} y={160} width={596} height={520} fill={HOT} opacity={0.2 * heat} />
      <Txt x={1110} y={130} size={36} fill="#ffe2b8">Drinnen: warm</Txt>

      {/* Außengerät */}
      <rect x={160} y={205} width={300} height={330} rx={20} fill="#d5dce7" stroke={INK} strokeWidth={6} />
      <rect x={190} y={535} width={36} height={34} fill="#6b7587" /><rect x={394} y={535} width={36} height={34} fill="#6b7587" />
      <Fan x={260} y={370} r={86} rot={t * 320} />

      {/* Rohre */}
      {pipe(`M${L} ${BOT} L${L} ${TOP}`, MILD, a)}
      {pipe(`M${L} ${TOP} L${MX} ${TOP}`, MILD, a)}
      {pipe(`M${MX} ${TOP} L${R} ${TOP}`, HOT, b)}
      {pipe(`M${R} ${TOP} L${R} ${BOT}`, WARM, c)}
      {pipe(`M${R} ${BOT} L${MX} ${BOT}`, WARM, c)}
      {pipe(`M${MX} ${BOT} L${L} ${BOT}`, COOL, d)}
      {/* Lamellen von Verdampfer und Verflüssiger */}
      {Array.from({ length: 11 }).map((_, i) => (
        <g key={i}>
          <rect x={L - 36} y={232 + i * 27} width={72} height={8} rx={3} fill="#9fb2cc" stroke={INK} strokeWidth={2} />
          <rect x={R - 36} y={262 + i * 24} width={72} height={8} rx={3} fill={c > 0.5 ? WARM : "#a89c94"} stroke={INK} strokeWidth={2} />
        </g>
      ))}

      {/* Kältemittel: Kringel = Gas, Punkt = flüssig */}
      {a > 0 && Array.from({ length: 34 }).map((_, i) => {
        const p = pos(i / 34 + t * 0.055);
        return p.gas
          ? <circle key={i} cx={p.x} cy={p.y} r={8} fill="none" stroke="#fff" strokeWidth={4} opacity={a} />
          : <circle key={i} cx={p.x} cy={p.y} r={9} fill={p.col} stroke="#fff" strokeWidth={2.5} opacity={a} />;
      })}

      {/* Wärme aus der Luft */}
      {a > 0 && [0, 1, 2].map((i) => <g key={i} opacity={a}><Arrow x={34} y={285 + i * 85} len={88} col={C.yellow} ph={(t * 0.7 + i * 0.3) % 1} /></g>)}

      {/* Verdichter */}
      <g>
        <circle cx={MX} cy={TOP} r={62} fill={b > 0.5 ? "#7c2d22" : "#313c52"} stroke={INK} strokeWidth={6} />
        <rect x={MX - 30 * squeeze} y={TOP - 24} width={60 * squeeze} height={48} rx={8} fill={b > 0.5 ? HOT : MILD} stroke={INK} strokeWidth={4} />
        <rect x={MX - 46} y={TOP - 32} width={10} height={64} rx={4} fill="#e6e9ef" transform={`translate(${(1 - squeeze) * 28},0)`} />
        <rect x={MX + 36} y={TOP - 32} width={10} height={64} rx={4} fill="#e6e9ef" transform={`translate(${-(1 - squeeze) * 28},0)`} />
        <Txt x={MX} y={TOP + 102} size={32}>Verdichter</Txt>
        {b > 0 && <g opacity={b}><path d={`M${MX + 10} ${TOP + 118} l -24 34 h 18 l -8 28 l 28 -38 h -18 l 10 -24 z`} fill={C.yellow} stroke={INK} strokeWidth={3} /><Txt x={MX} y={TOP + 216} size={28} fill={C.yellow}>mit Strom</Txt></g>}
      </g>
      {/* Entspannungsventil */}
      <g>
        <path d={`M${MX - 48} ${BOT - 36} L${MX + 48} ${BOT + 36} L${MX + 48} ${BOT - 36} L${MX - 48} ${BOT + 36} Z`} fill={d > 0.5 ? COOL : "#8a93a6"} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <Txt x={MX} y={BOT - 54} size={32}>Ventil</Txt>
        {d > 0 && <g opacity={d}><Txt x={MX} y={BOT - 96} size={28} fill={MILD}>Druck sinkt</Txt></g>}
      </g>
      <Txt x={268} y={188} size={32}>Verdampfer</Txt>
      <Txt x={1010} y={232} size={32} anchor="start">Verflüssiger</Txt>

      {/* Heizkörper */}
      <g>
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x={1150 + i * 44} y={360} width={36} height={200} rx={16} fill={heat > 0.5 ? HOT : heat > 0.1 ? WARM : "#8d95a5"} stroke={INK} strokeWidth={4} />
        ))}
        <path d={`M${R + 40} 400 L1150 400 M${R + 40} 520 L1150 520`} stroke={heat > 0.1 ? WARM : "#8d95a5"} strokeWidth={14} />
        {heat > 0 && [0, 1, 2].map((i) => {
          const ph = (t * 0.6 + i / 3) % 1;
          return <path key={i} d={`M${1190 + i * 66} ${345 - ph * 40} q 12 -14 0 -28 q -12 -14 0 -28`} fill="none" stroke={WARM} strokeWidth={6} strokeLinecap="round" opacity={heat * (1 - ph)} />;
        })}
        <Txt x={1255} y={606} size={30}>Heizung</Txt>
      </g>

      {ring(135, 145, 345, 435, 0)}
      {ring(575, 70, 210, 315, 1)}
      {ring(900, 190, 490, 440, 2)}
      {ring(575, 460, 210, 180, 3)}
    </g>
  );
};

const Abtauen: React.FC<TP> = ({ t, T }) => {
  const [tA, tB, tC] = T;
  const ice = interpolate(t, mono([tA, tA + 2.2, tB + 0.8, tC + 1.6]), [0, 1, 1, 0], clamp);
  const rev = interpolate(t, mono([tB, tB + 0.6]), [0, 1], clamp);
  const steam = interpolate(t, mono([tC - 0.1, tC + 0.6]), [0, 1], clamp);
  // Lüfter läuft bis tB und bleibt dann stehen
  const rot = 320 * Math.min(t, tB) + 120 * (1 - Math.exp(-3 * Math.max(0, t - tB)));
  const X = 110, Y = 200, W = 700, H = 390;

  return (
    <g>
      <rect x={10} y={20} width={880} height={660} rx={30} fill="#12264a" stroke="#3b5b8f" strokeWidth={4} />
      <Snow t={t} x={10} y={20} w={880} h={600} n={30} />
      <path d="M14 636 q 220 -34 440 -8 t 432 -6 L886 650 q 0 28 -28 28 L42 678 q -28 0 -28 -28 Z" fill="#e8f1fb" />

      {/* Dampf */}
      {steam > 0 && Array.from({ length: 16 }).map((_, i) => {
        const ph = (t * 0.32 + i * 0.173) % 1;
        return <circle key={i} cx={X + 60 + ((i * 131) % (W - 120)) + Math.sin(t * 1.5 + i) * 18} cy={Y + 30 - ph * 180} r={26 + ph * 46} fill="#fff" opacity={0.34 * steam * Math.sin(ph * Math.PI)} />;
      })}

      {/* Gerät */}
      <rect x={X + 50} y={Y + H} width={60} height={46} fill="#6b7587" /><rect x={X + W - 110} y={Y + H} width={60} height={46} fill="#6b7587" />
      <rect x={X} y={Y} width={W} height={H} rx={26} fill="#d5dce7" stroke={INK} strokeWidth={7} />
      <Fan x={X + 210} y={Y + H / 2} r={150} rot={rot} />
      {/* Verdampfer-Lamellen */}
      <rect x={X + 410} y={Y + 40} width={250} height={H - 80} rx={14} fill="#29324a" stroke={INK} strokeWidth={5} />
      {Array.from({ length: 13 }).map((_, i) => (
        <rect key={i} x={X + 426 + i * 17.5} y={Y + 54} width={9} height={H - 108} rx={3} fill={rev > 0.5 ? HOT : "#8fb4dd"} />
      ))}
      {/* Eis */}
      <g opacity={ice}>
        <rect x={X + 402} y={Y + 32} width={266} height={H - 64} rx={18} fill="#dff3ff" opacity={0.8} stroke="#fff" strokeWidth={6} />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => <path key={i} d={`M${X + 412 + i * 36} ${Y + H - 34} l 14 ${34 + (i % 3) * 16} l 14 ${-34 - (i % 3) * 16} z`} fill="#dff3ff" stroke="#fff" strokeWidth={3} />)}
        {[[470, 120], [590, 170], [500, 260]].map(([x, y], i) => (
          <g key={i} stroke="#6fb7ea" strokeWidth={6} strokeLinecap="round">
            {[0, 60, 120].map((r) => <line key={r} x1={X + x - 26} y1={Y + y} x2={X + x + 26} y2={Y + y} transform={`rotate(${r} ${X + x} ${Y + y})`} />)}
          </g>
        ))}
      </g>
      {/* Tropfen */}
      {rev > 0.5 && ice > 0.02 && [0, 1, 2, 3, 4].map((i) => {
        const ph = (t * 1.1 + i * 0.23) % 1;
        return <ellipse key={i} cx={X + 430 + i * 52} cy={Y + H - 20 + ph * 70} rx={6} ry={10} fill={COOL} opacity={1 - ph} />;
      })}

      <Txt x={40} y={74} size={34} fill={MILD} anchor="start">Außengerät im Winter</Txt>

      {/* Richtung der Wärme */}
      <rect x={930} y={60} width={490} height={270} rx={26} fill="#0e1a30" stroke={rev > 0.5 ? HOT : C.accent} strokeWidth={5} />
      <Txt x={1175} y={114} size={34} fill={rev > 0.5 ? HOT : C.accent}>{rev > 0.5 ? "Abtauen" : "Normaler Betrieb"}</Txt>
      <Txt x={1010} y={284} size={30} fill={MILD}>draußen</Txt>
      <Txt x={1340} y={284} size={30} fill={WARM}>drinnen</Txt>
      <g transform="translate(1175,200)">
        <g transform={`scale(${1 - 2 * rev},1)`}>
          <line x1={-110} y1={0} x2={80} y2={0} stroke={C.yellow} strokeWidth={24} strokeLinecap="round" />
          <path d="M70 -42 L130 0 L70 42 Z" fill={C.yellow} />
        </g>
      </g>
      <Txt x={1175} y={316} size={24} fill={C.muted}>So wandert die Wärme</Txt>
      {rev > 0.5 && t < tC + 1.2 && <Txt x={X + 210} y={Y - 18} size={32} fill={C.yellow}>Lüfter steht</Txt>}
    </g>
  );
};

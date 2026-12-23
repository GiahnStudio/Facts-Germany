import React from "react";
import { interpolate, interpolateColors, Easing } from "remotion";
import { C, Chip, FONT, KineticText, PopIn, Sfx, useAt, useScene, useT } from "./ui";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const INK = "#11151d";
const RED = "#d8312b";
const STEEL = "#b9c4d6";
const POWDER = "#f3e6c8";
const GAS = "#7fc4ff";
const OIL = "#e0a526";

/** Feuerlöscher.
 *  mode "dreieck": Verbrennungsdreieck. Brennstoff (fuel_at) + Sauerstoff (air_at) + Wärme (heat_at) = Feuer → eine Seite weg (break_at), Feuer aus
 *  mode "schnitt": Schnitt durch einen Dauerdrucklöscher. Sicherung ziehen (pin_at) → Hebel drücken (press_at)
 *                  → Stickstoff drückt Pulver durchs Steigrohr (rise_at) → Pulverwolke löscht (spray_at)
 *  mode "fett":    Fettbrand. Öl brennt (oil_at) → Wasser drauf (water_at) → Fettexplosion (boom_at) → richtig: Deckel drauf (lid_at)
 *  optional: steps (Texte der Schritt-Chips) */
export const FeuerloescherScene: React.FC<{ s: any }> = ({ s }) => {
  const { v } = useScene();
  const at = useAt();
  const t = useT();
  const mode: "dreieck" | "schnitt" | "fett" = s.mode || "dreieck";
  const conf = {
    dreieck: { c: [s.fuel_at, s.air_at, s.heat_at, s.break_at], f: [0.1, 0.3, 0.5, 0.75], st: ["Brennstoff", "Sauerstoff", "Wärme: Es brennt!", "Eine Seite weg: aus"], sfx: ["pop", "whoosh", "whoosh", "thud"], good: [3], bad: [2] },
    schnitt: { c: [s.pin_at, s.press_at, s.rise_at, s.spray_at], f: [0.1, 0.3, 0.5, 0.75], st: ["Sicherung raus", "Hebel drücken", "Gas drückt das Pulver hoch", "Pulverwolke aufs Feuer"], sfx: ["pop", "thud", "whoosh", "whoosh"], good: [3], bad: [] },
    fett: { c: [s.oil_at, s.water_at, s.boom_at, s.lid_at], f: [0.1, 0.3, 0.5, 0.75], st: ["Öl brennt", "Wasser drauf?", "Fettexplosion!", "Richtig: Deckel drauf"], sfx: ["whoosh", "pop", "thud", "ding"], good: [3], bad: [1, 2] },
  }[mode] as { c: any[]; f: number[]; st: string[]; sfx: string[]; good: number[]; bad: number[] };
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
          {mode === "dreieck" ? <Dreieck t={t} T={times} /> : mode === "schnitt" ? <Schnitt t={t} T={times} /> : <Fett t={t} T={times} />}
        </svg>
      </div>
      {times.map((x, i) => t >= x && <Sfx key={i} at={x} name={conf.sfx[i]} vol={0.4} />)}
    </div>
  );
};

type TP = { t: number; T: number[] };

const Txt: React.FC<{ x: number; y: number; size?: number; fill?: string; anchor?: "start" | "middle" | "end"; opacity?: number; children: React.ReactNode }> = ({ x, y, size = 30, fill = C.white, anchor = "middle", opacity = 1, children }) => (
  <text x={x} y={y} textAnchor={anchor} fontFamily={FONT} fontWeight={900} fontSize={size} fill={fill} opacity={opacity}>{children}</text>
);

const rx = (i: number) => (i * 0.7549 + 0.11) % 1;
const ry = (i: number) => (i * 0.5698 + 0.37) % 1;
const on = (t: number, x: number, len = 0.5) => interpolate(t, [x, x + len], [0, 1], clamp);

/** Flackernde Flamme, Fuß bei (x, y), Höhe h (0 = aus) */
const Flame: React.FC<{ x: number; y: number; h: number; t: number; w?: number }> = ({ x, y, h, t, w }) => {
  if (h < 2) return null;
  const ww = w ?? h * 0.42;
  const f = (k: number, a: number) => 1 + a * Math.sin(t * k);
  const layer = (sc: number, col: string, ph: number) => {
    const H = h * sc * f(9 + ph, 0.07), W = ww * sc;
    const sway = W * 0.25 * Math.sin(t * 6 + ph);
    return <path d={`M${x - W} ${y} C${x - W * 1.1} ${y - H * 0.45} ${x - W * 0.3 + sway} ${y - H * 0.6} ${x + sway} ${y - H} C${x + W * 0.3 + sway} ${y - H * 0.6} ${x + W * 1.1} ${y - H * 0.45} ${x + W} ${y} Q${x} ${y + W * 0.35} ${x - W} ${y} Z`} fill={col} />;
  };
  return <g>{layer(1, "#e8423f", 0)}{layer(0.74, "#ff8a2a", 1.3)}{layer(0.46, "#ffd23f", 2.1)}</g>;
};

const Smoke: React.FC<{ x: number; y: number; t: number; o: number }> = ({ x, y, t, o }) => (
  <g opacity={o}>
    {[0, 1, 2, 3].map((i) => {
      const ph = (t * 0.4 + i * 0.25) % 1;
      return <circle key={i} cx={x + 20 * Math.sin(ph * 6 + i)} cy={y - ph * 170} r={16 + ph * 30} fill="#9aa3b2" opacity={0.55 * (1 - ph)} />;
    })}
  </g>
);

// ---------------------------------------------------------------- Verbrennungsdreieck
const Dreieck: React.FC<TP> = ({ t, T }) => {
  const [tA, tB, tC, tD] = T;
  const a = on(t, tA, 0.6), b = on(t, tB, 0.6), c = on(t, tC, 0.6);
  const br = interpolate(t, [tD, tD + 1.0], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const cx = 500, top = 70, base = 590, half = 300;
  const L = [cx - half, base], R = [cx + half, base], Tp = [cx, top];
  // Flamme: klein bei 2 Seiten, voll bei 3, aus nach dem Bruch
  const fire = c * (1 - on(t, tD + 0.3, 0.7));
  const ember = Math.min(a, b) * 0.18;
  const side = (p: number[], q: number[], k: number, col: string) => {
    const x2 = p[0] + (q[0] - p[0]) * k, y2 = p[1] + (q[1] - p[1]) * k;
    return k > 0 ? <path d={`M${p[0]} ${p[1]} L${x2} ${y2}`} stroke={col} strokeWidth={34} strokeLinecap="round" /> : null;
  };
  return (
    <g>
      <rect x={20} y={20} width={1400} height={660} rx={34} fill="#14213a" stroke="#9fb2cc" strokeWidth={6} />
      {/* Brennstoff: links */}
      {side(L, Tp, a, "#a8703f")}
      {/* Sauerstoff: rechts */}
      {side(Tp, R, b, GAS)}
      {/* Wärme: unten, fliegt beim Bruch weg */}
      <g transform={`translate(0 ${br * 240}) rotate(${br * 18} ${cx} ${base})`} opacity={1 - br}>
        {side(L, R, c, RED)}
      </g>
      <Flame x={cx} y={base - 70} h={Math.max(ember, fire) * 300} t={t} />
      <Smoke x={cx} y={base - 90} t={t} o={on(t, tD + 0.5, 0.6)} />
      {/* Beschriftung */}
      <Txt x={cx - 190} y={320} size={44} fill="#e0b083" anchor="end" opacity={a}>Brennstoff</Txt>
      <Txt x={cx - 190} y={362} size={28} fill={C.soft} anchor="end" opacity={a}>Holz, Papier, Öl</Txt>
      <Txt x={cx + 190} y={320} size={44} fill={GAS} anchor="start" opacity={b}>Sauerstoff</Txt>
      <Txt x={cx + 190} y={362} size={28} fill={C.soft} anchor="start" opacity={b}>aus der Luft</Txt>
      <Txt x={cx} y={base + 64} size={44} fill="#ff7a6e" opacity={c * (1 - br)}>Wärme</Txt>
      {/* Rechts: Gleichung */}
      <g opacity={c}>
        <Txt x={1170} y={200} size={40} fill={C.white}>Alle drei da?</Txt>
        <Txt x={1170} y={264} size={60} fill={fire > 0.5 ? "#ff8a2a" : C.muted}>Feuer!</Txt>
      </g>
      <g opacity={on(t, tD + 0.4)}>
        <Txt x={1170} y={400} size={40} fill={C.white}>Eine Seite weg?</Txt>
        <Txt x={1170} y={464} size={60} fill={C.green}>Feuer aus</Txt>
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- Löscher im Schnitt
const Schnitt: React.FC<TP> = ({ t, T }) => {
  const [tA, tB, tC, tD] = T;
  const pin = on(t, tA, 0.6);
  const lever = on(t, tB, 0.35);
  const flow = on(t, tC, 0.4);
  const spray = on(t, tD, 0.6);
  const level = interpolate(t, [tC, tD + 6], [300, 520], clamp);
  const fireH = interpolate(t, [tD + 0.4, tD + 2.6], [230, 0], clamp);
  const bx = 330, bw = 250, btop = 230, bbot = 650;
  const cx = bx + bw / 2;
  const nozzle = [1010, 380];
  return (
    <g>
      <rect x={20} y={20} width={1400} height={660} rx={34} fill="#14213a" stroke="#9fb2cc" strokeWidth={6} />
      <clipPath id="flbody"><rect x={bx + 14} y={btop + 14} width={bw - 28} height={bbot - btop - 28} rx={50} /></clipPath>
      {/* Behälter */}
      <rect x={bx} y={btop} width={bw} height={bbot - btop} rx={62} fill={RED} stroke={INK} strokeWidth={8} />
      <rect x={bx + 14} y={btop + 14} width={bw - 28} height={bbot - btop - 28} rx={50} fill="#1c2a44" />
      <g clipPath="url(#flbody)">
        {/* Gaspolster */}
        <rect x={bx} y={btop} width={bw} height={level - btop} fill="#24406a" />
        {Array.from({ length: 12 }).map((_, i) => (
          <circle key={i} cx={bx + 30 + rx(i) * (bw - 60) + 8 * Math.sin(t * 7 + i)} cy={btop + 24 + ry(i) * Math.max(10, level - btop - 40) + 6 * Math.cos(t * 6 + i)} r={8} fill={GAS} opacity={0.9} />
        ))}
        {/* Pulver */}
        <rect x={bx} y={level} width={bw} height={bbot - level} fill={POWDER} />
        {Array.from({ length: 40 }).map((_, i) => (
          <circle key={i} cx={bx + 20 + rx(i + 3) * (bw - 40)} cy={level + 12 + ry(i + 5) * (bbot - level - 20)} r={4} fill="#d8c49a" />
        ))}
        {/* Druckpfeile aufs Pulver */}
        <g opacity={flow}>
          {[-1, 0, 1].map((k) => {
            const y = level - 50 + 10 * Math.sin(t * 8 + k);
            return <path key={k} d={`M${cx + k * 70} ${y} v30 m-16 -14 l16 16 l16 -16`} stroke={C.yellow} strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" />;
          })}
        </g>
      </g>
      {/* Steigrohr */}
      <rect x={cx - 13} y={btop - 30} width={26} height={bbot - btop - 10} fill="#0e1a30" stroke={STEEL} strokeWidth={5} />
      {flow > 0 && Array.from({ length: 10 }).map((_, i) => {
        const ph = (t * 1.6 + i / 10) % 1;
        return <circle key={i} cx={cx} cy={bbot - 40 - ph * (bbot - btop + 10)} r={7} fill={POWDER} opacity={flow} />;
      })}
      {/* Kopf, Ventil, Hebel */}
      <rect x={cx - 50} y={btop - 70} width={100} height={78} rx={12} fill="#4a556d" stroke={INK} strokeWidth={6} />
      <g transform={`rotate(${-14 + lever * 14} ${cx - 40} ${btop - 74})`}>
        <rect x={cx - 50} y={btop - 92} width={190} height={24} rx={10} fill="#2b3346" stroke={INK} strokeWidth={5} />
      </g>
      <rect x={cx - 50} y={btop - 130} width={150} height={22} rx={10} fill="#2b3346" stroke={INK} strokeWidth={5} />
      {/* Sicherungsstift */}
      <g transform={`translate(${pin * 160} ${-pin * 90})`} opacity={1 - on(t, tA + 0.5, 0.4)}>
        <path d={`M${cx + 60} ${btop - 108} v34`} stroke={C.yellow} strokeWidth={8} strokeLinecap="round" />
        <circle cx={cx + 92} cy={btop - 92} r={24} fill="none" stroke={C.yellow} strokeWidth={8} />
      </g>
      {/* Manometer */}
      <circle cx={cx - 82} cy={btop - 30} r={30} fill="#f7f4ed" stroke={INK} strokeWidth={5} />
      <path d={`M${cx - 104} ${btop - 30} a22 22 0 0 1 22 -22`} stroke={C.green} strokeWidth={8} fill="none" />
      <path d={`M${cx - 82} ${btop - 30} l${-14 + flow * 6} ${-12 + flow * 4}`} stroke={INK} strokeWidth={5} strokeLinecap="round" />
      {/* Schlauch */}
      <path d={`M${cx + 50} ${btop - 40} C${cx + 240} ${btop - 40} ${cx + 200} 470 760 470 S ${nozzle[0] - 120} ${nozzle[1]} ${nozzle[0]} ${nozzle[1]}`} stroke="#222a3a" strokeWidth={26} fill="none" strokeLinecap="round" />
      <rect x={nozzle[0] - 10} y={nozzle[1] - 16} width={46} height={32} rx={6} fill="#4a556d" stroke={INK} strokeWidth={4} />
      {/* Pulverwolke */}
      {spray > 0 && Array.from({ length: 34 }).map((_, i) => {
        const ph = (t * 1.1 + i / 34) % 1;
        const x = nozzle[0] + 40 + ph * 300;
        const y = nozzle[1] + (ry(i) - 0.35) * ph * 260 + ph * ph * 120;
        return <circle key={i} cx={x} cy={y} r={10 + ph * 26} fill={POWDER} opacity={spray * 0.75 * (1 - ph * 0.6)} />;
      })}
      {/* Feuer */}
      <path d="M1150 640 h220" stroke="#a8703f" strokeWidth={22} strokeLinecap="round" />
      <Flame x={1260} y={630} h={fireH} t={t} />
      <Smoke x={1260} y={600} t={t} o={on(t, tD + 2.0, 0.6)} />
      {/* Beschriftungen */}
      <g opacity={on(t, tC, 0.5)}>
        <Txt x={bx - 24} y={btop + 60} size={36} fill={GAS} anchor="end">Stickstoff</Txt>
        <Txt x={bx - 24} y={btop + 100} size={28} fill={C.soft} anchor="end">drückt mit 15 bar</Txt>
        <Txt x={bx - 24} y={560} size={36} fill={POWDER} anchor="end">Pulver</Txt>
        <Txt x={cx + 150} y={560} size={34} fill={C.yellow} anchor="start">Steigrohr</Txt>
        <path d={`M${cx + 144} 548 H${cx + 22}`} stroke={C.yellow} strokeWidth={5} />
      </g>
      <Txt x={cx + 170} y={btop - 140} size={32} fill={C.yellow} anchor="start" opacity={pin * (1 - on(t, tB + 0.8, 0.5))}>Sicherung</Txt>
    </g>
  );
};

// ---------------------------------------------------------------- Fettbrand
const Pot: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g>
    <path d={`M${x - 150} ${y - 110} H${x + 150} V${y - 10} Q${x + 150} ${y + 10} ${x + 130} ${y + 10} H${x - 130} Q${x - 150} ${y + 10} ${x - 150} ${y - 10} Z`} fill="#3b4355" stroke={INK} strokeWidth={7} />
    <rect x={x - 150} y={y - 110} width={300} height={30} fill={OIL} />
    <path d={`M${x + 150} ${y - 90} h70`} stroke={INK} strokeWidth={16} strokeLinecap="round" />
  </g>
);

const Fett: React.FC<TP> = ({ t, T }) => {
  const [tA, tB, tC, tD] = T;
  const burn = on(t, tA, 0.5);
  const pour = on(t, tB, 0.5);
  const boom = interpolate(t, [tC, tC + 0.7], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const boomFade = 1 - on(t, tC + 1.4, 1.2);
  const lid = interpolate(t, [tD, tD + 0.6], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const out = on(t, tD + 0.6, 0.8);
  const L = 380, Rx = 1040, PY = 560;
  return (
    <g>
      <rect x={20} y={20} width={1400} height={660} rx={34} fill="#14213a" stroke="#9fb2cc" strokeWidth={6} />
      <path d="M720 40 V660" stroke="#9fb2cc" strokeWidth={4} strokeDasharray="14 12" opacity={0.6} />
      {/* Herd */}
      {[L, Rx].map((x) => <rect key={x} x={x - 220} y={PY + 10} width={440} height={60} rx={10} fill="#2b3346" stroke={INK} strokeWidth={5} />)}
      {[L, Rx].map((x) => <rect key={"p" + x} x={x - 160} y={PY} width={320} height={14} rx={6} fill={x === Rx && out > 0.5 ? "#4a556d" : "#e8423f"} />)}

      {/* Links: Wasser */}
      <Pot x={L} y={PY} />
      <Flame x={L} y={PY - 110} h={burn * 170 * (1 + boom * boomFade * 0.6)} t={t} w={110} />
      {/* Becher */}
      <g transform={`translate(${L + 150 - pour * 80} ${120 + pour * 40}) rotate(${pour * 120})`} opacity={1 - on(t, tC + 0.4, 0.4)}>
        <path d="M-40 -60 H40 L32 50 H-32 Z" fill="#cfe6ff" stroke={INK} strokeWidth={5} />
        <rect x={-36} y={-20} width={70} height={60} fill="#4c8cf0" opacity={1 - pour * 0.8} />
      </g>
      {pour > 0.6 && t < tC + 0.2 && Array.from({ length: 8 }).map((_, i) => {
        const ph = (t * 2.2 + i / 8) % 1;
        return <ellipse key={i} cx={L + 40 + 10 * Math.sin(i)} cy={180 + ph * 280} rx={9} ry={14} fill="#4c8cf0" />;
      })}
      {/* Feuerball */}
      <clipPath id="flleft"><rect x={20} y={20} width={698} height={660} rx={34} /></clipPath>
      {boom > 0 && (
        <g opacity={boomFade} clipPath="url(#flleft)">
          {Array.from({ length: 16 }).map((_, i) => {
            const ang = (i / 16) * Math.PI * 1.1 + Math.PI * 0.95;
            const d = boom * (150 + rx(i) * 140);
            return <circle key={i} cx={L + Math.cos(ang) * d} cy={PY - 200 + Math.sin(ang) * d * 0.9} r={40 + boom * (30 + ry(i) * 40)} fill={i % 3 === 0 ? "#ffd23f" : i % 3 === 1 ? "#ff8a2a" : "#e8423f"} opacity={0.85} />;
          })}
          <circle cx={L} cy={PY - 220} r={boom * 150} fill="#ffd23f" opacity={0.7} />
        </g>
      )}
      <Txt x={L} y={90} size={46} fill={C.red} opacity={on(t, tC + 0.3)}>Fettexplosion!</Txt>
      <Txt x={L} y={650} size={34} fill={C.white} opacity={pour}>Wasser: niemals!</Txt>

      {/* Rechts: Deckel */}
      <Pot x={Rx} y={PY} />
      <Flame x={Rx} y={PY - 110} h={burn * 170 * (1 - out)} t={t + 1.7} w={110} />
      <Smoke x={Rx} y={PY - 130} t={t} o={out * (1 - on(t, tD + 4, 1))} />
      <g transform={`translate(0 ${-330 * (1 - lid)})`} opacity={on(t, tD - 0.2, 0.3)}>
        <path d={`M${Rx - 165} ${PY - 112} Q${Rx} ${PY - 190} ${Rx + 165} ${PY - 112} Z`} fill="#8a93a6" stroke={INK} strokeWidth={7} />
        <rect x={Rx - 26} y={PY - 176} width={52} height={24} rx={8} fill={INK} />
      </g>
      <Txt x={Rx} y={90} size={46} fill={C.green} opacity={out}>Feuer aus</Txt>
      <Txt x={Rx} y={650} size={34} fill={C.white} opacity={on(t, tD, 0.4)}>Deckel drauf, Herd aus</Txt>
    </g>
  );
};

import React from "react";
import { interpolate, Easing } from "remotion";
import { C, Chip, FONT, KineticText, PopIn, Sfx, useAt, useScene, useT } from "./ui";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const INK = "#11151d";
const GLASS = "#8fd3e8";
const IR = "#ff4f7a";
const WATER = "#4c9cf0";

/** Regensensor.
 *  mode "strahl":  Schnitt durch die Frontscheibe. Infrarot-LED leuchtet (led_at) → trockene Scheibe spiegelt alles zurück,
 *                  Totalreflexion (reflect_at) → Tropfen landen, Licht entweicht, Fotodiode bekommt weniger (drop_at)
 *                  → Wischer fährt drüber, Messwert wieder voll (wipe_at)
 *  mode "wischer": Frontscheibe von vorne. Trocken, Wischer aus (dry_at) → Nieselregen, Intervall (drizzle_at)
 *                  → Starkregen, Dauerwischen (rain_at) → Regen vorbei, Wischer aus (stop_at)
 *  optional: steps (Texte der Schritt-Chips) */
export const RegensensorScene: React.FC<{ s: any }> = ({ s }) => {
  const { v } = useScene();
  const at = useAt();
  const t = useT();
  const mode: "strahl" | "wischer" = s.mode || "strahl";
  const conf = {
    strahl: { c: [s.led_at, s.reflect_at, s.drop_at, s.wipe_at], f: [0.1, 0.3, 0.5, 0.75], st: ["Infrarot-LED leuchtet", "Trocken: Die Scheibe spiegelt alles", "Tropfen: Licht entweicht", "Wischer an, Scheibe frei"], sfx: ["pop", "ding", "pop", "whoosh"], good: [1, 3], bad: [2] },
    wischer: { c: [s.dry_at, s.drizzle_at, s.rain_at, s.stop_at], f: [0.1, 0.3, 0.55, 0.8], st: ["Trocken: Wischer aus", "Ein paar Tropfen: Intervall", "Starker Regen: Dauerwischen", "Regen vorbei: Wischer aus"], sfx: ["pop", "pop", "whoosh", "ding"], good: [3], bad: [] },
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
          {mode === "strahl" ? <Strahl t={t} T={times} /> : <Wischer t={t} T={times} />}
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

/** Wassertropfen (halbe Linse) auf einer Fläche bei y */
const Drop: React.FC<{ x: number; y: number; r: number; o?: number }> = ({ x, y, r, o = 1 }) =>
  r < 1 ? null : <path d={`M${x - r} ${y} A${r} ${r * 0.75} 0 0 1 ${x + r} ${y} Z`} fill={WATER} stroke="#cfe6ff" strokeWidth={3} opacity={o} />;

// ---------------------------------------------------------------- Strahl im Glas
const Strahl: React.FC<TP> = ({ t, T }) => {
  const [tA, tB, tC, tD] = T;
  const gTop = 250, gBot = 370;
  // Zickzack unter 45 Grad: LED → Außenseite → Innenseite → Außenseite → Fotodiode
  const P = [[380, 480], [610, gTop], [730, gBot], [850, gTop], [1080, 480]];
  const seg = P.slice(1).map((p, i) => Math.hypot(p[0] - P[i][0], p[1] - P[i][1]));
  const total = seg.reduce((a, b) => a + b, 0);
  const draw = interpolate(t, [tA + 0.2, tA + 1.4], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const drop = interpolate(t, [tC, tC + 0.6], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.6)) });
  const wipeX = interpolate(t, [tD, tD + 1.1], [-120, 1260], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const wiped = (x: number) => (t >= tD && wipeX > x ? 1 : 0);
  // Tropfen an den beiden Messpunkten (+ ein paar daneben)
  const drops = [[610, 34], [850, 30], [470, 20], [990, 22], [300, 16]];
  const wet1 = drop * (1 - wiped(610)), wet2 = drop * (1 - wiped(850));
  // Lichtstärke je Abschnitt
  const k1 = 1 - 0.5 * wet1;
  const k2 = k1 * (1 - 0.5 * wet2);
  const strength = [1, k1, k1, k2];
  const meter = draw * k2;
  const meterCol = meter > 0.8 ? C.green : meter > 0.4 ? C.yellow : C.red;
  // Wischerstatus
  const wiperOn = t >= tC + 0.9;
  const pulse = 0.5 + 0.5 * Math.sin(t * 7);

  let acc = 0;
  return (
    <g>
      <rect x={20} y={20} width={1400} height={660} rx={34} fill="#14213a" stroke="#9fb2cc" strokeWidth={6} />
      <clipPath id="rsbox"><rect x={20} y={20} width={1400} height={660} rx={34} /></clipPath>
      <g clipPath="url(#rsbox)">
        {/* Außen / innen */}
        <rect x={20} y={20} width={1150} height={gTop - 20} fill="#1d3354" />
        <Txt x={60} y={80} size={34} fill={C.soft} anchor="start">AUSSEN</Txt>
        <Txt x={60} y={gBot + 60} size={34} fill={C.soft} anchor="start">INNEN</Txt>
        {/* Regen fällt */}
        {t >= tC - 0.6 && t < tD + 0.4 && Array.from({ length: 14 }).map((_, i) => {
          const ph = (t * 1.3 + rx(i)) % 1;
          return <path key={i} d={`M${60 + rx(i * 3) * 1080} ${40 + ph * 190} v26`} stroke={WATER} strokeWidth={5} strokeLinecap="round" opacity={0.7 * on(t, tC - 0.6, 0.4) * (1 - on(t, tD, 0.4))} />;
        })}
        {/* Scheibe */}
        <rect x={20} y={gTop} width={1150} height={gBot - gTop} fill={GLASS} opacity={0.35} />
        <path d={`M20 ${gTop} H1170 M20 ${gBot} H1170`} stroke={GLASS} strokeWidth={6} />
        <Txt x={1150} y={gTop + 72} size={32} fill="#d8f2fa" anchor="end">Frontscheibe</Txt>
        {/* Schwarzdruck + Sensorgehäuse */}
        <rect x={330} y={gBot} width={800} height={14} fill="#05070b" />
        <path d={`M330 ${gBot + 14} H1130 V560 Q1130 590 1100 590 H360 Q330 590 330 560 Z`} fill="#2b3346" stroke={INK} strokeWidth={6} />
        <Txt x={730} y={570} size={30} fill={C.soft}>Regensensor</Txt>
        {/* Optik-Keil */}
        <path d={`M560 ${gBot + 14} L730 ${gBot + 100} L900 ${gBot + 14} Z`} fill={GLASS} opacity={0.18} />
        {/* LED */}
        <circle cx={P[0][0]} cy={P[0][1]} r={26} fill={draw > 0 ? IR : "#5a2333"} stroke={INK} strokeWidth={5} />
        {draw > 0 && <circle cx={P[0][0]} cy={P[0][1]} r={40 + 8 * pulse} fill={IR} opacity={0.25} />}
        <Txt x={P[0][0]} y={P[0][1] + 70} size={28} fill={IR} opacity={on(t, tA)}>Infrarot-LED</Txt>
        {/* Fotodiode */}
        <rect x={P[4][0] - 26} y={P[4][1] - 20} width={52} height={40} rx={8} fill={meter > 0.05 ? "#ffd23f" : "#4a556d"} opacity={0.4 + 0.6 * meter} stroke={INK} strokeWidth={5} />
        <Txt x={P[4][0]} y={P[4][1] + 70} size={28} fill="#ffd23f" opacity={on(t, tA + 1.0)}>Fotodiode</Txt>
        {/* Strahl */}
        {seg.map((L, i) => {
          const a = acc; acc += L;
          const part = Math.max(0, Math.min(1, (draw * total - a) / L));
          if (part <= 0) return null;
          const [x1, y1] = P[i], [x2, y2] = P[i + 1];
          const xe = x1 + (x2 - x1) * part, ye = y1 + (y2 - y1) * part;
          return <path key={i} d={`M${x1} ${y1} L${xe} ${ye}`} stroke={IR} strokeWidth={4 + 10 * strength[i]} strokeLinecap="round" opacity={0.35 + 0.65 * strength[i]} />;
        })}
        {/* Totalreflexion: Ringe an den Spiegelpunkten */}
        {[P[1], P[3]].map((p, i) => (
          <circle key={i} cx={p[0]} cy={p[1]} r={24 + 10 * pulse} fill="none" stroke={C.yellow} strokeWidth={5} opacity={on(t, tB, 0.4) * (1 - on(t, tC, 0.3)) + on(t, tD + 1.0, 0.4)} />
        ))}
        <Txt x={730} y={210} size={34} fill={C.yellow} opacity={on(t, tB, 0.4) * (1 - on(t, tC - 0.3, 0.3))}>Trocken: Glas spiegelt wie ein Spiegel</Txt>
        {/* Entweichendes Licht in den Tropfen */}
        {[[P[1], wet1], [P[3], wet2]].map(([p, w]: any, i) => w > 0.05 && (
          <g key={i} opacity={w}>
            <path d={`M${p[0]} ${p[1]} L${p[0] + 70} ${p[1] - 120}`} stroke={IR} strokeWidth={9} strokeLinecap="round" opacity={0.8} />
            <path d={`M${p[0]} ${p[1]} L${p[0] + 20} ${p[1] - 110}`} stroke={IR} strokeWidth={6} strokeLinecap="round" opacity={0.5} />
          </g>
        ))}
        <Txt x={730} y={100} size={34} fill="#ff9db4" opacity={on(t, tC + 0.5, 0.4) * (1 - on(t, tD, 0.3))}>Wasser lässt Licht nach draußen</Txt>
        {/* Tropfen */}
        {drops.map(([x, r], i) => <Drop key={i} x={x} y={gTop} r={r * drop * (1 - wiped(x)) * (i < 2 ? 1 : interpolate(t, [tC + 0.2 * i, tC + 0.2 * i + 0.4], [0, 1], clamp))} />)}
        {/* Wischerblatt */}
        {t >= tD && t < tD + 1.3 && (
          <g transform={`translate(${wipeX} 0)`}>
            <rect x={-18} y={gTop - 70} width={36} height={70} rx={8} fill="#1a1f2b" stroke={INK} strokeWidth={4} />
            <rect x={-6} y={gTop - 150} width={12} height={84} fill="#4a556d" />
          </g>
        )}
      </g>
      {/* Messanzeige rechts */}
      <rect x={1200} y={60} width={190} height={580} rx={24} fill="#0e1830" stroke="#9fb2cc" strokeWidth={4} />
      <Txt x={1295} y={110} size={28} fill={C.soft}>Licht an der</Txt>
      <Txt x={1295} y={142} size={28} fill={C.soft}>Fotodiode</Txt>
      <rect x={1250} y={170} width={90} height={340} rx={14} fill="#1c2a44" />
      <rect x={1250} y={170 + 340 * (1 - meter)} width={90} height={340 * meter} rx={14} fill={meterCol} />
      <Txt x={1295} y={560} size={44} fill={meterCol}>{Math.round(meter * 100)} %</Txt>
      <Txt x={1295} y={610} size={26} fill={wiperOn ? C.green : C.muted}>{wiperOn ? "WISCHER AN" : "WISCHER AUS"}</Txt>
    </g>
  );
};

// ---------------------------------------------------------------- Frontscheibe mit Wischer
const PIV = [560, 660];
const LEN = 600;
const A0 = 4, A1 = 118; // Ruhelage und Endlage in Grad
type Cycle = { c: number; d: number };

const Wischer: React.FC<TP> = ({ t, T }) => {
  const [tA, tB, tC, tD] = T;
  // Wischzyklen: Intervall ab tB, Dauerwischen ab tC, nach tD noch einmal zu Ende wischen
  const cycles: Cycle[] = React.useMemo(() => {
    const out: Cycle[] = [];
    for (let c = tB + 0.8; c < tC; c += 3.0) out.push({ c, d: 1.4 });
    let c = Math.max(tC + 0.2, out.length ? out[out.length - 1].c + 1.4 : tC);
    for (; c < tD + 0.4; c += 0.95) out.push({ c, d: 0.95 });
    return out;
  }, [tB, tC, tD]);
  const ang = (() => {
    for (const cy of cycles) {
      if (t >= cy.c && t < cy.c + cy.d) {
        const p = (t - cy.c) / cy.d;
        const k = p < 0.5 ? p * 2 : (1 - p) * 2;
        return A0 + (A1 - A0) * Easing.inOut(Easing.sin)(k);
      }
    }
    return A0;
  })();
  // Tropfen: Nieselregen ab tB, Starkregen ab tC, Ende bei tD
  const drops = React.useMemo(() => {
    const out: { s: number; x: number; y: number; r: number; f: number; clear: number }[] = [];
    let i = 0;
    const add = (from: number, to: number, rate: number, big: number) => {
      for (let s = from; s < to; s += 1 / rate, i++) {
        // Punkt im Wischfeld (Halbkreisring um den Drehpunkt)
        const a = A0 + 6 + rx(i) * (A1 - A0 - 10);
        const d = 230 + ry(i) * (LEN - 260);
        const x = PIV[0] + Math.cos((a * Math.PI) / 180) * d;
        const y = PIV[1] - Math.sin((a * Math.PI) / 180) * d;
        if (y < 130 || y > 600 || x < 150 || x > 1170) continue;
        const f = (a - A0) / (A1 - A0);
        // Wann wischt der Wischer über diesen Punkt?
        let clear = 1e9;
        for (const cy of cycles) {
          const up = cy.c + (cy.d / 2) * f, down = cy.c + cy.d - (cy.d / 2) * f;
          if (up > s) { clear = up; break; }
          if (down > s) { clear = down; break; }
        }
        out.push({ s, x, y, r: 10 + rx(i * 7) * big, f, clear });
      }
    };
    add(tB, tC, 4, 8);
    add(tC, tD, 30, 12);
    return out;
  }, [tB, tC, tD, cycles]);
  const raining = t >= tB && t < tD;
  const level = t >= tD + 0.8 ? 0 : t >= tC ? 2 : t >= tB ? 1 : 0;
  const labels = ["AUS", "INTERVALL", "SCHNELL"];
  const sensorRing = on(t, tB, 0.4) * (1 - on(t, tD + 2, 0.6));
  const rad = (ang * Math.PI) / 180;
  const tipX = PIV[0] + Math.cos(rad) * LEN, tipY = PIV[1] - Math.sin(rad) * LEN;

  return (
    <g>
      <rect x={20} y={20} width={1400} height={660} rx={34} fill="#14213a" stroke="#9fb2cc" strokeWidth={6} />
      {/* Karosserie + Scheibe */}
      <path d="M60 660 L150 610 H1170 L1260 660 Z" fill="#2b3346" />
      <clipPath id="rswin"><path d="M250 110 H1070 Q1110 110 1120 150 L1170 600 H150 L200 150 Q210 110 250 110 Z" /></clipPath>
      <path d="M250 110 H1070 Q1110 110 1120 150 L1170 600 H150 L200 150 Q210 110 250 110 Z" fill="#1d3354" stroke="#05070b" strokeWidth={14} />
      <g clipPath="url(#rswin)">
        <rect x={140} y={100} width={1040} height={510} fill={raining ? "#22385a" : "#2a4a72"} />
        {/* Regenstreifen im Hintergrund */}
        {raining && Array.from({ length: level === 2 ? 26 : 8 }).map((_, i) => {
          const ph = (t * (level === 2 ? 2.4 : 1.4) + rx(i)) % 1;
          return <path key={i} d={`M${170 + rx(i * 5) * 980} ${100 + ph * 520} v22`} stroke="#9cc6f5" strokeWidth={3} opacity={0.35} />;
        })}
        {/* Tropfen auf der Scheibe */}
        {drops.map((d, i) => {
          if (t < d.s || t >= d.clear) return null;
          const g = on(t, d.s, 0.15);
          return <ellipse key={i} cx={d.x} cy={d.y} rx={d.r * g} ry={d.r * 1.15 * g} fill={WATER} stroke="#cfe6ff" strokeWidth={2} opacity={0.85} />;
        })}
        {/* Wischerarm */}
        <path d={`M${PIV[0]} ${PIV[1]} L${tipX} ${tipY}`} stroke="#0b0e14" strokeWidth={16} strokeLinecap="round" />
        <path d={`M${PIV[0] + Math.cos(rad) * 120} ${PIV[1] - Math.sin(rad) * 120} L${tipX} ${tipY}`} stroke="#3a4254" strokeWidth={8} strokeLinecap="round" />
      </g>
      {/* Sensor hinter dem Spiegel */}
      <rect x={600} y={112} width={120} height={70} rx={10} fill="#05070b" />
      <rect x={640} y={182} width={40} height={30} fill="#05070b" />
      <rect x={600} y={208} width={120} height={44} rx={14} fill="#3a4254" stroke="#05070b" strokeWidth={4} />
      <circle cx={660} cy={147} r={44 + 6 * Math.sin(t * 6)} fill="none" stroke={C.yellow} strokeWidth={6} opacity={sensorRing} />
      <Txt x={760} y={160} size={30} fill={C.yellow} anchor="start" opacity={sensorRing}>Sensor</Txt>
      {/* Wischstufe rechts */}
      <rect x={1210} y={150} width={190} height={400} rx={24} fill="#0e1830" stroke="#9fb2cc" strokeWidth={4} />
      <Txt x={1305} y={200} size={28} fill={C.soft}>Wischer</Txt>
      {labels.map((l, i) => {
        const act = i === level && t >= tA;
        return (
          <g key={l}>
            <rect x={1228} y={230 + i * 100} width={154} height={76} rx={16} fill={act ? (i === 0 ? C.muted : i === 1 ? C.yellow : C.green) : "#1c2a44"} />
            <Txt x={1305} y={280 + i * 100} size={i === 1 ? 24 : 30} fill={act ? C.ink : C.soft}>{l}</Txt>
          </g>
        );
      })}
    </g>
  );
};

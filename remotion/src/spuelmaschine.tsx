import React from "react";
import { interpolate, interpolateColors, Easing } from "remotion";
import { C, Chip, FONT, KineticText, PopIn, Sfx, useAt, useScene, useT } from "./ui";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
/** Stützstellen streng steigend machen (Cues können eng beieinander liegen) */
const mono = (xs: number[]) => xs.reduce<number[]>((o, x, i) => { o.push(i ? Math.max(x, o[i - 1] + 0.01) : x); return o; }, []);
const INK = "#11151d";
const WATER = "#4fb4ff";
const DIRTY = "#a5824a";
const LIME = "#ff9f43";
const NA = "#28d6ba";
const IR = "#ff4d6d";

/** Spülmaschine.
 *  mode "kreislauf": Schnitt durch die Maschine. Wasser läuft ein (fill_at) → Umwälzpumpe, Sprüharme drehen per Rückstoß (pump_at)
 *                    → Wasser tropft durchs Sieb zurück, Krümel bleiben hängen (sieve_at) → abpumpen, frisches Wasser (swap_at)
 *  mode "sensor":    Trübungssensor: Infrarotlicht durchs Wasser (light_at) → trüb: abpumpen (cloudy_at) → klar: weiterbenutzen (clear_at)
 *  mode "salz":      Ionenaustauscher als Parkplatz: Calcium kommt an (hard_at) → Tausch gegen Natrium (swap_at)
 *                    → alles besetzt (full_at) → Salzwasser macht die Plätze frei (salt_at)
 *  optional: steps (Texte, 4 bzw. 3) */
export const SpuelmaschineScene: React.FC<{ s: any }> = ({ s }) => {
  const { v } = useScene();
  const at = useAt();
  const t = useT();
  const mode: "kreislauf" | "sensor" | "salz" = s.mode || "kreislauf";
  const conf = {
    kreislauf: { c: [s.fill_at, s.pump_at, s.sieve_at, s.swap_at], f: [0.08, 0.25, 0.62, 0.85], st: ["Wasser läuft ein", "Pumpe drückt es in die Sprüharme", "Zurück durchs Sieb", "Raus damit, frisches rein"], sfx: ["whoosh", "roll", "tick", "ding"] },
    sensor: { c: [s.light_at, s.cloudy_at, s.clear_at], f: [0.3, 0.55, 0.78], st: ["Licht durchs Spülwasser", "Trüb: abpumpen", "Klar: weiterbenutzen"], sfx: ["scan", "thud", "ding"] },
    salz: { c: [s.hard_at, s.swap_at, s.full_at, s.salt_at], f: [0.15, 0.4, 0.65, 0.78], st: ["Calcium kommt an", "Calcium rein, Natrium raus", "Alles besetzt", "Salzwasser macht Platz"], sfx: ["whoosh", "pop", "thud", "ding"] },
  }[mode];
  const times = conf.c.map((c: any, i: number) => at(c, conf.f[i]));
  const steps: string[] = s.steps || conf.st;
  let cur = -1;
  times.forEach((x, i) => { if (t >= x) cur = i; });
  const n = times.length;
  const bad = (mode === "sensor" && cur === 1) || (mode === "salz" && cur === 2);
  const good = cur === n - 1;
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
          {mode === "kreislauf" ? <Kreislauf t={t} T={times} /> : mode === "sensor" ? <Sensor t={t} T={times} /> : <Salz t={t} T={times} />}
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

const on = (t: number, x: number, len = 0.5) => interpolate(t, [x, x + len], [0, 1], clamp);

// ---------------------------------------------------------------- Kreislauf
const Plate: React.FC<{ x: number; y: number; dirt: number; i: number }> = ({ x, y, dirt, i }) => (
  <g transform={`translate(${x},${y}) rotate(10)`}>
    <ellipse cx={0} cy={0} rx={17} ry={66} fill="#f7f4ed" stroke={INK} strokeWidth={4} />
    <ellipse cx={4} cy={0} rx={8} ry={42} fill="#e1e6ee" />
    <g opacity={dirt}>
      <ellipse cx={2} cy={-18 + (i % 3) * 14} rx={9} ry={15} fill="#b5482f" />
      <circle cx={-3} cy={24 - (i % 2) * 10} r={6} fill="#7d8f35" />
    </g>
  </g>
);

const Cup: React.FC<{ x: number; y: number; col: string; dirt: number }> = ({ x, y, col, dirt }) => (
  <g transform={`translate(${x},${y})`}>
    <path d="M34 -24 q 28 2 26 24 q -2 20 -28 18" fill="none" stroke={INK} strokeWidth={17} />
    <path d="M34 -24 q 28 2 26 24 q -2 20 -28 18" fill="none" stroke={col} strokeWidth={9} />
    <path d="M-30 -42 h60 l10 84 h-80 z" fill={col} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    <path d="M-26 20 q 14 -16 30 -2 t 30 -4 l 4 26 h -70 z" fill="#5b3a22" opacity={0.75 * dirt} />
  </g>
);

const Arm: React.FC<{ x: number; y: number; half: number; rot: number; k: number; t: number; up: number; col: string }> = ({ x, y, half, rot, k, t, up, col }) => {
  const c = Math.cos(rot);
  const L = half * (0.3 + 0.7 * Math.abs(c));
  return (
    <g>
      {k > 0 && [-0.92, -0.55, 0.55, 0.92].map((p, i) => {
        const nx = x + p * L;
        const lean = -Math.sign(p) * 26 * Math.sign(c || 1);
        return (
          <g key={i} opacity={k}>
            <path d={`M${nx} ${y - 10} L${nx + lean} ${y - up}`} stroke={col} strokeWidth={5} strokeLinecap="round" strokeDasharray="20 16" strokeDashoffset={-t * 260} opacity={0.9} />
            <path d={`M${nx} ${y - 10} L${nx + lean * 2} ${y - up * 0.8}`} stroke={col} strokeWidth={3} strokeLinecap="round" strokeDasharray="10 18" strokeDashoffset={-t * 300} opacity={0.7} />
          </g>
        );
      })}
      <rect x={x - L} y={y - 13} width={L * 2} height={26} rx={13} fill="#b9c4d6" stroke={INK} strokeWidth={5} />
      {[-0.92, -0.55, 0.55, 0.92].map((p, i) => <circle key={i} cx={x + p * L} cy={y - 5} r={4.5} fill={INK} />)}
      <circle cx={x} cy={y} r={20} fill="#7d8aa0" stroke={INK} strokeWidth={5} />
    </g>
  );
};

const Kreislauf: React.FC<TP> = ({ t, T }) => {
  const [tA, tB, tC, tD] = T;
  const X = 50, Y = 20, W = 790, CX = X + W / 2;
  const pump = on(t, tB, 0.6) * (1 - interpolate(t, mono([tD, tD + 0.4, tD + 2.4, tD + 2.9]), [0, 1, 1, 0], clamp));
  // Wasserstand: füllen, später abpumpen und neu füllen
  const level = interpolate(t, mono([tA, tA + 1.6, tD + 0.2, tD + 1.2, tD + 1.5, tD + 2.5]), [0, 1, 1, 0.06, 0.06, 1], clamp);
  const murk = interpolate(t, mono([tB + 0.5, tC + 1, tD + 1.2, tD + 1.5]), [0, 1, 1, 0], clamp);
  const dirt = interpolate(t, mono([tB + 0.6, tD]), [1, 0], clamp);
  const wcol = interpolateColors(murk, [0, 1], [WATER, DIRTY]);
  // Drehwinkel läuft weich an
  const spin = t < tB ? 0.25 : 0.25 + 2.6 * (t - tB) - 1.4 * (1 - Math.exp(-(t - tB)));
  const bot = 590, SY = 530;
  const wl = bot - level * 46;
  const drain = interpolate(t, mono([tD, tD + 0.2, tD + 1.2, tD + 1.5]), [0, 1, 1, 0], clamp);
  const fresh = Math.max(interpolate(t, mono([tA, tA + 0.2, tA + 1.4, tA + 1.7]), [0, 1, 1, 0], clamp), interpolate(t, mono([tD + 1.4, tD + 1.6, tD + 2.4, tD + 2.6]), [0, 1, 1, 0], clamp));
  const sieve = on(t, tC, 0.5);

  return (
    <g>
      {/* Gehäuse */}
      <rect x={X - 24} y={Y - 14} width={W + 48} height={678} rx={26} fill="#d5dce7" stroke={INK} strokeWidth={6} />
      <path d={`M${X} ${Y + 12} H${X + W} V${SY} L${CX + 150} ${SY + 20} V${bot} H${CX - 150} V${SY + 20} L${X} ${SY} Z`} fill="#22304b" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      {/* Steigrohr hinten */}
      <path d={`M${CX} ${bot + 34} V210`} stroke={INK} strokeWidth={30} /><path d={`M${CX} ${bot + 34} V210`} stroke="#4a556d" strokeWidth={20} />
      <path d={`M${CX} ${bot + 34} V210`} stroke={wcol} strokeWidth={12} strokeDasharray="22 14" strokeDashoffset={-t * 170} opacity={pump} />

      {/* Oberer Korb mit Tassen */}
      {[0, 1, 2, 3, 4].map((i) => <Cup key={i} x={X + 92 + i * 150} y={118} col={[C.yellow, "#7fc4ff", "#f7f4ed", C.red, NA][i]} dirt={dirt} />)}
      <path d={`M${X + 26} 130 V168 H${X + W - 26} V130`} fill="none" stroke="#c3ccda" strokeWidth={7} />
      {/* Unterer Korb mit Tellern */}
      {Array.from({ length: 11 }).map((_, i) => <Plate key={i} x={X + 76 + i * 64} y={366} dirt={dirt} i={i} />)}
      <path d={`M${X + 26} 380 V432 H${X + W - 26} V380`} fill="none" stroke="#c3ccda" strokeWidth={7} />

      <Arm x={CX} y={212} half={300} rot={spin + 0.6} k={pump} t={t} up={150} col={wcol} />
      <Arm x={CX} y={478} half={330} rot={spin} k={pump} t={t} up={210} col={wcol} />

      {/* Tropfen fallen zurück */}
      {pump > 0 && Array.from({ length: 26 }).map((_, i) => {
        const ph = (t * (0.55 + (i % 5) * 0.06) + i * 0.171) % 1;
        const x0 = X + 30 + ((i * 173) % (W - 60));
        return <ellipse key={i} cx={x0} cy={190 + ph * 330} rx={4} ry={9} fill={wcol} stroke="#fff" strokeWidth={1.5} opacity={pump * 0.9 * Math.sin(ph * Math.PI)} />;
      })}

      {/* Sumpf */}
      <rect x={CX - 147} y={wl} width={294} height={bot - wl} fill={wcol} />
      {/* Sieb */}
      <rect x={CX - 152} y={SY + 10} width={304} height={14} rx={5} fill={sieve > 0.5 ? C.yellow : "#8a93a6"} stroke={INK} strokeWidth={3} />
      {Array.from({ length: 17 }).map((_, i) => <circle key={i} cx={CX - 136 + i * 17} cy={SY + 17} r={3} fill={INK} />)}
      {/* Pumpe */}
      <g>
        <circle cx={CX} cy={bot + 36} r={37} fill={pump > 0.3 ? C.accent : "#8a93a6"} stroke={INK} strokeWidth={6} />
        <g transform={`rotate(${t * 420 * (pump > 0.05 ? 1 : 0)} ${CX} ${bot + 36})`}>
          {[0, 120, 240].map((a) => <path key={a} transform={`rotate(${a} ${CX} ${bot + 36})`} d={`M${CX} ${bot + 36} q 22 -8 10 -27`} fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" />)}
        </g>
        <Txt x={CX - 56} y={bot + 48} size={30} fill={INK} anchor="end">Umwälzpumpe</Txt>
      </g>
      {/* Zulauf / Ablauf */}
      <g opacity={fresh}>
        <path d={`M${X + 4} ${SY - 26} q 60 -6 ${CX - 190 - X} 34`} fill="none" stroke={WATER} strokeWidth={16} strokeLinecap="round" strokeDasharray="30 12" strokeDashoffset={-t * 240} />
      </g>
      <g opacity={drain}>
        <path d={`M${CX + 60} ${bot + 14} H${X + W + 60}`} stroke={DIRTY} strokeWidth={20} strokeLinecap="round" strokeDasharray="34 14" strokeDashoffset={-t * 260} />
        <path d={`M${X + W + 60} ${bot - 14} l 44 28 l -44 28 z`} fill={DIRTY} />
      </g>

      {/* Lupe rechts: erst Düse mit Rückstoß, dann Sieb */}
      {t >= tB && (
        <g opacity={on(t, tB + 0.4)}>
          <circle cx={1155} cy={220} r={196} fill="#0e1a30" stroke={C.yellow} strokeWidth={10} />
          <g opacity={1 - sieve}>
            <Txt x={1155} y={112} size={28} fill={C.yellow}>Der Rückstoß dreht</Txt>
            <g transform="translate(1155,262)">
              <g transform={`rotate(${-Math.sin(t * 2.2) * 7})`}>
                <rect x={-140} y={-18} width={280} height={36} rx={18} fill="#b9c4d6" stroke={INK} strokeWidth={5} />
                <circle r={22} fill="#7d8aa0" stroke={INK} strokeWidth={5} />
                <path d="M100 -20 L146 -104" stroke={WATER} strokeWidth={12} strokeLinecap="round" strokeDasharray="22 12" strokeDashoffset={-t * 260} />
                <path d="M86 -24 L108 -92" stroke={WATER} strokeWidth={7} strokeLinecap="round" strokeDasharray="14 12" strokeDashoffset={-t * 260} />
              </g>
              <path d="M92 48 H-34" stroke={C.yellow} strokeWidth={16} strokeLinecap="round" /><path d="M-28 22 L-72 48 L-28 74 Z" fill={C.yellow} />
              <Txt x={0} y={104} size={24} fill={C.soft}>Arm weicht zurück</Txt>
            </g>
          </g>
          <g opacity={sieve}>
            <Txt x={1155} y={92} size={32} fill={C.yellow}>Das Sieb</Txt>
            <rect x={985} y={234} width={340} height={26} rx={8} fill="#c3ccda" stroke={INK} strokeWidth={4} />
            {Array.from({ length: 12 }).map((_, i) => <rect key={i} x={1000 + i * 27} y={234} width={11} height={26} fill="#0e1a30" />)}
            {Array.from({ length: 9 }).map((_, i) => {
              const k = on(t, tC + i * 0.22, 0.5);
              return <circle key={i} cx={1010 + ((i * 113) % 290)} cy={130 + 94 * k * k} r={9 + (i % 3) * 4} fill={["#b5482f", "#7d8f35", "#d8a24a"][i % 3]} stroke={INK} strokeWidth={3} opacity={k > 0 ? 1 : 0} />;
            })}
            {Array.from({ length: 10 }).map((_, i) => {
              const ph = (t * 0.9 + i * 0.31) % 1;
              return <ellipse key={i} cx={1012 + i * 31} cy={150 + ph * 160} rx={5} ry={11} fill={WATER} opacity={Math.sin(ph * Math.PI)} />;
            })}
            <Txt x={1155} y={344} size={24} fill={C.soft}>Krümel bleiben oben</Txt>
          </g>
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------- Trübungssensor
const Sensor: React.FC<TP> = ({ t, T }) => {
  const [tA, tB, tC] = T;
  const lit = on(t, tA, 0.4);
  const murk = interpolate(t, mono([tA, tB - 0.2, tB + 0.6, tC - 0.6, tC + 0.2]), [0.3, 0.45, 1, 1, 0], clamp);
  const through = lit * (1 - 0.88 * murk);
  const X0 = 400, X1 = 920;
  const wcol = interpolateColors(murk, [0, 1], [WATER, "#8a6a3a"]);
  const cloudy = t >= tB && t < tC, clear = t >= tC;
  const vcol = clear ? C.green : cloudy ? C.red : C.yellow;
  const N = 46;

  return (
    <g>
      {/* Rohr mit Spülwasser */}
      <rect x={X0} y={20} width={X1 - X0} height={420} rx={30} fill="#0e1a30" stroke="#9fb2cc" strokeWidth={10} />
      <rect x={X0 + 8} y={28} width={X1 - X0 - 16} height={404} rx={22} fill={wcol} opacity={0.3 + 0.4 * murk} />
      <Txt x={(X0 + X1) / 2} y={76} size={34}>Spülwasser</Txt>
      {/* Lichtstrahl */}
      <path d={`M330 206 L${(X0 + X1) / 2} 176 V284 L330 254 Z`} fill={IR} opacity={0.5 * lit} />
      <path d={`M${(X0 + X1) / 2} 176 L990 192 V268 L${(X0 + X1) / 2} 284 Z`} fill={IR} opacity={0.06 + 0.5 * through} />
      {lit > 0 && [0, 1, 2, 3, 4, 5].map((i) => {
        const ph = (t * 0.8 + i / 6) % 1;
        const x = 335 + ph * 650;
        const o = x < 600 ? 1 : Math.max(0.05, through);
        return <path key={i} d={`M${x} 230 q 9 -20 18 0 t 18 0`} fill="none" stroke="#fff" strokeWidth={6} strokeLinecap="round" opacity={lit * o} />;
      })}
      {/* Schmutzteilchen strömen nach unten */}
      {Array.from({ length: N }).map((_, i) => {
        const ph = (t * (0.14 + (i % 4) * 0.03) + i * 0.619) % 1;
        const show = i / N < murk ? 1 : 0.03;
        return <circle key={i} cx={X0 + 34 + ((i * 137) % (X1 - X0 - 68))} cy={100 + ph * 320} r={5 + (i % 4) * 3} fill={["#5b3a22", "#b5482f", "#7d8f35", "#d8a24a"][i % 4]} opacity={show * Math.min(1, 8 * ph, 8 * (1 - ph))} />;
      })}
      {/* Lampe */}
      <g>
        <rect x={160} y={160} width={175} height={140} rx={24} fill="#313c52" stroke={INK} strokeWidth={6} />
        <circle cx={290} cy={230} r={34} fill={lit > 0.5 ? IR : "#6b7587"} stroke={INK} strokeWidth={5} />
        {lit > 0 && <circle cx={290} cy={230} r={46 + 5 * Math.sin(t * 7)} fill="none" stroke={IR} strokeWidth={5} opacity={0.6 * lit} />}
        <Txt x={248} y={346} size={32}>Infrarot-Lampe</Txt>
      </g>
      {/* Lichtsensor */}
      <g>
        <rect x={985} y={160} width={175} height={140} rx={24} fill="#313c52" stroke={INK} strokeWidth={6} />
        <circle cx={1030} cy={230} r={34} fill="#10131b" stroke="#9fb2cc" strokeWidth={5} />
        <circle cx={1030} cy={230} r={24} fill={IR} opacity={through} />
        <Txt x={1072} y={346} size={32}>Lichtsensor</Txt>
        {/* Balkenanzeige: ankommendes Licht */}
        <rect x={1215} y={60} width={70} height={330} rx={16} fill="#0e1a30" stroke="#9fb2cc" strokeWidth={6} />
        <rect x={1225} y={380 - 310 * through} width={50} height={310 * through} rx={10} fill={through > 0.6 ? C.green : through > 0.3 ? C.yellow : C.red} />
        <Txt x={1250} y={38} size={28} fill={C.soft}>Licht</Txt>
      </g>
      {/* Entscheidung */}
      {t >= tA + 0.6 && (
        <g>
          <rect x={330} y={500} width={660} height={160} rx={34} fill="#0e1a30" stroke={vcol} strokeWidth={8} />
          <Txt x={660} y={564} size={42} fill={vcol}>{clear ? "Viel Licht kommt an" : cloudy ? "Wenig Licht kommt an" : "Messung läuft"}</Txt>
          <Txt x={660} y={624} size={36}>{clear ? "Wasser bleibt drin" : cloudy ? "Abpumpen und frisches holen" : "Wie trüb ist das Wasser?"}</Txt>
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------- Ionenaustauscher als Parkplatz
const Ion: React.FC<{ x: number; y: number; k: "ca" | "na"; o?: number }> = ({ x, y, k, o = 1 }) => {
  const ca = k === "ca";
  const r = ca ? 38 : 25;
  return (
    <g opacity={o}>
      <circle cx={x} cy={y} r={r} fill={ca ? LIME : NA} stroke={INK} strokeWidth={5} />
      <text x={x} y={y + (ca ? 12 : 9)} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={ca ? 34 : 25} fill={INK}>{ca ? "Ca" : "Na"}</text>
    </g>
  );
};

const Salz: React.FC<TP> = ({ t, T }) => {
  const [tA, tB, tC, tD] = T;
  const N = 8, GX = 130, SLOT = 148, ROAD = 190, PARK = 420;
  const ease = { ...clamp, easing: Easing.inOut(Easing.cubic) };
  // Tausch verteilt sich auf den Zeitraum zwischen swap_at und full_at
  const span = Math.max(1.2, tC - tB - 0.5);
  const swapT = (i: number) => (i === 0 ? tB : tB + (i / N) * span);
  const freeT = (i: number) => tD + 0.5 + i * 0.22;
  const full = t >= tC && t < tD + 0.3;
  const salt = on(t, tD, 0.4);
  const soft = t >= tB + 0.8 && t < tC;
  const roadCol = interpolateColors(salt, [0, 1], ["#1d4f86", "#0f6f66"]);

  return (
    <g>
      {/* Wasserstraße */}
      <rect x={20} y={70} width={1400} height={180} rx={34} fill={roadCol} stroke={WATER} strokeWidth={5} />
      <path d={`M50 ${ROAD - 30} H1390`} stroke="#fff" strokeWidth={5} strokeDasharray="44 34" strokeDashoffset={-t * 120} opacity={0.35} />
      <Txt x={44} y={48} size={34} fill={salt > 0.5 ? NA : WATER} anchor="start">{salt > 0.5 ? "Salzwasser: ganz viel Natrium" : "Leitungswasser fließt durch"}</Txt>
      {soft && <Txt x={1400} y={48} size={34} fill={C.green} anchor="end">Wasser wird weich</Txt>}

      {/* Parkplätze */}
      <rect x={60} y={300} width={1320} height={236} rx={30} fill="#313c52" stroke={full ? C.red : "#9fb2cc"} strokeWidth={full ? 9 : 5} />
      {Array.from({ length: N + 1 }).map((_, i) => <rect key={i} x={GX + i * SLOT - SLOT / 2 + 72 - 4} y={324} width={8} height={160} rx={4} fill="#f7f4ed" opacity={0.85} />)}
      <Txt x={720} y={522} size={30} fill={C.soft}>Ionenaustauscher</Txt>

      {/* Calcium: kommt an, parkt, wird später verdrängt; Natrium umgekehrt */}
      {Array.from({ length: N }).map((_, i) => {
        const sx = GX + i * SLOT + 70;
        const ts = swapT(i), tf = freeT(i);
        // Kolonne: der rechte Wagen fährt zuerst, alle halten über ihrem Platz
        const ta = tA + (N - 1 - i) * 0.17;
        const arrive = interpolate(t, mono([ta, Math.min(ta + 1.5, Math.max(ta + 0.6, ts))]), [-80, sx], { ...clamp, easing: Easing.out(Easing.quad) });
        const dn = interpolate(t, [ts, ts + 0.6], [0, 1], ease);
        const up = interpolate(t, [tf, tf + 0.5], [0, 1], ease);
        const away = interpolate(t, [tf + 0.5, tf + 1.7], [0, 1500], clamp);
        const caY = ROAD - 30 + (PARK - 12 - ROAD + 30) * (dn - up);
        // Natrium (2 Stück je Platz) fährt raus
        const naAway = interpolate(t, [ts + 0.5, ts + 1.9], [0, 1500], clamp);
        const naY = (k: number) => PARK - 40 + k * 56 + (ROAD - 4 - PARK + 40 - k * 20) * dn;
        // neues Natrium aus dem Salzwasser
        const nIn = interpolate(t, [tf + 0.35, tf + 0.9], [0, 1], ease);
        return (
          <g key={i}>
            {[0, 1].map((k) => <Ion key={k} x={sx + (k ? 10 : -10) * dn + naAway} y={naY(k)} k="na" />)}
            {t >= tA && <Ion x={arrive + away} y={caY} k="ca" />}
            {nIn > 0 && [0, 1].map((k) => <Ion key={"n" + k} x={sx} y={ROAD + (PARK - 40 + k * 56 - ROAD) * nIn} k="na" o={nIn} />)}
          </g>
        );
      })}
      {/* Natrium-Strom im Salzwasser */}
      {salt > 0 && Array.from({ length: 14 }).map((_, i) => {
        const ph = (t * 0.28 + i * 0.0714) % 1;
        return <Ion key={i} x={60 + ph * 1320} y={110 + (i % 3) * 50} k="na" o={salt * Math.min(1, 10 * ph, 10 * (1 - ph)) * 0.9} />;
      })}
      {full && <PopFull t={t} at={tC} />}
      {/* Legende */}
      <Ion x={330} y={622} k="ca" /><Txt x={386} y={634} size={34} anchor="start">Calcium (macht Kalk)</Txt>
      <Ion x={860} y={622} k="na" /><Txt x={902} y={634} size={34} anchor="start">Natrium</Txt>
    </g>
  );
};

const PopFull: React.FC<{ t: number; at: number }> = ({ t, at }) => {
  const k = interpolate(t, [at, at + 0.25], [1.8, 1], clamp);
  return (
    <g transform={`translate(720,160) rotate(-4) scale(${k})`}>
      <rect x={-170} y={-52} width={340} height={104} rx={20} fill={C.red} stroke="#fff" strokeWidth={8} />
      <text x={0} y={22} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={62} fill="#fff">BESETZT</text>
    </g>
  );
};

import React from "react";
import { interpolate, interpolateColors, Easing } from "remotion";
import { C, Chip, FONT, KineticText, PopIn, Sfx, useAt, useScene, useT } from "./ui";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
/** Stützstellen streng steigend machen (Cues können eng beieinander liegen) */
const mono = (xs: number[]) => xs.reduce<number[]>((o, x, i) => { o.push(i ? Math.max(x, o[i - 1] + 0.01) : x); return o; }, []);
const INK = "#11151d";
const HOT = "#ff7a3d";
const TEA = "#b5541f";
const COLD = "#7fc4ff";
const STEEL = "#b9c4d6";
const IR = "#ff4d6d";

/** Thermoskanne.
 *  mode "wand": Zoom in die Doppelwand. Luft trägt Wärme hinüber (air_at) → Luft wird abgepumpt (vac_at)
 *               → Wärmestrahlung kommt trotzdem durch (ray_at) → Spiegel wirft sie zurück (mirror_at)
 *  mode "leck": Schnitt durch die Flasche. Wände halten dicht (wall_at) → Wände berühren sich am Hals (neck_at) → Verschluss (lid_at)
 *  mode "test": Zeitraffer 24 Stunden mit Uhr und Thermometer: Start (start_at) → 6 Stunden (six_at) → 24 Stunden (day_at)
 *  optional: steps (Texte), temps (3 Werte im Modus test, Standard 95/86/64) */
export const ThermosScene: React.FC<{ s: any }> = ({ s }) => {
  const { v } = useScene();
  const at = useAt();
  const t = useT();
  const mode: "wand" | "leck" | "test" = s.mode || "wand";
  const conf = {
    wand: { c: [s.air_at, s.vac_at, s.ray_at, s.mirror_at], f: [0.1, 0.35, 0.6, 0.8], st: ["Luft trägt Wärme weiter", "Luft raus: Vakuum", "Strahlung kommt durch", "Spiegel wirft sie zurück"], sfx: ["whoosh", "whoosh", "scan", "ding"], good: [1, 3], bad: [2] },
    leck: { c: [s.wall_at, s.neck_at, s.lid_at], f: [0.15, 0.4, 0.7], st: ["Die Wände halten dicht", "Am Hals berühren sie sich", "Schwachstelle Verschluss"], sfx: ["pop", "thud", "whoosh"], good: [0], bad: [1, 2] },
    test: { c: [s.start_at, s.six_at, s.day_at], f: [0.15, 0.45, 0.7], st: ["Heißes Wasser rein", "Nach 6 Stunden", "Nach 24 Stunden"], sfx: ["whoosh", "tick", "ding"], good: [2], bad: [] },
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
          {mode === "wand" ? <Wand t={t} T={times} /> : mode === "leck" ? <Leck t={t} T={times} /> : <Test t={t} T={times} temps={s.temps || [95, 86, 64]} />}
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

/** Gleichmäßig verstreute Pseudo-Zufallswerte 0..1 */
const rx = (i: number) => (i * 0.7549 + 0.11) % 1;
const ry = (i: number) => (i * 0.5698 + 0.37) % 1;

const on = (t: number, x: number, len = 0.5) => interpolate(t, [x, x + len], [0, 1], clamp);

/** Wärmepfeil, zeigt nach rechts; rot = Drehung */
const Heat: React.FC<{ x: number; y: number; len: number; rot?: number; o?: number; w?: number; col?: string }> = ({ x, y, len, rot = 0, o = 1, w = 18, col = HOT }) => (
  <g transform={`translate(${x},${y}) rotate(${rot})`} opacity={o}>
    <path d={`M0 0 H${len}`} stroke={col} strokeWidth={w} strokeLinecap="round" />
    <path d={`M${len - 4} ${-w * 1.5} L${len + w * 1.9} 0 L${len - 4} ${w * 1.5} Z`} fill={col} stroke={col} strokeWidth={4} strokeLinejoin="round" />
  </g>
);

// ---------------------------------------------------------------- Zoom in die Wand
const Wand: React.FC<TP> = ({ t, T }) => {
  const [tA, tB, tC, tD] = T;
  const Y0 = 20, H = 520, Y1 = Y0 + H;
  const A0 = 370, A1 = 420, B0 = 910, B1 = 960; // Innen- und Außenwand
  const heat = on(t, tA, 0.6);
  const pump = interpolate(t, [tB, tB + 1.8], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const vac = on(t, tB + 1.4, 0.5);
  const ray = on(t, tC, 0.5);
  const mir = on(t, tD, 0.5);
  const loss = interpolate(t, mono([tA, tA + 0.8, tB + 0.3, tB + 1.8, tC, tC + 0.6, tD + 0.2, tD + 1.1]), [0.12, 1, 1, 0.16, 0.16, 0.5, 0.5, 0.06], clamp);
  const wallB = interpolateColors(loss, [0, 1], [STEEL, HOT]);
  const N = 40;

  return (
    <g>
      <defs>
        <clipPath id="wandclip"><rect x={20} y={Y0} width={1400} height={H} rx={34} /></clipPath>
        <linearGradient id="thmir" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="0.5" stopColor="#a9c6e8" /><stop offset="1" stopColor="#ffffff" /></linearGradient>
      </defs>
      <g clipPath="url(#wandclip)">
        <rect x={20} y={Y0} width={A0 - 20} height={H} fill={TEA} />
        <rect x={A1} y={Y0} width={B0 - A1} height={H} fill={interpolateColors(vac, [0, 1], ["#1d3355", "#070b14"])} />
        <rect x={B1} y={Y0} width={1420 - B1} height={H} fill="#234a78" />
        {/* Tee: schnelle Teilchen */}
        {Array.from({ length: 26 }).map((_, i) => (
          <circle key={i} cx={48 + rx(i) * 292 + 9 * Math.sin(t * 13 + i * 2)} cy={Y0 + 108 + ry(i) * (H - 136) + 9 * Math.cos(t * 12 + i * 3)} r={11} fill={HOT} stroke={INK} strokeWidth={3} opacity={0.9} />
        ))}
        {/* Schneeflocken draußen */}
        {Array.from({ length: 16 }).map((_, i) => {
          const y = Y0 + 96 + ((ry(i) * (H - 96) + t * 42) % (H - 96));
          return <circle key={i} cx={B1 + 30 + rx(i) * 400 + 10 * Math.sin(t + i)} cy={y} r={5 + (i % 3) * 2} fill="#fff" opacity={0.7} />;
        })}
        {/* Luftteilchen im Zwischenraum: links heiß, rechts kühler; werden nach oben abgesaugt */}
        {Array.from({ length: N }).map((_, i) => {
          const sp = 1 + (i % 4) * 0.25;
          const bx = A1 + 44 + rx(i) * (B0 - A1 - 88) + 26 * Math.sin(t * sp * 2.1 + i);
          const by = Y0 + 122 + ry(i) * (H - 160) + 22 * Math.cos(t * sp * 2.4 + i * 2);
          const x = bx + ((A1 + B0) / 2 - bx) * (i < 2 ? 0 : pump * 0.8);
          const y = by - (i < 2 ? 0 : pump * (by - Y0 + 60));
          const warm = heat * (1 - (bx - A1) / (B0 - A1) * 0.75);
          return <circle key={i} cx={x} cy={y} r={12} fill={interpolateColors(warm, [0, 1], [COLD, HOT])} stroke={INK} strokeWidth={3} opacity={i < 2 ? 1 - 0.4 * vac : 1 - vac} />;
        })}
        {/* Wärmestrahlung */}
        {ray > 0 && [0, 1, 2].map((r) => {
          const y = Y0 + 150 + r * 110;
          const L = B0 - A1;
          return (
            <g key={r}>
              {[0, 1, 2, 3, 4].map((i) => {
                const ph = (t * 0.55 + i / 5 + r * 0.13) % 1;
                return <path key={i} d={`M${A1 + 14 + ph * (L - 74)} ${y} q 11 -30 22 0 t 22 0`} fill="none" stroke={IR} strokeWidth={9} strokeLinecap="round" opacity={ray} />;
              })}
              {/* zurückgeworfen */}
              {mir > 0 && [0, 1, 2, 3, 4].map((i) => {
                const ph = (t * 0.55 + i / 5 + r * 0.21) % 1;
                return <path key={"b" + i} d={`M${B0 - 58 - ph * (L - 74)} ${y + 46} q 11 -30 22 0 t 22 0`} fill="none" stroke={C.yellow} strokeWidth={9} strokeLinecap="round" opacity={mir} />;
              })}
              {/* ohne Spiegel nimmt die Außenwand die Strahlung auf */}
              <Heat x={B1 + 12} y={y} len={70 + 10 * Math.sin(t * 5 + r)} w={13} o={ray * (1 - mir)} />
            </g>
          );
        })}
        {/* Leitung über die Luft */}
        <g opacity={heat * (1 - on(t, tB + 0.5, 0.6))}>
          {[0, 1, 2].map((i) => <Heat key={i} x={B1 + 14} y={Y0 + 120 + i * 140} len={110 + 14 * Math.sin(t * 5 + i)} w={20} />)}
        </g>
        {/* Wände */}
        <rect x={A0} y={Y0 - 10} width={A1 - A0} height={H + 20} fill={interpolateColors(heat, [0, 1], [STEEL, "#f09a6a"])} stroke={INK} strokeWidth={6} />
        <rect x={B0} y={Y0 - 10} width={B1 - B0} height={H + 20} fill={wallB} stroke={INK} strokeWidth={6} />
        {/* Spiegelschichten */}
        <g opacity={mir}>
          <rect x={A1 - 2} y={Y0} width={14} height={H} fill="url(#thmir)" />
          <rect x={B0 - 12} y={Y0} width={14} height={H} fill="url(#thmir)" />
        </g>
      </g>
      <rect x={20} y={Y0} width={1400} height={H} rx={34} fill="none" stroke="#9fb2cc" strokeWidth={6} />
      <Txt x={195} y={Y0 + 62} size={40}>Heißer Tee</Txt>
      <Txt x={1190} y={Y0 + 62} size={40}>Draußen</Txt>
      <Txt x={(A1 + B0) / 2} y={Y0 + 62} size={40} fill={vac > 0.5 ? C.yellow : C.white}>{vac > 0.5 ? "Fast nichts" : "Luft"}</Txt>
      <Txt x={(A1 + B0) / 2} y={Y1 - 26} size={32} fill={C.yellow} opacity={mir}>Spiegelschicht</Txt>
      {/* Anzeige Wärmeverlust */}
      <Txt x={60} y={636} size={36} anchor="start">Wärmeverlust</Txt>
      <rect x={340} y={600} width={700} height={50} rx={25} fill="#0e1a30" stroke="#9fb2cc" strokeWidth={5} />
      <rect x={348} y={608} width={Math.max(34, 684 * loss)} height={34} rx={17} fill={loss > 0.6 ? C.red : loss > 0.3 ? C.yellow : C.green} />
    </g>
  );
};

// ---------------------------------------------------------------- Flasche im Schnitt
const CX = 600;
const shape = (half: number, neck: number, top: number, s0: number, s1: number, bot: number, r: number) =>
  `M${CX - neck} ${top} V${s0} C${CX - neck} ${s1 - 30} ${CX - half} ${s0 + 30} ${CX - half} ${s1} V${bot - r} Q${CX - half} ${bot} ${CX - half + r} ${bot} H${CX + half - r} Q${CX + half} ${bot} ${CX + half} ${bot - r} V${s1} C${CX + half} ${s0 + 30} ${CX + neck} ${s1 - 30} ${CX + neck} ${s0} V${top} Z`;

const Leck: React.FC<TP> = ({ t, T }) => {
  const [tA, tB, tC] = T;
  const w = on(t, tA), nk = on(t, tB), ld = on(t, tC);
  const pulse = 0.6 + 0.4 * Math.sin(t * 5);
  return (
    <g>
      <path d={shape(190, 92, 150, 220, 320, 682, 44)} fill="#070b14" stroke={STEEL} strokeWidth={16} strokeLinejoin="round" />
      <path d={shape(140, 56, 150, 235, 330, 634, 34)} fill={TEA} stroke={STEEL} strokeWidth={14} strokeLinejoin="round" />
      {/* Dampf und Tee */}
      {Array.from({ length: 16 }).map((_, i) => (
        <circle key={i} cx={CX - 108 + rx(i) * 216 + 7 * Math.sin(t * 11 + i)} cy={350 + ry(i) * 260 + 7 * Math.cos(t * 10 + i * 2)} r={9} fill={HOT} opacity={0.9} />
      ))}
      {/* Rand, an dem sich die Wände treffen */}
      {[-1, 1].map((d) => <rect key={d} x={d < 0 ? CX - 100 : CX + 48} y={140} width={52} height={22} rx={6} fill={nk > 0.5 ? HOT : STEEL} stroke={INK} strokeWidth={3} />)}
      {/* Verschluss */}
      <rect x={CX - 48} y={120} width={96} height={92} rx={10} fill={interpolateColors(ld, [0, 1], ["#4a556d", "#c4562c"])} stroke={INK} strokeWidth={5} />
      <rect x={CX - 104} y={46} width={208} height={88} rx={20} fill={interpolateColors(ld, [0, 1], ["#4a556d", "#c4562c"])} stroke={INK} strokeWidth={6} />
      {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${CX - 74 + i * 30} 64 V116`} stroke={INK} strokeWidth={5} opacity={0.4} strokeLinecap="round" />)}

      {/* Wände halten: Wärme prallt ab */}
      {[0, 1, 2].map((i) => {
        const y = 400 + i * 90, k = (t * 0.9 + i * 0.33) % 1;
        const d = Math.sin(k * Math.PI) * 44;
        return <g key={i} opacity={w}><Heat x={CX + 28} y={y} len={30 + d} w={12} col={C.yellow} /><Heat x={CX - 28} y={y} len={30 + d} w={12} col={C.yellow} rot={180} /></g>;
      })}
      <g opacity={w}>
        <path d="M330 480 H420" stroke={C.green} strokeWidth={6} strokeDasharray="10 8" />
        <Txt x={315} y={470} size={40} fill={C.green} anchor="end">Vakuum</Txt>
        <Txt x={315} y={514} size={30} fill={C.soft} anchor="end">Wärme bleibt drin</Txt>
      </g>
      {/* Hals */}
      <g opacity={nk}>
        <circle cx={CX - 74} cy={152} r={46 + 4 * pulse} fill="none" stroke={C.yellow} strokeWidth={7} />
        <circle cx={CX + 74} cy={152} r={46 + 4 * pulse} fill="none" stroke={C.yellow} strokeWidth={7} />
        <Heat x={CX - 126} y={166} len={40 + 14 * pulse} w={13} rot={180} />
        <Txt x={385} y={158} size={40} fill={C.yellow} anchor="end">Hals</Txt>
        <Txt x={385} y={202} size={30} fill={C.soft} anchor="end">Wände berühren sich</Txt>
      </g>
      {/* Verschluss */}
      <g opacity={ld}>
        <Heat x={CX + 118} y={92} len={56 + 22 * pulse} w={22} />
        <Txt x={890} y={92} size={44} fill={HOT} anchor="start">Verschluss</Txt>
        <Txt x={890} y={138} size={30} fill={C.soft} anchor="start">Hier geht am meisten raus</Txt>
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- Zeitraffer 24 Stunden
const Test: React.FC<TP & { temps: number[] }> = ({ t, T, temps }) => {
  const [tA, tB, tC] = T;
  const ease = { ...clamp, easing: Easing.inOut(Easing.quad) };
  const K = mono([tA + 0.4, tB - 0.9, tB, Math.max(tB + 0.5, tC - 1.6), tC]);
  const hours = interpolate(t, K, [0, 0, 6, 6, 24], ease);
  const temp = interpolate(t, K, [temps[0], temps[0], temps[1], temps[1], temps[2]], ease);
  const fill = on(t, tA - 0.2, 0.9);
  const night = Math.max(0, Math.sin(((hours - 4) / 24) * 2 * Math.PI));
  const lv = (temp - 20) / 80;
  const col = interpolateColors(temp, [40, 95], [C.yellow, "#ff5a2a"]);
  const cx = 1010, cy = 215;
  const a = (hours / 12) * 2 * Math.PI - Math.PI / 2;
  const done = t >= tC;

  return (
    <g>
      <rect x={20} y={20} width={640} height={660} rx={34} fill={interpolateColors(night, [0, 1], ["#3f7fb8", "#0c1734"])} stroke="#9fb2cc" strokeWidth={6} />
      {/* Sonne und Mond */}
      <circle cx={130} cy={130} r={48} fill={C.yellow} opacity={1 - night} />
      <g opacity={night}><circle cx={130} cy={130} r={44} fill="#f7f4ed" /><circle cx={150} cy={118} r={38} fill="#0c1734" /></g>
      {/* Fensterkreuz und Tisch */}
      <path d="M23 300 H657 M340 23 V600" stroke="#dfe6f0" strokeWidth={14} opacity={0.5} />
      <path d="M23 596 H657 V646 Q657 677 626 677 H54 Q23 677 23 646 Z" fill="#a8703f" stroke={INK} strokeWidth={5} />
      {/* Flasche mit Einblick */}
      <g transform="translate(350,0)">
        <rect x={-62} y={86} width={124} height={92} rx={18} fill="#4a556d" stroke={INK} strokeWidth={6} />
        <path d="M-56 178 H56 V204 Q104 226 104 280 V580 Q104 612 72 612 H-72 Q-104 612 -104 580 V280 Q-104 226 -56 204 Z" fill={STEEL} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
        <rect x={-58} y={270} width={116} height={300} rx={26} fill="#0e1a30" stroke={INK} strokeWidth={6} />
        <clipPath id="thwin"><rect x={-52} y={276} width={104} height={288} rx={21} /></clipPath>
        <g clipPath="url(#thwin)">
          <rect x={-60} y={564 - 262 * fill} width={120} height={280} fill={col} />
          {fill > 0.9 && Array.from({ length: 7 }).map((_, i) => { const ph = (t * 0.35 + i * 0.29) % 1; return <circle key={i} cx={-38 + i * 13} cy={560 - ph * 240} r={6} fill="#fff" opacity={0.45 * Math.sin(ph * Math.PI)} />; })}
        </g>
      </g>
      {/* Uhr */}
      <circle cx={cx - 110} cy={cy} r={150} fill="#f7f4ed" stroke={INK} strokeWidth={10} />
      {Array.from({ length: 12 }).map((_, i) => <rect key={i} x={cx - 114} y={cy - 138} width={8} height={24} rx={4} fill={INK} transform={`rotate(${i * 30} ${cx - 110} ${cy})`} />)}
      <path d={`M${cx - 110} ${cy} L${cx - 110 + 76 * Math.cos(a)} ${cy + 76 * Math.sin(a)}`} stroke={INK} strokeWidth={16} strokeLinecap="round" />
      <path d={`M${cx - 110} ${cy} L${cx - 110 + 112 * Math.cos(hours * 2 * Math.PI - Math.PI / 2)} ${cy + 112 * Math.sin(hours * 2 * Math.PI - Math.PI / 2)}`} stroke={C.red} strokeWidth={9} strokeLinecap="round" />
      <circle cx={cx - 110} cy={cy} r={13} fill={INK} />
      <Txt x={1085} y={208} size={92} anchor="start">{Math.round(hours)}</Txt>
      <Txt x={1085} y={262} size={38} fill={C.soft} anchor="start">Stunden</Txt>
      {/* Thermometer quer + Zahl */}
      <Txt x={730} y={560} size={168} fill={done ? C.green : col} anchor="start">{fill > 0.3 ? `${Math.round(temp)} °C` : "– °C"}</Txt>
      <rect x={730} y={600} width={480} height={44} rx={22} fill="#0e1a30" stroke="#9fb2cc" strokeWidth={5} />
      <rect x={737} y={607} width={Math.max(30, 466 * lv * fill)} height={30} rx={15} fill={col} />
    </g>
  );
};

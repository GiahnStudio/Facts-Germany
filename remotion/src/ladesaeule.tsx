import React from "react";
import { interpolate, Easing } from "remotion";
import { C, Chip, FONT, KineticText, PopIn, Sfx, useAt, useScene, useT } from "./ui";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const INK = "#11151d";
const BODY = "#2a3042";

/** Ladesäule fürs E-Auto.
 *  mode "handshake": Stecker rein (plug_at) → Säule und Auto reden über den Control Pilot, 12 V → 9 V (talk_at)
 *                    → Stecker wird verriegelt (lock_at) → 6 V, Strom fließt, Akku füllt sich (flow_at)
 *  mode "acdc":      Wechselstrom-Säule (ac_at) → Bordlader im Auto wandelt um und bremst (board_at)
 *                    → Schnellladesäule mit Wandler drin (dc_at) → Gleichstrom direkt in den Akku (direct_at)
 *  optional: steps (4 Texte) */
export const LadesaeuleScene: React.FC<{ s: any }> = ({ s }) => {
  const { v } = useScene();
  const at = useAt();
  const t = useT();
  const mode: "handshake" | "acdc" = s.mode === "acdc" ? "acdc" : "handshake";
  const cues = mode === "acdc" ? [s.ac_at, s.board_at, s.dc_at, s.direct_at] : [s.plug_at, s.talk_at, s.lock_at, s.flow_at];
  const fr = [0.1, 0.35, 0.58, 0.8];
  const [tA, tB, tC, tD] = cues.map((c, i) => at(c, fr[i]));
  const steps: string[] = s.steps || (mode === "acdc"
    ? ["Normale Säule: Wechselstrom", "Bordlader im Auto wandelt um", "Schnelllader: Wandler in der Säule", "Gleichstrom direkt in den Akku"]
    : ["Stecker rein – noch kein Strom", "Säule und Auto reden", "Stecker wird verriegelt", "Jetzt fließt Strom"]);
  const times = [tA, tB, tC, tD];
  let cur = -1;
  times.forEach((x, i) => { if (t >= x) cur = i; });

  const SW = 1600, SH = 700;
  const scale = v ? 0.6 : 0.86;

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
      {s.title && <KineticText text={s.title} at={0} size={v ? 64 : 62} />}
      <div style={{ height: 80 }}>
        {cur >= 0 && <PopIn key={cur} at={times[cur]} sfx={null}><Chip bg={cur === 3 ? C.green : C.yellow} fg={cur === 3 ? C.white : C.ink} size={v ? 40 : 40}><span style={{ opacity: 0.6 }}>{cur + 1}/4 · </span>{steps[cur]}</Chip></PopIn>}
      </div>
      <div style={{ width: SW * scale, height: SH * scale, position: "relative" }}>
        <svg width={SW} height={SH} viewBox={`0 0 ${SW} ${SH}`} style={{ transform: `scale(${scale})`, transformOrigin: "top left", overflow: "hidden" }}>
          {mode === "acdc" ? <AcDc t={t} tA={tA} tB={tB} tC={tC} tD={tD} /> : <Handshake t={t} tA={tA} tB={tB} tC={tC} tD={tD} />}
        </svg>
      </div>
      {mode === "handshake" && <>
        {t >= tA && <Sfx at={tA} name="thud" vol={0.45} />}
        {t >= tB && <Sfx at={tB} name="data" vol={0.3} />}
        {t >= tC && <Sfx at={tC} name="tick" vol={0.5} />}
        {t >= tD && <Sfx at={tD} name="ding" vol={0.35} />}
      </>}
      {mode === "acdc" && <>
        {t >= tA && <Sfx at={tA} name="whoosh" vol={0.3} />}
        {t >= tB && <Sfx at={tB} name="pop" vol={0.4} />}
        {t >= tC && <Sfx at={tC} name="whoosh" vol={0.35} />}
        {t >= tD && <Sfx at={tD} name="ding" vol={0.35} />}
      </>}
    </div>
  );
};

type TP = { t: number; tA: number; tB: number; tC: number; tD: number };

/** Blitz-Symbol (Mitte im Ursprung) */
const Bolt: React.FC<{ x: number; y: number; s?: number; color?: string }> = ({ x, y, s = 1, color = C.yellow }) => (
  <path transform={`translate(${x},${y}) scale(${s})`} d="M6 -40 L-22 6 L-2 6 L-8 40 L22 -8 L2 -8 Z" fill={color} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
);

/** Ladesäule (links oben bei x,y) */
const Pillar: React.FC<{ x: number; y: number; w?: number; h?: number; label: string; screen: string; screenColor?: string; glow?: boolean; children?: React.ReactNode }> = ({ x, y, w = 200, h = 520, label, screen, screenColor = C.white, glow, children }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} rx={28} fill={BODY} stroke={glow ? C.green : INK} strokeWidth={glow ? 8 : 6} />
    <rect x={x} y={y} width={w} height={46} rx={20} fill={C.accent} />
    <text x={x + w / 2} y={y + 33} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={26} fill={INK}>{label}</text>
    <rect x={x + 22} y={y + 70} width={w - 44} height={110} rx={12} fill="#0e1a30" stroke="#3b4a6b" strokeWidth={4} />
    <text x={x + w / 2} y={y + 137} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={screen.length > 9 ? 22 : 30} fill={screenColor}>{screen}</text>
    {children}
  </g>
);

/** Auto in Seitenansicht (x = linke Kante, y = Unterkante Räder) mit Akku-Anzeige */
const Car: React.FC<{ x: number; y: number; fill: number; glow?: boolean; s?: number }> = ({ x, y, fill, glow, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M0 -60 Q0 -110 60 -120 L150 -130 Q200 -200 300 -200 L420 -200 Q480 -195 520 -130 L580 -120 Q630 -110 630 -60 L630 -40 L0 -40 Z" fill={C.blue} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    <path d="M180 -132 Q215 -182 290 -184 L330 -184 L330 -132 Z" fill="#cfe3ff" stroke={INK} strokeWidth={4} />
    <path d="M350 -184 L420 -184 Q460 -180 490 -132 L350 -132 Z" fill="#cfe3ff" stroke={INK} strokeWidth={4} />
    {[130, 500].map((cx) => <g key={cx}><circle cx={cx} cy={-36} r={44} fill="#222" stroke={INK} strokeWidth={5} /><circle cx={cx} cy={-36} r={18} fill="#999" /></g>)}
    {/* Akku im Boden */}
    <rect x={190} y={-98} width={250} height={44} rx={8} fill="#0b1222" stroke={glow ? C.green : "#fff"} strokeWidth={4} />
    <rect x={196} y={-92} width={238 * Math.max(0.02, Math.min(1, fill))} height={32} rx={5} fill={fill > 0.75 ? C.green : C.yellow} />
    <text x={315} y={-66} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={24} fill="#fff">{Math.round(fill * 100)} %</text>
  </g>
);

const Handshake: React.FC<TP> = ({ t, tA, tB, tC, tD }) => {
  const P = { x: 70, y: 110, w: 220, h: 540 };
  const port = { x: 930, y: 590 }; // Ladeklappe am Auto (vorne links, zur Säule hin)
  // Stecker fährt zum Auto
  const go = interpolate(t, [tA - 0.9, tA], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const plugX = 560 + (port.x - 92 - 560) * go;
  const plugY = 640 + (port.y - 640) * go;
  const start = { x: P.x + P.w, y: P.y + 320 };
  const cable = `M${start.x} ${start.y} C ${start.x + 160} ${start.y + 150}, ${plugX - 220} ${plugY + 60}, ${plugX - 20} ${plugY}`;

  const volt = t < tB ? 12 : t < tD ? 9 : 6;
  const voltColor = volt === 12 ? C.muted : volt === 9 ? C.yellow : C.green;
  const voltText = volt === 12 ? "kein Auto da" : volt === 9 ? "Auto erkannt" : "bereit zum Laden";
  const locked = t >= tC + 0.3;
  const lockP = interpolate(t, [tC, tC + 0.5], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2)) });
  const flowing = t >= tD;
  const fill = 0.2 + interpolate(t, [tD, tD + 6], [0, 0.6], clamp);
  const screen = !(t >= tA) ? "Bereit" : !(t >= tB) ? "Verbinde …" : !flowing ? "Prüfe …" : "Lädt";

  // Rechteck-Signal (Control Pilot) im Panel
  const panel = { x: 470, y: 30, w: 620, h: 250 };
  const showWave = t >= tB;
  const waveShift = (t * 120) % 100;
  const wave: string[] = [];
  const top = panel.y + 120, bot = panel.y + 200;
  for (let k = -1; k < 7; k++) {
    const x0 = panel.x + 40 + k * 100 - waveShift;
    wave.push(`M${x0} ${bot} L${x0} ${top} L${x0 + 50} ${top} L${x0 + 50} ${bot} L${x0 + 100} ${bot}`);
  }

  return (
    <g>
      <defs><clipPath id="lwave"><rect x={panel.x + 20} y={panel.y + 90} width={panel.w - 40} height={140} /></clipPath></defs>
      <Pillar x={P.x} y={P.y} w={P.w} h={P.h} label="LADESÄULE" screen={screen} screenColor={flowing ? C.green : C.white} glow={flowing}>
        <circle cx={P.x + P.w / 2} cy={P.y + 250} r={34} fill="#0b0f18" stroke="#556" strokeWidth={4} />
        <text x={P.x + P.w / 2} y={P.y + 258} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={20} fill={C.muted}>Karte</text>
      </Pillar>

      {/* Auto */}
      <Car x={900} y={680} fill={fill} glow={flowing} />
      <rect x={port.x - 10} y={port.y - 34} width={30} height={68} rx={10} fill="#0b0f18" stroke={t >= tA ? C.yellow : "#556"} strokeWidth={4} />

      {/* Kabel */}
      <path d={cable} fill="none" stroke={INK} strokeWidth={26} strokeLinecap="round" />
      <path d={cable} fill="none" stroke={flowing ? C.green : "#3a3f4c"} strokeWidth={16} strokeLinecap="round" />
      {flowing && <path d={cable} fill="none" stroke={C.yellow} strokeWidth={8} strokeLinecap="round" strokeDasharray="10 40" strokeDashoffset={-(t - tD) * 220} />}
      {/* Stecker */}
      <g transform={`translate(${plugX},${plugY})`}>
        <rect x={-20} y={-40} width={90} height={80} rx={18} fill="#1a1d24" stroke={INK} strokeWidth={5} />
        <rect x={60} y={-26} width={22} height={52} rx={6} fill="#555" />
        {/* Verriegelung */}
        {t >= tC && (
          <g transform={`translate(25,-78) scale(${lockP})`}>
            <rect x={-26} y={-6} width={52} height={40} rx={8} fill={C.yellow} stroke={INK} strokeWidth={4} />
            <path d={locked ? "M-15 -6 V-20 A15 15 0 0 1 15 -20 V-6" : "M-15 -6 V-20 A15 15 0 0 1 15 -20 V-14"} fill="none" stroke={C.yellow} strokeWidth={8} />
          </g>
        )}
      </g>
      {t >= tC && <text x={plugX + 25} y={plugY - 140} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={30} fill={C.yellow}>verriegelt</text>}

      {/* Signal-Panel: Control Pilot */}
      <g opacity={t >= tA ? 1 : 0.35}>
        <rect x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx={22} fill="#0e1a30" stroke={showWave ? voltColor : "#3b4a6b"} strokeWidth={5} />
        <text x={panel.x + 30} y={panel.y + 48} fontFamily={FONT} fontWeight={900} fontSize={28} fill={C.muted}>SIGNAL IM STECKER</text>
        <text x={panel.x + panel.w - 30} y={panel.y + 70} textAnchor="end" fontFamily={FONT} fontWeight={900} fontSize={64} fill={voltColor}>{volt} V</text>
        <text x={panel.x + panel.w - 30} y={panel.y + 108} textAnchor="end" fontFamily={FONT} fontWeight={800} fontSize={26} fill={voltColor}>{voltText}</text>
        {showWave
          ? <g clipPath="url(#lwave)"><path d={wave.join(" ")} fill="none" stroke={voltColor} strokeWidth={6} /></g>
          : <line x1={panel.x + 30} y1={top} x2={panel.x + panel.w - 30} y2={top} stroke={C.muted} strokeWidth={6} />}
      </g>
      {flowing && <Bolt x={1250} y={380} s={1.4} />}
    </g>
  );
};

const AcDc: React.FC<TP> = ({ t, tA, tB, tC, tD }) => {
  const row = [{ y: 30, on: t >= tA }, { y: 370, on: t >= tC }];
  const fillAc = 0.2 + interpolate(t, [tA + 0.5, tA + 25], [0, 0.15], clamp);
  const fillDc = 0.2 + interpolate(t, [tD, tD + 2.5], [0, 0.65], clamp);
  const boardPulse = t >= tB ? 1 + 0.06 * Math.sin((t - tB) * 10) : 1;

  // Wellen- bzw. gerade Linie mit laufenden Punkten
  const Line: React.FC<{ x1: number; x2: number; y: number; ac: boolean; on: boolean; speed: number; color: string }> = ({ x1, x2, y, ac, on, speed, color }) => {
    const pts: string[] = [];
    for (let x = x1; x <= x2; x += 6) {
      const yy = ac ? y + Math.sin((x - x1) / 22 - (on ? t * 6 : 0)) * 18 : y;
      pts.push(`${x},${yy}`);
    }
    return (
      <g opacity={on ? 1 : 0.3}>
        <polyline points={pts.join(" ")} fill="none" stroke={color} strokeWidth={8} strokeLinecap="round" />
        {on && [0, 1, 2, 3].map((k) => {
          const p = (((t * speed) / (x2 - x1) + k / 4) % 1);
          const x = x1 + p * (x2 - x1);
          const yy = ac ? y + Math.sin((x - x1) / 22 - t * 6) * 18 : y;
          return <circle key={k} cx={x} cy={yy} r={9} fill="#fff" />;
        })}
      </g>
    );
  };

  return (
    <g>
      {/* --- Reihe 1: Wechselstrom --- */}
      <g opacity={row[0].on ? 1 : 0.45}>
        <Pillar x={40} y={row[0].y} w={180} h={300} label="NORMAL" screen="~ AC" screenColor={C.yellow} />
        <text x={130} y={row[0].y + 250} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={30} fill={C.white}>bis 22 kW</text>
        <Line x1={230} x2={720} y={row[0].y + 200} ac on={row[0].on} speed={160} color={C.yellow} />
        <text x={475} y={row[0].y + 140} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={32} fill={C.yellow}>Wechselstrom</text>
        <Car x={730} y={row[0].y + 300} fill={fillAc} s={0.78} />
        {/* Bordlader */}
        <g transform={`translate(1000,${row[0].y + 90}) scale(${boardPulse})`}>
          <rect x={-120} y={-48} width={240} height={96} rx={16} fill={t >= tB ? C.yellow : "#3a3f4c"} stroke={INK} strokeWidth={5} />
          <text x={0} y={-6} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={30} fill={INK}>BORDLADER</text>
          <text x={0} y={32} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={30} fill={INK}>~ → =</text>
        </g>
        <line x1={1000} y1={row[0].y + 138} x2={1000} y2={row[0].y + 180} stroke={C.yellow} strokeWidth={6} opacity={t >= tB ? 1 : 0.3} />
        {t >= tB && <text x={1390} y={row[0].y + 100} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={34} fill={C.red}>Engpass</text>}
        {t >= tB && <text x={1390} y={row[0].y + 142} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={26} fill={C.muted}>Umwandlung im Auto</text>}
      </g>

      <line x1={40} y1={350} x2={1560} y2={350} stroke="#3b4a6b" strokeWidth={4} strokeDasharray="14 12" />

      {/* --- Reihe 2: Gleichstrom --- */}
      <g opacity={row[1].on ? 1 : 0.35}>
        <Pillar x={40} y={row[1].y} w={180} h={300} label="SCHNELL" screen="= DC" screenColor={C.green} glow={t >= tD}>
          <rect x={60} y={row[1].y + 196} width={140} height={60} rx={10} fill={t >= tC ? C.yellow : "#3a3f4c"} stroke={INK} strokeWidth={4} />
          <text x={130} y={row[1].y + 236} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={24} fill={INK}>Wandler</text>
        </Pillar>
        <Line x1={230} x2={720} y={row[1].y + 200} ac={false} on={t >= tC} speed={520} color={C.green} />
        <text x={475} y={row[1].y + 160} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={32} fill={C.green}>Gleichstrom</text>
        <Car x={730} y={row[1].y + 300} fill={fillDc} glow={t >= tD} s={0.78} />
        {/* Bordlader wird umgangen */}
        <g transform={`translate(1000,${row[1].y + 90})`} opacity={0.4}>
          <rect x={-120} y={-48} width={240} height={96} rx={16} fill="#3a3f4c" stroke={INK} strokeWidth={5} />
          <text x={0} y={10} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={30} fill={C.muted}>BORDLADER</text>
        </g>
        {t >= tD && <>
          <text x={1390} y={row[1].y + 100} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={34} fill={C.green}>direkt in den Akku</text>
          <text x={1390} y={row[1].y + 142} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={26} fill={C.muted}>bis 400 kW</text>
          <Bolt x={1390} y={row[1].y + 215} s={1.1} />
        </>}
      </g>
    </g>
  );
};

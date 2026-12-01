import React from "react";
import { interpolate, Easing } from "remotion";
import { C, Chip, FONT, KineticText, PopIn, Sfx, useAt, useScene, useT } from "./ui";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const INK = "#11151d";
const ROW = "#4da3ff"; // Sendeleitungen (Zeilen)
const COL = "#ffd23f"; // Empfangsleitungen (Spalten)

/** Kapazitiver Touchscreen (PCAP).
 *  Links ein Handy mit unsichtbarem Elektrodengitter, rechts der Touch-Controller mit Messwert und Koordinaten.
 *  mode "gitter":    Gitter wird sichtbar (grid_at) → Impulse laufen Zeile für Zeile (pulse_at)
 *                    → Finger berührt, Signal an der Kreuzung ändert sich (finger_at) → Controller meldet Position (point_at)
 *  mode "handschuh": Finger im Wollhandschuh tippt (glove_at) → nichts passiert (fail_at)
 *                    → Würstchen tippt (wurst_at) → Berührung erkannt (ok_at)
 *  optional: steps (4 Texte) */
export const TouchScene: React.FC<{ s: any }> = ({ s }) => {
  const { v } = useScene();
  const at = useAt();
  const t = useT();
  const mode: "gitter" | "handschuh" = s.mode === "handschuh" ? "handschuh" : "gitter";
  const cues = mode === "handschuh" ? [s.glove_at, s.fail_at, s.wurst_at, s.ok_at] : [s.grid_at, s.pulse_at, s.finger_at, s.point_at];
  const fr = [0.12, 0.38, 0.6, 0.82];
  const [tA, tB, tC, tD] = cues.map((c, i) => at(c, fr[i]));
  const steps: string[] = s.steps || (mode === "handschuh"
    ? ["Tippen mit Wollhandschuh", "Nichts passiert", "Tippen mit Würstchen", "Erkannt!"]
    : ["Unsichtbares Gitter im Glas", "Impulse laufen durch die Zeilen", "Finger stört das Feld", "Position gefunden!"]);
  const times = [tA, tB, tC, tD];
  let cur = -1;
  times.forEach((x, i) => { if (t >= x) cur = i; });
  const redStep = mode === "handschuh" ? 1 : -1;
  const greenStep = 3;

  const SW = 1600, SH = 700;
  const scale = v ? 0.6 : 0.86;

  // Handy + Gitter
  const P = { x: 150, y: 14, w: 470, h: 672 };
  const G = { x: P.x + 45, y: P.y + 80, w: P.w - 90, h: P.h - 160 };
  const NC = 6, NR = 8;
  const cx = (i: number) => G.x + (G.w * (i + 0.5)) / NC;
  const ry = (j: number) => G.y + (G.h * (j + 0.5)) / NR;
  const TC = 3, TR = 4; // Kreuzung, an der getippt wird
  const tip = { x: cx(TC), y: ry(TR) };

  // Gitter-Sichtbarkeit
  const gridOp = mode === "gitter" ? interpolate(t, [tA, tA + 0.6], [0.08, 1], clamp) : 0.55;
  const scanning = mode === "gitter" ? t >= tB : true;
  const scanT = mode === "gitter" ? t - tB : t;
  const activeRow = scanning ? Math.floor(scanT * 7) % NR : -1;
  const rowPhase = scanning ? (scanT * 7) % 1 : 0;

  // Berührung: Zeitpunkte, Objekt
  let touchStart: number, conductive: boolean, objType: "finger" | "glove" | "wurst";
  let down = 0; // 0 = weit weg, 1 = auf dem Glas
  if (mode === "gitter") {
    objType = "finger"; conductive = true; touchStart = tC;
    down = interpolate(t, [tC - 0.7, tC], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  } else {
    const gDown = interpolate(t, [tA - 0.7, tA], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
    const gUp = interpolate(t, [tB + 0.5, tB + 1.0], [0, 1], clamp);
    const wDown = interpolate(t, [tC - 0.7, tC], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
    if (t < tB + 1.0) { objType = "glove"; conductive = false; touchStart = tA; down = gDown * (1 - gUp); }
    else { objType = "wurst"; conductive = true; touchStart = tC; down = wDown; }
  }
  const touching = down > 0.98 && t >= touchStart;
  const effect = touching && conductive;

  // Messwert an der Kreuzung (100 = ungestört)
  const dip = effect ? interpolate(t, [touchStart, touchStart + 0.35], [0, 1], clamp) : 0;
  const signal = 100 - 22 * dip + (scanning ? Math.sin(t * 23) * 1.5 : 0);
  const found = mode === "gitter" ? t >= tD : t >= tD && effect;
  const foundP = found ? interpolate(t, [tD, tD + 0.4], [0, 1], clamp) : 0;
  const fail = mode === "handschuh" && t >= tB && t < tC;

  // Status
  let status = "bereit", stColor: string = C.white;
  if (mode === "gitter") {
    if (found) { status = "Berührung!"; stColor = C.green; }
    else if (effect) { status = "Signal ändert sich"; stColor = C.yellow; }
    else if (scanning) { status = "misst …"; stColor = C.white; }
  } else {
    if (found) { status = "Berührung!"; stColor = C.green; }
    else if (effect) { status = "Signal ändert sich"; stColor = C.yellow; }
    else if (fail) { status = "keine Änderung"; stColor = C.red; }
    else if (touching) { status = "misst …"; stColor = C.white; }
  }

  // Objekt-Position: kommt von unten rechts
  const off = 1 - down;
  const ox = tip.x + off * 260, oy = tip.y + off * 300;
  const shadowOp = 0.15 + 0.35 * down;

  const R = { x: 760, y: 20, w: 800 };

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
      {s.title && <KineticText text={s.title} at={0} size={v ? 64 : 62} />}
      <div style={{ height: 80 }}>
        {cur >= 0 && <PopIn key={cur} at={times[cur]} sfx={null}><Chip bg={cur === redStep ? C.red : cur === greenStep ? C.green : C.yellow} fg={cur === redStep || cur === greenStep ? C.white : C.ink} size={v ? 42 : 40}><span style={{ opacity: 0.6 }}>{cur + 1}/4 · </span>{steps[cur]}</Chip></PopIn>}
      </div>
      <div style={{ width: SW * scale, height: SH * scale, position: "relative" }}>
        <svg width={SW} height={SH} viewBox={`0 0 ${SW} ${SH}`} style={{ transform: `scale(${scale})`, transformOrigin: "top left", overflow: "hidden" }}>
          <defs>
            <clipPath id="tscreen"><rect x={P.x + 20} y={P.y + 20} width={P.w - 40} height={P.h - 40} rx={34} /></clipPath>
            <radialGradient id="tglow"><stop offset="0%" stopColor={C.yellow} stopOpacity={0.9} /><stop offset="100%" stopColor={C.yellow} stopOpacity={0} /></radialGradient>
          </defs>

          {/* Handy */}
          <rect x={P.x} y={P.y} width={P.w} height={P.h} rx={56} fill="#2a3042" stroke={INK} strokeWidth={8} />
          <rect x={P.x + 20} y={P.y + 20} width={P.w - 40} height={P.h - 40} rx={34} fill="#14213a" />
          <g clipPath="url(#tscreen)">
            {/* App-Kacheln als Bildinhalt */}
            {[0, 1, 2].map((r) => [0, 1, 2].map((c) => (
              <rect key={r * 3 + c} x={P.x + 70 + c * 120} y={P.y + 110 + r * 150} width={90} height={90} rx={22}
                fill={[C.red, C.blue, C.green, C.accent, "#8c6cff", C.yellow, "#3cc", C.red, C.blue][r * 3 + c]} opacity={0.28} />
            )))}
            {/* Empfangsleitungen (Spalten) */}
            {Array.from({ length: NC }).map((_, i) => (
              <line key={"c" + i} x1={cx(i)} y1={G.y - 30} x2={cx(i)} y2={G.y + G.h + 30} stroke={COL} strokeWidth={i === TC && effect ? 8 : 5}
                opacity={gridOp * (scanning ? 0.75 : 0.5)} />
            ))}
            {/* Sendeleitungen (Zeilen) */}
            {Array.from({ length: NR }).map((_, j) => {
              const act = j === activeRow;
              return (
                <g key={"r" + j}>
                  <line x1={G.x - 30} y1={ry(j)} x2={G.x + G.w + 30} y2={ry(j)} stroke={ROW} strokeWidth={act ? 9 : 5} opacity={gridOp * (act ? 1 : 0.55)} />
                  {act && gridOp > 0.5 && <circle cx={G.x - 30 + (G.w + 60) * rowPhase} cy={ry(j)} r={11} fill="#fff" opacity={0.9} />}
                </g>
              );
            })}
            {/* Kreuzungspunkte */}
            {gridOp > 0.3 && Array.from({ length: NR }).map((_, j) => Array.from({ length: NC }).map((_, i) => (
              <circle key={j * NC + i} cx={cx(i)} cy={ry(j)} r={6} fill="#fff" opacity={gridOp * 0.45} />
            )))}
            {/* Wirkung an der Kreuzung */}
            {effect && <circle cx={tip.x} cy={tip.y} r={70 + 12 * Math.sin(t * 10)} fill="url(#tglow)" opacity={dip} />}
            {fail && touching && <circle cx={tip.x} cy={tip.y} r={60} fill="none" stroke={C.red} strokeWidth={6} strokeDasharray="12 10" />}
            {/* Fadenkreuz bei gefundener Position */}
            {foundP > 0 && (
              <g opacity={foundP}>
                <line x1={G.x - 30} y1={tip.y} x2={G.x + G.w + 30} y2={tip.y} stroke={C.green} strokeWidth={4} strokeDasharray="10 8" />
                <line x1={tip.x} y1={G.y - 30} x2={tip.x} y2={G.y + G.h + 30} stroke={C.green} strokeWidth={4} strokeDasharray="10 8" />
                <circle cx={tip.x} cy={tip.y} r={30 + 50 * foundP} fill="none" stroke={C.green} strokeWidth={6} opacity={1 - foundP * 0.6} />
              </g>
            )}
            {/* Schatten + Objekt */}
            <ellipse cx={tip.x + off * 60} cy={tip.y + 18 + off * 40} rx={58} ry={34} fill="#000" opacity={shadowOp} />
            <g transform={`translate(${ox},${oy}) rotate(-28)`}>
              {objType === "finger" && <Finger />}
              {objType === "glove" && <Glove />}
              {objType === "wurst" && <Wurst />}
            </g>
          </g>
          {/* Lautsprecherschlitz */}
          <rect x={P.x + P.w / 2 - 50} y={P.y + 34} width={100} height={12} rx={6} fill="#0b0f18" />

          {/* Legende */}
          {mode === "gitter" && gridOp > 0.3 && (
            <g opacity={gridOp}>
              <line x1={20} y1={610} x2={70} y2={610} stroke={ROW} strokeWidth={8} />
              <text x={20} y={650} fontFamily={FONT} fontWeight={800} fontSize={24} fill={C.muted}>senden</text>
              <line x1={45} y1={470} x2={45} y2={540} stroke={COL} strokeWidth={8} />
              <text x={20} y={575} fontFamily={FONT} fontWeight={800} fontSize={24} fill={C.muted}>messen</text>
            </g>
          )}

          {/* Controller-Panel */}
          <g>
            <rect x={R.x} y={R.y} width={R.w} height={660} rx={26} fill="#14213a" stroke="#3b4a6b" strokeWidth={5} />
            <rect x={R.x + 30} y={R.y + 30} width={90} height={90} rx={14} fill="#222" stroke="#556" strokeWidth={4} />
            {[0, 1, 2, 3].map((k) => <rect key={k} x={R.x + 36 + k * 22} y={R.y + 120} width={10} height={14} fill="#889" />)}
            <text x={R.x + 75} y={R.y + 86} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={26} fill={C.muted}>IC</text>
            <text x={R.x + 150} y={R.y + 70} fontFamily={FONT} fontWeight={900} fontSize={34} fill={C.muted}>TOUCH-CONTROLLER</text>
            <text x={R.x + 150} y={R.y + 120} fontFamily={FONT} fontWeight={900} fontSize={42} fill={stColor}>{status}</text>

            {/* Messwert an der Kreuzung */}
            <text x={R.x + 40} y={R.y + 220} fontFamily={FONT} fontWeight={800} fontSize={30} fill={C.white}>Signal an der Kreuzung</text>
            <rect x={R.x + 40} y={R.y + 245} width={R.w - 80} height={64} rx={16} fill="#0b1222" stroke="#3b4a6b" strokeWidth={4} />
            <rect x={R.x + 48} y={R.y + 253} width={(R.w - 96) * Math.max(0, Math.min(1, signal / 100))} height={48} rx={12}
              fill={effect ? C.yellow : fail ? C.red : ROW} />
            <line x1={R.x + 48 + (R.w - 96) * 0.9} y1={R.y + 238} x2={R.x + 48 + (R.w - 96) * 0.9} y2={R.y + 316} stroke="#fff" strokeWidth={4} strokeDasharray="8 6" />
            <text x={R.x + 48 + (R.w - 96) * 0.9} y={R.y + 350} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={24} fill={C.muted}>Schwelle</text>

            {/* Koordinaten */}
            <text x={R.x + 40} y={R.y + 440} fontFamily={FONT} fontWeight={800} fontSize={30} fill={C.white}>Position</text>
            <g transform={`translate(${R.x + 40},${R.y + 470})`}>
              <rect x={0} y={0} width={340} height={120} rx={18} fill="#0b1222" stroke={found ? C.green : "#3b4a6b"} strokeWidth={5} />
              <text x={170} y={80} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={50} fill={found ? C.green : "#556"}>
                {found ? `X ${TC + 1} · Y ${TR + 1}` : "– · –"}
              </text>
            </g>
            <g transform={`translate(${R.x + 420},${R.y + 470})`}>
              <rect x={0} y={0} width={340} height={120} rx={18} fill={found ? C.green : fail ? C.red : "#0b1222"} stroke={INK} strokeWidth={4} />
              <text x={170} y={78} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={44} fill="#fff">
                {found ? "✓ TIPP" : fail ? "✗ NICHTS" : "…"}
              </text>
            </g>
          </g>
        </svg>
      </div>
      {mode === "gitter" && t >= tA && <Sfx at={tA} name="scan" vol={0.3} />}
      {mode === "gitter" && t >= tB && <Sfx at={tB} name="data" vol={0.3} />}
      {t >= tC && <Sfx at={tC} name="tick" vol={0.45} />}
      {mode === "handschuh" && t >= tA && <Sfx at={tA} name="tick" vol={0.4} />}
      {mode === "handschuh" && t >= tB && <Sfx at={tB} name="thud" vol={0.4} />}
      {t >= tD && <Sfx at={tD} name="ding" vol={0.35} />}
    </div>
  );
};

/** Zeigefinger, Spitze im Ursprung, zeigt nach oben */
const Finger: React.FC = () => (
  <g>
    <rect x={-48} y={-40} width={96} height={360} rx={48} fill="#f1c9a5" stroke={INK} strokeWidth={6} />
    <rect x={-30} y={-28} width={60} height={64} rx={24} fill="#f8ddc6" stroke={INK} strokeWidth={3} opacity={0.9} />
    <path d="M-30 120 Q0 132 30 120" stroke="#c99b78" strokeWidth={5} fill="none" />
    <path d="M-30 230 Q0 242 30 230" stroke="#c99b78" strokeWidth={5} fill="none" />
  </g>
);

const Glove: React.FC = () => (
  <g>
    <rect x={-56} y={-46} width={112} height={380} rx={56} fill="#7d8aa6" stroke={INK} strokeWidth={6} />
    {[0, 1, 2, 3, 4, 5].map((k) => <path key={k} d={`M-50 ${10 + k * 50} Q0 ${30 + k * 50} 50 ${10 + k * 50}`} stroke="#5d6984" strokeWidth={6} fill="none" />)}
    <rect x={-64} y={280} width={128} height={70} rx={20} fill="#c23532" stroke={INK} strokeWidth={6} />
  </g>
);

const Wurst: React.FC = () => (
  <g>
    <rect x={-44} y={-40} width={88} height={380} rx={44} fill="#c8643c" stroke={INK} strokeWidth={6} />
    <path d="M-20 40 Q-30 150 -18 260" stroke="#e8946a" strokeWidth={10} fill="none" strokeLinecap="round" />
  </g>
);

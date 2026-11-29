import React from "react";
import { interpolate, Easing } from "remotion";
import { C, Chip, FONT, KineticText, PopIn, Sfx, useAt, useScene, useT } from "./ui";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const INK = "#11151d";
const IR = "#ff5c8a"; // Infrarot (eigentlich unsichtbar) – als Pink dargestellt
const GLASS = "#9fd7f7";

/** Automatische Schiebetür (Supermarkt).
 *  Links Seitenansicht (draußen | Türlinie mit Sensor | drinnen), rechts oben kleine Frontansicht der Schiebeflügel.
 *  mode "radar":  Radar sendet Mikrowellen (send_at) → Person geht auf die Tür zu (walk_at)
 *                 → Echo kommt gestaucht zurück (echo_at) → Flügel fahren auf, Person geht durch (open_at)
 *  mode "still":  Person bleibt in der offenen Tür stehen (stop_at) → Radar sieht keine Bewegung, Tür will schließen (blind_at)
 *                 → Infrarot-Vorhang erkennt die Person (curtain_at) → Tür bleibt offen (hold_at)
 *  mode "strom":  Strom fällt aus (off_at) → Akku übernimmt (akku_at) → Tür fährt auf (open_at) → Person geht raus (out_at)
 *  optional: steps (4 Texte) */
export const TuerScene: React.FC<{ s: any }> = ({ s }) => {
  const { v } = useScene();
  const at = useAt();
  const t = useT();
  const mode: "radar" | "still" | "strom" = s.mode === "still" || s.mode === "strom" ? s.mode : "radar";

  const cues = mode === "still" ? [s.stop_at, s.blind_at, s.curtain_at, s.hold_at]
    : mode === "strom" ? [s.off_at, s.akku_at, s.open_at, s.out_at]
    : [s.send_at, s.walk_at, s.echo_at, s.open_at];
  const fr = [0.12, 0.38, 0.6, 0.82];
  const [tA, tB, tC, tD] = cues.map((c, i) => at(c, fr[i]));
  const steps: string[] = s.steps || (mode === "still"
    ? ["Du bleibst in der Tür stehen", "Radar: keine Bewegung", "Infrarot-Vorhang sieht dich", "Tür bleibt offen"]
    : mode === "strom"
    ? ["Stromausfall!", "Akku übernimmt", "Tür fährt auf", "Raus ins Freie"]
    : ["Radar sendet Mikrowellen", "Du gehst auf die Tür zu", "Echo kommt verändert zurück", "Tür auf!"]);
  const times = [tA, tB, tC, tD];
  let cur = -1;
  times.forEach((x, i) => { if (t >= x) cur = i; });
  const redStep = mode === "still" ? 1 : mode === "strom" ? 0 : -1;
  const greenStep = 3;

  const SW = 1600, SH = 700;
  const scale = v ? 0.6 : 0.86;
  const floorY = 610;
  const doorX = 720; // Türlinie in der Seitenansicht
  const sens = { x: doorX - 40, y: 168 }; // Radar-Linse

  // ---------------- Türöffnung (0 = zu, 1 = offen)
  let o: number;
  if (mode === "radar") {
    o = interpolate(t, [tD, tD + 0.9], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  } else if (mode === "still") {
    const closing = interpolate(t, [tB + 0.2, tC], [1, 0.62], clamp);
    const reopen = interpolate(t, [tC + 0.15, tC + 0.75], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
    o = t < tC ? closing : closing + (1 - closing) * reopen;
  } else {
    o = interpolate(t, [tC, tC + 1.3], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  }

  // ---------------- Person
  let px: number, moving: boolean, face = 1;
  if (mode === "radar") {
    const a = interpolate(t, [tB, tD], [90, doorX - 190], clamp);
    const b = interpolate(t, [tD + 0.6, tD + 2.6], [0, 420], clamp);
    px = a + b;
    moving = (t > tB && t < tD) || (t > tD + 0.6 && t < tD + 2.6);
  } else if (mode === "still") {
    px = interpolate(t, [0, tA], [260, doorX], { ...clamp, easing: Easing.out(Easing.quad) });
    moving = t < tA - 0.1;
  } else {
    face = -1;
    px = interpolate(t, [tD, tD + 2.4], [960, 230], clamp);
    moving = t > tD && t < tD + 2.4;
  }

  // ---------------- Radarwellen
  const radarOn = mode !== "strom" && t >= (mode === "radar" ? tA : 0);
  const waves: React.ReactNode[] = [];
  if (radarOn) {
    const range = 560;
    const n = 6;
    for (let k = 0; k < n; k++) {
      const r = (((t - (mode === "radar" ? tA : 0)) * 330 + k * (range / n)) % range);
      const op = (1 - r / range) * 0.85 + 0.05;
      waves.push(<path key={"o" + k} d={arc(sens.x, sens.y, Math.max(4, r), 100, 165)} stroke={C.accent} strokeWidth={6} fill="none" opacity={op} strokeLinecap="round" />);
    }
    // Echo von der Person (nur, wenn sie sich bewegt → gestauchte Wellen)
    if (mode === "radar" && t >= tC && t < tD + 0.6) {
      const ex = px + 30, ey = floorY - 250;
      const dist = Math.max(60, Math.hypot(sens.x - ex, sens.y - ey));
      const ang = (Math.atan2(sens.y - ey, sens.x - ex) * 180) / Math.PI;
      for (let k = 0; k < 10; k++) {
        const r = (((t - tC) * 330 + k * (dist / 10)) % dist);
        const op = Math.min(1, (t - tC) * 3) * (1 - r / dist) * 0.9 + 0.1;
        waves.push(<path key={"e" + k} d={arc(ex, ey, Math.max(4, r), ang - 28, ang + 28)} stroke={C.yellow} strokeWidth={6} fill="none" opacity={op} strokeLinecap="round" />);
      }
    }
  }

  // ---------------- Infrarot-Vorhang
  const curtainOn = mode === "still" && t >= tC;
  const curtainOp = curtainOn ? interpolate(t, [tC, tC + 0.3], [0, 1], clamp) * (0.75 + 0.25 * Math.sin(t * 14)) : 0;

  // ---------------- Strom
  const dark = mode === "strom" ? interpolate(t, [tA, tA + 0.25], [0, 0.42], clamp) : 0;
  const akku = mode === "strom" && t >= tB;
  const akkuFill = akku ? interpolate(t, [tB, tB + 0.8], [0, 1], clamp) : 0;

  // ---------------- Statusanzeige
  let label = "RADAR", status = "", stColor = C.muted;
  if (mode === "radar") {
    status = t >= tC ? "Bewegung zur Tür!" : t >= tA ? "sucht …" : "bereit";
    stColor = t >= tC ? C.green : C.white;
  } else if (mode === "still") {
    if (t >= tC) { label = "INFRAROT"; status = "Person erkannt!"; stColor = C.green; }
    else if (t >= tB) { status = "keine Bewegung"; stColor = C.red; }
    else { status = "Bewegung"; stColor = C.white; }
  } else {
    label = "STROM";
    if (t >= tB) { label = "AKKU"; status = "übernimmt"; stColor = C.green; }
    else if (t >= tA) { status = "AUS"; stColor = C.red; }
    else { status = "an"; stColor = C.white; }
  }

  // Frontansicht
  const FX = 1110, FY = 40, FW = 450, FH = 400;
  const leafW = FW / 2 - 14;
  const shift = o * (leafW - 18);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
      {s.title && <KineticText text={s.title} at={0} size={v ? 64 : 62} />}
      <div style={{ height: 80 }}>
        {cur >= 0 && <PopIn key={cur} at={times[cur]} sfx={null}><Chip bg={cur === redStep ? C.red : cur === greenStep ? C.green : C.yellow} fg={cur === redStep || cur === greenStep ? C.white : C.ink} size={v ? 42 : 40}><span style={{ opacity: 0.6 }}>{cur + 1}/4 · </span>{steps[cur]}</Chip></PopIn>}
      </div>
      <div style={{ width: SW * scale, height: SH * scale, position: "relative" }}>
        <svg width={SW} height={SH} viewBox={`0 0 ${SW} ${SH}`} style={{ transform: `scale(${scale})`, transformOrigin: "top left", overflow: "hidden" }}>
          <defs>
            <clipPath id="tfront"><rect x={FX} y={FY + 60} width={FW} height={FH - 60} /></clipPath>
            <clipPath id="tside"><rect x={0} y={0} width={1060} height={SH} /></clipPath>
          </defs>

          <g clipPath="url(#tside)">
            {/* Boden draußen / drinnen */}
            <rect x={0} y={floorY} width={doorX} height={SH - floorY} fill="#2b3140" />
            <rect x={doorX} y={floorY} width={1060 - doorX} height={SH - floorY} fill="#3a3f52" />
            <rect x={0} y={floorY} width={1060} height={6} fill="#4a5268" />
            <text x={40} y={floorY + 60} fontFamily={FONT} fontWeight={800} fontSize={30} fill={C.muted}>DRAUSSEN</text>
            <text x={1030} y={floorY + 60} textAnchor="end" fontFamily={FONT} fontWeight={800} fontSize={30} fill={C.muted}>DRINNEN</text>

            {/* Gebäude: Sturz über der Tür + Wand drinnen */}
            <rect x={doorX - 10} y={0} width={340} height={150} fill="#c8cdd6" stroke={INK} strokeWidth={6} />
            <rect x={sens.x - 60} y={110} width={doorX - sens.x + 50} height={18} fill="#9aa3b5" stroke={INK} strokeWidth={4} />
            <rect x={doorX} y={150} width={22} height={floorY - 150} fill={GLASS} opacity={0.35 + 0.4 * (1 - o)} stroke={INK} strokeWidth={4} />
            {/* Sensor-Kasten */}
            <rect x={sens.x - 50} y={124} width={110} height={44} rx={10} fill="#5b6476" stroke={INK} strokeWidth={5} />
            <circle cx={sens.x - 10} cy={146} r={9} fill={radarOn ? C.accent : "#3b4a6b"} />
            <circle cx={sens.x + 22} cy={146} r={9} fill={curtainOn ? IR : "#3b4a6b"} />
            {/* Deckenlampe drinnen */}
            <rect x={900} y={150} width={90} height={14} rx={6} fill={mode === "strom" && t >= tA ? "#555" : C.yellow} />
            {!(mode === "strom" && t >= tA) && <path d="M900 164 L860 330 L1030 330 L990 164 Z" fill={C.yellow} opacity={0.08} />}

            {waves}

            {/* Infrarot-Vorhang: Strahlen senkrecht nach unten an der Türlinie */}
            {curtainOp > 0 && [0, 1, 2, 3, 4].map((i) => {
              const x2 = doorX - 110 + i * 40;
              return (
                <g key={i} opacity={curtainOp}>
                  <line x1={sens.x + 22} y1={160} x2={x2} y2={floorY} stroke={IR} strokeWidth={5} strokeDasharray="14 10" />
                  <ellipse cx={x2} cy={floorY + 4} rx={16} ry={6} fill={IR} />
                </g>
              );
            })}

            {/* Person */}
            <Person x={px} y={floorY} t={t} moving={moving} face={face} glow={curtainOn ? IR : null} />

            {/* Fluchtweg-Pfeil */}
            {mode === "strom" && t >= tD && (
              <g opacity={interpolate(t, [tD, tD + 0.3], [0, 1], clamp)}>
                <rect x={60} y={250} width={260} height={90} rx={14} fill={C.green} stroke={INK} strokeWidth={5} />
                <path d="M110 295 L160 260 L160 280 L280 280 L280 310 L160 310 L160 330 Z" fill="#fff" />
              </g>
            )}

            {dark > 0 && <rect x={0} y={0} width={1060} height={SH} fill="#000" opacity={dark} />}
          </g>

          {/* Statusanzeige oben links */}
          <g>
            <rect x={20} y={20} width={470} height={150} rx={22} fill="#14213a" stroke="#3b4a6b" strokeWidth={5} />
            <text x={48} y={70} fontFamily={FONT} fontWeight={900} fontSize={32} fill={C.muted}>{label}{mode === "radar" ? " · 24 GHz" : ""}</text>
            <text x={48} y={135} fontFamily={FONT} fontWeight={900} fontSize={40} fill={stColor}>{status}</text>
            {mode === "strom" && (
              <g transform="translate(400,60)">
                <rect x={0} y={0} width={56} height={90} rx={8} fill="none" stroke={akku ? C.green : C.muted} strokeWidth={5} />
                <rect x={16} y={-10} width={24} height={10} rx={3} fill={akku ? C.green : C.muted} />
                <rect x={7} y={7 + 76 * (1 - akkuFill)} width={42} height={76 * akkuFill} rx={4} fill={C.green} />
              </g>
            )}
          </g>

          {/* Frontansicht */}
          <g>
            <rect x={FX - 20} y={FY - 20} width={FW + 40} height={FH + 70} rx={26} fill="#14213a" stroke="#3b4a6b" strokeWidth={5} />
            <text x={FX + FW / 2} y={FY + FH + 36} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={28} fill={C.muted}>VON VORNE</text>
            <rect x={FX} y={FY} width={FW} height={60} fill="#c8cdd6" stroke={INK} strokeWidth={5} />
            <rect x={FX + FW / 2 - 50} y={FY + 14} width={100} height={32} rx={8} fill="#5b6476" stroke={INK} strokeWidth={4} />
            <circle cx={FX + FW / 2 - 18} cy={FY + 30} r={7} fill={radarOn ? C.accent : "#3b4a6b"} />
            <circle cx={FX + FW / 2 + 18} cy={FY + 30} r={7} fill={curtainOn ? IR : "#3b4a6b"} />
            <rect x={FX} y={FY + 60} width={FW} height={FH - 60} fill={mode === "strom" && t >= tA ? "#0d1220" : "#1d2a44"} />
            <g clipPath="url(#tfront)">
              <rect x={FX + 8 - shift} y={FY + 66} width={leafW} height={FH - 70} fill={GLASS} opacity={0.75} stroke={INK} strokeWidth={5} />
              <rect x={FX + FW / 2 + 6 + shift} y={FY + 66} width={leafW} height={FH - 70} fill={GLASS} opacity={0.75} stroke={INK} strokeWidth={5} />
              <rect x={FX + FW / 2 - 16 - shift} y={FY + 200} width={8} height={70} rx={4} fill={INK} />
              <rect x={FX + FW / 2 + 8 + shift} y={FY + 200} width={8} height={70} rx={4} fill={INK} />
            </g>
            <rect x={FX} y={FY + 60} width={FW} height={FH - 60} fill="none" stroke={INK} strokeWidth={6} />
            {mode === "still" && t >= tB && t < tC + 0.75 && (
              <g>
                <path d={`M${FX + 60} ${FY + 330} L${FX + 140} ${FY + 330}`} stroke={C.red} strokeWidth={8} strokeLinecap="round" />
                <path d={`M${FX + FW - 60} ${FY + 330} L${FX + FW - 140} ${FY + 330}`} stroke={C.red} strokeWidth={8} strokeLinecap="round" />
              </g>
            )}
            {dark > 0 && <rect x={FX} y={FY} width={FW} height={FH} fill="#000" opacity={dark * 0.8} />}
          </g>
        </svg>
      </div>
      {/* Sounds */}
      {mode === "radar" && t >= tA && <Sfx at={tA} name="scan" vol={0.3} />}
      {mode === "radar" && t >= tC && <Sfx at={tC} name="data" vol={0.35} />}
      {mode === "still" && t >= tB && <Sfx at={tB} name="tick" vol={0.45} />}
      {mode === "still" && t >= tC && <Sfx at={tC} name="scan" vol={0.35} />}
      {mode === "strom" && t >= tA && <Sfx at={tA} name="thud" vol={0.45} />}
      {mode === "strom" && t >= tB && <Sfx at={tB} name="data" vol={0.35} />}
      {mode === "radar" && t >= tD && <Sfx at={tD} name="whoosh" vol={0.4} />}
      {mode === "still" && t >= tC + 0.15 && <Sfx at={tC + 0.15} name="whoosh" vol={0.35} />}
      {mode === "strom" && t >= tC && <Sfx at={tC} name="whoosh" vol={0.4} />}
      {(mode === "still" ? t >= tD : mode === "radar" ? t >= tD + 0.9 : t >= tD) && <Sfx at={mode === "radar" ? tD + 0.9 : tD} name="ding" vol={0.3} />}
    </div>
  );
};

/** Einfache Figur (Fußpunkt x/y), läuft mit schwingenden Beinen */
const Person: React.FC<{ x: number; y: number; t: number; moving: boolean; face: number; glow: string | null }> = ({ x, y, t, moving, face, glow }) => {
  const sw = moving ? Math.sin(t * 9) * 22 : 0;
  const bob = moving ? Math.abs(Math.sin(t * 9)) * 6 : 0;
  return (
    <g transform={`translate(${x},${y - bob}) scale(${face},1)`} style={{ filter: glow ? `drop-shadow(0 0 18px ${glow})` : "none" }}>
      {/* Beine */}
      <g transform={`rotate(${sw} 0 -120)`}><rect x={-14} y={-120} width={26} height={120} rx={12} fill="#2c3550" stroke={INK} strokeWidth={4} /></g>
      <g transform={`rotate(${-sw} 0 -120)`}><rect x={-12} y={-120} width={26} height={120} rx={12} fill="#36406a" stroke={INK} strokeWidth={4} /></g>
      {/* Körper */}
      <rect x={-40} y={-260} width={80} height={150} rx={30} fill={C.red} stroke={INK} strokeWidth={5} />
      {/* Arm mit Einkaufstasche */}
      <g transform={`rotate(${-sw * 0.6} 0 -240)`}>
        <rect x={-10} y={-245} width={22} height={100} rx={11} fill="#c23532" stroke={INK} strokeWidth={4} />
        <rect x={-18} y={-150} width={44} height={46} rx={8} fill={C.yellow} stroke={INK} strokeWidth={4} />
      </g>
      {/* Kopf */}
      <circle cx={4} cy={-298} r={36} fill="#f1c9a5" stroke={INK} strokeWidth={5} />
      <circle cx={18} cy={-304} r={5} fill={INK} />
      <path d="M-30 -312 Q0 -350 38 -314 Q20 -330 -30 -312 Z" fill="#4a3426" stroke={INK} strokeWidth={3} />
    </g>
  );
};

/** Kreisbogen um (cx,cy) mit Radius r von Winkel a0 bis a1 (Grad, 0 = rechts, 90 = unten) */
function arc(cx: number, cy: number, r: number, a0: number, a1: number) {
  const p = (a: number) => [cx + Math.cos((a * Math.PI) / 180) * r, cy + Math.sin((a * Math.PI) / 180) * r];
  const [x0, y0] = p(a0), [x1, y1] = p(a1);
  return `M ${x0} ${y0} A ${r} ${r} 0 0 1 ${x1} ${y1}`;
}

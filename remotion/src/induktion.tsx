import React from "react";
import { interpolate, Easing } from "remotion";
import { C, Chip, FONT, KineticText, PopIn, Sfx, useAt, useScene, useT } from "./ui";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const INK = "#11151d";
const COPPER = "#d9853b";

/** Induktionskochfeld im Querschnitt.
 *  mode "prinzip": Spule unter dem Glas bekommt Wechselstrom (coil_at) → Magnetfeld pulsiert durchs Glas (field_at)
 *                  → Wirbelströme im Topfboden, Boden glüht (wirbel_at) → Wasser kocht, Glas bleibt kühl (heat_at)
 *  mode "topf":    Alutopf auf der Zone: Anzeige blinkt, nichts passiert (alu_at) → Magnet-Test am Stahltopf, haftet (magnet_at)
 *                  → Stahltopf wird heiß (ok_at)
 *  optional: steps (Texte, 4 bzw. 3) */
export const InduktionScene: React.FC<{ s: any }> = ({ s }) => {
  const { v } = useScene();
  const at = useAt();
  const t = useT();
  const mode: "prinzip" | "topf" = s.mode === "topf" ? "topf" : "prinzip";
  const cues = mode === "topf" ? [s.alu_at, s.magnet_at, s.ok_at] : [s.coil_at, s.field_at, s.wirbel_at, s.heat_at];
  const fr = mode === "topf" ? [0.1, 0.45, 0.75] : [0.08, 0.3, 0.55, 0.8];
  const times = cues.map((c, i) => at(c, fr[i]));
  const steps: string[] = s.steps || (mode === "topf"
    ? ["Alutopf: nichts passiert", "Magnet-Test: haftet", "Stahltopf wird heiß"]
    : ["Strom fließt durch die Spule", "Magnetfeld wechselt ständig", "Wirbelströme im Topfboden", "Topf heiß, Glas kühl"]);
  let cur = -1;
  times.forEach((x, i) => { if (t >= x) cur = i; });
  const n = times.length;
  const bad = mode === "topf" && cur === 0;
  const good = cur === n - 1;

  const SW = 1600, SH = 700;
  const scale = v ? 0.6 : 0.86;

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
      {s.title && <KineticText text={s.title} at={0} size={v ? 64 : 62} />}
      <div style={{ height: 80 }}>
        {cur >= 0 && <PopIn key={cur} at={times[cur]} sfx={null}><Chip bg={good ? C.green : bad ? C.red : C.yellow} fg={good || bad ? C.white : C.ink} size={40}><span style={{ opacity: 0.6 }}>{cur + 1}/{n} · </span>{steps[cur]}</Chip></PopIn>}
      </div>
      <div style={{ width: SW * scale, height: SH * scale, position: "relative" }}>
        <svg width={SW} height={SH} viewBox={`0 0 ${SW} ${SH}`} style={{ transform: `scale(${scale})`, transformOrigin: "top left", overflow: "hidden" }}>
          {mode === "topf" ? <Topf t={t} T={times} /> : <Prinzip t={t} T={times} />}
        </svg>
      </div>
      {times.map((x, i) => t >= x && (
        <Sfx key={i} at={x} name={mode === "topf" ? ["tick", "thud", "ding"][i] : ["tick", "whoosh", "data", "ding"][i]} vol={0.4} />
      ))}
    </div>
  );
};

type TP = { t: number; T: number[] };

/** Farbe zwischen zwei Hex-Werten mischen */
const mix = (a: string, b: string, k: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  const q = Math.max(0, Math.min(1, k));
  return "#" + A.map((x, i) => Math.round(x + (B[i] - x) * q).toString(16).padStart(2, "0")).join("");
};

/** Topf im Querschnitt: Mitte x, Unterkante des Bodens y */
const Pot: React.FC<{ x: number; y: number; w: number; h: number; wall: string; base: string; heat: number; water?: boolean; boil?: number; t: number; label?: string }> = ({ x, y, w, h, wall, base, heat, water = true, boil = 0, t, label }) => {
  const baseCol = mix(base, "#ff5a1f", heat);
  const top = y - h;
  return (
    <g>
      {/* Griffe */}
      <rect x={x - w / 2 - 50} y={top + 30} width={56} height={22} rx={10} fill={INK} />
      <rect x={x + w / 2 - 6} y={top + 30} width={56} height={22} rx={10} fill={INK} />
      {/* Wasser */}
      {water && <rect x={x - w / 2 + 14} y={top + 70} width={w - 28} height={h - 70 - 30} fill={mix("#2f6fd6", "#4c8cf0", boil)} opacity={0.9} />}
      {/* Blasen */}
      {water && boil > 0 && Array.from({ length: 10 }).map((_, i) => {
        const ph = ((t * (0.9 + (i % 3) * 0.25) + i * 0.37) % 1);
        const bx = x - w / 2 + 40 + ((i * 97) % (w - 80));
        const by = y - 40 - ph * (h - 120);
        return <circle key={i} cx={bx} cy={by} r={6 + (i % 3) * 3} fill="none" stroke="#e6f0ff" strokeWidth={3} opacity={boil * (1 - ph * 0.6)} />;
      })}
      {/* Wände */}
      <path d={`M${x - w / 2} ${top} L${x - w / 2} ${y - 26} L${x - w / 2 + 14} ${y - 26} L${x - w / 2 + 14} ${top} Z`} fill={wall} stroke={INK} strokeWidth={4} />
      <path d={`M${x + w / 2} ${top} L${x + w / 2} ${y - 26} L${x + w / 2 - 14} ${y - 26} L${x + w / 2 - 14} ${top} Z`} fill={wall} stroke={INK} strokeWidth={4} />
      {/* Boden */}
      <rect x={x - w / 2} y={y - 30} width={w} height={30} rx={6} fill={baseCol} stroke={INK} strokeWidth={4} />
      {heat > 0.15 && <rect x={x - w / 2 - 6} y={y - 36} width={w + 12} height={42} rx={10} fill="none" stroke="#ff8a3d" strokeWidth={6} opacity={(heat - 0.15) * (0.6 + 0.3 * Math.sin(t * 8))} />}
      {/* Dampf */}
      {boil > 0.3 && [0, 1, 2].map((k) => {
        const ph = (t * 0.6 + k / 3) % 1;
        const sx = x - 90 + k * 90;
        return <path key={k} d={`M${sx} ${top - 10 - ph * 90} q 20 -25 0 -50 q -20 -25 0 -50`} fill="none" stroke="#dfe6f2" strokeWidth={7} strokeLinecap="round" opacity={(boil - 0.3) * (1 - ph)} />;
      })}
      {label && <text x={x} y={top + 50} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={34} fill={C.white}>{label}</text>}
    </g>
  );
};

/** Glaskeramik-Platte + Spule darunter */
const Hob: React.FC<{ x: number; w: number; t: number; on: number; phase: number; display?: string; blink?: boolean; glassTemp?: string }> = ({ x, w, t, on, phase, display, blink, glassTemp }) => {
  const coilN = 12;
  const coilW = Math.min(560, w - 120);
  return (
    <g>
      {/* Gehäuse */}
      <rect x={x - w / 2} y={470} width={w} height={150} rx={14} fill="#1a1f2b" stroke="#3b4a6b" strokeWidth={4} />
      {/* Spule: Windungen im Querschnitt */}
      {Array.from({ length: coilN }).map((_, i) => {
        const cx = x - coilW / 2 + (i + 0.5) * (coilW / coilN);
        const left = i < coilN / 2;
        const dir = (left ? 1 : -1) * (phase >= 0 ? 1 : -1);
        return (
          <g key={i}>
            <circle cx={cx} cy={520} r={coilW / coilN / 2 - 3} fill={mix(COPPER, "#ffd27a", on * (0.5 + 0.5 * Math.abs(phase)))} stroke={INK} strokeWidth={3} />
            {on > 0.5 && (dir > 0
              ? <circle cx={cx} cy={520} r={5} fill={INK} />
              : <g stroke={INK} strokeWidth={4}><line x1={cx - 7} y1={513} x2={cx + 7} y2={527} /><line x1={cx + 7} y1={513} x2={cx - 7} y2={527} /></g>)}
          </g>
        );
      })}
      <text x={x} y={586} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={26} fill={C.muted}>Kupferspule</text>
      {/* Glasplatte */}
      <rect x={x - w / 2 - 20} y={436} width={w + 40} height={30} rx={6} fill="#2a2f3a" stroke="#596377" strokeWidth={3} opacity={0.95} />
      <line x1={x - w / 2} y1={442} x2={x + w / 2} y2={442} stroke="#ffffff" strokeOpacity={0.18} strokeWidth={3} />
      {glassTemp && <text x={x + w / 2 + 10} y={430} textAnchor="end" fontFamily={FONT} fontWeight={800} fontSize={26} fill="#9fd4ff">{glassTemp}</text>}
      {/* Anzeige */}
      {display && (
        <g>
          <rect x={x - 46} y={634} width={92} height={56} rx={10} fill="#0e1a30" stroke="#3b4a6b" strokeWidth={3} />
          <text x={x} y={676} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={38} fill={C.red} opacity={blink ? (Math.sin(t * 10) > 0 ? 1 : 0.15) : 1}>{display}</text>
        </g>
      )}
    </g>
  );
};

const Prinzip: React.FC<TP> = ({ t, T }) => {
  const [tA, tB, tC, tD] = T;
  const X = 640;
  const on = interpolate(t, [tA, tA + 0.5], [0, 1], clamp);
  // Wechselstrom: sichtbar langsam, Richtung kippt
  const phase = on > 0 ? Math.sin((t - tA) * 9) : 0;
  const field = interpolate(t, [tB, tB + 0.6], [0, 1], clamp);
  const eddy = interpolate(t, [tC, tC + 0.6], [0, 1], clamp);
  const heat = interpolate(t, [tC + 0.2, tC + 2.4], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const boil = interpolate(t, [tD, tD + 1.0], [0, 1], clamp);
  const temp = Math.round(20 + 80 * interpolate(t, [tC + 0.2, tD + 0.8], [0, 1], clamp));

  return (
    <g>
      <Hob x={X} w={760} t={t} on={on} phase={phase} />
      {/* Stromkabel */}
      <path d={`M0 560 L${X - 380} 560`} stroke={on > 0 ? C.yellow : "#3b4a6b"} strokeWidth={8} />
      {on > 0 && <text x={30} y={540} fontFamily={FONT} fontWeight={900} fontSize={40} fill={C.yellow}>~</text>}

      {/* Magnetfeldlinien */}
      {field > 0 && [0, 1, 2, 3].map((k) => {
        const rx = 70 + k * 60, ry = 70 + k * 30;
        const op = field * (0.35 + 0.55 * Math.abs(phase));
        return (
          <g key={k} opacity={op}>
            <ellipse cx={X - 140} cy={470} rx={rx} ry={ry} fill="none" stroke={C.accent} strokeWidth={5} strokeDasharray="18 12" strokeDashoffset={(phase >= 0 ? 1 : -1) * t * 60} />
            <ellipse cx={X + 140} cy={470} rx={rx} ry={ry} fill="none" stroke={C.accent} strokeWidth={5} strokeDasharray="18 12" strokeDashoffset={(phase >= 0 ? -1 : 1) * t * 60} />
          </g>
        );
      })}

      <Pot x={X} y={434} w={520} h={300} wall="#9aa3b5" base="#6d7686" heat={heat} boil={boil} t={t} />

      {/* Wirbelströme im Boden */}
      {eddy > 0 && [-170, -60, 60, 170].map((dx, i) => (
        <ellipse key={i} cx={X + dx} cy={419} rx={46} ry={10} fill="none" stroke={C.yellow} strokeWidth={5} strokeDasharray="14 9" strokeDashoffset={(i % 2 ? 1 : -1) * t * 90} opacity={eddy} />
      ))}

      {/* Infokarten rechts */}
      {t >= tA && t < tB + 0.1 && (
        <Card x={1090} y={150} col={C.yellow} a="Wechselstrom" b="20.000 bis 100.000" c="Mal pro Sekunde" k={on} />
      )}
      {t >= tB && t < tC && (
        <Card x={1090} y={150} col={C.accent} a="Magnetfeld" b="geht durchs Glas" c="kippt ständig um" k={field} />
      )}
      {t >= tC && t < tD && (
        <Card x={1090} y={150} col={C.yellow} a="Wirbelströme" b="im Topfboden" c="machen ihn heiß" k={eddy} />
      )}
      {t >= tD && (
        <g opacity={boil}>
          <Card x={1090} y={110} col={C.red} a="Topf" b={`${temp} °C`} c="Hitze entsteht im Boden" k={1} />
          <Card x={1090} y={330} col={C.blue} a="Glasplatte" b="kein Heizelement" c="wird nur vom Topf warm" k={1} />
        </g>
      )}
    </g>
  );
};

const Card: React.FC<{ x: number; y: number; col: string; a: string; b: string; c: string; k: number }> = ({ x, y, col, a, b, c, k }) => (
  <g opacity={k} transform={`translate(${x + (1 - k) * 40},${y})`}>
    <rect x={0} y={0} width={470} height={190} rx={22} fill="#0e1a30" stroke={col} strokeWidth={5} />
    <text x={235} y={52} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={34} fill={col}>{a}</text>
    <text x={235} y={112} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={46} fill={C.white}>{b}</text>
    <text x={235} y={160} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={28} fill={C.muted}>{c}</text>
  </g>
);

const Topf: React.FC<TP> = ({ t, T }) => {
  const [tA, tB, tC] = T;
  const L = 420, R = 1180;
  // Alutopf links
  const aluIn = interpolate(t, [tA - 0.3, tA + 0.3], [-260, 0], { ...clamp, easing: Easing.out(Easing.back(1.4)) });
  // Magnet fällt auf Stahltopf
  const mDrop = interpolate(t, [tB, tB + 0.45], [-220, 0], { ...clamp, easing: Easing.in(Easing.quad) });
  const mOn = t >= tB;
  const stuck = t >= tB + 0.45;
  const on = interpolate(t, [tC, tC + 0.4], [0, 1], clamp);
  const phase = on > 0 ? Math.sin((t - tC) * 9) : 0;
  const heat = interpolate(t, [tC + 0.2, tC + 1.8], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const boil = interpolate(t, [tC + 1.2, tC + 2.2], [0, 1], clamp);
  const steelY = 434;

  return (
    <g>
      {/* Linke Zone: Aluminium */}
      <Hob x={L} w={560} t={t} on={t >= tA ? 0.15 : 0} phase={0} display={t >= tA ? "9" : undefined} blink={t >= tA} />
      <g transform={`translate(0,${aluIn})`}>
        <Pot x={L} y={434} w={380} h={240} wall="#cfd6e2" base="#c9cfd9" heat={0} t={t} label="ALU" />
      </g>
      {t >= tA + 0.4 && (
        <g>
          <rect x={L - 230} y={30} width={460} height={110} rx={18} fill="#0e1a30" stroke={C.red} strokeWidth={5} />
          <text x={L} y={78} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={34} fill={C.red}>Nicht magnetisch</text>
          <text x={L} y={120} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={28} fill={C.white}>Kochfeld blinkt, bleibt kalt</text>
        </g>
      )}

      {/* Rechte Zone: Stahl / Gusseisen */}
      <Hob x={R} w={560} t={t} on={on} phase={phase} />
      <Pot x={R} y={steelY} w={380} h={240} wall="#4d5566" base="#3a404c" heat={heat} boil={boil} t={t} label="STAHL" />
      {/* Magnet (Hufeisen) am Topfboden außen, rechts unten an der Wand */}
      {mOn && (
        <g transform={`translate(${R + 270},${steelY - 100 + mDrop}) rotate(-90)`}>
          <path d="M-34 -60 L-34 10 A34 34 0 0 0 34 10 L34 -60 L14 -60 L14 10 A14 14 0 0 1 -14 10 L-14 -60 Z" fill={C.red} stroke={INK} strokeWidth={4} />
          <rect x={-34} y={-78} width={20} height={20} fill="#e6e9ef" stroke={INK} strokeWidth={3} />
          <rect x={14} y={-78} width={20} height={20} fill="#e6e9ef" stroke={INK} strokeWidth={3} />
        </g>
      )}
      {stuck && (
        <g>
          <rect x={R - 230} y={30} width={460} height={110} rx={18} fill="#0e1a30" stroke={t >= tC ? C.green : C.yellow} strokeWidth={5} />
          <text x={R} y={78} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={34} fill={t >= tC ? C.green : C.yellow}>{t >= tC ? "✓ Wird heiß" : "Magnet haftet"}</text>
          <text x={R} y={120} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={28} fill={C.white}>{t >= tC ? "Hitze direkt im Boden" : "Topf ist geeignet"}</text>
        </g>
      )}
    </g>
  );
};

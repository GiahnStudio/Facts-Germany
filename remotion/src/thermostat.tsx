import React from "react";
import { interpolate, Easing } from "remotion";
import { C, Chip, FONT, KineticText, PopIn, Sfx, useAt, useScene, useT } from "./ui";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
/** Stützstellen streng steigend machen (Cues können eng beieinander liegen) */
const mono = (xs: number[]) => xs.reduce<number[]>((o, x, i) => { o.push(i ? Math.max(x, o[i - 1] + 0.01) : x); return o; }, []);
const INK = "#11151d";

/** Heizkörper-Thermostat.
 *  mode "prinzip": Querschnitt Heizkörper + Ventil + Thermostatkopf.
 *                  Raum kalt, Ventil offen, heißes Wasser fließt (cold_at) → Raum wird warm, Fühlerfüllung dehnt sich aus (warm_at)
 *                  → Stift drückt das Ventil zu, Wasser stoppt (close_at) → Raum kühlt ab, Füllung zieht sich zusammen, Ventil öffnet wieder (cool_at)
 *  mode "stufe":   Drehknopf + Diagramm Raumtemperatur über Zeit. Stufe 3: steigt, bleibt bei 20 °C (set3_at)
 *                  → Stufe 5: steigt genauso schnell (set5_at) → heizt einfach weiter bis 28 °C (over_at)
 *  optional: steps (Texte, 4 bzw. 3) */
export const ThermostatScene: React.FC<{ s: any }> = ({ s }) => {
  const { v } = useScene();
  const at = useAt();
  const t = useT();
  const mode: "prinzip" | "stufe" = s.mode === "stufe" ? "stufe" : "prinzip";
  const cues = mode === "stufe" ? [s.set3_at, s.set5_at, s.over_at] : [s.cold_at, s.warm_at, s.close_at, s.cool_at];
  const fr = mode === "stufe" ? [0.1, 0.45, 0.72] : [0.08, 0.3, 0.55, 0.8];
  const times = cues.map((c, i) => at(c, fr[i]));
  const steps: string[] = s.steps || (mode === "stufe"
    ? ["Stufe 3: bis etwa 20 °C", "Stufe 5: genauso schnell", "… nur heizt sie weiter"]
    : ["Raum kalt: Ventil offen", "Füllung dehnt sich aus", "Stift drückt Ventil zu", "Kühler: Ventil öffnet"]);
  let cur = -1;
  times.forEach((x, i) => { if (t >= x) cur = i; });
  const n = times.length;
  const bad = mode === "stufe" && cur === 2;
  const good = mode === "prinzip" ? cur === n - 1 : false;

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
          {mode === "stufe" ? <Stufe t={t} T={times} v={v} /> : <Prinzip t={t} T={times} v={v} />}
        </svg>
      </div>
      {times.map((x, i) => t >= x && (
        <Sfx key={i} at={x} name={mode === "stufe" ? ["tick", "tick", "thud"][i] : ["whoosh", "data", "thud", "ding"][i]} vol={0.4} />
      ))}
    </div>
  );
};

type TP = { t: number; T: number[]; v: boolean };

const mix = (a: string, b: string, k: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  const q = Math.max(0, Math.min(1, k));
  return "#" + A.map((x, i) => Math.round(x + (B[i] - x) * q).toString(16).padStart(2, "0")).join("");
};

const COLD = "#5b6f94";
const HOT = "#e8553a";

/** Heizkörper (Rippen) */
const Radiator: React.FC<{ x: number; y: number; w: number; h: number; heat: number; t: number }> = ({ x, y, w, h, heat, t }) => {
  const ribs = 7;
  const rw = w / ribs;
  const col = mix(COLD, HOT, heat);
  return (
    <g>
      {Array.from({ length: ribs }).map((_, i) => (
        <rect key={i} x={x + i * rw + 4} y={y} width={rw - 8} height={h} rx={rw / 2 - 4} fill={col} stroke={INK} strokeWidth={4} />
      ))}
      <rect x={x - 6} y={y + 26} width={w + 12} height={22} rx={8} fill={col} stroke={INK} strokeWidth={4} />
      <rect x={x - 6} y={y + h - 48} width={w + 12} height={22} rx={8} fill={col} stroke={INK} strokeWidth={4} />
      {/* Wärmewellen */}
      {heat > 0.3 && [0, 1, 2, 3].map((k) => {
        const ph = (t * 0.55 + k / 4) % 1;
        const sx = x + 50 + k * (w - 100) / 3;
        return <path key={k} d={`M${sx} ${y - 14 - ph * 80} q 16 -20 0 -40 q -16 -20 0 -40`} fill="none" stroke={HOT} strokeWidth={6} strokeLinecap="round" opacity={(heat - 0.3) * (1 - ph)} />;
      })}
    </g>
  );
};

const Prinzip: React.FC<TP> = ({ t, T, v }) => {
  const [tA, tB, tC, tD] = T;
  // Ventilöffnung: offen, dann zu, dann wieder halb offen
  const open = interpolate(t, mono([tC, tC + 0.7, tD + 0.4, tD + 1.2]), [1, 0, 0, 0.55], clamp);
  // Ausdehnung der Fühlerfüllung
  const exp = interpolate(t, mono([tB, tC, tC + 0.7, tD + 0.2, tD + 1.0]), [0, 0.75, 1, 1, 0.7], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const flowOn = t >= tA ? open : 0;
  const heat = interpolate(t, mono([tA, tA + 1.6, tC + 0.6, tC + 3, tD + 1, tD + 3]), [0.05, 1, 1, 0.65, 0.65, 0.85], clamp);
  const room = interpolate(t, mono([tA, tB, tC, tD, tD + 1.0]), [16, 17, 20, 20, 19], clamp);

  // Geometrie
  const RX = 70, RY = 190, RW = 520, RH = 400;
  const VX = 700, VY = 230; // Ventilmitte
  const plugY = VY - 6;
  const plugX = VX - 10 - (1 - open) * 22; // Ventilkegel wandert nach links auf den Sitz
  const bellowsW = 150 + exp * 40; // Balg wächst nach links
  const bL = VX + 300 - bellowsW;

  // Infokarte rechts: Position im Hochformat unter dem Kopf
  const cardX = v ? 1060 : 1080;

  return (
    <g>
      <Radiator x={RX} y={RY} w={RW} h={RH} heat={heat} t={t} />

      {/* Zulauf-Rohr von unten rechts zum Ventil */}
      <path d={`M${VX} 690 L${VX} ${VY + 44}`} stroke="#8a93a6" strokeWidth={34} fill="none" />
      {/* Ventil -> Heizkörper oben */}
      <path d={`M${VX - 40} ${VY} L${RX + RW + 6} ${VY}`} stroke="#8a93a6" strokeWidth={34} fill="none" />
      {/* Fließendes heißes Wasser */}
      <path d={`M${VX} 690 L${VX} ${VY} L${RX + RW + 6} ${VY}`} stroke={HOT} strokeWidth={14} fill="none" strokeDasharray="26 18" strokeDashoffset={-t * 120} opacity={flowOn} />
      <path d={`M${VX} 690 L${VX} ${VY + 40}`} stroke={HOT} strokeWidth={14} fill="none" opacity={t >= tA ? 0.35 : 0} />

      {/* Ventilgehäuse */}
      <rect x={VX - 46} y={VY - 46} width={92} height={92} rx={14} fill="#c8a45a" stroke={INK} strokeWidth={5} />
      {/* Ventilsitz */}
      <rect x={VX - 62} y={VY - 20} width={12} height={40} fill={INK} />
      {/* Ventilkegel */}
      <rect x={plugX - 18} y={plugY - 16} width={26} height={44} rx={6} fill="#e6e9ef" stroke={INK} strokeWidth={4} />
      {/* Stift */}
      <rect x={plugX + 6} y={VY - 5} width={bL - plugX - 6} height={10} fill="#e6e9ef" stroke={INK} strokeWidth={3} />

      {/* Thermostatkopf */}
      <g>
        <rect x={VX + 58} y={VY - 70} width={270} height={140} rx={26} fill="#f2f4f8" stroke={INK} strokeWidth={5} />
        {[0, 1, 2, 3, 4, 5].map((i) => <line key={i} x1={VX + 120 + i * 32} y1={VY - 70} x2={VX + 120 + i * 32} y2={VY - 54} stroke="#9aa3b5" strokeWidth={5} />)}
        {/* Fühler (Balg mit Füllung) */}
        <g>
          <rect x={bL} y={VY - 36} width={bellowsW} height={72} rx={12} fill={mix("#7fb6ff", "#ff8a5c", exp)} stroke={INK} strokeWidth={4} />
          {[0, 1, 2, 3].map((k) => <line key={k} x1={bL + (k + 1) * bellowsW / 5} y1={VY - 36} x2={bL + (k + 1) * bellowsW / 5} y2={VY + 36} stroke={INK} strokeWidth={3} opacity={0.5} />)}
          {/* Bläschen in der Füllung */}
          {[0, 1, 2].map((k) => (
            <circle key={k} cx={bL + 26 + k * bellowsW / 3.2} cy={VY + Math.sin(t * 4 + k) * 12 * (0.3 + exp)} r={5} fill="#ffffff" opacity={0.7} />
          ))}
        </g>
        <text x={VX + 193} y={VY + 108} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={28} fill={C.muted}>Fühler im Kopf</text>
        {exp > 0.05 && (
          <g opacity={Math.min(1, exp * 2)}>
            <path d={`M${VX + 120} ${VY - 96} l -60 0`} stroke={C.yellow} strokeWidth={7} strokeLinecap="round" />
            <path d={`M${VX + 44} ${VY - 96} l 18 -13 l 0 26 z`} fill={C.yellow} />
            <text x={VX + 134} y={VY - 86} fontFamily={FONT} fontWeight={900} fontSize={30} fill={C.yellow}>drückt</text>
          </g>
        )}
      </g>
      <text x={VX - 70} y={VY - 64} textAnchor="end" fontFamily={FONT} fontWeight={800} fontSize={28} fill={C.muted}>Ventil</text>

      {/* Raumthermometer-Karte */}
      {t >= tA - 0.2 && (
        <Card x={cardX} y={340} col={room >= 19.9 ? C.green : C.blue} a="Raum" b={`${room.toFixed(0)} °C`} c={open > 0.8 ? "Ventil offen" : open > 0.05 ? "Ventil öffnet etwas" : "Ventil zu"} k={interpolate(t, mono([tA - 0.2, tA + 0.3]), [0, 1], clamp)} />
      )}
    </g>
  );
};

const Card: React.FC<{ x: number; y: number; col: string; a: string; b: string; c: string; k: number }> = ({ x, y, col, a, b, c, k }) => (
  <g opacity={k} transform={`translate(${x + (1 - k) * 40},${y})`}>
    <rect x={0} y={0} width={420} height={190} rx={22} fill="#0e1a30" stroke={col} strokeWidth={5} />
    <text x={210} y={52} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={34} fill={col}>{a}</text>
    <text x={210} y={116} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={56} fill={C.white}>{b}</text>
    <text x={210} y={164} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={28} fill={C.muted}>{c}</text>
  </g>
);

/** Drehknopf mit Stufen */
const Knob: React.FC<{ x: number; y: number; r: number; level: number }> = ({ x, y, r, level }) => {
  // Stufe 1..5 → Winkel; Markierung oben
  const rot = -(level - 1) * 50;
  const labels = ["*", "1", "2", "3", "4", "5"];
  return (
    <g>
      <circle cx={x} cy={y} r={r + 26} fill="#1a1f2b" stroke="#3b4a6b" strokeWidth={4} />
      <g transform={`rotate(${rot} ${x} ${y})`}>
        <circle cx={x} cy={y} r={r} fill="#f2f4f8" stroke={INK} strokeWidth={6} />
        {Array.from({ length: 24 }).map((_, i) => {
          const a = (i / 24) * Math.PI * 2;
          return <line key={i} x1={x + Math.cos(a) * (r - 6)} y1={y + Math.sin(a) * (r - 6)} x2={x + Math.cos(a) * (r - 22)} y2={y + Math.sin(a) * (r - 22)} stroke="#c3c9d4" strokeWidth={6} />;
        })}
        {labels.map((l, i) => {
          const a = ((-90 + (i - 1) * 50) * Math.PI) / 180;
          return <text key={l} x={x + Math.cos(a) * (r - 58)} y={y + Math.sin(a) * (r - 58) + 18} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={52} fill={i === Math.round(level) ? C.red : INK} transform={`rotate(${-rot} ${x + Math.cos(a) * (r - 58)} ${y + Math.sin(a) * (r - 58)})`}>{l}</text>;
        })}
      </g>
      {/* Zeiger fest oben */}
      <path d={`M${x - 18} ${y - r - 30} L${x + 18} ${y - r - 30} L${x} ${y - r - 4} Z`} fill={C.red} stroke={INK} strokeWidth={3} />
    </g>
  );
};

const Stufe: React.FC<TP> = ({ t, T }) => {
  const [tA, tB, tC] = T;
  const level = t < tB
    ? interpolate(t, mono([tA - 0.4, tA + 0.3]), [1, 3], { ...clamp, easing: Easing.out(Easing.back(1.2)) })
    : interpolate(t, mono([tB - 0.3, tB + 0.3]), [3, 5], { ...clamp, easing: Easing.out(Easing.back(1.2)) });

  // Diagramm
  const X0 = 600, X1 = 1460, Y0 = 620, Y1 = 70;
  const tY = (temp: number) => Y0 - ((temp - 12) / (30 - 12)) * (Y0 - Y1);
  const uX = (u: number) => X0 + 40 + u * (X1 - X0 - 60);
  const curve = (set: number, uMax: number) => {
    const pts: string[] = [];
    for (let i = 0; i <= 60; i++) {
      const u = (i / 60) * uMax;
      const temp = Math.min(16 + 16 * u, set);
      pts.push(`${i ? "L" : "M"}${uX(u).toFixed(1)} ${tY(temp).toFixed(1)}`);
    }
    return pts.join(" ");
  };
  const g3 = interpolate(t, mono([tA, tA + 2.2]), [0, 1], clamp);
  const r5 = t < tC ? interpolate(t, mono([tB, tB + 1.2]), [0, 0.25], clamp) : interpolate(t, mono([tC, tC + 2.0]), [0.25, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });

  return (
    <g>
      <Knob x={290} y={330} r={190} level={level} />
      <text x={290} y={620} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={44} fill={C.white}>Stufe {Math.round(level)}</text>
      <text x={290} y={668} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={30} fill={C.muted}>{["", "ca. 12 °C", "ca. 16 °C", "ca. 20 °C", "ca. 24 °C", "ca. 28 °C"][Math.round(level)]}</text>

      {/* Achsen */}
      <line x1={X0} y1={Y0} x2={X1} y2={Y0} stroke="#3b4a6b" strokeWidth={5} />
      <line x1={X0} y1={Y0} x2={X0} y2={Y1} stroke="#3b4a6b" strokeWidth={5} />
      <text x={X1} y={Y0 + 44} textAnchor="end" fontFamily={FONT} fontWeight={800} fontSize={28} fill={C.muted}>Zeit</text>
      <text x={X0 + 14} y={Y1 + 4} fontFamily={FONT} fontWeight={800} fontSize={28} fill={C.muted}>Raum</text>
      {[16, 20, 24, 28].map((temp) => (
        <g key={temp}>
          <line x1={X0} y1={tY(temp)} x2={X1} y2={tY(temp)} stroke="#3b4a6b" strokeWidth={2} strokeDasharray="8 10" />
          <text x={X0 - 14} y={tY(temp) + 10} textAnchor="end" fontFamily={FONT} fontWeight={800} fontSize={28} fill={C.muted}>{temp}°</text>
        </g>
      ))}

      {/* Kurven */}
      {g3 > 0 && <path d={curve(20, g3)} fill="none" stroke={C.green} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />}
      {r5 > 0 && <path d={curve(28, r5)} fill="none" stroke={C.red} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="22 12" />}

      {g3 >= 1 && (
        <text x={uX(0.62)} y={tY(20) + 50} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={34} fill={C.green}>Stufe 3: hält 20 °C</text>
      )}
      {t >= tB + 1.2 && (
        <g>
          <rect x={uX(0.25) - 80} y={tY(18) + 10} width={300} height={70} rx={16} fill="#0e1a30" stroke={C.yellow} strokeWidth={4} />
          <text x={uX(0.25) + 70} y={tY(18) + 56} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={32} fill={C.yellow}>gleich schnell!</text>
        </g>
      )}
      {r5 >= 0.98 && (
        <text x={uX(1) - 10} y={tY(28) - 22} textAnchor="end" fontFamily={FONT} fontWeight={900} fontSize={34} fill={C.red}>Stufe 5: bis 28 °C</text>
      )}
    </g>
  );
};

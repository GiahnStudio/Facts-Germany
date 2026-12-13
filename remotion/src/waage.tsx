import React from "react";
import { interpolate, Easing } from "remotion";
import { C, Chip, FONT, KineticText, PopIn, Sfx, useAt, useScene, useT } from "./ui";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
/** Stützstellen streng steigend machen (Cues können eng beieinander liegen) */
const mono = (xs: number[]) => xs.reduce<number[]>((o, x, i) => { o.push(i ? Math.max(x, o[i - 1] + 0.01) : x); return o; }, []);
const INK = "#11151d";
const kg = (x: number) => x.toFixed(1).replace(".", ",");

/** Personenwaage.
 *  mode "dms":  links Waage von oben (4 Wägezellen in den Ecken, Display), rechts vergrößerte Wägezelle (Biegebalken + Dehnungsmessstreifen).
 *               Füße landen auf der Waage (step_at) → Balken biegt sich, Streifen wird gedehnt (bend_at)
 *               → Widerstand steigt (ohm_at) → Chip rechnet, Display zeigt das Gewicht (show_at)
 *  mode "erde": Erde mit Waage am Pol und am Äquator. Pol: 80,0 kg (pol_at) → Äquator: 79,7 kg (aeq_at)
 *               → Hinweis: rund 0,4 % weniger, Masse bleibt gleich (diff_at)
 *  optional: steps (Texte, 4 bzw. 3), weight (Anzeige im Modus dms, Standard 75) */
export const WaageScene: React.FC<{ s: any }> = ({ s }) => {
  const { v } = useScene();
  const at = useAt();
  const t = useT();
  const mode: "dms" | "erde" = s.mode === "erde" ? "erde" : "dms";
  const cues = mode === "erde" ? [s.pol_at, s.aeq_at, s.diff_at] : [s.step_at, s.bend_at, s.ohm_at, s.show_at];
  const fr = mode === "erde" ? [0.12, 0.45, 0.75] : [0.08, 0.3, 0.55, 0.8];
  const times = cues.map((c, i) => at(c, fr[i]));
  const steps: string[] = s.steps || (mode === "erde"
    ? ["Am Pol: 80,0 kg", "Am Äquator: 79,7 kg", "Gleiche Masse, andere Kraft"]
    : ["Du steigst drauf", "Metall biegt sich", "Widerstand steigt", "Chip rechnet: Gewicht"]);
  let cur = -1;
  times.forEach((x, i) => { if (t >= x) cur = i; });
  const n = times.length;
  const good = cur === n - 1;

  const SW = 1600, SH = 700;
  const scale = v ? 0.6 : 0.86;

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
      {s.title && <KineticText text={s.title} at={0} size={v ? 64 : 62} />}
      <div style={{ height: 80 }}>
        {cur >= 0 && <PopIn key={cur} at={times[cur]} sfx={null}><Chip bg={good ? C.green : C.yellow} fg={good ? C.white : C.ink} size={40}><span style={{ opacity: 0.6 }}>{cur + 1}/{n} · </span>{steps[cur]}</Chip></PopIn>}
      </div>
      <div style={{ width: SW * scale, height: SH * scale, position: "relative" }}>
        <svg width={SW} height={SH} viewBox={`0 0 ${SW} ${SH}`} style={{ transform: `scale(${scale})`, transformOrigin: "top left", overflow: "hidden" }}>
          {mode === "erde" ? <Erde t={t} T={times} /> : <Dms t={t} T={times} weight={s.weight || 75} />}
        </svg>
      </div>
      {times.map((x, i) => t >= x && (
        <Sfx key={i} at={x} name={mode === "erde" ? ["data", "data", "ding"][i] : ["thud", "whoosh", "data", "ding"][i]} vol={0.4} />
      ))}
    </div>
  );
};

type TP = { t: number; T: number[] };

const Foot: React.FC<{ x: number; y: number; flip?: boolean }> = ({ x, y, flip }) => (
  <g transform={`translate(${x},${y}) scale(${flip ? -1 : 1},1)`}>
    <ellipse cx={0} cy={30} rx={42} ry={78} fill="#f1c7a8" stroke={INK} strokeWidth={4} />
    {[0, 1, 2, 3, 4].map((k) => (
      <circle key={k} cx={-30 + k * 15} cy={-60 + Math.abs(k - 1) * 5} r={k === 0 ? 13 : 9} fill="#f1c7a8" stroke={INK} strokeWidth={3} />
    ))}
  </g>
);

const Dms: React.FC<TP & { weight: number }> = ({ t, T, weight }) => {
  const [tA, tB, tC, tD] = T;
  const land = interpolate(t, mono([tA - 0.05, tA + 0.35]), [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.4)) });
  const bend = interpolate(t, mono([tA, tB, tB + 1.0]), [0, 0.25, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const ohm = interpolate(t, mono([tC, tC + 1.2]), [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const count = interpolate(t, mono([tD, tD + 1.3]), [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const blink = t >= tA && t < tD && Math.floor(t * 4) % 2 === 0;

  // Waage von oben
  const SX = 70, SY = 100, SWd = 560, SHt = 570;
  const corners: [number, number][] = [[SX + 70, SY + 70], [SX + SWd - 70, SY + 70], [SX + 70, SY + SHt - 70], [SX + SWd - 70, SY + SHt - 70]];
  const glow = bend;

  // Wägezelle (Zoom)
  const PX = 780, PY = 40, PW = 790, PH = 630;
  const BX0 = 900, BX1 = 1440, BY = 300, BT = 64;
  const d = 46 * bend; // Durchbiegung am freien Ende
  const yAt = (x: number) => { const u = (x - BX0) / (BX1 - BX0); return BY + d * (u * u * (3 - u)) / 2; };
  const top: string[] = [], bot: string[] = [];
  for (let i = 0; i <= 40; i++) {
    const x = BX0 + (i / 40) * (BX1 - BX0);
    top.push(`${x.toFixed(1)} ${yAt(x).toFixed(1)}`);
    bot.unshift(`${x.toFixed(1)} ${(yAt(x) + BT).toFixed(1)}`);
  }
  // Dehnungsmessstreifen (Mäander) auf der Oberseite nahe der Einspannung
  const g0 = 960, gW = 230 * (1 + 0.07 * bend);
  const zig: string[] = [];
  const nz = 9;
  for (let k = 0; k <= nz; k++) {
    const x = g0 + 20 + (k / nz) * (gW - 40);
    const y0 = yAt(x) - 6, y1 = yAt(x) - 38;
    zig.push(k ? `L${x.toFixed(1)} ${(k % 2 ? y0 : y1).toFixed(1)}` : `M${x.toFixed(1)} ${y1.toFixed(1)}`);
    zig.push(`L${x.toFixed(1)} ${(k % 2 ? y1 : y0).toFixed(1)}`);
  }
  const gaugeCol = bend > 0.5 ? C.red : C.yellow;

  return (
    <g>
      {/* Waage von oben */}
      <rect x={SX} y={SY} width={SWd} height={SHt} rx={46} fill="#cfd8e6" stroke={INK} strokeWidth={6} />
      <rect x={SX + 18} y={SY + 18} width={SWd - 36} height={SHt - 36} rx={34} fill="#e9eef5" opacity={0.9} />
      {corners.map(([cx, cy], i) => (
        <g key={i}>
          <circle cx={cx} cy={cy} r={30 + 10 * glow} fill={C.accent} opacity={0.25 * glow} />
          <circle cx={cx} cy={cy} r={26} fill={glow > 0.3 ? C.accent : "#9aa3b5"} stroke={INK} strokeWidth={4} strokeDasharray="8 6" />
        </g>
      ))}
      {/* Display */}
      <rect x={SX + SWd / 2 - 150} y={SY + 50} width={300} height={92} rx={14} fill="#0e1a30" stroke={INK} strokeWidth={4} />
      <text x={SX + SWd / 2} y={SY + 117} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={52} fill={count > 0 ? C.accent : "#5f7aa8"}>
        {count > 0 ? `${kg(weight * count)} kg` : blink ? "- - -" : t >= tA ? "" : "0,0"}
      </text>
      {/* Füße */}
      {land > 0 && (
        <g opacity={Math.min(1, land * 1.5)} transform={`translate(${SX + SWd / 2},${SY + 360}) scale(${1.35 - 0.35 * land}) translate(${-(SX + SWd / 2)},${-(SY + 360)})`}>
          <Foot x={SX + SWd / 2 - 90} y={SY + 360} />
          <Foot x={SX + SWd / 2 + 90} y={SY + 360} flip />
        </g>
      )}

      {/* Verbindung Ecke → Zoom */}
      <path d={`M${corners[1][0] + 28} ${corners[1][1]} L${PX} ${PY + 120}`} stroke={C.accent} strokeWidth={4} strokeDasharray="10 10" fill="none" />

      {/* Zoom-Panel */}
      <rect x={PX} y={PY} width={PW} height={PH} rx={30} fill="#0e1a30" stroke="#3b4a6b" strokeWidth={4} />
      <text x={PX + 40} y={PY + 62} fontFamily={FONT} fontWeight={900} fontSize={38} fill={C.accent}>Wägezelle, vergrößert</text>

      {/* Einspannung */}
      <rect x={820} y={BY - 40} width={BX0 - 820} height={BT + 160} rx={10} fill="#5b6576" stroke={INK} strokeWidth={4} />
      {/* Biegebalken */}
      <path d={`M${top.join(" L")} L${bot.join(" L")} Z`} fill="#b9c2d0" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      <text x={1250} y={yAt(1250) + BT / 2 + 12} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={28} fill={INK}>Metallbalken</text>

      {/* Dehnungsmessstreifen */}
      <path d={`M${g0} ${yAt(g0) - 2} L${g0 + gW} ${yAt(g0 + gW) - 2}`} stroke="#d9c58a" strokeWidth={14} strokeLinecap="round" opacity={0.6} />
      <path d={zig.join(" ")} stroke={gaugeCol} strokeWidth={5} fill="none" strokeLinejoin="round" />
      <text x={g0 + gW / 2} y={yAt(g0) - 62} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={30} fill={gaugeCol}>Dehnungsmessstreifen</text>
      {bend > 0.4 && (
        <g opacity={Math.min(1, (bend - 0.4) * 3)}>
          <path d={`M${g0 - 10} ${yAt(g0) - 22} l -44 0 m 0 0 l 16 -12 m -16 12 l 16 12`} stroke={C.red} strokeWidth={6} strokeLinecap="round" fill="none" />
          <path d={`M${g0 + gW + 10} ${yAt(g0 + gW) - 22} l 44 0 m 0 0 l -16 -12 m 16 12 l -16 12`} stroke={C.red} strokeWidth={6} strokeLinecap="round" fill="none" />
        </g>
      )}

      {/* Gewichtskraft am freien Ende */}
      {land > 0 && (
        <g opacity={Math.min(1, land * 1.5)}>
          <line x1={BX1 - 40} y1={yAt(BX1 - 40) - 110 - 20 * bend} x2={BX1 - 40} y2={yAt(BX1 - 40) - 14} stroke={C.yellow} strokeWidth={14} strokeLinecap="round" />
          <path d={`M${BX1 - 64} ${yAt(BX1 - 40) - 30} L${BX1 - 16} ${yAt(BX1 - 40) - 30} L${BX1 - 40} ${yAt(BX1 - 40) - 2} Z`} fill={C.yellow} />
          <text x={BX1 - 60} y={yAt(BX1 - 40) - 126 - 20 * bend} textAnchor="end" fontFamily={FONT} fontWeight={900} fontSize={32} fill={C.yellow}>dein Gewicht</text>
        </g>
      )}
      {bend > 0.6 && (
        <text x={BX1 + 10} y={BY + BT + d + 50} textAnchor="end" fontFamily={FONT} fontWeight={800} fontSize={26} fill={C.muted}>biegt sich: weniger als 1 mm</text>
      )}

      {/* Widerstandsanzeige */}
      <g opacity={t >= tC - 0.3 ? 1 : 0.35}>
        <text x={860} y={560} fontFamily={FONT} fontWeight={900} fontSize={32} fill={C.white}>Widerstand</text>
        <rect x={1060} y={530} width={420} height={40} rx={20} fill="#1a2540" stroke="#3b4a6b" strokeWidth={3} />
        <rect x={1064} y={534} width={(412) * (0.35 + 0.5 * ohm)} height={32} rx={16} fill={ohm > 0.5 ? C.red : C.blue} />
        {ohm > 0.3 && <text x={1480} y={624} textAnchor="end" fontFamily={FONT} fontWeight={900} fontSize={30} fill={C.red}>steigt ↑</text>}
        {t >= tD && <text x={860} y={624} fontFamily={FONT} fontWeight={800} fontSize={28} fill={C.accent}>Chip rechnet um → kg</text>}
      </g>
    </g>
  );
};

const Card: React.FC<{ x: number; y: number; col: string; a: string; b: string; c: string; k: number }> = ({ x, y, col, a, b, c, k }) => (
  <g opacity={k} transform={`translate(${x + (1 - k) * 40},${y})`}>
    <rect x={0} y={0} width={520} height={200} rx={22} fill="#0e1a30" stroke={col} strokeWidth={5} />
    <text x={30} y={50} fontFamily={FONT} fontWeight={900} fontSize={34} fill={col}>{a}</text>
    <text x={490} y={134} textAnchor="end" fontFamily={FONT} fontWeight={900} fontSize={68} fill={C.white}>{b}</text>
    <text x={30} y={182} fontFamily={FONT} fontWeight={800} fontSize={26} fill={C.muted}>{c}</text>
  </g>
);

const Erde: React.FC<TP> = ({ t, T }) => {
  const [tA, tB, tC] = T;
  const EX = 470, EY = 380, RX = 262, RY = 244; // leicht abgeplattet (übertrieben)
  const kA = interpolate(t, mono([tA - 0.1, tA + 0.4]), [0, 1], clamp);
  const kB = interpolate(t, mono([tB - 0.1, tB + 0.4]), [0, 1], clamp);
  const kC = interpolate(t, mono([tC - 0.1, tC + 0.4]), [0, 1], clamp);
  const cA = interpolate(t, mono([tA, tA + 1.1]), [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const cB = interpolate(t, mono([tB, tB + 1.1]), [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const rot = t * 0.35;
  const pole: [number, number] = [EX, EY - RY];
  const eq: [number, number] = [EX + RX, EY];

  return (
    <g>
      <defs>
        <clipPath id="erdeClip"><ellipse cx={EX} cy={EY} rx={RX} ry={RY} /></clipPath>
      </defs>
      <ellipse cx={EX} cy={EY} rx={RX + 18} ry={RY + 18} fill={C.blue} opacity={0.15} />
      <ellipse cx={EX} cy={EY} rx={RX} ry={RY} fill="#2a63b8" stroke={INK} strokeWidth={5} />
      <g clipPath="url(#erdeClip)">
        {[0, 1, 2, 3, 4].map((k) => {
          const ph = ((rot + k / 5) % 1);
          const x = EX - RX - 120 + ph * (2 * RX + 240);
          return <ellipse key={k} cx={x} cy={EY + (k % 2 ? -60 : 70)} rx={70 + (k % 3) * 20} ry={46 + (k % 2) * 30} fill="#3fae6a" opacity={0.95} />;
        })}
        {[-0.6, -0.3, 0, 0.3, 0.6].map((f) => <ellipse key={f} cx={EX} cy={EY} rx={Math.abs(Math.cos(rot * 3 + f * 3)) * RX} ry={RY} fill="none" stroke="#ffffff" strokeWidth={2} opacity={0.25} />)}
        <line x1={EX - RX} y1={EY} x2={EX + RX} y2={EY} stroke={C.yellow} strokeWidth={4} strokeDasharray="14 10" opacity={0.8} />
      </g>
      <text x={EX} y={EY + 40} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={30} fill={C.yellow} opacity={0.9}>Äquator</text>

      {/* Waage am Pol */}
      {kA > 0 && (
        <g opacity={kA}>
          <line x1={pole[0]} y1={pole[1] + 10} x2={pole[0]} y2={pole[1] + 150} stroke={C.red} strokeWidth={10} strokeLinecap="round" />
          <path d={`M${pole[0] - 18} ${pole[1] + 140} L${pole[0] + 18} ${pole[1] + 140} L${pole[0]} ${pole[1] + 170} Z`} fill={C.red} />
          <rect x={pole[0] - 50} y={pole[1] - 26} width={100} height={22} rx={6} fill="#e9eef5" stroke={INK} strokeWidth={4} />
          <path d={`M${pole[0] + 54} ${pole[1] - 16} L${880} ${110}`} stroke={C.accent} strokeWidth={4} strokeDasharray="10 10" />
          <Card x={880} y={20} col={C.accent} a="Am Nordpol" b={`${kg(80 * cA)} kg`} c="Schwerkraft: 9,83 N/kg" k={kA} />
        </g>
      )}
      {/* Waage am Äquator */}
      {kB > 0 && (
        <g opacity={kB}>
          <line x1={eq[0] - 10} y1={eq[1]} x2={eq[0] - 130} y2={eq[1]} stroke={C.red} strokeWidth={10} strokeLinecap="round" />
          <path d={`M${eq[0] - 122} ${eq[1] - 18} L${eq[0] - 122} ${eq[1] + 18} L${eq[0] - 152} ${eq[1]} Z`} fill={C.red} />
          <rect x={eq[0] + 4} y={eq[1] - 50} width={22} height={100} rx={6} fill="#e9eef5" stroke={INK} strokeWidth={4} />
          <path d={`M${eq[0] + 30} ${eq[1]} L${880} ${eq[1] - 10}`} stroke={C.yellow} strokeWidth={4} strokeDasharray="10 10" />
          <Card x={880} y={eq[1] - 90} col={C.yellow} a="Am Äquator" b={`${kg(79.7 * cB)} kg`} c="Schwerkraft: 9,79 N/kg" k={kB} />
        </g>
      )}
      {/* Unterschied */}
      {kC > 0 && (
        <g opacity={kC} transform={`translate(${880 + (1 - kC) * 40},${535})`}>
          <rect x={0} y={0} width={520} height={150} rx={22} fill={C.green} stroke={INK} strokeWidth={4} />
          <text x={260} y={64} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={44} fill={C.white}>rund 0,4 % weniger</text>
          <text x={260} y={116} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={30} fill={C.white}>Deine Masse bleibt gleich</text>
        </g>
      )}
      <text x={EX} y={EY + RY + 62} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={28} fill={C.muted}>gleiche Person, 80 kg Masse</text>
    </g>
  );
};

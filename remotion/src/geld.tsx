import React from "react";
import { interpolate, Easing } from "remotion";
import { C, Chip, FONT, KineticText, PopIn, Sfx, Stamp, useAt, useScene, useT } from "./ui";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const INK = "#11151d";
const NOTE = ["#8fa7c9", "#e08a8a", "#7fb6e8", "#f0b46a"]; // 5 · 10 · 20 · 50 (angelehnte Farbtöne)
const LBL = ["5", "10", "20", "50"];
const DYE = "#2f56d6";

/** Geldautomat im Querschnitt.
 *  mode "ablauf": Karte rein (card_at) → Anfrage ans Rechenzentrum der Bank (bank_at)
 *                 → Bank sagt OK, Karte kommt zurück (ok_at) → Scheine laufen über das Band ins Fach (cash_at)
 *  mode "farbe":  Tresor mit Farbpatrone wird gesprengt (boom_at) → Patrone platzt (burst_at)
 *                 → Scheine werden eingefärbt (dye_at) → Beute unbrauchbar (useless_at)
 *  optional: steps (4 Texte) */
export const GeldScene: React.FC<{ s: any }> = ({ s }) => {
  const { v } = useScene();
  const at = useAt();
  const t = useT();
  const mode: "ablauf" | "farbe" = s.mode === "farbe" ? "farbe" : "ablauf";
  const cues = mode === "farbe" ? [s.boom_at, s.burst_at, s.dye_at, s.useless_at] : [s.card_at, s.bank_at, s.ok_at, s.cash_at];
  const fr = [0.12, 0.36, 0.58, 0.8];
  const [tA, tB, tC, tD] = cues.map((c, i) => at(c, fr[i]));
  const steps: string[] = s.steps || (mode === "farbe"
    ? ["Jemand sprengt den Automaten", "Die Farbpatrone platzt", "Alle Scheine werden eingefärbt", "Beute unbrauchbar!"]
    : ["Karte rein, PIN tippen", "Anfrage an deine Bank", "Bank sagt: OK", "Scheine kommen raus"]);
  const times = [tA, tB, tC, tD];
  let cur = -1;
  times.forEach((x, i) => { if (t >= x) cur = i; });
  const redStep = mode === "farbe" ? 0 : -1;
  const greenStep = mode === "farbe" ? 3 : 3;

  const SW = 1600, SH = 700;
  const scale = v ? 0.6 : 0.86;

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
      {s.title && <KineticText text={s.title} at={0} size={v ? 64 : 62} />}
      <div style={{ height: 80 }}>
        {cur >= 0 && <PopIn key={cur} at={times[cur]} sfx={null}><Chip bg={cur === redStep ? C.red : cur === greenStep ? (mode === "farbe" ? DYE : C.green) : C.yellow} fg={cur === redStep || cur === greenStep ? C.white : C.ink} size={v ? 42 : 40}><span style={{ opacity: 0.6 }}>{cur + 1}/4 · </span>{steps[cur]}</Chip></PopIn>}
      </div>
      <div style={{ width: SW * scale, height: SH * scale, position: "relative" }}>
        <svg width={SW} height={SH} viewBox={`0 0 ${SW} ${SH}`} style={{ transform: `scale(${scale})`, transformOrigin: "top left", overflow: "hidden" }}>
          {mode === "ablauf" ? <Ablauf t={t} tA={tA} tB={tB} tC={tC} tD={tD} /> : <Farbe t={t} tA={tA} tB={tB} tC={tC} tD={tD} />}
        </svg>
        {mode === "farbe" && t >= tD && (
          <div style={{ position: "absolute", left: SW * scale * 0.766, top: SH * scale * 0.4, transform: "translate(-50%,-50%)" }}>
            <Stamp text="UNBRAUCHBAR" color={C.red} at={tD} size={v ? 52 : 60} />
          </div>
        )}
      </div>
      {mode === "ablauf" && <>
        {t >= tA && <Sfx at={tA} name="swipe" vol={0.4} />}
        {t >= tB && <Sfx at={tB} name="data" vol={0.3} />}
        {t >= tC && <Sfx at={tC} name="ding" vol={0.35} />}
        {t >= tD && <Sfx at={tD} name="cash" vol={0.45} />}
      </>}
      {mode === "farbe" && <>
        {t >= tA && <Sfx at={tA} name="thud" vol={0.6} />}
        {t >= tB && <Sfx at={tB} name="crunch" vol={0.45} />}
        {t >= tC && <Sfx at={tC} name="whoosh" vol={0.35} />}
      </>}
    </div>
  );
};

type TP = { t: number; tA: number; tB: number; tC: number; tD: number };

/** Ein Geldschein (Mitte im Ursprung) */
const Note: React.FC<{ x: number; y: number; w?: number; h?: number; color: string; label?: string; rot?: number; dye?: number; op?: number }> = ({ x, y, w = 150, h = 70, color, label, rot = 0, dye = 0, op = 1 }) => (
  <g transform={`translate(${x},${y}) rotate(${rot})`} opacity={op}>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={8} fill={color} stroke={INK} strokeWidth={4} />
    <circle cx={-w / 4} cy={0} r={h * 0.28} fill="#fff" opacity={0.35} />
    {label && <text x={w / 5} y={h * 0.2} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={h * 0.5} fill={INK} opacity={0.75}>{label}</text>}
    {dye > 0 && <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={8} fill={DYE} opacity={0.92 * dye} />}
    {dye > 0.6 && [0, 1, 2].map((k) => <circle key={k} cx={-w / 3 + k * w / 3} cy={(k % 2 ? 1 : -1) * h * 0.15} r={h * 0.18} fill="#1b2f86" opacity={dye} />)}
  </g>
);

const Ablauf: React.FC<TP> = ({ t, tA, tB, tC, tD }) => {
  // Automat
  const A = { x: 90, y: 20, w: 520, h: 660 };
  const head = { y: A.y, h: 250 };
  const safe = { y: A.y + 270, h: A.h - 270 };
  const slot = { x: A.x + 330, y: A.y + 158, w: 140 }; // Kartenschlitz
  const cashSlot = { x: A.x + 90, y: A.y + 205, w: 220 };

  // Karte: kommt von rechts, steckt bis tC, dann raus und weg
  const cardIn = interpolate(t, [tA - 0.8, tA], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const cardOut = interpolate(t, [tC, tC + 0.5], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const cardGone = interpolate(t, [tC + 1.0, tC + 1.5], [0, 1], clamp);
  const cardDepth = cardIn * (1 - cardOut * 0.85); // 1 = ganz drin
  const cardX = slot.x + 20 + (1 - cardIn) * 420 + cardOut * 190 + cardGone * 500;
  const cardY = slot.y - 78 + cardDepth * 70;

  // PIN-Punkte
  const pinN = Math.max(0, Math.min(4, Math.floor((t - tA - 0.2) / 0.3)));

  // Datenpaket zur Bank und zurück
  const L = { x1: A.x + A.w + 10, x2: 1080, y: 170 };
  const go = interpolate(t, [tB, tB + 1.0], [0, 1], clamp);
  const back = interpolate(t, [tC - 0.9, tC - 0.1], [0, 1], clamp);
  const pktVis = t >= tB && t < tC;
  const pktX = back > 0 ? L.x2 - (L.x2 - L.x1) * back : L.x1 + (L.x2 - L.x1) * go;
  const checking = t >= tB + 1.0 && t < tC;
  const pinOk = t >= tB + 1.4;
  const kontoOk = t >= tB + 2.0;
  const ok = t >= tC;

  // Scheine über das Band
  const notes = [0, 1, 2];
  const beltX = A.x + 470; // senkrechtes Band rechts im Tresor
  const nCount = t >= tD ? Math.min(3, Math.floor((t - tD) / 0.55) + 1) : 0;
  const display = !pktVis && !ok ? (t >= tA ? "PIN: " + "●".repeat(pinN) : "Karte einstecken") : pktVis ? "Bitte warten …" : t < tD ? "Karte entnehmen" : "Geld entnehmen";

  return (
    <g>
      <defs><clipPath id="gcardclip"><rect x={0} y={0} width={1600} height={slot.y} /></clipPath></defs>
      {/* Gehäuse */}
      <rect x={A.x} y={A.y} width={A.w} height={A.h} rx={26} fill="#2a3042" stroke={INK} strokeWidth={8} />
      {/* Kopf */}
      <rect x={A.x + 30} y={head.y + 30} width={270} height={150} rx={14} fill="#0e1a30" stroke="#3b4a6b" strokeWidth={5} />
      <text x={A.x + 165} y={head.y + 115} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={display.length > 14 ? 26 : 30} fill={ok ? C.green : C.white}>{display}</text>
      {/* Kartenschlitz */}
      <rect x={slot.x} y={slot.y - 8} width={slot.w} height={16} rx={8} fill="#0b0f18" stroke={t >= tA - 0.8 && t < tC + 0.6 ? C.yellow : "#556"} strokeWidth={4} />
      <text x={slot.x + slot.w / 2} y={slot.y + 40} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={22} fill={C.muted}>Karte</text>
      {/* Tastatur */}
      {[0, 1, 2].map((r) => [0, 1, 2].map((c) => (
        <rect key={r * 3 + c} x={A.x + 330 + c * 46} y={A.y + 30 + r * 34} width={38} height={26} rx={6} fill="#4a5470" stroke={INK} strokeWidth={2} />
      )))}
      {/* Geldfach */}
      <rect x={cashSlot.x} y={cashSlot.y} width={cashSlot.w} height={22} rx={10} fill="#0b0f18" stroke={t >= tD ? C.green : "#556"} strokeWidth={4} />
      <text x={cashSlot.x + cashSlot.w / 2} y={cashSlot.y + 52} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={22} fill={C.muted}>Geldfach</text>

      {/* Tresor */}
      <rect x={A.x + 20} y={safe.y} width={A.w - 40} height={safe.h - 20} rx={16} fill="#3a3f4c" stroke="#6b7385" strokeWidth={8} />
      <text x={A.x + 40} y={safe.y + 40} fontFamily={FONT} fontWeight={900} fontSize={26} fill="#c8cede">TRESOR</text>
      {/* Kassetten */}
      {LBL.map((l, i) => (
        <g key={i}>
          <rect x={A.x + 40} y={safe.y + 60 + i * 76} width={360} height={62} rx={10} fill="#22262f" stroke="#6b7385" strokeWidth={4} />
          {[0, 1, 2, 3, 4, 5].map((k) => <rect key={k} x={A.x + 56 + k * 46} y={safe.y + 72 + i * 76} width={36} height={38} rx={4} fill={NOTE[i]} stroke={INK} strokeWidth={2} />)}
          <text x={A.x + 376} y={safe.y + 102 + i * 76} textAnchor="end" fontFamily={FONT} fontWeight={900} fontSize={26} fill="#fff">{l} €</text>
        </g>
      ))}
      {/* Band */}
      <rect x={beltX - 14} y={cashSlot.y + 26} width={28} height={safe.y + 340 - cashSlot.y - 26} rx={14} fill="#1a1d24" stroke="#6b7385" strokeWidth={3} />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => {
        const yy = cashSlot.y + 40 + (((k * 52 - (t >= tD ? (t - tD) * 160 : 0)) % 416) + 416) % 416;
        return <line key={k} x1={beltX - 10} y1={yy} x2={beltX + 10} y2={yy} stroke="#556" strokeWidth={4} />;
      })}
      {/* Sensor */}
      <g transform={`translate(${beltX + 32},${safe.y + 10})`}>
        <circle r={16} fill={nCount > 0 ? C.green : "#222"} stroke="#fff" strokeWidth={3} />
        <text x={-4} y={-28} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={20} fill={C.muted}>Sensor</text>
      </g>
      {/* Scheine laufen hoch */}
      {t >= tD && notes.map((k) => {
        const s0 = tD + k * 0.55;
        const p = interpolate(t, [s0, s0 + 0.9], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
        if (t < s0) return null;
        const src = { x: A.x + 220, y: safe.y + 91 + 2 * 76 };
        const mid = { x: beltX, y: safe.y + 40 };
        const dst = { x: cashSlot.x + cashSlot.w / 2 + (k - 1) * 18, y: cashSlot.y - 10 - k * 6 };
        const a = Math.min(1, p * 2), b = Math.max(0, p * 2 - 1);
        const x = p < 0.5 ? src.x + (mid.x - src.x) * a : mid.x + (dst.x - mid.x) * b;
        const y = p < 0.5 ? src.y + (mid.y - src.y) * a : mid.y + (dst.y - mid.y) * b;
        return <Note key={k} x={x} y={y} w={120} h={56} color={NOTE[2]} label="20" rot={p >= 1 ? -6 + k * 6 : 0} />;
      })}
      {/* Karte */}
      {cardGone < 1 && t >= tA - 0.8 && (
        <g clipPath="url(#gcardclip)"><g transform={`translate(${cardX},${cardY})`} opacity={1 - cardGone}>
          <rect x={0} y={0} width={110} height={70} rx={10} fill={C.accent} stroke={INK} strokeWidth={4} />
          <rect x={14} y={18} width={26} height={20} rx={4} fill={C.yellow} stroke={INK} strokeWidth={2} />
        </g></g>
      )}

      {/* Leitung zur Bank */}
      <line x1={L.x1} y1={L.y} x2={L.x2} y2={L.y} stroke={t >= tB ? C.accent : "#3b4a6b"} strokeWidth={6} strokeDasharray="16 12" />
      {pktVis && (
        <g transform={`translate(${pktX},${L.y})`}>
          <rect x={-60} y={-30} width={120} height={60} rx={14} fill={back > 0 ? C.green : C.yellow} stroke={INK} strokeWidth={4} />
          <text y={11} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={28} fill={INK}>{back > 0 ? "OK" : "PIN?"}</text>
        </g>
      )}
      {/* 🔒 Schloss = verschlüsselt */}
      {t >= tB && (
        <g transform={`translate(${(L.x1 + L.x2) / 2},${L.y + 70})`}>
          <rect x={-18} y={-6} width={36} height={30} rx={5} fill={C.yellow} stroke={INK} strokeWidth={3} />
          <path d="M-11 -6 V-16 A11 11 0 0 1 11 -16 V-6" fill="none" stroke={C.yellow} strokeWidth={6} />
          <text y={64} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={22} fill={C.muted}>verschlüsselt</text>
        </g>
      )}

      {/* Rechenzentrum */}
      <g>
        <rect x={1080} y={20} width={480} height={660} rx={26} fill="#14213a" stroke={ok ? C.green : "#3b4a6b"} strokeWidth={5} />
        <text x={1320} y={78} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={34} fill={C.muted}>RECHENZENTRUM</text>
        <text x={1320} y={116} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={28} fill={C.muted}>deiner Bank</text>
        {[0, 1, 2].map((k) => (
          <g key={k}>
            <rect x={1140} y={150 + k * 70} width={360} height={56} rx={10} fill="#0b1222" stroke="#3b4a6b" strokeWidth={4} />
            {[0, 1, 2, 3].map((q) => <circle key={q} cx={1170 + q * 30} cy={178 + k * 70} r={7} fill={checking && ((Math.floor(t * 8) + q + k) % 3 === 0) ? C.green : "#2a3a5a"} />)}
            <rect x={1310} y={170 + k * 70} width={170} height={14} rx={7} fill="#2a3a5a" />
          </g>
        ))}
        {/* Prüfliste */}
        {[["PIN richtig?", pinOk], ["Konto gedeckt?", kontoOk]].map(([label, done], i) => (
          <g key={i} transform={`translate(1130,${400 + i * 90})`}>
            <rect x={0} y={0} width={380} height={70} rx={16} fill={done ? C.green : "#0b1222"} stroke={INK} strokeWidth={4} opacity={t >= tB + 1.0 ? 1 : 0.35} />
            <text x={24} y={47} fontFamily={FONT} fontWeight={900} fontSize={32} fill="#fff" opacity={t >= tB + 1.0 ? 1 : 0.5}>{done ? "✓ " : "… "}{label as string}</text>
          </g>
        ))}
        <text x={1320} y={640} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={40} fill={ok ? C.green : "#556"}>{ok ? "FREIGEGEBEN" : "wartet …"}</text>
      </g>
    </g>
  );
};

const Farbe: React.FC<TP> = ({ t, tA, tB, tC, tD }) => {
  const S = { x: 120, y: 30, w: 700, h: 640 };
  const boom = interpolate(t, [tA, tA + 0.15, tA + 0.9], [0, 1, 0], clamp);
  const shake = t >= tA && t < tA + 0.7 ? Math.sin(t * 80) * 10 * (1 - (t - tA) / 0.7) : 0;
  const burst = interpolate(t, [tB, tB + 0.4], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const dye = interpolate(t, [tC, tC + 1.2], [0, 1], clamp);
  const cart = { x: S.x + 560, y: S.y + 330 };
  const big = interpolate(t, [tC + 0.2, tC + 1.4], [0, 1], clamp);

  return (
    <g>
      <g transform={`translate(${shake},0)`}>
        {/* Tresor */}
        <rect x={S.x} y={S.y} width={S.w} height={S.h} rx={24} fill="#3a3f4c" stroke="#6b7385" strokeWidth={10} />
        <text x={S.x + 30} y={S.y + 50} fontFamily={FONT} fontWeight={900} fontSize={32} fill="#c8cede">TRESOR</text>
        {/* Kassette */}
        <rect x={S.x + 40} y={S.y + 120} width={460} height={480} rx={18} fill="#22262f" stroke="#6b7385" strokeWidth={6} />
        <text x={S.x + 270} y={S.y + 105} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={26} fill={C.muted}>Geldkassette</text>
        {Array.from({ length: 6 }).map((_, r) => Array.from({ length: 2 }).map((_, c) => {
          const i = r * 2 + c;
          const d = Math.max(0, Math.min(1, dye * 1.6 - (i % 5) * 0.12));
          return <Note key={i} x={S.x + 160 + c * 220} y={S.y + 175 + r * 72} w={190} h={58} color={NOTE[(r + c) % 4]} label={LBL[(r + c) % 4]} dye={d} />;
        }))}
        {/* Farbpatrone */}
        <g transform={`translate(${cart.x},${cart.y})`}>
          <rect x={-40} y={-150} width={80} height={300} rx={20} fill={burst > 0 ? "#555" : DYE} stroke={INK} strokeWidth={6} />
          <text x={0} y={190} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={24} fill={C.muted}>Farbpatrone</text>
          {burst > 0 && <path d="M-40 -30 L-10 -10 L-30 20 L0 10 L20 40 L25 0 L40 -20" fill="none" stroke={C.yellow} strokeWidth={6} />}
          {/* Spritzer */}
          {burst > 0 && Array.from({ length: 10 }).map((_, k) => {
            const ang = Math.PI * (0.55 + 0.9 * (k / 9));
            const r = 60 + 260 * burst;
            return <circle key={k} cx={Math.cos(ang) * r} cy={Math.sin(ang) * r * 0.9 - 40} r={14 + (k % 3) * 6} fill={DYE} opacity={1 - dye} />;
          })}
        </g>
      </g>
      {/* Explosion */}
      {boom > 0 && (
        <g opacity={boom}>
          <circle cx={S.x + S.w / 2} cy={S.y + S.h / 2} r={120 + 220 * boom} fill={C.yellow} opacity={0.45} />
          <circle cx={S.x + S.w / 2} cy={S.y + S.h / 2} r={60 + 160 * boom} fill="#fff" opacity={0.6} />
        </g>
      )}
      {/* Großer Schein rechts */}
      <g opacity={t >= tC + 0.2 ? 1 : 0.25}>
        <text x={1225} y={110} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={34} fill={C.muted}>Ein Schein aus der Beute</text>
        <Note x={1225} y={280} w={520} h={240} color={NOTE[3]} label="50" dye={big} />
      </g>
    </g>
  );
};

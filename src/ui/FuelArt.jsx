// Illustrations ravito : gels, flasque maison, gourde, dattes, banane, compote, pâte de fruits, ingrédients.
// Dessins génériques (pas de logos de marques).
import { useId } from 'react';

const S = ({ w = 40, h = 64, vb = '0 0 40 64', children, label }) => (
  <svg viewBox={vb} width={w} height={h} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'} style={{ display: 'block', overflow: 'visible' }}>{children}</svg>
);

// Sachet de gel : bande colorée, encoche de déchirure.
export function GelPack({ color = '#ff7a45', accent = '#ffd166', salt = false, h = 64 }) {
  const id = useId().replace(/:/g, '');
  return (
    <S w={h * 0.62} h={h}>
      <defs>
        <linearGradient id={`p${id}`} x1="0" x2="1"><stop offset="0" stopColor={color} /><stop offset="1" stopColor={color} stopOpacity=".78" /></linearGradient>
      </defs>
      <path d="M6 6 L28 6 L34 12 L34 58 Q34 62 30 62 L10 62 Q6 62 6 58 Z" fill={`url(#p${id})`} />
      <path d="M6 6 L28 6 L34 12 L34 15 L6 15 Z" fill="#000" opacity=".18" />
      <path d="M28 6 L28 12 L34 12" fill="none" stroke="#fff" strokeWidth="1.4" opacity=".7" />
      <rect x="6" y="30" width="28" height="12" fill={accent} />
      <text x="20" y="39.5" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#1b1400" fontFamily="inherit">GEL</text>
      <path d="M11 20 Q16 25 11 27" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".55" />
      {salt && <circle cx="27" cy="52" r="4.5" fill="#fff" opacity=".9" />}
      {salt && <text x="27" y="54.6" textAnchor="middle" fontSize="6" fontWeight="900" fill={color}>Na</text>}
    </S>
  );
}

// Flasque souple maison remplie de miel-citron.
export function Flask({ fill = '#f4b63f', level = 0.75, h = 64 }) {
  const id = useId().replace(/:/g, '');
  const top = 18 + (1 - level) * 40;
  return (
    <S w={h * 0.62} h={h}>
      <defs>
        <clipPath id={`f${id}`}><path d="M9 16 Q6 18 6 24 L6 56 Q6 62 12 62 L28 62 Q34 62 34 56 L34 24 Q34 18 31 16 Z" /></clipPath>
      </defs>
      <rect x="14" y="2" width="12" height="9" rx="3" fill="#3a8dff" />
      <rect x="16" y="10" width="8" height="6" fill="#3a8dff" opacity=".7" />
      <path d="M9 16 Q6 18 6 24 L6 56 Q6 62 12 62 L28 62 Q34 62 34 56 L34 24 Q34 18 31 16 Z" fill="#fff" opacity=".16" stroke="#fff" strokeOpacity=".5" strokeWidth="1.2" />
      <g clipPath={`url(#f${id})`}>
        <rect x="0" y={top} width="40" height="64" fill={fill} />
        <path d={`M0 ${top} Q10 ${top - 3} 20 ${top} T40 ${top}`} fill={fill} />
        <circle cx="14" cy={top + 12} r="1.6" fill="#fff" opacity=".6" />
        <circle cx="25" cy={top + 22} r="1.2" fill="#fff" opacity=".6" />
      </g>
      <path d="M11 24 L11 50" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity=".45" />
    </S>
  );
}

// Gourde / bidon avec niveau de liquide.
export function Bottle({ fill = '#5fb8ff', level = 0.8, h = 72, label }) {
  const id = useId().replace(/:/g, '');
  const top = 22 + (1 - level) * 46;
  const body = 'M10 20 Q8 22 8 28 L9 36 Q7 40 9 44 L9 66 Q9 70 13 70 L35 70 Q39 70 39 66 L39 44 Q41 40 39 36 L40 28 Q40 22 38 20 Z';
  return (
    <S w={h * 0.66} h={h} vb="0 0 48 72" label={label}>
      <defs><clipPath id={`b${id}`}><path d={body} /></clipPath></defs>
      <rect x="19" y="2" width="10" height="7" rx="2" fill="#2b3043" />
      <path d="M14 9 L34 9 L37 20 L11 20 Z" fill="#3a4157" />
      <path d={body} fill="#fff" opacity=".14" stroke="#fff" strokeOpacity=".5" strokeWidth="1.2" />
      <g clipPath={`url(#b${id})`}>
        <rect x="0" y={top} width="48" height="72" fill={fill} opacity=".9" />
        <path d={`M0 ${top} Q12 ${top - 3} 24 ${top} T48 ${top}`} fill={fill} opacity=".9" />
      </g>
      <path d="M14 26 L14 62" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" opacity=".4" />
    </S>
  );
}

export function Dates({ h = 48 }) {
  return (
    <S w={h} h={h} vb="0 0 48 48">
      <ellipse cx="18" cy="26" rx="9" ry="16" transform="rotate(-20 18 26)" fill="#7a3b1c" />
      <ellipse cx="30" cy="25" rx="9" ry="16" transform="rotate(18 30 25)" fill="#93491f" />
      <path d="M27 14 Q30 22 28 34" stroke="#c87a3f" strokeWidth="1.6" fill="none" opacity=".7" />
      <path d="M15 15 Q17 24 16 35" stroke="#b06630" strokeWidth="1.4" fill="none" opacity=".6" />
    </S>
  );
}

export function Banana({ h = 48 }) {
  return (
    <S w={h} h={h} vb="0 0 48 48">
      <path d="M8 14 Q6 36 24 40 Q38 42 44 32 Q36 36 26 33 Q14 29 13 13 Z" fill="#ffd34d" />
      <path d="M13 13 Q14 29 26 33 Q36 36 44 32" fill="none" stroke="#e0a700" strokeWidth="1.6" />
      <rect x="9" y="8" width="5" height="7" rx="1.5" fill="#6b5a1d" transform="rotate(-8 11 11)" />
    </S>
  );
}

export function Pouch({ color = '#9ad04a', h = 56 }) {
  return (
    <S w={h * 0.72} h={h} vb="0 0 40 56">
      <rect x="15" y="2" width="10" height="8" rx="2" fill="#ff7a45" />
      <path d="M17 10 L23 10 L34 20 L34 50 Q34 54 30 54 L10 54 Q6 54 6 50 L6 20 Z" fill={color} />
      <circle cx="20" cy="36" r="8" fill="#fff" opacity=".85" />
      <path d="M17 35 Q20 30 23 35 Q20 41 17 35 Z" fill="#e0574a" />
    </S>
  );
}

export function Chew({ h = 48 }) {
  return (
    <S w={h} h={h} vb="0 0 48 48">
      <rect x="7" y="12" width="34" height="26" rx="7" fill="#e0574a" />
      <rect x="7" y="12" width="34" height="9" rx="4" fill="#fff" opacity=".25" />
      <g fill="#fff" opacity=".7">{[13, 21, 29, 36].map((x) => <circle key={x} cx={x} cy="30" r="1.4" />)}</g>
    </S>
  );
}

// Ingrédients (recette maison).
export function Ingredient({ kind, h = 34 }) {
  const art = {
    miel: <><rect x="9" y="12" width="22" height="22" rx="6" fill="#f4b63f" /><rect x="8" y="7" width="24" height="7" rx="2" fill="#a86a12" /><path d="M14 20 L26 20" stroke="#fff" strokeWidth="2" opacity=".6" /></>,
    citron: <><ellipse cx="20" cy="21" rx="13" ry="10" fill="#ffe14d" /><circle cx="7" cy="21" r="2.4" fill="#ffe14d" /><circle cx="33" cy="21" r="2.4" fill="#ffe14d" /><ellipse cx="16" cy="17" rx="4" ry="2" fill="#fff" opacity=".5" /></>,
    sel: <><path d="M12 14 L28 14 L26 34 L14 34 Z" fill="#e9edf5" /><rect x="11" y="7" width="18" height="8" rx="3" fill="#8b93a7" /><g fill="#5d6680">{[16, 20, 24].map((x) => <circle key={x} cx={x} cy="11" r="1" />)}</g></>,
    eau: <path d="M20 5 Q31 19 31 25 A11 11 0 0 1 9 25 Q9 19 20 5 Z" fill="#5fb8ff" />,
    sucre: <><rect x="8" y="14" width="11" height="11" rx="2" fill="#fff" /><rect x="21" y="14" width="11" height="11" rx="2" fill="#f1f3f8" /><rect x="14" y="25" width="11" height="11" rx="2" fill="#e9edf5" /></>,
    orange: <><circle cx="20" cy="21" r="12" fill="#ff9f43" /><circle cx="20" cy="9" r="2" fill="#2fbf71" /></>,
  }[kind];
  return <S w={h * 1.2} h={h} vb="0 0 40 40">{art}</S>;
}

// Quelle illustration pour quel aliment (`variant` change la couleur des gels successifs).
const GEL_COLORS = [['#ff7a45', '#ffd166'], ['#3a8dff', '#9ad7ff'], ['#9b5cff', '#ffd166'], ['#2fbf71', '#e8ff8a']];
export function FoodArt({ art, h = 56, variant = 0 }) {
  const [c, a] = GEL_COLORS[variant % GEL_COLORS.length];
  switch (art) {
    case 'gel': return <GelPack h={h} color={c} accent={a} />;
    case 'gel_sel': return <GelPack h={h} color="#3a8dff" accent="#9ad7ff" salt />;
    case 'flask': return <Flask h={h} />;
    case 'bottle': return <Bottle h={h} fill="#ff9f43" />;
    case 'bottle_maison': return <Bottle h={h} fill="#ffd34d" />;
    case 'dates': return <Dates h={h * 0.85} />;
    case 'banana': return <Banana h={h * 0.85} />;
    case 'pouch': return <Pouch h={h} />;
    case 'chew': return <Chew h={h * 0.85} />;
    default: return null;
  }
}

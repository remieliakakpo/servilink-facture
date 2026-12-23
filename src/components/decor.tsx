// Éléments graphiques des planches : vague orange/bleue, couronne dorée, rayons de réussite.

export function Vague({ position = "bas", hauteur = 120 }: { position?: "haut" | "bas"; hauteur?: number }) {
  const bas = position === "bas";
  return (
    <svg className={`vague ${position}`} viewBox="0 0 400 120" preserveAspectRatio="none" style={{ height: hauteur, width: "100%" }} aria-hidden="true">
      <defs>
        <linearGradient id={`vb-${position}`} x1="0" x2="1">
          <stop offset="0" stopColor="#2f6ae0" />
          <stop offset="1" stopColor="#1a43a3" />
        </linearGradient>
      </defs>
      {bas ? (
        <>
          <path d="M0 120 L0 92 C 120 60, 250 118, 400 40 L400 120 Z" fill={`url(#vb-${position})`} opacity="0.95" />
          <path d="M150 112 C 250 96, 330 70, 400 22" stroke="#F47B20" strokeWidth="9" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M400 0 L400 70 C 330 40, 300 20, 230 0 Z" fill={`url(#vb-${position})`} opacity="0.95" />
          <path d="M250 0 C 300 30, 350 46, 400 52" stroke="#F47B20" strokeWidth="7" fill="none" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export function Couronne({ taille = 64 }: { taille?: number }) {
  return (
    <svg width={taille * 1.5} height={taille} viewBox="0 0 96 64" aria-hidden="true">
      <defs>
        <linearGradient id="or" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFE27A" />
          <stop offset="0.55" stopColor="#FFB020" />
          <stop offset="1" stopColor="#E98A0C" />
        </linearGradient>
      </defs>
      {[[10, 14, 2.4], [86, 10, 2], [20, 46, 1.6], [80, 44, 1.8], [48, 4, 1.4]].map(([x, y, r], i) => (
        <path key={i} d={`M${x} ${y - r * 2.4} L${x + r * 0.7} ${y - r * 0.7} L${x + r * 2.4} ${y} L${x + r * 0.7} ${y + r * 0.7} L${x} ${y + r * 2.4} L${x - r * 0.7} ${y + r * 0.7} L${x - r * 2.4} ${y} L${x - r * 0.7} ${y - r * 0.7} Z`} fill="#FFD86B" opacity="0.9" />
      ))}
      <path d="M22 50 L18 20 L34 32 L48 12 L62 32 L78 20 L74 50 Z" fill="url(#or)" stroke="#C97400" strokeWidth="1.5" strokeLinejoin="round" />
      <rect x="21" y="50" width="54" height="8" rx="3" fill="url(#or)" stroke="#C97400" strokeWidth="1.5" />
      <circle cx="18" cy="19" r="4" fill="url(#or)" stroke="#C97400" strokeWidth="1.2" />
      <circle cx="48" cy="11" r="4.5" fill="url(#or)" stroke="#C97400" strokeWidth="1.2" />
      <circle cx="78" cy="19" r="4" fill="url(#or)" stroke="#C97400" strokeWidth="1.2" />
      <path d="M28 46 L70 46" stroke="#FFF2B8" strokeWidth="2" opacity="0.7" strokeLinecap="round" />
    </svg>
  );
}

export function Rayons() {
  const traits = Array.from({ length: 12 }, (_, i) => i * 30);
  return (
    <svg className="rayons" viewBox="0 0 208 208" aria-hidden="true">
      {traits.map((a, i) => {
        const r1 = 92, r2 = i % 2 ? 100 : 104;
        const rad = (a * Math.PI) / 180;
        return <line key={a} x1={104 + r1 * Math.cos(rad)} y1={104 + r1 * Math.sin(rad)} x2={104 + r2 * Math.cos(rad)} y2={104 + r2 * Math.sin(rad)} stroke={i % 3 === 0 ? "#F47B20" : "#3cc46e"} strokeWidth="4" strokeLinecap="round" />;
      })}
    </svg>
  );
}

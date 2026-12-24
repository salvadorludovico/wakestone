import { useEffect, useState } from "react";

// Poucos flocos, pequenos, lentos e translúcidos, atrás do conteúdo. Só transform (barato para a bateria); pausa com a aba escondida e some com "reduzir movimento".
const FLOCOS = Array.from({ length: 26 }, (_, i) => {
  const r = (n: number) => ((i + 1) * n) % 101 / 101;
  const tam = 2 + Math.round(r(37) * 2);
  const dur = 16 + r(53) * 14;
  return { left: `${(i / 26) * 100 + r(71) * 3}%`, width: tam, height: tam, opacity: 0.25 + r(29) * 0.3, animationDuration: `${dur}s`, animationDelay: `-${r(83) * dur}s` };
});

export function Neve() {
  const [parada, setParada] = useState(() => document.hidden);
  useEffect(() => {
    const f = () => setParada(document.hidden);
    document.addEventListener("visibilitychange", f);
    return () => document.removeEventListener("visibilitychange", f);
  }, []);
  return <div className={`neve ${parada ? "parada" : ""}`} aria-hidden="true">{FLOCOS.map((s, i) => <i key={i} style={s} />)}</div>;
}

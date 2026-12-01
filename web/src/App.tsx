import { useEffect, useState } from "react";
import { LANGUAGES } from "./vocabulary/languages";
import { loadVocabulary } from "./vocabulary/loader";
import type { LanguageCode } from "./vocabulary/types";

export default function App() {
  const [lang, setLang] = useState<LanguageCode>("fa");
  const [stats, setStats] = useState<string>("...");
  const info = LANGUAGES[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = info.dir;
    setStats("...");
    loadVocabulary(lang)
      .then((v) => setStats(`${v.entries.length} / ${v.statistics.unique_words}`))
      .catch(() => setStats("-"));
  }, [lang, info.dir]);

  return (
    <main style={{ fontFamily: "system-ui, sans-serif", padding: 24, color: "#fff", background: "#10161f", minHeight: "100vh" }}>
      <h1>Throne of Words</h1>
      <p>Pair of Six Games Studio</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "16px 0" }}>
        {Object.values(LANGUAGES).map((l) => (
          <button key={l.code} onClick={() => setLang(l.code)} disabled={lang === l.code}>
            {l.name}
          </button>
        ))}
      </div>
      <p>Vocabulary (entries / unique): {stats}</p>
    </main>
  );
}

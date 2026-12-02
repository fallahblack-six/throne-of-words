import { useEffect, useState } from "react";
import { useSettings } from "../../state/settings";
import { LANGUAGES } from "../../vocabulary/languages";
import { loadVocabulary, validEntries } from "../../vocabulary/loader";
import type { LanguageCode } from "../../vocabulary/types";

export function LanguageList() {
  const { settings, update, t } = useSettings();
  const [counts, setCounts] = useState<Partial<Record<LanguageCode, number>>>({});

  useEffect(() => {
    let alive = true;
    (Object.values(LANGUAGES) as (typeof LANGUAGES)[LanguageCode][])
      .filter((l) => l.status === "available")
      .forEach((l) =>
        loadVocabulary(l.code).then((v) => {
          const n = new Set(validEntries(v).map((e) => e.normalized)).size;
          if (alive) setCounts((c) => ({ ...c, [l.code]: n }));
        }),
      );
    return () => { alive = false; };
  }, []);

  return (
    <ul className="langs">
      {Object.values(LANGUAGES).map((l) => {
        const pending = l.status === "pending";
        return (
          <li key={l.code}>
            <button
              className={`lang ${settings.language === l.code ? "selected" : ""}`}
              disabled={pending}
              aria-pressed={settings.language === l.code}
              data-lang={l.code}
              onClick={() => update({ language: l.code })}
            >
              <span className="lang-name" dir={l.dir}>{l.name}</span>
              <span className={`badge ${pending ? "badge-pending" : "badge-ok"}`}>
                {pending ? t("pending") : t("available")}
              </span>
            </button>
            <small className="muted">
              {pending ? t("pendingNote") : counts[l.code] === undefined ? t("loading") : `${counts[l.code]!.toLocaleString("en-US")} ${t("words")}`}
            </small>
          </li>
        );
      })}
    </ul>
  );
}

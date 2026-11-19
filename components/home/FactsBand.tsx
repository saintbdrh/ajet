import type { SiteText } from "@/lib/cms-fields";

/**
 * A row of key facts: a big number over a short caption (for example "25+" over "years in operation").
 * Nothing is built in: every number and caption is edited on the Text screen, and a fact is shown only
 * when both are filled in, so no figure appears until the owner has supplied a real, checked one.
 */
export default function FactsBand({ cms }: { cms: SiteText }) {
  const facts = [
    [cms.fact1Value, cms.fact1Label], [cms.fact2Value, cms.fact2Label], [cms.fact3Value, cms.fact3Label], [cms.fact4Value, cms.fact4Label],
    [cms.fact5Value, cms.fact5Label], [cms.fact6Value, cms.fact6Label], [cms.fact7Value, cms.fact7Label], [cms.fact8Value, cms.fact8Label],
  ].filter(([value, label]) => value.trim() && label.trim());
  if (facts.length === 0) return null;
  return (
    <section className="fig-facts fig-section" data-ajet-item="facts" aria-label={cms.homeFactsLabel}>
      <div className="fig-wrap">
        <dl className="fig-facts__grid">
          {facts.map(([value, label], index) => (
            <div key={index}><dt>{value}</dt><dd>{label}</dd></div>
          ))}
        </dl>
      </div>
    </section>
  );
}

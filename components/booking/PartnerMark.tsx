import { builtInBadge, type PartnerBadge, type PartnerId } from "@/lib/partners";

/** A partner's logo when the file is supplied (lib/partners.ts, or a partner added on the Blog screen), otherwise its name in plain
 *  text. `partner`: a built-in partner's id or a partner as lib/partners-store.ts gives it. `light`: the version for a dark ground,
 *  shown without a white plate. */
export default function PartnerMark({ id, size = "sm", light = false }: { id: PartnerId | PartnerBadge; size?: "sm" | "md"; light?: boolean }) {
  const partner = typeof id === "string" ? builtInBadge(id) : id;
  const logo = light ? partner.logoLight ?? partner.logo : partner.logo;
  return (
    <span className={`partner-mark partner-mark--${size}${light ? " partner-mark--light" : ""}`} data-partner={partner.id}>
      {logo
        ? <img src={logo} alt={partner.name} loading="lazy" />
        : <span className="partner-mark__name">{partner.name}</span>}
    </span>
  );
}

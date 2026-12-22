import { partners, type PartnerId } from "@/lib/partners";

/** A partner's logo when the file is supplied (lib/partners.ts), otherwise its name in plain text. `light`: the version for a dark
 *  ground, shown without a white plate. */
export default function PartnerMark({ id, size = "sm", light = false }: { id: PartnerId; size?: "sm" | "md"; light?: boolean }) {
  const partner = partners[id];
  const logo = light ? partner.logoLight ?? partner.logo : partner.logo;
  return (
    <span className={`partner-mark partner-mark--${size}${light ? " partner-mark--light" : ""}`} data-partner={id}>
      {logo
        ? <img src={logo} alt={partner.name} loading="lazy" />
        : <span className="partner-mark__name">{partner.name}</span>}
    </span>
  );
}

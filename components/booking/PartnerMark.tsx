import { partners, type PartnerId } from "@/lib/partners";

/** A partner's logo when the file is supplied (lib/partners.ts), otherwise its name in plain text. */
export default function PartnerMark({ id, size = "sm" }: { id: PartnerId; size?: "sm" | "md" }) {
  const partner = partners[id];
  return (
    <span className={`partner-mark partner-mark--${size}`} data-partner={id}>
      {partner.logo
        ? <img src={partner.logo} alt={partner.name} loading="lazy" />
        : <span className="partner-mark__name">{partner.name}</span>}
    </span>
  );
}

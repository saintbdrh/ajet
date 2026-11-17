// SMS length rules. Operators bill per segment, and Cyrillic changes the size of a segment:
//   Latin (GSM-7 alphabet):  160 characters in one SMS, 153 per part when it is split.
//   Anything else (UCS-2):    70 characters in one SMS,  67 per part when it is split.
// One Mongolian letter is enough to switch the whole message to UCS-2.

const GSM_BASIC = "@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà";
// These count as two characters in GSM-7.
const GSM_EXTENDED = "^{}\\[~]|€";

export type SmsSize = { encoding: "GSM-7" | "UCS-2"; length: number; segments: number; perSegment: number };

export function smsSize(text: string): SmsSize {
  let gsmLength = 0;
  let gsm = true;
  for (const char of text) {
    if (GSM_BASIC.includes(char)) gsmLength += 1;
    else if (GSM_EXTENDED.includes(char)) gsmLength += 2;
    else { gsm = false; break; }
  }
  if (gsm) {
    const segments = gsmLength === 0 ? 0 : gsmLength <= 160 ? 1 : Math.ceil(gsmLength / 153);
    return { encoding: "GSM-7", length: gsmLength, segments, perSegment: gsmLength <= 160 ? 160 : 153 };
  }
  // UCS-2 counts UTF-16 code units, which is what String.length returns.
  const length = text.length;
  const segments = length <= 70 ? 1 : Math.ceil(length / 67);
  return { encoding: "UCS-2", length, segments, perSegment: length <= 70 ? 70 : 67 };
}

/** Replaces {name} placeholders. Unknown placeholders are left out; repeated spaces are collapsed. */
export function fillTemplate(template: string, values: Record<string, string | number | undefined>): string {
  return template
    .replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""))
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\s+([,.])/g, "$1")
    .trim();
}

/** Cuts a message so it never costs more than `maxSegments`, ending with "…" when it was cut. */
export function fitSms(text: string, maxSegments = 2): string {
  if (smsSize(text).segments <= maxSegments) return text;
  let cut = text;
  while (cut.length > 1 && smsSize(`${cut}…`).segments > maxSegments) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

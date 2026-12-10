/**
 * A primary button's label for the text-roll hover (identity.css, "Motion" 1): on hover the words slide up and the same words rise
 * from below. The copy is drawn from data-label, so the label is read once by screen readers. At rest it looks exactly like plain text.
 * Works in server and client components.
 */
export default function RollLabel({ children }: { children: string }) {
  return (
    <span className="roll">
      <span className="roll__in" data-label={children}>{children}</span>
    </span>
  );
}

"use client";

import type { ElementStyle } from "@/lib/element-styles";
import { normalizeElementStyle } from "@/lib/element-styles";
import type { TextLocale } from "@/lib/i18n";
import { editorText } from "./strings";

type Props = {
  locale: TextLocale;
  kind: "text" | "image";
  value: ElementStyle | null;
  onChange: (value: ElementStyle | null) => void;
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(value)));

export default function StyleControls({ locale, kind, value, onChange }: Props) {
  const current = value?.kind === kind ? value : ({ kind } as ElementStyle);
  const update = (patch: Record<string, string | number | boolean | undefined>) => {
    onChange(normalizeElementStyle({ ...current, ...patch } as ElementStyle));
  };
  const fieldLabel = (label: string, control: React.ReactNode, key?: string) => (
    <label key={key} className="ajet-style-control">
      <span>{label}</span>
      {control}
    </label>
  );
  const positionOptions = [
    ["left", "left"],
    ["center", "center"],
    ["right", "right"],
  ] as const;

  return (
    <section className="ajet-style-tools" aria-label={editorText(locale, "style")}>
      <header className="ajet-style-tools__head">
        <h3>{editorText(locale, kind === "text" ? "textStyle" : "imageStyle")}</h3>
        {value && (
          <button type="button" className="ajet-button ajet-button--quiet" onClick={() => onChange(null)}>
            {editorText(locale, "resetStyle")}
          </button>
        )}
      </header>

      {kind === "text" ? (
        <>
          {fieldLabel(editorText(locale, "alignment"), (
            <select
              value={current.kind === "text" ? current.align ?? "" : ""}
              onChange={(event) => update({ align: event.currentTarget.value || undefined })}
            >
              <option value="">{editorText(locale, "defaultStyle")}</option>
              {(["left", "center", "right", "justify"] as const).map((align) => (
                <option key={align} value={align}>{editorText(locale, align)}</option>
              ))}
            </select>
          ))}
          {fieldLabel(`${editorText(locale, "size")} · ${current.kind === "text" ? current.size ?? 100 : 100}%`, (
            <input
              type="range"
              min={70}
              max={250}
              step={1}
              value={current.kind === "text" ? current.size ?? 100 : 100}
              onChange={(event) => update({ size: clamp(Number(event.currentTarget.value), 70, 250) })}
            />
          ))}
          {fieldLabel(editorText(locale, "bold"), (
            <input
              type="checkbox"
              checked={current.kind === "text" ? current.bold ?? false : false}
              onChange={(event) => update({ bold: event.currentTarget.checked })}
            />
          ))}
        </>
      ) : (
        <>
          {fieldLabel(`${editorText(locale, "width")} · ${current.kind === "image" ? current.width ?? 100 : 100}%`, (
            <input
              type="range"
              min={20}
              max={200}
              step={1}
              value={current.kind === "image" ? current.width ?? 100 : 100}
              onChange={(event) => update({ width: clamp(Number(event.currentTarget.value), 20, 200) })}
            />
          ))}
          {fieldLabel(editorText(locale, "position"), (
            <select
              value={current.kind === "image" ? current.position ?? "" : ""}
              onChange={(event) => update({ position: event.currentTarget.value || undefined })}
            >
              <option value="">{editorText(locale, "defaultStyle")}</option>
              {positionOptions.map(([value, label]) => (
                <option key={value} value={value}>{editorText(locale, label)}</option>
              ))}
            </select>
          ))}
        </>
      )}

      <div className="ajet-style-tools__move">
        {(["x", "y"] as const).map((axis) => fieldLabel(
          editorText(locale, axis === "x" ? "moveX" : "moveY"),
          <input
            type="number"
            min={-600}
            max={600}
            step={1}
            value={current[axis] ?? 0}
            onChange={(event) => update({ [axis]: clamp(Number(event.currentTarget.value) || 0, -600, 600) })}
          />,
          axis,
        ))}
      </div>
    </section>
  );
}

"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect } from "react";
import type { EditorField } from "@/lib/editor-fields";
import type { ElementStyleRule } from "@/lib/element-styles";
import { applyElementStyle, assignElementStyleTargets, pageStylePath, styleTargetSelector } from "@/lib/element-style-dom";
import { bindInputs, bindText, buildTextIndex, prepareUnassignedPhotos } from "@/components/editor/bind";

type Props = {
  locale: string;
  fields: EditorField[];
  pageGroups: Record<string, string>;
  rules: ElementStyleRule[];
};

/** Binds public page elements to their saved style rules before the first hydrated paint. */
export default function ElementStyleScope({ locale, fields, pageGroups, rules }: Props) {
  const pathname = usePathname() ?? `/${locale}`;

  useLayoutEffect(() => {
    if (rules.length === 0) return;
    const path = pageStylePath(pathname, locale);
    const group = pageGroups[path === "/" ? "" : path] ?? null;
    const pageRules = rules.filter((rule) => rule.page === path);
    if (pageRules.length === 0) return;
    const index = buildTextIndex(fields, group);
    let frame = 0;
    const apply = () => {
      frame = 0;
      bindText(document.body, index);
      bindInputs(document.body, index);
      prepareUnassignedPhotos(document.body);
      assignElementStyleTargets(document.body);
      for (const rule of pageRules) {
        const element = document.querySelector<HTMLElement>(styleTargetSelector(rule.target));
        if (element) applyElementStyle(element, rule.style);
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };
    apply();
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    window.addEventListener("resize", schedule);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [fields, locale, pageGroups, pathname, rules]);

  return null;
}

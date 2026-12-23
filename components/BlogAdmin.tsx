"use client";

import { useEffect, useState, type FormEvent } from "react";
import ImagePicker from "@/components/ImagePicker";
import PartnersAdmin, { usePartners } from "@/components/PartnersAdmin";
import { adminText } from "@/lib/admin-dictionary";
import { BLOG_BODY_MAX, BLOG_TITLE_MAX, type BlogFields, type BlogPost } from "@/lib/blog-types";
import { formatShortMoment } from "@/lib/format";
import type { TextLocale } from "@/lib/i18n";

// The admin Blog screen (owners and content editors): every post with its state, and one form to write or change a post in both
// languages with a photo. Published posts show as swipe cards on the home page; a draft stays here.

const words = {
  mn: {
    title: "Блог", intro: "Нийтлэл бичиж, зурагтай нь нийтэлнэ. Нийтэлсэн нийтлэл нүүр хуудасны Мэдээлэл хэсэгт карт хэлбэрээр харагдаж, дарахад бүтнээрээ нээгдэнэ.",
    add: "Шинэ нийтлэл", loading: "Ачаалж байна…", empty: "Одоогоор нийтлэл алга. «Шинэ нийтлэл» дээр дарж эхлээрэй.",
    colTitle: "Гарчиг", colState: "Төлөв", colDate: "Огноо", edit: "Засах", published: "Нийтэлсэн", draft: "Ноорог",
    newTitle: "Шинэ нийтлэл", editTitle: "Нийтлэл засах", photo: "Зураг", titleMn: "Гарчиг (монгол)", titleEn: "Гарчиг (англи)",
    bodyMn: "Текст (монгол)", bodyEn: "Текст (англи)", bodyHint: "Хоосон мөрөөр догол мөр тусгаарлана.",
    publish: "Сайтад нийтлэх", publishHint: "Нийтлэхийн өмнө хоёр хэлээр текстээ бичнэ үү.",
    save: "Хадгалах", saving: "Хадгалж байна…", cancel: "Болих", remove: "Устгах",
    confirmRemove: "Энэ нийтлэлийг бүр мөсөн устгах уу? Буцаах боломжгүй (аудитын бүртгэлд хуулбар үлдэнэ).",
    saved: "Хадгаллаа. Сайт шинэчлэгдлээ.", removed: "Нийтлэлийг устгалаа.", lastSaved: "Сүүлд хадгалсан",
  },
  en: {
    title: "Blog", intro: "Write posts with a photo. Published posts show as cards in the home page's News section and open whole in a pop-up.",
    add: "New post", loading: "Loading…", empty: "No posts yet. Press “New post” to start.",
    colTitle: "Title", colState: "State", colDate: "Date", edit: "Edit", published: "Published", draft: "Draft",
    newTitle: "New post", editTitle: "Edit post", photo: "Photo", titleMn: "Title (Mongolian)", titleEn: "Title (English)",
    bodyMn: "Text (Mongolian)", bodyEn: "Text (English)", bodyHint: "Leave an empty line between paragraphs.",
    publish: "Publish on the site", publishHint: "Write the text in both languages before publishing.",
    save: "Save", saving: "Saving…", cancel: "Cancel", remove: "Delete",
    confirmRemove: "Delete this post for good? This cannot be undone (a copy stays in the audit log).",
    saved: "Saved. The site is updated.", removed: "The post was deleted.", lastSaved: "Last saved",
  },
};

const blank: BlogFields = { titleMn: "", titleEn: "", bodyMn: "", bodyEn: "", imageKey: null, focalX: 50, focalY: 50, altMn: "", altEn: "", published: false, partnerId: null };
const fieldsOf = (post: BlogPost): BlogFields => ({
  titleMn: post.titleMn, titleEn: post.titleEn, bodyMn: post.bodyMn, bodyEn: post.bodyEn, imageKey: post.imageKey,
  focalX: post.focalX, focalY: post.focalY, altMn: post.altMn, altEn: post.altEn, published: post.published, partnerId: post.partnerId,
});

export default function BlogAdmin({ locale }: { locale: TextLocale }) {
  const w = words[locale];
  const partners = usePartners();
  const [posts, setPosts] = useState<BlogPost[] | null>(null);
  // null: no form open; "new": writing a new post; otherwise the id of the post being edited.
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<BlogFields>(blank);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    const response = await fetch("/api/admin/blog", { cache: "no-store" });
    const value = await response.json() as { ok?: boolean; error?: string; items?: BlogPost[] };
    if (!response.ok || !value.ok || !value.items) throw new Error(value.error ?? "Request failed.");
    setPosts(value.items);
  }
  useEffect(() => {
    let current = true;
    fetch("/api/admin/blog", { cache: "no-store" })
      .then((response) => response.json() as Promise<{ ok?: boolean; error?: string; items?: BlogPost[] }>)
      .then((value) => { if (!current) return; if (value.ok && value.items) setPosts(value.items); else setError(value.error ?? "Request failed."); })
      .catch((cause) => { if (current) setError(cause instanceof Error ? cause.message : String(cause)); });
    return () => { current = false; };
  }, []);

  function open(post: BlogPost | null) {
    setError(""); setNotice("");
    setEditing(post ? post.id : "new");
    setDraft(post ? fieldsOf(post) : blank);
  }
  const set = (patch: Partial<BlogFields>) => setDraft((current) => ({ ...current, ...patch }));

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!editing) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch(editing === "new" ? "/api/admin/blog" : `/api/admin/blog/${editing}`, {
        method: editing === "new" ? "POST" : "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(draft),
      });
      const value = await response.json() as { ok?: boolean; error?: string; post?: BlogPost };
      if (!response.ok || !value.ok) throw new Error(value.error ?? "Request failed.");
      await load();
      setEditing(null); setNotice(w.saved);
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); } finally { setBusy(false); }
  }

  async function remove() {
    if (!editing || editing === "new" || !window.confirm(w.confirmRemove)) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/admin/blog/${editing}`, { method: "DELETE" });
      const value = await response.json() as { ok?: boolean; error?: string };
      if (!response.ok || !value.ok) throw new Error(value.error ?? "Request failed.");
      await load();
      setEditing(null); setNotice(w.removed);
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); } finally { setBusy(false); }
  }

  const editingPost = posts?.find((post) => post.id === editing);
  return (
    <section className="admin-panel admin-users admin-blog">
      <div className="admin-panel-heading">
        <div><h2>{w.title}</h2><p>{w.intro}</p></div>
        {!editing && <button className="btn" type="button" onClick={() => open(null)}>{w.add}</button>}
      </div>
      {error && <p className="admin-alert error" role="alert">{error}</p>}
      {notice && <p className="admin-alert success" role="status">{notice}</p>}

      {editing ? (
        <form className="admin-form" onSubmit={save}>
          <h3>{editing === "new" ? w.newTitle : w.editTitle}</h3>
          {editingPost && <p><small>{w.lastSaved}: {editingPost.updatedBy} · {formatShortMoment(editingPost.updatedAt, locale)}</small></p>}
          <div>
            <p className="admin-blog__label">{w.photo}</p>
            <ImagePicker locale={locale} imageKey={draft.imageKey} focalX={draft.focalX} focalY={draft.focalY}
              altMn={draft.altMn || draft.titleMn} altEn={draft.altEn || draft.titleEn} aspectRatio={4 / 3}
              onChange={(value) => set({ imageKey: value.imageKey, focalX: value.focalX, focalY: value.focalY, altMn: value.altMn, altEn: value.altEn })} />
          </div>
          <label>{w.titleMn} <small>({draft.titleMn.length}/{BLOG_TITLE_MAX})</small><input required maxLength={BLOG_TITLE_MAX} value={draft.titleMn} onChange={(event) => set({ titleMn: event.target.value })} /></label>
          <label>{w.titleEn} <small>({draft.titleEn.length}/{BLOG_TITLE_MAX})</small><input required maxLength={BLOG_TITLE_MAX} value={draft.titleEn} onChange={(event) => set({ titleEn: event.target.value })} /></label>
          <label>{w.bodyMn} <small>{w.bodyHint}</small><textarea rows={8} maxLength={BLOG_BODY_MAX} value={draft.bodyMn} onChange={(event) => set({ bodyMn: event.target.value })} /></label>
          <label>{w.bodyEn} <small>{w.bodyHint}</small><textarea rows={8} maxLength={BLOG_BODY_MAX} value={draft.bodyEn} onChange={(event) => set({ bodyEn: event.target.value })} /></label>
          <label>{adminText(locale, "partnerField")} <small>{adminText(locale, "partnerHint")}</small>
            <select value={draft.partnerId ?? ""} onChange={(event) => set({ partnerId: event.target.value || null })}>
              <option value="">{adminText(locale, "partnerNone")}</option>
              {partners.choices.map((partner) => <option key={partner.id} value={partner.id}>{partner.name}</option>)}
              {/* A partner the list has not loaded yet keeps its choice. */}
              {draft.partnerId && !partners.choices.some((partner) => partner.id === draft.partnerId) && <option value={draft.partnerId}>{draft.partnerId}</option>}
            </select>
          </label>
          <label className="admin-tag-picker__option"><input type="checkbox" checked={draft.published} onChange={(event) => set({ published: event.target.checked })} /> {w.publish}</label>
          {draft.published && (!draft.bodyMn.trim() || !draft.bodyEn.trim()) && <p><small>{w.publishHint}</small></p>}
          <div className="admin-blog__actions">
            <button className="btn" type="submit" disabled={busy}>{busy ? w.saving : w.save}</button>
            <button className="admin-link" type="button" disabled={busy} onClick={() => setEditing(null)}>{w.cancel}</button>
            {editing !== "new" && <button className="admin-link admin-blog__remove" type="button" disabled={busy} onClick={remove}>{w.remove}</button>}
          </div>
        </form>
      ) : posts === null ? (
        !error && <div className="admin-empty">{w.loading}</div>
      ) : posts.length === 0 ? (
        <div className="admin-empty">{w.empty}</div>
      ) : (
        <div className="admin-table-wrap"><table className="admin-table">
          <thead><tr><th>{w.colTitle}</th><th>{w.colState}</th><th>{w.colDate}</th><th /></tr></thead>
          <tbody>
            {posts.map((post) => (
              <tr key={post.id}>
                <td data-label={w.colTitle}><strong>{locale === "mn" ? post.titleMn : post.titleEn}</strong></td>
                <td data-label={w.colState}><span className={`admin-state${post.published ? " is-live" : ""}`}>{post.published ? w.published : w.draft}</span></td>
                <td data-label={w.colDate}>{formatShortMoment(post.publishedAt ?? post.updatedAt, locale)}</td>
                <td><button className="admin-link" type="button" onClick={() => open(post)}>{w.edit}</button></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
      {!editing && <PartnersAdmin locale={locale} partners={partners} />}
    </section>
  );
}

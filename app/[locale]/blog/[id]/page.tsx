import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PartnerMark from "@/components/booking/PartnerMark";
import { CtaBand } from "@/components/home/HomeSections";
import { getPublicBlogPosts } from "@/lib/blog";
import { paragraphs } from "@/lib/blog-types";
import { getSiteText } from "@/lib/content";
import { isLocale, type Locale } from "@/lib/i18n";
import { withSeo } from "@/lib/seo";

// One blog post (design of December 2026): its photo across the top, the partner's logo on a partner post, the gold title, the text,
// then the closing band.
// Posts come from the database, so any id is looked up at request time; an unknown or unpublished one is a 404.
export const dynamicParams = true;

type Props = { params: Promise<{ locale: string; id: string }> };

const find = async (locale: Locale, id: string) => (await getPublicBlogPosts(locale)).find((post) => post.id === id);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, id } = await params;
  if (!isLocale(locale)) return {};
  const post = await find(locale, id);
  if (!post) return {};
  const first = paragraphs(post.body)[0] ?? "";
  return withSeo(locale, `/blog/${id}`, { title: post.title, description: first.length > 160 ? `${first.slice(0, 157)}…` : first });
}

export default async function BlogPost({ params }: Props) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const [cms, post] = await Promise.all([getSiteText(locale), find(locale, id)]);
  if (!post) notFound();
  return (
    <article className="nd-page nd-article">
      {post.image && <img className="nd-article__photo" src={post.image.src} alt={post.image.alt} style={{ objectPosition: post.image.objectPosition }} />}
      <div className="fig-wrap">
        {post.partner?.logo && <p className="nd-article__partner"><PartnerMark id={post.partner} size="md" light /></p>}
        <h1 className="nd-page-title">{post.title}</h1>
        <div className="nd-article__body">{paragraphs(post.body).map((text, index) => <p key={index}>{text}</p>)}</div>
      </div>
      <CtaBand locale={locale} cms={cms} />
    </article>
  );
}

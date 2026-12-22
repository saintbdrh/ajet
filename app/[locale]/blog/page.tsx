import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicBlogPosts } from "@/lib/blog";
import { getSiteText } from "@/lib/content";
import { blogPageCopy } from "@/lib/home-copy";
import { isLocale } from "@/lib/i18n";
import { isPartnerPost } from "@/lib/partners";
import { withSeo } from "@/lib/seo";

// Blog and news (client brief 9.1), design of December 2026: the gold title, then every published post as a photo card, two to a
// row, each opening its own page (/blog/<id>). Posts are written on the admin Blog screen (table blog_posts).
async function baseMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const cms = await getSiteText(locale);
  return { title: cms.blogPageTitle, description: cms.blogPageIntro };
}

export default async function Blog({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [cms, all] = await Promise.all([getSiteText(locale), getPublicBlogPosts(locale)]);
  // The posts about partners are in the home page's Partners section, not here (client, 22 December 2026).
  const posts = all.filter((post) => !isPartnerPost(post.id));
  const copy = blogPageCopy[locale];
  return (
    <div className="nd-page">
      <header className="fig-wrap nd-pagehead"><h1 className="nd-page-title">{cms.blogPageTitle}</h1></header>
      <section className="fig-wrap nd-blog" aria-label={cms.blogPageTitle}>
        {posts.length === 0 ? <p className="nd-lede">{copy.empty}</p> : (
          <ul className="nd-blog-cards">
            {posts.map((post) => (
              <li key={post.id} className="nd-blog-card">
                {post.image && <img src={post.image.src} alt="" loading="lazy" style={{ objectPosition: post.image.objectPosition }} />}
                <div>
                  <h2><Link className="nd-stretch" href={`/${locale}/blog/${post.id}`}>{post.title}</Link></h2>
                  <span className="nd-more" aria-hidden="true">{copy.discover} <span>→</span></span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export async function generateMetadata(props: Parameters<typeof baseMetadata>[0]) {
  const { locale } = await props.params;
  return withSeo(locale, "/blog", await baseMetadata(props));
}

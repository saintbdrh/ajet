-- Blog posts (client brief 9.1, "Blog"): written on the admin Blog screen, shown as swipe cards on the home page and on /blog.
-- Text is in both languages; the photo is a built-in /img/ file or a finished upload (media_assets). A post is public only while
-- published = 1; published_at is set the first time it is published and is the date shown on the card.
CREATE TABLE IF NOT EXISTS blog_posts (
  id TEXT PRIMARY KEY,
  title_mn TEXT NOT NULL,
  title_en TEXT NOT NULL,
  body_mn TEXT NOT NULL DEFAULT '',
  body_en TEXT NOT NULL DEFAULT '',
  image_key TEXT,
  focal_x INTEGER NOT NULL DEFAULT 50 CHECK (focal_x BETWEEN 0 AND 100),
  focal_y INTEGER NOT NULL DEFAULT 50 CHECK (focal_y BETWEEN 0 AND 100),
  alt_mn TEXT NOT NULL DEFAULT '',
  alt_en TEXT NOT NULL DEFAULT '',
  published INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0, 1)),
  published_at TIMESTAMPTZ,
  created_by TEXT NOT NULL DEFAULT '',
  updated_by TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS blog_posts_public_idx ON blog_posts (published, published_at DESC);

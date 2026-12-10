-- Undo 0034 (run by hand): removes the blog and every post in it. Take a backup first (npm run db:dump).
DROP INDEX IF EXISTS blog_posts_public_idx;
DROP TABLE IF EXISTS blog_posts;
DELETE FROM schema_migrations WHERE name = '0034_blog_posts.sql';

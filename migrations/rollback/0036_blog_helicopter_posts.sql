-- Undo 0036 (run by hand): removes the two seeded helicopter posts, edited or not. Take a backup first (npm run db:dump).
DELETE FROM blog_posts WHERE id IN ('ec145-helicopter', 'ec145-medical-flights');
DELETE FROM schema_migrations WHERE name = '0036_blog_helicopter_posts.sql';

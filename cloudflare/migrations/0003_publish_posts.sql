ALTER TABLE posts ADD COLUMN author_id TEXT REFERENCES accounts(id);
ALTER TABLE posts ADD COLUMN publication_key TEXT;
CREATE UNIQUE INDEX posts_publication_key ON posts(author_id, publication_key);

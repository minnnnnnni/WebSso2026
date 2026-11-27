CREATE TABLE post_likes (
  post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  liked_at INTEGER NOT NULL,
  PRIMARY KEY (post_id, account_id)
) STRICT;

CREATE INDEX post_likes_by_time ON post_likes(liked_at, post_id);

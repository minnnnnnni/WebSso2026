CREATE TABLE prompts (
  id TEXT PRIMARY KEY NOT NULL,
  kind TEXT NOT NULL,
  text TEXT NOT NULL,
  question TEXT NOT NULL,
  approved INTEGER NOT NULL DEFAULT 0 CHECK (approved IN (0, 1))
) STRICT;

CREATE TABLE prompt_assignments (
  date TEXT PRIMARY KEY NOT NULL,
  prompt_id TEXT NOT NULL UNIQUE REFERENCES prompts(id)
) STRICT;

CREATE TABLE posts (
  id TEXT PRIMARY KEY NOT NULL,
  date TEXT NOT NULL REFERENCES prompt_assignments(date),
  author TEXT NOT NULL,
  tag TEXT CHECK (tag IN ('fiction', 'daily')),
  published_at TEXT NOT NULL,
  body TEXT NOT NULL,
  likes INTEGER NOT NULL DEFAULT 0 CHECK (likes >= 0),
  visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'withdrawn', 'hidden')),
  relay_enabled INTEGER NOT NULL DEFAULT 0 CHECK (relay_enabled IN (0, 1)),
  parent_id TEXT REFERENCES posts(id)
) STRICT;

CREATE INDEX posts_public_by_date ON posts(date, published_at DESC, id) WHERE visibility = 'public';

ALTER TABLE posts ADD COLUMN prompt_id TEXT REFERENCES prompts(id);

UPDATE posts
SET prompt_id = (SELECT prompt_id FROM prompt_assignments WHERE date = posts.date);

CREATE TRIGGER posts_assign_prompt_id
AFTER INSERT ON posts
WHEN NEW.prompt_id IS NULL
BEGIN
  UPDATE posts
  SET prompt_id = (SELECT prompt_id FROM prompt_assignments WHERE date = NEW.date)
  WHERE id = NEW.id;
END;

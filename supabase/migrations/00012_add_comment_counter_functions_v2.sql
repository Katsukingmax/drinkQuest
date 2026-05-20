-- Function to increment comments_count
CREATE OR REPLACE FUNCTION increment_comments_count(post_id uuid)
RETURNS void AS $$
BEGIN
  UPDATE posts
  SET comments_count = comments_count + 1
  WHERE id = post_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to decrement comments_count
CREATE OR REPLACE FUNCTION decrement_comments_count(post_id uuid)
RETURNS void AS $$
BEGIN
  UPDATE posts
  SET comments_count = GREATEST(0, comments_count - 1)
  WHERE id = post_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

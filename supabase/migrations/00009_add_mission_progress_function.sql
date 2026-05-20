CREATE OR REPLACE FUNCTION update_mission_progress(
  p_user_id UUID,
  p_mission_type TEXT,
  p_amount INTEGER DEFAULT 1
) RETURNS VOID AS $$
DECLARE
  v_today DATE := CURRENT_DATE;
BEGIN
  UPDATE user_missions um
  SET 
    progress = LEAST(progress + p_amount, m.target_count),
    completed = CASE WHEN progress + p_amount >= m.target_count THEN TRUE ELSE completed END
  FROM missions m
  WHERE um.mission_id = m.id
    AND um.user_id = p_user_id
    AND um.reset_date = v_today
    AND m.mission_type = p_mission_type
    AND um.completed = FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

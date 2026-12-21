BEGIN;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY student_profiles ON profiles FOR ALL TO probesh_api
  USING (student_id IN (SELECT student_id FROM sessions
    WHERE digest=current_setting('probesh.session_digest',true) AND expires_at>now()));
CREATE POLICY student_plans ON plans FOR ALL TO probesh_api
  USING (student_id IN (SELECT student_id FROM sessions
    WHERE digest=current_setting('probesh.session_digest',true) AND expires_at>now()));
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
COMMIT;

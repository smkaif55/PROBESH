BEGIN;
CREATE TABLE students (id uuid PRIMARY KEY);
CREATE TABLE sessions (
  digest text PRIMARY KEY CHECK (digest ~ '^[a-f0-9]{64}$'),
  student_id uuid NOT NULL REFERENCES students ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE INDEX sessions_student ON sessions(student_id);
CREATE TABLE profiles (
  student_id uuid PRIMARY KEY REFERENCES students ON DELETE CASCADE,
  ssc smallint NOT NULL CHECK (ssc BETWEEN 0 AND 500),
  hsc smallint NOT NULL CHECK (hsc BETWEEN 0 AND 500)
);
COMMIT;

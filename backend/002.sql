BEGIN;
CREATE TABLE login_tickets (
  digest text PRIMARY KEY CHECK (digest ~ '^[a-f0-9]{64}$'),
  student_id uuid NOT NULL REFERENCES students ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE INDEX login_expiry ON login_tickets(expires_at);
CREATE INDEX session_expiry ON sessions(expires_at);
COMMIT;

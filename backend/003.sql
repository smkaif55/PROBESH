BEGIN;
CREATE TABLE identities (
  issuer text NOT NULL,
  subject text NOT NULL,
  student_id uuid NOT NULL REFERENCES students ON DELETE CASCADE,
  PRIMARY KEY(issuer,subject)
);
CREATE TABLE redeemed_tokens (
  digest text PRIMARY KEY,
  expires_at timestamptz NOT NULL
);
CREATE INDEX redeemed_expiry ON redeemed_tokens(expires_at);
CREATE ROLE probesh_api NOLOGIN;
CREATE ROLE probesh_cleanup NOLOGIN;
REVOKE ALL ON students,profiles,sessions,login_tickets,identities,redeemed_tokens FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO probesh_api,probesh_cleanup;
GRANT SELECT ON identities TO probesh_api;
GRANT INSERT ON redeemed_tokens TO probesh_api;
GRANT SELECT, INSERT, DELETE ON sessions TO probesh_api;
GRANT SELECT, INSERT, UPDATE (ssc,hsc) ON profiles TO probesh_api;
GRANT SELECT, DELETE ON sessions,login_tickets,redeemed_tokens TO probesh_cleanup;
COMMIT;

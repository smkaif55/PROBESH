BEGIN;
REVOKE SELECT ON sessions,login_tickets,redeemed_tokens FROM probesh_cleanup;
GRANT SELECT(digest,expires_at) ON sessions,login_tickets,redeemed_tokens TO probesh_cleanup;
COMMIT;

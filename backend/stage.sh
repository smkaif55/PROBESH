#!/usr/bin/env bash
set -euo pipefail
umask 077
# No published port, persistent service, repository credentials or live data.
export PATH="$(pg_config --bindir):$PATH"
dir="$(mktemp -d)"
export PGHOST="$dir" PGUSER=stage_owner PGDATABASE=stage_check
export PGPASSWORD="$(openssl rand -hex 32)"
printf '%s\n' "$PGPASSWORD" > "$dir/owner.pass"
initdb -D "$dir/data" -U "$PGUSER" --pwfile="$dir/owner.pass" --auth=scram-sha-256 --no-locale -E UTF8 >/dev/null
pg_ctl -D "$dir/data" -o "-k $dir -c listen_addresses='' -c log_min_error_statement=panic" -l "$dir/server.log" -w start
trap 'pg_ctl -D "$dir/data" -m fast -w stop' EXIT
createdb stage_check
psql -X -Atc 'SHOW server_version'
for migration in backend/[0-9][0-9][0-9].sql; do
  psql -X -v ON_ERROR_STOP=1 -f "$migration" >/dev/null
done
openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj /CN=127.0.0.1 -addext 'subjectAltName=IP:127.0.0.1' -keyout "$dir/server.key" -out "$dir/server.crt" 2>/dev/null
node backend/stage-check.mjs
pg_dump -Fc -f "$dir/backup.dump"
createdb restore_check
pg_restore --exit-on-error -d restore_check "$dir/backup.dump"
psql -X -d restore_check -v ON_ERROR_STOP=1 <<'SQL'
BEGIN;
DELETE FROM sessions;
DELETE FROM login_tickets;
DO $$
BEGIN
  IF (SELECT count(*) FROM profiles) <> 2 OR (SELECT count(*) FROM plans) <> 1
    OR EXISTS(SELECT FROM sessions) OR EXISTS(SELECT FROM login_tickets) THEN
    RAISE EXCEPTION 'restore verification failed';
  END IF;
END $$;
SET LOCAL ROLE probesh_api;
DO $$
BEGIN
  IF EXISTS(SELECT FROM profiles) OR EXISTS(SELECT FROM plans) THEN
    RAISE EXCEPTION 'unscoped rows visible after restore';
  END IF;
END $$;
COMMIT;
SQL
echo 'Isolated database restore passed'

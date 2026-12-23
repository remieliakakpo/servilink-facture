#!/usr/bin/env bash
# Lance les tests SQL sur un PostgreSQL 16 jetable. Usage : bash supabase/tests/run.sh
set -euo pipefail
B=${PG_BIN:-/usr/lib/postgresql/16/bin}
DIR=$(mktemp -d); SRC=$(cd "$(dirname "$0")/.." && pwd)
cp -r "$SRC" "$DIR/sql"; chmod -R a+rwx "$DIR"
run() { if [ "$(id -u)" = 0 ]; then su postgres -c "$*"; else bash -c "$*"; fi; }
run "$B/initdb -D $DIR/data -A trust >/dev/null && $B/pg_ctl -D $DIR/data -o '-k $DIR -p 5498 -c listen_addresses=' -l $DIR/log -w start >/dev/null"
trap 'run "$B/pg_ctl -D $DIR/data -m fast stop >/dev/null"; rm -rf "$DIR"' EXIT
run "createdb -h $DIR -p 5498 slk"
for f in tests/stub_supabase.sql migrations/0001_facture.sql tests/test_0001.sql; do
  echo "### $f"
  run "cd $DIR/sql && psql -h $DIR -p 5498 -d slk -v ON_ERROR_STOP=1 -q -f $f"
done

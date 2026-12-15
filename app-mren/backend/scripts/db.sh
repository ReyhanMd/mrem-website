#!/bin/sh
# Local PostgreSQL cluster for development and tests. Stands in for the managed database.
set -e
cd "$(dirname "$0")/../.."
BIN=${PG_BIN:-/opt/homebrew/opt/postgresql@14/bin}
DATA=.pgdata
case "$1" in
  start)
    [ -d $DATA ] || "$BIN/initdb" -D $DATA -U postgres --auth=trust -E UTF8 >/dev/null
    "$BIN/pg_ctl" -D $DATA status >/dev/null 2>&1 || "$BIN/pg_ctl" -D $DATA -w -l $DATA/server.log -o "-p ${MREM_PG_PORT:-54329} -c listen_addresses=127.0.0.1 -k ''" start >/dev/null
    echo "PostgreSQL on 127.0.0.1:${MREM_PG_PORT:-54329}" ;;
  stop) "$BIN/pg_ctl" -D $DATA -w stop ;;
  *) echo "usage: db.sh start|stop"; exit 1 ;;
esac

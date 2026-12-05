#!/usr/bin/env bash
# Variante de run.sh pour WSL + PostgreSQL installé sous Windows.
# Base jetable sur 127.0.0.1:$PORT (Windows), détruite à la fin. Ne touche à aucun Supabase.
#   bash tests/sql/run-windows.sh            → migrations + tests SQL
#   GARDER=1 bash tests/sql/run-windows.sh   → laisse la base démarrée (pour les tests applicatifs)
set -euo pipefail
cd "$(dirname "$0")/../.."
BINWIN=${BINWIN:-'C:\Program Files\PostgreSQL\18\bin'}
PGWIN=$(wslpath "$BINWIN")
PORT=${PORT:-54329}
TMPWIN=$(cmd.exe /c "echo %TEMP%" 2>/dev/null | tr -d '\r')
DIRWIN="$TMPWIN\\as-pg-$$"
PS="powershell.exe -NoProfile -NonInteractive -Command"
$PS "& '$BINWIN\\initdb.exe' -D '$DIRWIN' -U postgres -A trust -E UTF8 --locale=C | Out-Null" </dev/null
# pg_ctl lancé détaché : sous cmd ou avec redirection, la console WSL resterait bloquée.
$PS "Start-Process -WindowStyle Hidden -FilePath '$BINWIN\\pg_ctl.exe' -ArgumentList 'start','-D','\"$DIRWIN\"','-l','\"$DIRWIN.log\"','-o','\"-p $PORT -c listen_addresses=127.0.0.1\"'" </dev/null
arreter() {
  $PS "Get-CimInstance Win32_Process -Filter \"Name='postgres.exe'\" | Where-Object { \$_.CommandLine -like '*as-pg-$$*' } | ForEach-Object { Stop-Process -Id \$_.ProcessId -Force -ErrorAction SilentlyContinue }; Start-Sleep 1; Remove-Item -Recurse -Force '$DIRWIN','$DIRWIN.log' -ErrorAction SilentlyContinue" </dev/null >/dev/null 2>&1 || true
}
[ "${GARDER:-}" = "1" ] || trap arreter EXIT
# Les .exe de PostgreSQL ne se retrouvent eux-mêmes que lancés depuis leur dossier.
for i in $(seq 1 30); do (cd "$PGWIN" && ./pg_isready.exe -h 127.0.0.1 -p "$PORT" -q </dev/null) && break; sleep 1; done
export PGCLIENTENCODING=UTF8
RACINE=$(pwd)
psqlw() {  # psqlw fichier.sql [options]
  local f="$1"; shift
  (cd "$PGWIN" && ./psql.exe -h 127.0.0.1 -p "$PORT" -U postgres -d postgres -v ON_ERROR_STOP=1 -q "$@" -f "$(wslpath -w "$RACINE/$f")" </dev/null)
}
psqlw tests/sql/supabase-stub.sql >/dev/null 2>&1
for f in supabase/migrations/*.sql; do
  echo "migration $f"
  psqlw "$f" 2>&1 >/dev/null | grep -E 'ERROR|ERREUR' && exit 1 || true
done
for t in tests/sql/*-test.sql; do echo "test $t"; psqlw "$t" 2>&1 | grep -E '_OK|ECHEC|ERROR|ERREUR' || true; done
[ "${GARDER:-}" = "1" ] && echo "Base laissée démarrée : postgres://postgres@127.0.0.1:$PORT/postgres (dossier $DIRWIN)"
true

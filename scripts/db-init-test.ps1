# Idempotently creates the dedicated test database used by the backend-test
# compose service. Needed because Docker Desktop cannot bind-mount the
# network drive this repo lives on, so /docker-entrypoint-initdb.d scripts
# are unreliable for this host (they DO work when cloning to a local disk).
#
# Usage: powershell -File scripts\db-init-test.ps1
$ErrorActionPreference = "Stop"
$exists = docker exec interveloz-db psql -U interveloz -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='interveloz_test'"
if ($exists -ne "1") {
    Write-Output "Creating database interveloz_test..."
    docker exec interveloz-db psql -U interveloz -d postgres -c "CREATE DATABASE interveloz_test"
} else {
    Write-Output "Database interveloz_test already exists."
}

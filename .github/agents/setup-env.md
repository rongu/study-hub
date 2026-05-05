# Setup Environment — VideoHub (Windows + Local PostgreSQL)

> **Goal:** Bring up Postgres (5433), backend (NestJS @ 3000), and frontend (Next.js @ 3001) **autonomously and idempotently** on a clean Windows machine. The user should be able to type "setup env và run test backend frontend cho mình" and get a working stack with no further input.

---

## Inputs / Assumptions

| Item | Value |
|---|---|
| OS | Windows 10/11, PowerShell 5.1+ |
| Project root | `C:\Users\<USER>\Documents\aiwork` (autodetect from `$PWD`) |
| DB engine | **PostgreSQL 15.x** local install at `C:\Program Files\PostgreSQL\15` |
| DB instance | Custom data dir on **port 5433**, auth=`trust`, user=`postgres`, db=`videohub_db` |
| Node | **20.18.0** via `nvm-windows` (`%APPDATA%\nvm\v20.18.0`) |
| Package manager | **yarn 1.22.x** (via corepack) |
| No Docker | Project does **not** use docker-compose. Ignore any `docker-compose.yml` at the repo root. |
| Backend port | `3000` |
| Frontend port | `3001` |

---

## ⛔ Rule #0 — Never run the agent's `task_complete` until ALL of these are true

```
1. Get-NetTCPConnection -LocalPort 5433 -State Listen    → returns a row
2. Get-NetTCPConnection -LocalPort 3000  -State Listen   → returns a row
3. Get-NetTCPConnection -LocalPort 3001  -State Listen   → returns a row
4. POST http://localhost:3000/auth/login (admin@videohub.com / password123)  → 200 + JWT
5. GET  http://localhost:3001/                                                → 200
6. GET  http://localhost:3001/login                                           → 200
```

If any check fails, diagnose and fix — do not stop and ask the user.

---

## Hard-learned Windows gotchas (apply them BEFORE any first attempt)

1. **Postgres / Node MUST be launched detached** via `Start-Process … -WindowStyle Hidden`. Never use `pg_ctl start` from inside an agent terminal — when the terminal is killed/replaced, Ctrl+C cascades to the child (`STATUS_CONTROL_C_EXIT 0xC000013A`) and Postgres dies, leaving the backend with `ECONNREFUSED 5433`.
2. **`WorkingDirectory` must be uppercase `C:\…`.** If `$PWD` is `c:\…` (lowercase drive letter), Next dev webpack bundles each module twice and the browser throws *"invariant expected layout router to be mounted"*. Always normalize: `$root = (Resolve-Path .).Path.Substring(0,1).ToUpper() + (Resolve-Path .).Path.Substring(1)`.
3. **Source files must be valid UTF-8.** When (re)writing any `.ts/.tsx` containing Vietnamese / arrow chars, use `[System.IO.File]::WriteAllText($p, $c, [System.Text.UTF8Encoding]::new($false))` — never the agent's high-level `create_file` tool on JP-locale Windows, which silently encodes as CP932/Shift-JIS and Next swc fails with *"stream did not contain valid UTF-8"*.
4. **`nvm use` requires Administrator.** Don't call it. Instead prepend PATH for the session: `$env:Path = "$env:APPDATA\nvm\v20.18.0;$env:Path"` and invoke `node.exe` / `yarn.cmd` by full path.
5. **Multiple lockfiles warning is benign.** Next will pick `C:\Users\<USER>\package-lock.json`; ignore unless build fails.
6. **`yarn install` may time out on slow links.** Always pass `--network-timeout 600000`. On retry add `--network-concurrency 4`. Pipe output to a log file to avoid flooding the agent's context window.

---

## Execution — strictly in this order

### STEP 1: Resolve env paths (idempotent)

```powershell
$nodeDir = "$env:APPDATA\nvm\v20.18.0"
$pgBin   = "C:\Program Files\PostgreSQL\15\bin"
$pgData  = "C:\Users\$env:USERNAME\Documents\aiwork\.pgdata"
$root    = "C:\Users\$env:USERNAME\Documents\aiwork"
$env:Path = "$nodeDir;$env:Path"

if (-not (Test-Path "$nodeDir\node.exe")) { throw "Node 20.18.0 not installed via nvm-windows" }
if (-not (Test-Path "$pgBin\postgres.exe")) { throw "PostgreSQL 15 not installed at $pgBin" }
```

### STEP 2: Initialize Postgres data dir if missing (one-time)

```powershell
if (-not (Test-Path "$pgData\PG_VERSION")) {
  & "$pgBin\initdb.exe" -D $pgData -U postgres -A trust --encoding=UTF8 --locale=C
  (Get-Content "$pgData\postgresql.conf") `
    -replace '#?\s*port\s*=\s*\d+', 'port = 5433' |
    Set-Content "$pgData\postgresql.conf"
}
```

### STEP 3: Start Postgres detached + create DB

```powershell
# Skip if already up
if (-not (Get-NetTCPConnection -LocalPort 5433 -State Listen -ErrorAction SilentlyContinue)) {
  Start-Process "$pgBin\postgres.exe" `
    -ArgumentList "-D `"$pgData`" -p 5433" `
    -RedirectStandardOutput "$pgData\stdout.log" `
    -RedirectStandardError  "$pgData\stderr.log" `
    -WindowStyle Hidden
  # Wait for crash recovery to finish (FATAL: starting up → SELECT 1)
  $deadline = (Get-Date).AddSeconds(30)
  do {
    Start-Sleep 2
    $ok = (& "$pgBin\psql.exe" -U postgres -h localhost -p 5433 -d postgres -c "SELECT 1;" 2>&1) -match '1 row'
  } while (-not $ok -and (Get-Date) -lt $deadline)
  if (-not $ok) { throw "Postgres failed to start within 30s" }
}

# Create DB if missing
$exists = (& "$pgBin\psql.exe" -U postgres -h localhost -p 5433 -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='videohub_db';") -match '1'
if (-not $exists) { & "$pgBin\createdb.exe" -U postgres -h localhost -p 5433 videohub_db }
```

### STEP 4: Backend — install, build, seed, run detached

```powershell
cd "$root\backend"

# Install (skip if node_modules has the marker package)
if (-not (Test-Path "$root\backend\node_modules\@nestjs\core\package.json")) {
  & "$nodeDir\yarn.cmd" install --network-timeout 600000 *>&1 |
    Tee-Object "$root\backend-install.log" | Select-Object -Last 5
}

# Build
if (-not (Test-Path "$root\backend\dist\main.js")) {
  & "$nodeDir\yarn.cmd" build
}

# Seed (idempotent — uses TRUNCATE … CASCADE)
& "$nodeDir\yarn.cmd" seed

# Kill any orphan backend on 3000, then launch detached
$bePid = (Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue).OwningProcess
if ($bePid) { Stop-Process -Id $bePid -Force; Start-Sleep 2 }

Start-Process "$nodeDir\node.exe" -ArgumentList "dist\main.js" `
  -WorkingDirectory "$root\backend" `
  -RedirectStandardOutput "$root\backend.log" `
  -RedirectStandardError  "$root\backend.err.log" `
  -WindowStyle Hidden

# Wait for "Nest application successfully started"
$deadline = (Get-Date).AddSeconds(40)
do {
  Start-Sleep 2
  $up = (Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue) -ne $null
} while (-not $up -and (Get-Date) -lt $deadline)
if (-not $up) { throw "Backend failed to bind 3000 — see $root\backend.err.log" }
```

### STEP 5: Pre-flight UTF-8 sanity check (frontend src)

```powershell
# Detect any file Next swc would reject — must do this BEFORE starting next dev
$bad = @()
Get-ChildItem "$root\frontend\src" -Recurse -Include *.ts,*.tsx | ForEach-Object {
  $bytes = [System.IO.File]::ReadAllBytes($_.FullName)
  try {
    $null = [System.Text.UTF8Encoding]::new($false, $true).GetString($bytes)
  } catch {
    $bad += $_.FullName
  }
}
if ($bad.Count) {
  # For each bad file: re-decode from CP932, write back as UTF-8 (no BOM)
  foreach ($f in $bad) {
    $b = [System.IO.File]::ReadAllBytes($f)
    $text = [System.Text.Encoding]::GetEncoding(932).GetString($b)
    [System.IO.File]::WriteAllText($f, $text, [System.Text.UTF8Encoding]::new($false))
  }
}
```

### STEP 6: Frontend — install, run detached

```powershell
cd "$root\frontend"

if (-not (Test-Path "$root\frontend\node_modules\next\package.json")) {
  & "$nodeDir\yarn.cmd" install --network-timeout 600000 --network-concurrency 4 *>&1 |
    Tee-Object "$root\frontend-install.log" | Select-Object -Last 5
}

# Always clear .next cache to avoid casing-related layout-router invariant
Remove-Item -Recurse -Force "$root\frontend\.next" -ErrorAction SilentlyContinue

# Kill orphan on 3001
$fePid = (Get-NetTCPConnection -LocalPort 3001 -State Listen -ErrorAction SilentlyContinue).OwningProcess
if ($fePid) { Stop-Process -Id $fePid -Force; Start-Sleep 2 }

Start-Process "$nodeDir\node.exe" `
  -ArgumentList "node_modules\next\dist\bin\next","dev","-p","3001" `
  -WorkingDirectory "$root\frontend" `
  -RedirectStandardOutput "$root\frontend.log" `
  -RedirectStandardError  "$root\frontend.err.log" `
  -WindowStyle Hidden

# Wait for first request to compile
$deadline = (Get-Date).AddSeconds(60)
do {
  Start-Sleep 3
  $code = (curl.exe -s -o NUL -w "%{http_code}" --max-time 90 http://127.0.0.1:3001/)
} while ($code -ne '200' -and (Get-Date) -lt $deadline)
if ($code -ne '200') { throw "Frontend failed to serve / — see $root\frontend.err.log" }
```

### STEP 7: Final smoke test

```powershell
"=== Ports ==="
Get-NetTCPConnection -LocalPort 5433,3000,3001 -State Listen | Select LocalPort,OwningProcess

"=== Backend GET /courses ==="
curl.exe -s -o NUL -w "HTTP:%{http_code}`n" http://127.0.0.1:3000/courses

"=== Backend POST /auth/login ==="
$body = '{"email":"admin@videohub.com","password":"password123"}'
curl.exe -s -X POST -H "Content-Type: application/json" -d $body http://127.0.0.1:3000/auth/login

"=== Frontend / ==="
curl.exe -s -o NUL -w "HTTP:%{http_code}`n" http://127.0.0.1:3001/

"=== Frontend /login ==="
curl.exe -s -o NUL -w "HTTP:%{http_code}`n" http://127.0.0.1:3001/login

"=== DB row counts ==="
& "$pgBin\psql.exe" -U postgres -h localhost -p 5433 -d videohub_db `
  -c "SELECT (SELECT count(*) FROM users) AS users, (SELECT count(*) FROM courses) AS courses;"
```

All five HTTP checks must be **200** (or login → JWT) and DB must show **users=4, courses=3**.

---

## Reference: seed accounts (password = `password123`)

| Email | Role |
|---|---|
| `admin@videohub.com` | admin |
| `student1@videohub.com` | student |
| `student2@videohub.com` | student |
| `student3@videohub.com` | student |

---

## Recovery hints

| Symptom | Cause | Fix |
|---|---|---|
| `ECONNREFUSED 5433` from backend | Postgres killed by terminal cascade | Re-run STEP 3 (Start-Process detached) |
| *"invariant expected layout router to be mounted"* | Mixed-case path bundled twice | `Remove-Item -Recurse .next` + restart with uppercase `WorkingDirectory` |
| *"stream did not contain valid UTF-8"* on `.tsx` | File saved as CP932/Shift-JIS | Run STEP 5 sanity check; rewrite via `WriteAllText` + `UTF8Encoding` |
| `yarn install` ESOCKETTIMEDOUT | Slow registry | Add `--network-timeout 600000 --network-concurrency 4`; retry |
| Seed: *"relation does not exist"* | Backend never booted, `synchronize:true` didn't run | Boot backend once (STEP 4) before seeding; or run seed twice (first call creates schema via DataSource init) |
| `nvm use` says "exit status 1" | Needs Admin to write `C:\Program Files\nodejs` junction | Don't use `nvm use`; just prepend PATH in the session |

---

*End of setup-env runbook*

param(
    [Parameter(Position = 0)]
    [ValidateSet("check", "test", "run", "build", "up", "down", "logs", "smoke", "package")]
    [string]$Task = "check",
    [int]$Port = 8765,
    [switch]$ClassicBuild
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
Push-Location $RepoRoot

function Invoke-Checked {
    param([scriptblock]$Block, [string]$Label)
    Write-Host "==> $Label" -ForegroundColor Cyan
    & $Block
    if ($LASTEXITCODE -ne 0) {
        throw "$Label failed with exit code $LASTEXITCODE"
    }
}

try {
    switch ($Task) {
        "test" {
            Invoke-Checked { python -m pytest -v } "Pytest"
        }
        "check" {
            Invoke-Checked { python -m py_compile server.py } "Python syntax check"
            if (Get-Command node -ErrorAction SilentlyContinue) {
                Invoke-Checked { node --check web/app.js } "Frontend JS syntax check"
            }
            if (Get-Command ruff -ErrorAction SilentlyContinue) {
                Invoke-Checked { ruff check server.py tests } "Ruff lint"
            }
            Invoke-Checked { python -m pytest -v } "Pytest"
        }
        "run" {
            Write-Host "==> Starting local dev server on http://127.0.0.1:$Port" -ForegroundColor Cyan
            python server.py --host 127.0.0.1 --port $Port
        }
        "build" {
            if ($ClassicBuild) { $env:DOCKER_BUILDKIT = "0" }
            Invoke-Checked { docker compose build } "Docker compose build"
        }
        "up" {
            if ($ClassicBuild) { $env:DOCKER_BUILDKIT = "0" }
            Invoke-Checked { docker compose up -d --build } "Docker compose up"
        }
        "down" {
            Invoke-Checked { docker compose down } "Docker compose down"
        }
        "logs" {
            docker compose logs -f refresh-accesstoken
        }
        "smoke" {
            $healthPort = if ($env:SERVER_PORT) { $env:SERVER_PORT } else { "8766" }
            Invoke-Checked {
                python -c "import json, urllib.request; d = json.loads(urllib.request.urlopen('http://127.0.0.1:$healthPort/api/health', timeout=5).read().decode()); assert d['ok']; print('HEALTH OK:', d)"
            } "Live health smoke check (port $healthPort)"
        }
        "package" {
            $ver = python -c "import tomllib; print(tomllib.load(open('pyproject.toml','rb'))['project']['version'])"
            $outDir = Join-Path $RepoRoot "dist"
            $stageDir = Join-Path $outDir "refresh_accesstoken-v$ver"
            $zipPath = Join-Path $outDir "refresh_accesstoken-v$ver.zip"
            if (Test-Path $stageDir) { Remove-Item -Recurse -Force $stageDir }
            if (Test-Path $zipPath) { Remove-Item -Force $zipPath }
            New-Item -ItemType Directory -Force -Path (Join-Path $stageDir "data") | Out-Null
            foreach ($item in @("server.py", "web", "Dockerfile", "docker-compose.yml", ".env.example", "pyproject.toml", "README.md", "STARTUP.md", "CHANGELOG.md")) {
                Copy-Item -Recurse -Force $item $stageDir
            }
            New-Item -ItemType File -Force -Path (Join-Path $stageDir "data\.gitkeep") | Out-Null
            Compress-Archive -Path $stageDir -DestinationPath $zipPath
            Write-Host "==> Packaged $zipPath" -ForegroundColor Green
        }
    }
}
finally {
    Pop-Location
}

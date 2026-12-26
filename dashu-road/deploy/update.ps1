# 大数之路 —— 更新已部署的服务器（从 GitHub 拉最新 → 覆盖 C:\dashu-road → 重启计划任务）
#   powershell -NoProfile -ExecutionPolicy Bypass -File update.ps1
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$dest = 'C:\dashu-road'
$repoZip = 'https://codeload.github.com/1001tree/1001tree.github.io/zip/refs/heads/main'
$zip = Join-Path $env:TEMP 'dashu-road-repo.zip'
Invoke-WebRequest -Uri $repoZip -OutFile $zip -UseBasicParsing
$tmp = Join-Path $env:TEMP ('dashu-unzip-' + [guid]::NewGuid().ToString('N'))
Expand-Archive -Path $zip -DestinationPath $tmp -Force
$root = Get-ChildItem $tmp -Directory | Select-Object -First 1
$src = Join-Path $root.FullName 'dashu-road'
if (-not (Test-Path (Join-Path $src 'server.js'))) { throw 'zip 里找不到 dashu-road/server.js' }

Get-ChildItem $src -File | Where-Object { $_.Extension -in '.html', '.css', '.js' } | ForEach-Object {
    Copy-Item $_.FullName (Join-Path $dest $_.Name) -Force
}

# 用系统 node（PATH 里的那个），不再使用旧的 C:\node\node.exe
$nodeExe = $null
$fc = Get-Command node -ErrorAction SilentlyContinue
if ($fc) { $nodeExe = $fc.Source }
if ($nodeExe) {
    $task = Get-ScheduledTask -TaskName 'dashu-road' -ErrorAction SilentlyContinue
    if ($task) {
        $curExe = ($task.Actions | Select-Object -First 1).Execute
        if ($curExe -ne $nodeExe) {
            Write-Host ('switch scheduled task node: ' + $curExe + ' -> ' + $nodeExe)
            $newAction = New-ScheduledTaskAction -Execute $nodeExe -Argument 'server.js' -WorkingDirectory $dest
            Register-ScheduledTask -TaskName 'dashu-road' -Action $newAction -Trigger (New-ScheduledTaskTrigger -AtStartup) -User 'SYSTEM' -RunLevel Highest -Force | Out-Null
        }
    }
}
Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like '*server.js*' } | ForEach-Object {
    Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
}
Start-Sleep -Milliseconds 600
Start-ScheduledTask -TaskName 'dashu-road'
Start-Sleep -Seconds 2

try {
    $r = Invoke-WebRequest -Uri 'http://127.0.0.1/api/leaderboard' -UseBasicParsing -TimeoutSec 6
    Write-Host ('OK ' + $r.StatusCode + ' ' + $r.Content)
} catch { Write-Host ('selftest failed: ' + $_.Exception.Message) }
if (Test-Path (Join-Path $dest 'data\admin.txt')) { Write-Host ('admin password: ' + (Get-Content (Join-Path $dest 'data\admin.txt') -Raw).Trim()) }
Write-Host 'UPDATE DONE http://185.243.43.245/'

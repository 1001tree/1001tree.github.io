# 大数之路 —— Windows Server 一键部署（管理员 PowerShell 运行）
#   powershell -NoProfile -ExecutionPolicy Bypass -File bootstrap.ps1
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$dest = 'C:\dashu-road'
$repoZip = 'https://codeload.github.com/1001tree/1001tree.github.io/zip/refs/heads/main'

Write-Host '[1/5] 下载游戏文件...'
$zip = Join-Path $env:TEMP 'dashu-road-repo.zip'
Invoke-WebRequest -Uri $repoZip -OutFile $zip -UseBasicParsing
$tmp = Join-Path $env:TEMP ('dashu-unzip-' + [guid]::NewGuid().ToString('N'))
Expand-Archive -Path $zip -DestinationPath $tmp -Force
$root = Get-ChildItem $tmp -Directory | Select-Object -First 1
$src = Join-Path $root.FullName 'dashu-road'
if (-not (Test-Path (Join-Path $src 'server.js'))) { throw 'zip 里找不到 dashu-road/server.js' }
New-Item -ItemType Directory -Force -Path $dest | Out-Null
Copy-Item -Path (Join-Path $src '*') -Destination $dest -Recurse -Force
New-Item -ItemType Directory -Force -Path (Join-Path $dest 'data') | Out-Null

Write-Host '[2/5] 检查 Node.js...'
$nodeExe = $null
$fc = Get-Command node -ErrorAction SilentlyContinue
if ($fc) { $nodeExe = $fc.Source }
if (-not $nodeExe) { throw '找不到 node（请先安装 Node.js 并把 node 加入 PATH）' }
& $nodeExe --version

Write-Host '[3/5] 防火墙放行 TCP 80...'
if (-not (Get-NetFirewallRule -DisplayName 'dashu-road-80' -ErrorAction SilentlyContinue)) {
    New-NetFirewallRule -DisplayName 'dashu-road-80' -Direction Inbound -Protocol TCP -LocalPort 80 -Action Allow | Out-Null
}

Write-Host '[4/5] 注册开机计划任务 dashu-road...'
$taskName = 'dashu-road'
$action = New-ScheduledTaskAction -Execute $nodeExe -Argument 'server.js' -WorkingDirectory $dest
$trigger = New-ScheduledTaskTrigger -AtStartup
Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -User 'SYSTEM' -RunLevel Highest -Force | Out-Null
Start-ScheduledTask -TaskName $taskName
Start-Sleep -Seconds 2

Write-Host '[5/5] 自检 http://127.0.0.1/api/leaderboard ...'
try {
    $r = Invoke-WebRequest -Uri 'http://127.0.0.1/api/leaderboard' -UseBasicParsing -TimeoutSec 6
    Write-Host ('OK ' + $r.StatusCode + ' ' + $r.Content)
} catch { Write-Host ('自检失败: ' + $_.Exception.Message) }

Write-Host ''
Write-Host '完成。浏览器打开: http://185.243.43.245/'

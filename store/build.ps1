param(
 [Parameter(Mandatory)][string]$IdentityName,
 [Parameter(Mandatory)][string]$Publisher,
 [Parameter(Mandatory)][string]$PublisherDisplayName,
 [string]$Version = '1.0.0.0'
)
$ErrorActionPreference = 'Stop'
$tool = Get-ChildItem "${env:ProgramFiles(x86)}\Windows Kits\10\bin\10.*\x64\makeappx.exe" | Sort-Object { [version]$_.Directory.Parent.Name } -Descending | Select-Object -First 1
if (!$tool) {throw 'Install the Windows SDK with MakeAppx.'}
$work = New-Item -ItemType Directory -Path (Join-Path ([IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString()))
try {
 $base = 'https://github.com/electron/electron/releases/download/v45.8.0'
 $file = 'electron-v45.8.0-win32-x64.zip'
 $zip = Join-Path $work.FullName $file
 $checks = Join-Path $work.FullName 'SHASUMS256.txt'
 Invoke-WebRequest "$base/SHASUMS256.txt" -OutFile $checks -UseBasicParsing
 $expected = (Select-String -Path $checks -Pattern ('^([0-9a-f]{64})\s+\*?' + [regex]::Escape($file) + '$')).Matches.Groups[1].Value
 if (!$expected) { throw 'Missing official Electron checksum' }
 Invoke-WebRequest "$base/$file" -OutFile $zip -UseBasicParsing
 if ((Get-FileHash $zip -Algorithm SHA256).Hash -ne $expected) { throw 'Electron checksum mismatch' }
 $runtime = Join-Path $work.FullName 'runtime'
 Expand-Archive -LiteralPath $zip -DestinationPath $runtime
 node "$PSScriptRoot\build.cjs" $tool.FullName $runtime $IdentityName $Publisher $PublisherDisplayName $Version
 if ($LASTEXITCODE -ne 0) {throw 'MSIX packaging failed'}
} finally { Remove-Item -LiteralPath $work.FullName -Force -Recurse }

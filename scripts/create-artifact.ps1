Add-Type -AssemblyName System.IO.Compression.FileSystem

$baseDir = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$artifactZip = Join-Path $baseDir 'NyaayOS-Platform-Source.zip'
if (Test-Path -LiteralPath $artifactZip) { Remove-Item -LiteralPath $artifactZip -Force }

$tempDir = Join-Path ([System.IO.Path]::GetTempPath()) ('nyaayos_export_' + [System.Guid]::NewGuid().ToString())
New-Item -ItemType Directory -Path $tempDir | Out-Null

$excludedDirectories = @('.git', 'node_modules', 'dist', '.vite', '.secrets', 'server/data', 'server/storage')
$excludedFiles = @('oracle_key.pem', 'deploy-payload.zip', 'NyaayOS-Platform-Source.zip')
Get-ChildItem -LiteralPath $baseDir -Force -Recurse | ForEach-Object {
    $relative = [System.IO.Path]::GetRelativePath($baseDir, $_.FullName)
    $parts = $relative -split '[\\/]'
    $isEnvFile = $parts[-1] -like '.env*'
    $isSecretFile = $parts[-1] -like '*.pem' -or $parts[-1] -like '*.key'
    $normalizedRelative = $relative.Replace('\', '/')
    $isExcludedDirectory = @($parts | Where-Object { $_ -in @('.git', 'node_modules', 'dist', '.vite', '.secrets') }).Count -gt 0 -or
        @($excludedDirectories | Where-Object { $normalizedRelative -eq $_ -or $normalizedRelative.StartsWith($_ + '/') }).Count -gt 0
    if ($isExcludedDirectory -or $isEnvFile -or $isSecretFile -or $excludedFiles -contains $parts[-1]) { return }
    if ($_.PSIsContainer) { return }

    $destination = Join-Path $tempDir $relative
    New-Item -ItemType Directory -Path (Split-Path -Parent $destination) -Force | Out-Null
    Copy-Item -LiteralPath $_.FullName -Destination $destination -Force
}

[System.IO.Compression.ZipFile]::CreateFromDirectory($tempDir, $artifactZip, [System.IO.Compression.CompressionLevel]::Optimal, $false)
Remove-Item -LiteralPath $tempDir -Recurse -Force

Write-Host 'Updated source artifact successfully.'
Get-Item -LiteralPath $artifactZip | Select-Object Name, Length, LastWriteTime

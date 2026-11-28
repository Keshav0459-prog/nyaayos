Add-Type -AssemblyName System.IO.Compression.FileSystem
$artifactZip = 'C:\Users\kk861\.gemini\antigravity\brain\453ea508-42f1-44b4-adcb-9074cfcb3b48\NyaayOS-Platform-Source.zip'
if (Test-Path $artifactZip) { Remove-Item $artifactZip -Force }

$tempDir = [System.IO.Path]::Combine([System.IO.Path]::GetTempPath(), 'nyaayos_export_' + [System.Guid]::NewGuid().ToString())
New-Item -ItemType Directory -Path $tempDir | Out-Null

$exclude = @('.git', 'node_modules', 'dist', '.vite', 'deploy-payload.zip')
Get-ChildItem -Path 'c:\nyaayos' | Where-Object { $exclude -notcontains $_.Name } | ForEach-Object {
    Copy-Item -Path $_.FullName -Destination $tempDir -Recurse -Force
}

[System.IO.Compression.ZipFile]::CreateFromDirectory($tempDir, $artifactZip, [System.IO.Compression.CompressionLevel]::Optimal, $false)
Remove-Item -Path $tempDir -Recurse -Force

Write-Host "Updated source artifact successfully."
Get-Item $artifactZip | Select-Object Name, Length, LastWriteTime

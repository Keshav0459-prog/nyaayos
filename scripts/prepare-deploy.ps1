Add-Type -AssemblyName System.IO.Compression.FileSystem
Add-Type -AssemblyName System.IO.Compression
$zipPath = 'c:\nyaayos\deploy-payload.zip'
if (Test-Path $zipPath) { Remove-Item $zipPath -Force }

$archive = [System.IO.Compression.ZipFile]::Open($zipPath, [System.IO.Compression.ZipArchiveMode]::Create)

# 1. Add dist as html/
$distBase = 'c:\nyaayos\dist'
Get-ChildItem -Path $distBase -Recurse | Where-Object { -not $_.PSIsContainer } | ForEach-Object {
    $relative = $_.FullName.Substring($distBase.Length + 1).Replace('\', '/')
    $entryName = "html/$relative"
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $_.FullName, $entryName) | Out-Null
}

# 2. Add only API source/config files. Never ship local env, database, or uploaded storage.
$serverBase = 'c:\nyaayos\server'
$serverFiles = @('server.js', 'db.js', 'auth.js', 'pdfGenerator.js', 'package.json')
foreach ($name in $serverFiles) {
    $source = Join-Path $serverBase $name
    if (-not (Test-Path -LiteralPath $source -PathType Leaf)) { throw "Missing deployment source file: $name" }
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $source, "server/$name") | Out-Null
}

$archive.Dispose()
Write-Host "Created payload successfully."
Get-Item $zipPath | Select-Object Name, Length

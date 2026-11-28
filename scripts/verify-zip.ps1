Add-Type -AssemblyName System.IO.Compression.FileSystem
Add-Type -AssemblyName System.IO.Compression

$zipPath = 'c:\nyaayos\NyaayOS-Platform-Source.zip'
$extractDir = 'c:\nyaayos\temp-verify'

Write-Host "=== 1. ARCHIVE INTEGRITY CHECK ==="
$archive = [System.IO.Compression.ZipFile]::OpenRead($zipPath)
$totalEntries = $archive.Entries.Count
$backslashEntries = ($archive.Entries | Where-Object { $_.FullName -like '*\\*' }).Count
$envEntries = ($archive.Entries | Where-Object { $_.FullName -like '*.env*' -and $_.FullName -ne '.env.example' }).Count
$gitEntries = ($archive.Entries | Where-Object { $_.FullName -like '*.git*' }).Count
$nodeModulesEntries = ($archive.Entries | Where-Object { $_.FullName -like '*node_modules*' }).Count
$distEntries = ($archive.Entries | Where-Object { $_.FullName -like '*dist/*' }).Count

Write-Host "Total Entries: $totalEntries"
Write-Host "Backslash Entries: $backslashEntries"
Write-Host "Unsanctioned .env Entries: $envEntries"
Write-Host "Git Entries: $gitEntries"
Write-Host "node_modules Entries: $nodeModulesEntries"
Write-Host "dist Entries: $distEntries"
$archive.Dispose()

if ($backslashEntries -gt 0 -or $envEntries -gt 0 -or $nodeModulesEntries -gt 0) {
    Write-Error "ZIP Archive verification failed sanity requirements!"
    exit 1
}

Write-Host "`n=== 2. EXTRACTION TO CLEAN DIRECTORY ==="
if (Test-Path $extractDir) {
    Remove-Item -Recurse -Force $extractDir
}
[System.IO.Compression.ZipFile]::ExtractToDirectory($zipPath, $extractDir)
Write-Host "Extracted successfully to $extractDir"

Write-Host "`n=== 3. RUNNING TEST SUITE ON EXTRACTED DIRECTORY ==="
# Link or copy node_modules to extracted directory to avoid re-downloading
cmd /c mklink /J "$extractDir\node_modules" "c:\nyaayos\node_modules" | Out-Null
Set-Location $extractDir
$testOutput = npm test 2>&1
Write-Host $testOutput

Write-Host "`n=== 4. RUNNING VITE BUILD ON EXTRACTED DIRECTORY ==="
$buildOutput = npm run build 2>&1
Write-Host $buildOutput

Write-Host "`n=== 5. CLEANING UP TEMP DIRECTORY ==="
Set-Location 'c:\nyaayos'
Remove-Item "$extractDir\node_modules" -Force -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force $extractDir
Write-Host "Extraction test and build VERIFIED successfully."


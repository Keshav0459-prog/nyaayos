Add-Type -AssemblyName System.IO.Compression.FileSystem
Add-Type -AssemblyName System.IO.Compression

$zipPath = 'c:\nyaayos\NyaayOS-Platform-Source.zip'
if (Test-Path $zipPath) { Remove-Item $zipPath -Force }

$baseDir = 'c:\nyaayos'
$archive = [System.IO.Compression.ZipFile]::Open($zipPath, [System.IO.Compression.ZipArchiveMode]::Create)

$excludePrefixes = @('node_modules', 'dist', '.git', 'temp-verify', 'extract-test')
$excludeExact = @('NyaayOS-Platform-Source.zip', '.env', 'oracle_key.pem')

Get-ChildItem -Path $baseDir -Recurse | ForEach-Object {
    $item = $_
    if (-not $item.PSIsContainer) {
        $relativePath = $item.FullName.Substring($baseDir.Length + 1)
        
        $skip = $false
        foreach ($prefix in $excludePrefixes) {
            if ($relativePath -eq $prefix -or $relativePath.StartsWith($prefix + '\') -or $relativePath.StartsWith($prefix + '/')) {
                $skip = $true
                break
            }
        }
        foreach ($exact in $excludeExact) {
            if ($relativePath -eq $exact) {
                $skip = $true
                break
            }
        }

        if (-not $skip) {
            $entryName = $relativePath.Replace('\', '/')
            [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $item.FullName, $entryName, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
        }
    }
}

$archive.Dispose()
Write-Host "ZIP created successfully at $zipPath"
Get-Item $zipPath | Select-Object Name, Length, LastWriteTime


param(
    [string]$RootDir = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path,
    [string]$OutputZip = (Join-Path $env:TEMP ("nyaayos-payload-$([guid]::NewGuid().ToString('N')).zip"))
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$bundleDir = Join-Path $env:TEMP "nyaayos-deploy-bundle-$([guid]::NewGuid().ToString('N'))"
$builder = Join-Path $RootDir 'scripts/create-deploy-bundle.cjs'
$rootFullPath = [System.IO.Path]::GetFullPath($RootDir).TrimEnd([System.IO.Path]::DirectorySeparatorChar)
$outputFullPath = [System.IO.Path]::GetFullPath($OutputZip)
$rootPrefix = $rootFullPath + [System.IO.Path]::DirectorySeparatorChar
if ($outputFullPath.Equals($rootFullPath, [System.StringComparison]::OrdinalIgnoreCase) -or $outputFullPath.StartsWith($rootPrefix, [System.StringComparison]::OrdinalIgnoreCase)) {
    throw 'Output archive must be outside the source tree.'
}

if (Test-Path -LiteralPath $outputFullPath) { throw 'Output archive already exists; choose a new path.' }
& node $builder --root $RootDir --out $bundleDir
if ($LASTEXITCODE -ne 0) { throw 'Deployment bundle creation failed.' }

try {
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    [System.IO.Compression.ZipFile]::CreateFromDirectory(
        $bundleDir,
        $outputFullPath,
        [System.IO.Compression.CompressionLevel]::Optimal,
        $false
    )
} finally {
    $tempRoot = [System.IO.Path]::GetFullPath($env:TEMP).TrimEnd([System.IO.Path]::DirectorySeparatorChar) + [System.IO.Path]::DirectorySeparatorChar
    $resolvedBundle = [System.IO.Path]::GetFullPath($bundleDir)
    if ($resolvedBundle.StartsWith($tempRoot, [System.StringComparison]::OrdinalIgnoreCase) -and (Split-Path -Leaf $resolvedBundle).StartsWith('nyaayos-deploy-bundle-', [System.StringComparison]::Ordinal)) {
        Remove-Item -LiteralPath $resolvedBundle -Recurse -Force
    }
}

Write-Host "Created allowlisted deployment archive."
Get-Item -LiteralPath $outputFullPath | Select-Object Name, Length

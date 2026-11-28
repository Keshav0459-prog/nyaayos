# Script to securely protect and hide SSH Private Key on Windows NTFS

$keyPath = "c:\nyaayos\oracle_key.pem"
if (Test-Path $keyPath) {
    # 1. Take ownership and grant full control to current user
    takeown /f $keyPath | Out-Null
    icacls $keyPath /grant "$($env:USERNAME):(F)" | Out-Null

    # 2. Set Hidden attribute
    Set-ItemProperty -Path $keyPath -Name Attributes -Value ([System.IO.FileAttributes]::Hidden)

    # 3. Lock down permissions strictly to Read-only for current user
    $acl = Get-Acl $keyPath
    $acl.SetAccessRuleProtection($true, $false)
    $acl.Access | ForEach-Object { $acl.RemoveAccessRule($_) } | Out-Null

    $currentAccount = [System.Security.Principal.NTAccount]$env:USERNAME
    $accessRule = New-Object System.Security.AccessControl.FileSystemAccessRule($currentAccount, "Read", "Allow")
    $acl.SetAccessRule($accessRule)
    Set-Acl $keyPath $acl

    Write-Host "oracle_key.pem is now hidden and permission-locked."
}

# Also ensure .secrets directory is hidden
$secretsDir = "c:\nyaayos\.secrets"
if (Test-Path $secretsDir) {
    Set-ItemProperty -Path $secretsDir -Name Attributes -Value ([System.IO.FileAttributes]::Hidden)
    Write-Host ".secrets directory is hidden."
}

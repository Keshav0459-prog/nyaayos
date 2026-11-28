$keyPath = "c:\nyaayos\oracle_key.pem"
$acl = Get-Acl $keyPath
$acl.SetAccessRuleProtection($true, $false)
$acl.Access | ForEach-Object { $acl.RemoveAccessRule($_) } | Out-Null

$currentAccount = [System.Security.Principal.NTAccount]$env:USERNAME
$accessRule = New-Object System.Security.AccessControl.FileSystemAccessRule($currentAccount, "FullControl", "Allow")
$acl.SetAccessRule($accessRule)
Set-Acl $keyPath $acl

Write-Host "Updated ACL successfully."
icacls $keyPath

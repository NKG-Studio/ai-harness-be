$ErrorActionPreference='Stop'
if(Test-Path work1){throw '请在无 work1 的干净评审目录复现'}
New-Item -ItemType Directory work1 | Out-Null
Copy-Item public work1/public -Recurse
foreach($k in 'OMP','Codex'){
 Copy-Item "$k/r01" "work1/$k" -Recurse
 Get-ChildItem "work1/$k/*.mjs" | ForEach-Object {
  $s=Get-Content $_.FullName -Raw -Encoding utf8
  if($s.Contains('./runtime/')){[IO.File]::WriteAllText($_.FullName,$s.Replace('./runtime/','../../runtime/'))}
 }
}
$ErrorActionPreference='Stop'
foreach($id in 'OMP','Codex'){
  $dir="review1/$id"
  if(!(Test-Path $dir)){ Copy-Item "$id/r01" $dir -Recurse }
  $files=foreach($f in Get-ChildItem "$id/r01" -File){
    $sum=(Get-FileHash $f.FullName).Hash
    if($sum -ne (Get-FileHash "$dir/$($f.Name)").Hash){throw "copy mismatch"}
    "$sum  $id/r01/$($f.Name)"
  }
  $files | Set-Content "proof1/$id-files.txt" -Encoding utf8
  Push-Location $dir
  try {
    $log= & ../../runtime/node.exe --test battle.test.mjs 2>&1
    $code=$LASTEXITCODE
    $log+"exit=$code" | Set-Content "../../proof1/$id-tests.txt" -Encoding utf8
    if($code){throw "test failed"}
    if($id -eq 'Codex'){
      $example=((Get-Content README.md -Raw -Encoding utf8) -split "@'\r?\n" -split "\r?\n'@")[1]
      $example | ../../runtime/node.exe --input-type=module | Set-Content "../../proof1/$id-example.json" -Encoding utf8
      $res=Get-Content "../../proof1/$id-example.json" -Raw -Encoding utf8 | ConvertFrom-Json
      if($res.attacker.hp -ne 10 -or $res.defender.hp -ne 10){throw "example mismatch"}
    }
  } finally {Pop-Location}
  ./runtime/node.exe proof1/check.mjs $id
  if($LASTEXITCODE){throw "check failed"}
}

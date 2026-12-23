$ErrorActionPreference='Stop'
# Run from review root. Arithmetic on stated rules, not gameplay measurements.
foreach($id in 'OMP','Codex'){
  $file="$id/r01/answer.md"
  "$file SHA256 $((Get-FileHash -Algorithm SHA256 -LiteralPath $file).Hash)"
  $rows=Get-Content -Encoding UTF8 -LiteralPath $file
  $items=@($rows | ForEach-Object { if($_ -match '^\| (\d\d) \|'){[int]$Matches[1]} })
  if(($items -join ',') -ne (1..24 -join ',')){throw 'Growth index mismatch'}
  $t=0
  $n=0
  foreach($line in $rows){
    if($line -match '^\| (\d\d)～(\d\d) 秒 \|'){
      if($n -eq 0 -and $Matches[1] -ne "00"){continue}
      if([int]$Matches[1] -ne $t){throw 'Timeline gap'}
      $t=[int]$Matches[2]
      $n++
    }
  }
  if($t -ne 60){throw 'Missing end'}
  "growth rows=$($items.Count) time segments=$n end=$t"
}
'OMP L16-18,60-61,117,396,412-424'
"nine boards min before last wave plus boss and transitions (min)=$(9*104/60+3+2) upper budget (min)=$(9*130/60+5+3)"
"boss nominal seconds=$(12*14+12)"
"first walk seconds=$(4/4); upper y at x=7 is $(6+4*(7-4)/5); guard y=7"
"latest expiry for dash started by t=26 is $(26+0.18+3.2); gap to t=31 is $(31-(26+0.18+3.2))"
"if warning at 52, expiry=$(52+0.5+0.18+3.2)"
'Codex L149-177,536-599,621-642'
"nominal minutes=$(9*120/60+3+1) to $(9*120/60+5+4); extra at most $(9*20/60) min from tides"
"nominal full boss cycles plus final window seconds=$(4*12+3*15+3*14+6)"
$quota=21
foreach($gain in 5,4,4,5,3,7){$quota+=$gain; "quota $quota/48"}
"durability $(3-1)/4"
"first three core slots + one auxiliary at start of tide 5: $(5-1)"



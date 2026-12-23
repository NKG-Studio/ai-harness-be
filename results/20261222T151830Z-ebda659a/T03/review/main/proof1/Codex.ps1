$ErrorActionPreference='Stop'
$entity=8+4+2+2+2+1+1+4+2+2+4
$bullet=8+8+2+2+2+1+1
$globalBytes=8+16+64+128+32+8
$step=1000*$entity+128*$bullet+$globalBytes
$history=$step*1801
$aux=(256+256+1024+512+1024)*1KB
$total=$history+$aux
"strides=$entity,$bullet,$globalBytes step=$step history=$history aux=$aux peak=$total available=$(64MB-$total) expansion=$(4*1000*1801)"
if($total -ne 66771456 -or $total -gt 64MB){throw 'budget'}
$ring=@{}
$oldest=0
foreach($t in 0..2400){
 $ring[($t%1801)]="old$t"
 $oldest=[Math]::Max($oldest,($t-1800))
 if($t -in 1799,1800,1801,1802,2400){"head=$t oldest=$oldest states=$($ring.Count)"}
}
# Old future award at 1500 is already permanent. Replace the event on the new branch.
$paid=1
$claimed=$true
$cut=1380
$ring[($cut%1801)]="cut$cut"
foreach($t in 1381..1560){
 $ring[($t%1801)]="new$t"
 if($t -eq 1500 -and !$claimed){$paid++}
}
foreach($t in 1560..600){
 $label=$ring[($t%1801)]
 $expected=if($t -gt $cut){"new$t"}elseif($t -eq $cut){"cut$t"}else{"old$t"}
 if($label -ne $expected){throw 'stale'}
 if($t -in 1560,1500,1380,1379,600){"second rewind $label"}
}
if($paid -ne 1 -or $oldest -ne 600){throw 'invalid'}
"paid=$paid oldest=$oldest PASS"
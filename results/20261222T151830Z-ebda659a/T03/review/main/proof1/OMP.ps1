$ErrorActionPreference='Stop'
$payload=8+4+2+2+2+2+2+2
$entity=8+2+2+12+6+2+$payload
$bullet=8+8+12+6+2+2+2+12+2+2
$step=1000*$entity+256*$bullet+64
$history=$step*901
$aux=32768+229376+524288+1048576+1310720
$total=$history+$aux
"payload=$payload strides=$entity,$bullet step=$step history=$history aux=$aux peak=$total available=$(64MB-$total)"
"hitBitsBytes=$(901*256/8) ledgerBytes=$(3*65536/8) staging=$(2*$step)"
if($total -ne 66576128 -or $total -gt 64MB){throw 'budget'}
foreach($i in 0,899,900,901,1800){"head=$i oldest=$([Math]::Max(0,($i-900)))"}
$ring=@{}
$hit=@{}
$oldest=0
foreach($t in 0..1200){
 $ring[($t%901)]="old$t"
 $oldest=[Math]::Max($oldest,($t-900))
}
# Bullet born tick 600, hits tick 630. Backfill only the continuous life in one slot.
foreach($t in 630..600){$hit[($t%901)]=$true}
$hp=60
$paid=1
$claimed=$true
$cut=615
$ring[($cut%901)]="cut$cut"
foreach($t in 616..705){
 $ring[($t%901)]="new$t"
 $hit[($t%901)]=if($t -lt 660){$hit[(($t-1)%901)]}else{$false}
 if($t -eq 630 -and !$hit[($t%901)]){$hp-=20}
 if($t -eq 640 -and !$claimed){$paid++}
}
foreach($t in 705..300){
 $label=$ring[($t%901)]
 $expected=if($t -gt $cut){"new$t"}elseif($t -eq $cut){"cut$t"}else{"old$t"}
 if($label -ne $expected){throw 'stale'}
 if($t -in 705,660,630,615,614,600,300){"second rewind $label hit=$($hit[($t%901)])"}
}
if($paid -ne 1 -or $oldest -ne 300 -or $hp -ne 60 -or $hit[660]){throw 'invalid'}
"paid=$paid oldest=$oldest hp=$hp PASS"
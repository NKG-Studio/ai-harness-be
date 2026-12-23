$ErrorActionPreference='Stop'
"baseline success thresholds: $(120/150), $(120/220); half-price death thresholds: $(1-60/150), $(1-60/220)"
$margin=1.96*[math]::Sqrt((.68*.32+.41*.59)/100)
"bored share: $(.72*.65); observed gap $(.68-.41); CI $((.27-$margin)), $((.27+$margin))"
"per group n: $(2*[math]::Pow(1.96+.84,2)*.25/.0004)"
"death / safe / explore / combat"
foreach($i in 0..5){$p=$i/10; "$p 120 $(150*(1-$p)) $(220*(1-$p))"}
"10min safe $(120*10); combat win $(220*10), loss 0, expected at 50% $(220*10*.5)"
"front survival / rear conditional survival / front loot / rear loot / original reward / original minutes / original rate / bank reward / bank minutes / bank rate / suicide rate"
function Measure-Trip($a,$b,$x,$y){
 $first=1-$a
 $second=$a*(1-$b)
 $win=$a*$b
 $time=$first*5+($second+$win)*10
 $reward=$win*($x+$y)
 $bank=$reward+$second*$x
 $duration=$time+($second+$win)*.5
 "$a $b $x $y $reward $time $($reward/$time) $bank $duration $($bank/$duration) $($a*$x/(5+$a*.5))"
}
Measure-Trip .85 .85 750 750
Measure-Trip 1 1 750 750
Measure-Trip .85 .85 800 700
Measure-Trip 1 .85 750 750
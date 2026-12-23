$ErrorActionPreference='Stop'
"baseline success thresholds: $(120/150), $(120/220); half-price death thresholds: $(1-60/150), $(1-60/220)"
$margin=1.96*[math]::Sqrt((.68*.32+.41*.59)/100)
"bored share if representative: $(.72*.65); observed gap $(.68-.41); CI $((.27-$margin)), $((.27+$margin))"
"per group n: $(2*[math]::Pow(1.96+.84,2)*.25/.0009)"
"death / safe / explore / combat / insured"
foreach($i in 0..6){$p=$i/10; "$p 120 $(150*(1-$p)) $(220*(1-$p)) $(150*(.95*(1-$p)+.60*$p))"}
"insured beats ordinary above $(.05/.65); beats safe below $((.95-.8)/.35)"
"10min safe $(120*10); combat win $(220*10), loss 0, expected at 50% $(220*10*.5); insured at 30% $(1500*(.95*.7+.6*.3))"
"answer example: insured return $(750*.95/9), death $(750*.6/5.5), ordinary return $(750/9)"
"stress hypothesis: 1200 in 5 min, 6 min return, 0.5 min respawn; insured return $(1200*.95/11), ordinary $(1200/11), death $(1200*.6/5.5), break-even payout vs ordinary $(5.5/11)"
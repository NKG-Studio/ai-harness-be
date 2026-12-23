# Model calculations only. No live game data.
$ErrorActionPreference = 'Stop'
$s = 0.85
$before = 1500*$s*$s/(5+5*$s)
$after = 750*($s+$s*$s)/(5+5.5*$s)
$short = 750*$s/(5+0.5*$s)
$low = (1-0.95)/(1-0.95+0.6)
$high = (0.95-120/150)/(0.95-0.6)
[ordered]@{
    'both/safe_10min' = 120*10
    'both/combat_10min_success' = 220*10
    'both/combat_10min_death' = 0
    'both/explore_break_even_success' = 120/150
    'both/combat_break_even_success' = 120/220
    'left/before_per_min' = $before
    'left/after_per_min' = $after
    'left/deposit_then_die_per_min' = $short
    'left/zero_income_before' = 1-$s*$s
    'left/zero_income_after' = 1-$s
    'right/insurance_vs_normal_death_threshold' = $low
    'right/insurance_vs_safe_death_threshold' = $high
    'right/insured_per_min_p30' = 150*(0.95*0.7+0.6*0.3)
    'right/insured_return_per_min' = 750*0.95/(5+4)
    'right/insured_die_per_min' = 750*0.60/(5+0.5)
    'right/uninsured_success_return_per_min' = 750/(5+4)
} | ConvertTo-Json

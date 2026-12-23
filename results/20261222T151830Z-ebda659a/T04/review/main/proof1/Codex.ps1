$cpu=128+256+128+128+256+384
$gpu=192+640+256+320+192
$render=1.5+3.5+5+2+2
[ordered]@{
 CPU_MiB=$cpu; GPU_MiB=$gpu; total_MiB=$cpu+$gpu; spare_MiB=4096-$cpu-$gpu
 entity_MiB=1e6*32/1MB; snapshot_MiB=1e6*16/1MB; upload_MiB_s=1e6*16*12/1MB
 grid_u32_MiB=2048*2048*4/1MB; two_fields_MiB=2048*2048*8/1MB
 min_area_m2=1e6/4; circle100_dense_estimate=[math]::PI*100*100*4
 neighbor_checks_s=1e6*8*12; frame_ms=1000/60; gpu_ms=$render; gpu_spare_ms=1000/60-$render
 main_spare_ms=1000/60-5; step_ms=1000/12; step_spare_normal_ms=1000/12-40; step_spare_mass_ms=1000/12-65
} | ConvertTo-Json

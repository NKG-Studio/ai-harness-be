$cpu=192+256+128+192+512+384+128
$gpu=128+384+768+256
$render=4+1.5+4+2.5+1.5
$main=2+1.5+3+2
$work=4*8*60/5
[ordered]@{
 CPU_MiB=$cpu; GPU_MiB=$gpu; total_MiB=$cpu+$gpu; spare_MiB=4096-$cpu-$gpu
 entity_min_MiB=1e6*24/1MB; entity_max_MiB=1e6*32/1MB; upload_MB_s=1e6*16*5/1e6
 grid_u32_MiB=4096*4096*4/1MB; two_grids_MiB=4096*4096*8/1MB
 min_area_m2=1e6/4; circle10_dense_estimate=[math]::PI*10*10*4; overview_width_px=1080*0.5/2048
 frame_ms=1000/60; gpu_ms=$render; gpu_spare_ms=1000/60-$render
 main_ms=$main; main_spare_ms=1000/60-$main; step_ms=1000/5; worker_core_ms=$work; spare_core_ms=$work-200-60-60
} | ConvertTo-Json

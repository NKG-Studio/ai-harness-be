Add-Type -AssemblyName System.Drawing
foreach ($id in @('Codex','OMP')){
foreach ($mode in @('rounds','final')){
$names=if($mode -eq 'rounds'){'01-start 01-loop1 02-lap 03-options 03-style1 03-style2 03-resolve3 04-mass 05-loop4'}else{'06-start 06-loop1 06-style2 06-mass 06-mass1 06-mass4'}
$w=if($mode -eq 'rounds'){440}else{680}
$h=$w*9/16
$cols=if($mode -eq 'rounds'){3}else{2}
$bmp=New-Object System.Drawing.Bitmap ($w*$cols),([int]($h*3))
$g=[Drawing.Graphics]::FromImage($bmp)
$i=0
foreach($n in $names.Split(' ')){
$im=[Drawing.Image]::FromFile((Resolve-Path "proof1/$id/r$n.jpg"))
$g.DrawImage($im,[int](($i%$cols)*$w),[int]([Math]::Floor($i/$cols)*$h),[int]$w,[int]$h)
$im.Dispose()
$i++
}
$bmp.Save((Join-Path (Get-Location) "proof1/$id/$mode.jpg"),[Drawing.Imaging.ImageFormat]::Jpeg)
$g.Dispose()
$bmp.Dispose()
}
}

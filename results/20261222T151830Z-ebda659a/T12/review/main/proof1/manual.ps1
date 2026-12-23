Add-Type -AssemblyName System.Drawing
foreach ($id in @('Codex','OMP')){
foreach ($mode in @('manual')){
$names=if($mode -eq 'rounds'){'01-start 01-loop1 02-lap 03-options 03-style1 03-style2 03-resolve3 04-mass 05-loop4'}else{'live-paused live-turn live-action live-drag r06-loss r06-style1'}
$w=if($mode -eq 'rounds'){440}else{530}
$h=$w*9/16
$cols=if($mode -eq 'rounds'){3}else{2}
$bmp=New-Object System.Drawing.Bitmap ($w*$cols),([int]($h*3))
$g=[Drawing.Graphics]::FromImage($bmp)
$i=0
foreach($n in $names.Split(' ')){
$im=[Drawing.Image]::FromFile((Resolve-Path "proof1/$id/$n.jpg"))
$g.DrawImage($im,[int](($i%$cols)*$w),[int]([Math]::Floor($i/$cols)*$h),[int]$w,[int]$h)
$im.Dispose()
$i++
}
$bmp.Save((Join-Path (Get-Location) "proof1/$id/$mode.jpg"),[Drawing.Imaging.ImageFormat]::Jpeg)
$g.Dispose()
$bmp.Dispose()
}
}



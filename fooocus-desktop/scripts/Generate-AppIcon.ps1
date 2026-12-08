# Creates one branded PNG plus a multi-resolution Windows ICO. Uses Windows GDI+ only.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$assetDir = Join-Path $PSScriptRoot '..\assets'
New-Item -ItemType Directory -Force -Path $assetDir | Out-Null

function New-FooocusBitmap([int]$Size) {
  $bmp = New-Object System.Drawing.Bitmap($Size, $Size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.Clear([System.Drawing.Color]::FromArgb(255, 7, 10, 31))

  $rect = New-Object System.Drawing.RectangleF(0, 0, $Size, $Size)
  $bg = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    $rect,
    [System.Drawing.Color]::FromArgb(255, 7, 15, 46),
    [System.Drawing.Color]::FromArgb(255, 20, 5, 48),
    45
  )
  $g.FillRectangle($bg, $rect)
  $bg.Dispose()

  # Soft blue/violet glow behind the symbol.
  $glowRect = New-Object System.Drawing.RectangleF(($Size * .19), ($Size * .19), ($Size * .62), ($Size * .62))
  $glow = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(36, 32, 112, 255))
  $g.FillEllipse($glow, $glowRect)
  $glow.Dispose()

  $w = [single]($Size * .092)
  $round = [System.Drawing.Drawing2D.LineCap]::Round
  $join = [System.Drawing.Drawing2D.LineJoin]::Round

  $corners = @(
    @{ Points = @(
      (New-Object System.Drawing.PointF(($Size*.40),($Size*.22))),
      (New-Object System.Drawing.PointF(($Size*.27),($Size*.22))),
      (New-Object System.Drawing.PointF(($Size*.21),($Size*.28))),
      (New-Object System.Drawing.PointF(($Size*.21),($Size*.40)))
    ); C1 = [System.Drawing.Color]::FromArgb(255, 58, 248, 255); C2 = [System.Drawing.Color]::FromArgb(255, 0, 83, 255); Angle = 45 },
    @{ Points = @(
      (New-Object System.Drawing.PointF(($Size*.60),($Size*.22))),
      (New-Object System.Drawing.PointF(($Size*.73),($Size*.22))),
      (New-Object System.Drawing.PointF(($Size*.79),($Size*.28))),
      (New-Object System.Drawing.PointF(($Size*.79),($Size*.40)))
    ); C1 = [System.Drawing.Color]::FromArgb(255, 255, 159, 255); C2 = [System.Drawing.Color]::FromArgb(255, 131, 20, 255); Angle = 135 },
    @{ Points = @(
      (New-Object System.Drawing.PointF(($Size*.21),($Size*.60))),
      (New-Object System.Drawing.PointF(($Size*.21),($Size*.72))),
      (New-Object System.Drawing.PointF(($Size*.28),($Size*.79))),
      (New-Object System.Drawing.PointF(($Size*.40),($Size*.79)))
    ); C1 = [System.Drawing.Color]::FromArgb(255, 179, 89, 255); C2 = [System.Drawing.Color]::FromArgb(255, 86, 0, 255); Angle = 45 },
    @{ Points = @(
      (New-Object System.Drawing.PointF(($Size*.79),($Size*.60))),
      (New-Object System.Drawing.PointF(($Size*.79),($Size*.72))),
      (New-Object System.Drawing.PointF(($Size*.72),($Size*.79))),
      (New-Object System.Drawing.PointF(($Size*.60),($Size*.79)))
    ); C1 = [System.Drawing.Color]::FromArgb(255, 64, 245, 255); C2 = [System.Drawing.Color]::FromArgb(255, 0, 85, 255); Angle = 135 }
  )

  foreach ($corner in $corners) {
    $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
      $rect, $corner.C1, $corner.C2, [single]$corner.Angle
    )
    $pen = New-Object System.Drawing.Pen($brush, $w)
    $pen.StartCap = $round
    $pen.EndCap = $round
    $pen.LineJoin = $join
    $g.DrawLines($pen, [System.Drawing.PointF[]]$corner.Points)
    $pen.Dispose()
    $brush.Dispose()
  }

  # Crisp four-point focus spark.
  $star = [System.Drawing.PointF[]]@(
    (New-Object System.Drawing.PointF(($Size*.50),($Size*.355))),
    (New-Object System.Drawing.PointF(($Size*.548),($Size*.452))),
    (New-Object System.Drawing.PointF(($Size*.645),($Size*.50))),
    (New-Object System.Drawing.PointF(($Size*.548),($Size*.548))),
    (New-Object System.Drawing.PointF(($Size*.50),($Size*.645))),
    (New-Object System.Drawing.PointF(($Size*.452),($Size*.548))),
    (New-Object System.Drawing.PointF(($Size*.355),($Size*.50))),
    (New-Object System.Drawing.PointF(($Size*.452),($Size*.452)))
  )
  $starBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 248, 255, 255))
  $g.FillPolygon($starBrush, $star)
  $starBrush.Dispose()

  $g.Dispose()
  return $bmp
}

function Convert-BitmapToPngBytes($Bitmap) {
  $ms = New-Object System.IO.MemoryStream
  $Bitmap.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
  $bytes = $ms.ToArray()
  $ms.Dispose()
  return ,$bytes
}

# Large app/favicon image.
$big = New-FooocusBitmap 512
$big.Save((Join-Path $assetDir 'fooocus-icon.png'), [System.Drawing.Imaging.ImageFormat]::Png)
$big.Dispose()

# ICO supports PNG-compressed frames on current Windows versions.
$sizes = @(16, 24, 32, 48, 64, 128, 256)
$frames = @()
foreach ($s in $sizes) {
  $image = New-FooocusBitmap $s
  $frames += ,(Convert-BitmapToPngBytes $image)
  $image.Dispose()
}

$stream = New-Object System.IO.MemoryStream
$writer = New-Object System.IO.BinaryWriter($stream)
$writer.Write([UInt16]0)
$writer.Write([UInt16]1)
$writer.Write([UInt16]$sizes.Count)

$offset = 6 + (16 * $sizes.Count)
for ($i = 0; $i -lt $sizes.Count; $i++) {
  $dimension = if ($sizes[$i] -eq 256) { [byte]0 } else { [byte]$sizes[$i] }
  $frame = [byte[]]$frames[$i]
  $writer.Write($dimension)
  $writer.Write($dimension)
  $writer.Write([byte]0)
  $writer.Write([byte]0)
  $writer.Write([UInt16]1)
  $writer.Write([UInt16]32)
  $writer.Write([UInt32]$frame.Length)
  $writer.Write([UInt32]$offset)
  $offset += $frame.Length
}
foreach ($frame in $frames) { $writer.Write([byte[]]$frame) }
$writer.Flush()
[System.IO.File]::WriteAllBytes((Join-Path $assetDir 'fooocus.ico'), $stream.ToArray())
$writer.Dispose()
$stream.Dispose()

Write-Host 'Created assets/fooocus-icon.png and assets/fooocus.ico'

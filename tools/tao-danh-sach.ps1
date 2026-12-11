# Quet thu muc truyen\ va tao file truyen\danh-sach.js cho trang web.
#   truyen\Ten truyen\Ten chuong\001.jpg  -> 1 truyen, moi thu muc con la 1 chuong
#   truyen\Ten truyen\001.jpg             -> truyen chi co 1 chuong (khi khong co thu muc con)
#   truyen\Ten truyen\cover.jpg (bia.jpg) -> anh bia (neu khong co thi lay anh dau tien)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$dir = Join-Path $root 'truyen'
$out = Join-Path $dir 'danh-sach.js'
$imgRe = '\.(jpe?g|png|webp|gif|avif|bmp)$'
$coverRe = '^(cover|bia|thumbnail|thumb|poster)\.[a-z0-9]+$'

if (-not (Test-Path -LiteralPath $dir)) { New-Item -ItemType Directory $dir | Out-Null }

# Chuoi -> chuoi JSON
function Js([string]$s) {
  $sb = New-Object System.Text.StringBuilder
  [void]$sb.Append('"')
  foreach ($ch in $s.ToCharArray()) {
    $c = [int]$ch
    if ($ch -eq '"') { [void]$sb.Append('\"') }
    elseif ($ch -eq '\') { [void]$sb.Append('\\') }
    elseif ($c -lt 32 -or $c -eq 0x2028 -or $c -eq 0x2029) { [void]$sb.Append(('\u{0:x4}' -f $c)) }
    else { [void]$sb.Append($ch) }
  }
  [void]$sb.Append('"')
  $sb.ToString()
}

function Get-Images([string]$path) {
  @(Get-ChildItem -LiteralPath $path -File |
    Where-Object { $_.Name -match $imgRe -and $_.Name -notmatch '^\.' } |
    ForEach-Object { $_.Name })
}

function To-Ms([datetime]$t) { [long]($t.ToUniversalTime() - [datetime]'1970-01-01').TotalMilliseconds }

# Tren GitHub Actions, ngay sua file la luc checkout (giong nhau het), nen lay thoi gian commit cuoi cua truyen
$useGit = [bool]$env:GITHUB_ACTIONS
function Get-GitTime([string]$path) {
  $s = git -C $root log -1 --format=%ct -- $path 2>$null
  if ($s -match '^\d+$') { [long]$s * 1000 } else { $null }
}

$comics = @()
$totalCh = 0
$totalImg = 0

foreach ($c in Get-ChildItem -LiteralPath $dir -Directory | Where-Object { $_.Name -notmatch '^\.' } | Sort-Object Name) {
  $rootImgs = Get-Images $c.FullName
  $cover = @($rootImgs | Where-Object { $_ -match $coverRe })[0]
  $rootImgs = @($rootImgs | Where-Object { $_ -notmatch $coverRe })
  $time = $c.LastWriteTime

  $chapters = @()
  foreach ($d in Get-ChildItem -LiteralPath $c.FullName -Directory -Recurse) {
    $rel = $d.FullName.Substring($c.FullName.Length + 1) -replace '\\', '/'
    if (@($rel -split '/' | Where-Object { $_ -match '^\.' }).Count) { continue }  # bo thu muc an (.claude, .git...)
    $imgs = Get-Images $d.FullName
    if (-not $imgs.Count) { continue }
    if ($d.LastWriteTime -gt $time) { $time = $d.LastWriteTime }
    $chapters += , @{ dir = $rel; images = $imgs }
  }
  if (-not $chapters.Count -and $rootImgs.Count) { $chapters += , @{ dir = ''; images = $rootImgs } }
  if (-not $chapters.Count) { Write-Host "  (bo qua '$($c.Name)': khong co anh)"; continue }

  $chJson = foreach ($ch in $chapters) {
    '    {"dir":' + (Js $ch.dir) + ',"images":[' + (($ch.images | ForEach-Object { Js $_ }) -join ',') + ']}'
    $totalImg += $ch.images.Count
  }
  $totalCh += $chapters.Count
  $coverJson = if ($cover) { Js $cover } else { 'null' }
  $ms = To-Ms $time
  if ($useGit) { $g = Get-GitTime $c.FullName; if ($g) { $ms = $g } }
  $comics += '  {"name":' + (Js $c.Name) + ',"cover":' + $coverJson + ',"time":' + $ms +
    ',"chapters":[' + "`n" + ($chJson -join ",`n") + "`n  ]}"
  Write-Host ("  - {0}: {1} chuong" -f $c.Name, $chapters.Count)
}

$text = "// File nay duoc tao tu dong boi cap-nhat-truyen.bat - dung sua tay.`n" +
  "window.DANH_SACH_TRUYEN = [`n" + ($comics -join ",`n") + "`n];`n"
[IO.File]::WriteAllText($out, $text, (New-Object System.Text.UTF8Encoding($false)))

Write-Host ''
Write-Host ("Xong: {0} truyen, {1} chuong, {2} anh -> truyen\danh-sach.js" -f $comics.Count, $totalCh, $totalImg)

# Tunika Hisob - yig'ish (Python bo'lmasa): src/ -> repo ildizidagi index.html va sw.js
# Shriftlar hozirgi index.html dan olinadi; manifest va ikonlar o'zgarmaydi.
# Ishlatish:  powershell -ExecutionPolicy Bypass -File tools\build.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$src = Join-Path $root 'src'
$utf8 = New-Object System.Text.UTF8Encoding($false)
function Read-Text($p){ [IO.File]::ReadAllText($p, $utf8) }

$files = 'core.js','ui.js','views.js','forms.js','settings.js','sync.js','boot.js'
$js = ($files | ForEach-Object { Read-Text (Join-Path $src $_) }) -join "`n"
$cfgPath = Join-Path $root 'tools\firebase-config.json'
if (Test-Path $cfgPath){
  $cfg = (Read-Text $cfgPath | ConvertFrom-Json | ConvertTo-Json -Compress)
  $js = [regex]::Replace($js, '/\*FB_CONFIG\*/.*?/\*END\*/', { param($m) '/*FB_CONFIG*/' + $cfg + '/*END*/' }, 'Singleline')
}
$old = Read-Text (Join-Path $root 'index.html')
$fonts = ([regex]::Matches($old, '@font-face\{[^}]*\}') | ForEach-Object { $_.Value }) -join "`n"
if (-not $fonts){ throw 'Shriftlar topilmadi (index.html)' }
$css = Read-Text (Join-Path $src 'styles.css')
$html = Read-Text (Join-Path $src 'index.template.html')
$html = $html.Replace('/*FONTS*/', $fonts).Replace('/*CSS*/', $css).Replace('/*JS*/', $js)
[IO.File]::WriteAllText((Join-Path $root 'index.html'), $html, $utf8)

$ver = [regex]::Match($js, "APP_VER = '([^']+)'").Groups[1].Value
$sha = [Security.Cryptography.SHA1]::Create().ComputeHash($utf8.GetBytes($html))
$ver = $ver + '-' + (($sha | ForEach-Object { $_.ToString('x2') }) -join '').Substring(0, 8)
$sw = (Read-Text (Join-Path $src 'sw.js')).Replace('__VER__', $ver)
[IO.File]::WriteAllText((Join-Path $root 'sw.js'), $sw, $utf8)
"OK $ver  $([math]::Round($html.Length / 1024)) KB"

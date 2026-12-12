param(
  [int]$Port = 8765,
  [switch]$OpenBrowser
)

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Prefix = "http://localhost:$Port/"

$MimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".mjs"  = "application/javascript; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".svg"  = "image/svg+xml"
  ".png"  = "image/png"
  ".jpg"  = "image/jpeg"
  ".jpeg" = "image/jpeg"
  ".webp" = "image/webp"
  ".wasm" = "application/wasm"
}

$Listener = New-Object System.Net.HttpListener
$Listener.Prefixes.Add($Prefix)

try {
  $Listener.Start()
} catch {
  Write-Host "Port $Port sedang dipakai. Membuka $Prefix ..." -ForegroundColor Yellow
  if ($OpenBrowser) { Start-Process $Prefix }
  exit 0
}

Write-Host "AuraFace Studio aktif di $Prefix" -ForegroundColor Green
Write-Host "Tekan Ctrl+C atau tutup jendela ini untuk menghentikan server." -ForegroundColor Gray

if ($OpenBrowser) {
  Start-Process $Prefix
}

try {
  while ($Listener.IsListening) {
    $Context = $Listener.GetContext()
    $Request = $Context.Request
    $Response = $Context.Response

    $RelPath = $Request.Url.AbsolutePath.TrimStart('/')
    if ([string]::IsNullOrWhiteSpace($RelPath)) {
      $RelPath = "index.html"
    }

    $Candidate = [System.IO.Path]::GetFullPath((Join-Path $Root $RelPath))
    $RootFull = [System.IO.Path]::GetFullPath($Root)

    if (-not $Candidate.StartsWith($RootFull, [System.StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path $Candidate -PathType Leaf)) {
      $Response.StatusCode = 404
      $NotFound = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
      $Response.OutputStream.Write($NotFound, 0, $NotFound.Length)
      $Response.Close()
      continue
    }

    $Ext = [System.IO.Path]::GetExtension($Candidate).ToLowerInvariant()
    $Response.ContentType = if ($MimeTypes.ContainsKey($Ext)) { $MimeTypes[$Ext] } else { "application/octet-stream" }
    $Response.Headers.Add("Cache-Control", "no-store")

    $Bytes = [System.IO.File]::ReadAllBytes($Candidate)
    $Response.ContentLength64 = $Bytes.Length
    $Response.OutputStream.Write($Bytes, 0, $Bytes.Length)
    $Response.Close()
  }
} finally {
  $Listener.Stop()
  $Listener.Close()
}

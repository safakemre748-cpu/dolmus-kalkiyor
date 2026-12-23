param([switch]$Check)
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$build = @('/nologo', '/platform:x64', '/optimize+', '/codepage:65001', '/win32icon:DolmusManuel.ico', '/reference:qr\lib\net40\QRCoder.dll', '/resource:qr\lib\net40\QRCoder.dll,QRCoder.dll', '/resource:QRCoder-LICENSE.txt,LICENSE-QRCoder.txt', '/resource:..\..\outputs\DolmusMobil.html,DolmusMobil.html')
if ($Check) {
    & $compiler @build /target:exe /define:VERIFY /out:VerifyMobil.exe Mobil.cs
    if ($LASTEXITCODE -ne 0) { throw "Test build failed." }
    & .\VerifyMobil.exe
    if ($LASTEXITCODE -ne 0) { throw "Local test failed." }
}
& $compiler @build /target:winexe /out:..\..\outputs\iPhone-Oyna.exe Mobil.cs
if ($LASTEXITCODE -ne 0) { throw "Build failed." }


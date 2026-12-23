param([switch]$Check)
$ErrorActionPreference='Stop'
$refs = @('/nologo','/target:winexe','/platform:x64','/optimize+','/codepage:65001','/win32icon:DolmusManuel.ico','/resource:..\..\outputs\DolmusManuel.html,DolmusManuel.html','/resource:..\webview\runtimes\win-x64\native\WebView2Loader.dll,WebView2Loader.dll')
foreach($file in @('Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.WinForms.dll')) {
  $refs+="/reference:..\webview\lib\net462\$file"
  $refs+="/resource:..\webview\lib\net462\$file,$file"
}
if ($Check) { $refs+='/define:VERIFY'; $refs+='/out:Verify.exe' }
else { $refs+='/out:..\..\outputs\DolmusManuel.exe' }
& 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe' @refs Sofor.cs
if($LASTEXITCODE){throw "Derleme hatası"}

# Dot-source this file to activate the local Android build toolchain:
#   . .\tools\android-build-env.ps1
$ErrorActionPreference = "Stop"

$jdkHome = "D:\jdk17\jdk-17"
$sdkRoot = "D:\Android"
$cmdlineTools = Join-Path $sdkRoot "cmdline-tools\latest\bin"
$platformTools = Join-Path $sdkRoot "platform-tools"
$gradleHome = "D:\gradle-home"

foreach ($required in @(
    (Join-Path $jdkHome "bin\java.exe"),
    (Join-Path $sdkRoot "platforms\android-34\android.jar"),
    (Join-Path $sdkRoot "build-tools\33.0.1\aapt2.exe"),
    (Join-Path $sdkRoot "build-tools\34.0.0\aapt2.exe"),
    (Join-Path $platformTools "adb.exe"),
    "D:\gradle-home\wrapper\dists\gradle-8.4-bin"
)) {
    if (-not (Test-Path -LiteralPath $required)) {
        throw "Android build toolchain is incomplete; missing: $required"
    }
}

New-Item -ItemType Directory -Force -Path $gradleHome | Out-Null
$env:JAVA_HOME = $jdkHome
$env:ANDROID_HOME = $sdkRoot
$env:ANDROID_SDK_ROOT = $sdkRoot
$env:GRADLE_USER_HOME = $gradleHome
$env:Path = "$jdkHome\bin;$platformTools;$cmdlineTools;$env:Path"

Write-Host "JAVA_HOME=$env:JAVA_HOME"
Write-Host "ANDROID_HOME=$env:ANDROID_HOME"
Write-Host "GRADLE_USER_HOME=$env:GRADLE_USER_HOME"
& (Join-Path $jdkHome "bin\java.exe") -version

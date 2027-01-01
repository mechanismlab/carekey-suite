# 本机 Android 编译环境

本机已经安装并验证“医键住院管理”的完整命令行编译工具链。Android Studio 桌面 IDE 和模拟器不是命令行构建的必需组件，本次未安装。

## 安装位置与版本

| 组件 | 位置 | 版本 |
| --- | --- | --- |
| JDK | `D:\jdk17\jdk-17` | Eclipse Temurin OpenJDK 17.0.21.1+2 |
| Android SDK 根目录 | `D:\Android` | — |
| Android 命令行工具 | `D:\Android\cmdline-tools\latest` | 24.0.0 |
| Android SDK Platform | `D:\Android\platforms\android-34` | Android 34（API 34） |
| Android Build Tools | `D:\Android\build-tools\33.0.1`、`D:\Android\build-tools\34.0.0` | AGP 8.1 默认 33.0.1；同时安装 34.0.0 |
| Android Platform Tools | `D:\Android\platform-tools` | adb 37.0.3 |
| Gradle Wrapper | `android\gradle\wrapper\gradle-wrapper.properties` | Gradle 8.4（分发包已缓存） |
| Gradle 用户缓存 | `D:\gradle-home` | Gradle 8.4 分发包与已下载依赖 |

对应的用户级持久环境变量已经写入：`JAVA_HOME`、`ANDROID_HOME`、`ANDROID_SDK_ROOT`、`GRADLE_USER_HOME`，以及 `Path` 中的 JDK、platform-tools、cmdline-tools 路径。新开的终端会自动继承这些变量。

## 激活当前 PowerShell 会话

已有终端不会自动读取新写入的用户环境变量。先在仓库根目录执行（注意开头的点表示加载到当前会话）：

```powershell
. .\tools\android-build-env.ps1
```

脚本会设置 `JAVA_HOME`、`ANDROID_HOME`、`ANDROID_SDK_ROOT` 和 `GRADLE_USER_HOME`，并检查关键文件是否齐全。如果本机 PowerShell 执行策略禁止运行脚本，可只对当前进程临时放行：

```powershell
Set-ExecutionPolicy -Scope Process Bypass
. .\tools\android-build-env.ps1
```

也可以完全绕开 PowerShell 脚本：

```cmd
call tools\android-build-env.cmd
```

或者直接双击/运行一键构建脚本：

```cmd
tools\build-android.cmd
```

一键脚本默认执行 `assembleDebug`；传入其他任务时会改为执行传入任务，例如 `tools\build-android.cmd testDebugUnitTest`。

## 构建

```powershell
. .\tools\android-build-env.ps1
cd .\android
.\gradlew.bat assembleDebug --no-daemon
```

调试 APK 输出：

```text
android\app\build\outputs\apk\debug\app-debug.apk
```

项目内的 `android\local.properties` 已指向 `D:/Android`，该文件属于本机配置并被 `.gitignore` 忽略。

## 验证环境

```powershell
. .\tools\android-build-env.ps1
java -version
javac -version
adb version
cd .\android
.\gradlew.bat --version
```

SDK 包可以用新的 Android CLI 检查：

```powershell
android --sdk=D:\Android sdk list
```

## 说明

- JDK 与 Android 命令行工具压缩包已通过 SHA-256 / SHA-1 校验后才安装。
- 本次只安装编译、打包和 adb 所需工具链，没有安装 Android Studio、Android Emulator 或系统镜像。
- Gradle 8.4 分发包与 Maven 依赖已缓存到 `D:\gradle-home`，后续构建不需要重新下载 Gradle；新增依赖时仍需网络。
- 若移动了仓库，`android\local.properties` 仍指向本机 `D:\Android`，无需改项目源码；如果移动了 JDK/SDK 安装目录，需要更新环境变量和 `local.properties`。

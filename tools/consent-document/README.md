# 手术同意书规则测试

这里不是 Android 工程，而是一组无需模拟器的 Node 测试，用来守住“手术同意书”最容易回归的规则：

![手术同意书治疗方案输入](../../docs/consent-settings-preview.png)

- 治疗方案按顺序采集：第一项是推荐方案，至少两项、非空、不重复；
- 疾病介绍按汉字计数为 200–300 字（标点、数字、英文不计）；
- “治疗方案比较”为每个方案生成独立章节并同时包含优点、缺点；
- “手术风险”只针对推荐方案；
- 旧版“方案比较”“手术相关风险”文书仍可读取；
- Kotlin 提示词和原生治疗方案数量守卫存在。

在仓库根目录执行：

```bash
pnpm consent:test
```

测试会从 `medical-record-workspace.html` 的标记块中提取纯函数并执行，再对 `MedicalRecordWorkspaceActivity.kt` 做源码级断言。由于当前工作环境没有 JDK 17 和 Android SDK，不能在这里编译 APK 或运行 WebView 真机桥接；最终发布前仍需在 Android 构建环境完成编译和真机验证。

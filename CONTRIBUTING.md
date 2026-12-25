# 参与协作

[首页](README.md) · [English](#english)

当前仅面向获邀协作者。提交请围绕一个可验证的问题，说明重现方式、预期结果和受影响的平台。修改触控时覆盖点击、拖动、取消与快速连续输入。修改结算时同时说明规则结果与表现变化。

1. 在独立分支开发，使用原创或具备明确授权的样例。不要附带原版卡图、字体、视频、整份存档或个人构建。
2. 按 [开发指南](docs/development.md) 测试。只暂存相关文件，运行 `git diff --cached --check` 和 `python3 scripts/check.py`。
3. 更新中英文文档。注明验证设备、未测场景、来源和使用权限。提交前确认自己有权提供这些变更。

仓库没有开放公众贡献或采用开源许可证。第三方权利问题见 [声明](NOTICE.md)。

## English

[Home](README.en.md) · [简体中文](CONTRIBUTING.md)

Collaboration is by invitation. Focus each change on one reproducible issue. Describe expected behavior and affected platforms. Cover taps, drags, cancellation and rapid input for interaction changes. Test rule outcomes separately from presentation.

Work on a branch with original or explicitly authorized fixtures. Exclude card artwork, fonts, recordings, raw saves and personal builds. Follow the [development guide](docs/development.en.md). Stage only intended files, run `git diff --cached --check` and `python3 scripts/check.py`, then update both languages. Include tested devices, gaps, provenance and permission to contribute.

The project has no open-source license. Review the [rights notice](NOTICE.md#english).

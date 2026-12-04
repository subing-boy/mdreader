# mdreader 开发与交付规范

## 版本管理与便携版打包规则
1. **递增版本号**：每次进行修改、修复或特性更新后，必须在 `package.json` 中自增版本号（遵循 SemVer，如 `1.0.0` -> `1.0.1` 等）。
2. **便携版归档路径**：打包生成的便携版 `.exe`（`mdreader-Portable-${version}.exe`）必须输出/复制到 Windows 系统的 `D:\mdreader` 目录（WSL 挂载路径为 `/mnt/d/mdreader/`）。
3. **保留历史版本**：严禁覆盖旧版本文件，每次构建均保留带版本号的各期便携版 `.exe` 历史文件。

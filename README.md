# ai-task-mindmap

<div align="center">
  <h2>🎯 智能任务导图</h2>
  <p>让 AI 编程进度一目了然</p>
  <img src="https://cdn.jsdelivr.net/gh/yourusername/ai-task-mindmap/demo.png" width="800">
</div>

## ✨ 特性

- **实时动态**：任务树文件变化后自动更新导图
- **AI 驱动**：AI 自动维护任务树，无需手动更新
- **美观易读**：现代化思维导图，支持节点折叠/展开
- **跨工具支持**：同时支持 Cursor 和 Trae 等 AI 编程工具
- **多主题**：支持深色/浅色主题切换
- **一键启动**：简单易用的启动脚本

## 📦 安装

### 前置要求

- **Node.js** (v14+)：[下载安装](https://nodejs.org/)
- **AI 编程工具**：Cursor 或 Trae

### 快速安装

1. **克隆项目**
   ```bash
   git clone https://github.com/yourusername/ai-task-mindmap.git
   cd ai-task-mindmap
   ```

2. **启动服务**
   ```bash
   # macOS/Linux
   ./start.sh
   
   # Windows
   node watch.js
   ```

3. **访问导图**
   浏览器会自动打开：http://localhost:3000/project_mindmap.html

## 🚀 快速开始

### 1. 配置 AI 工具规则

#### For Cursor
- 项目根目录已包含 `.cursorrules` 文件
- Cursor 会自动读取此文件

#### For Trae
- 复制 `.cursorrules` 内容到 Trae 的规则文件
- 或在每次对话开始时粘贴规则内容

### 2. 开始使用

1. **初始化任务树**
   - 项目已包含 `project_timeline.md` 初始文件
   - 你可以根据项目需求修改初始任务

2. **更新任务树**
   - 在 AI 工具中完成一定工作后，输入指令：`更新任务树`
   - AI 会分析对话内容，更新任务状态
   - 浏览器会自动刷新，显示最新导图

3. **手动修改**
   - 你也可以直接编辑 `project_timeline.md` 文件
   - 保存后浏览器会自动更新

## 🎨 主题切换

- **默认**：深色主题（适合夜间编码）
- **浅色主题**：在浏览器中按 `L` 键切换
- **彩色主题**：按 `C` 键切换

## 🤖 AI 模型配置

本项目支持多种 AI 模型，使用前请先配置。

### 方式一：配置文件（推荐）

1. 复制配置模板：
   ```bash
   cp config.example.json config.json
   ```

2. 编辑 `config.json`，选择你的 AI 模式：

#### API 模式（OpenAI / Anthropic / Google）

```json
{
  "ai": {
    "provider": "api",
    "api": {
      "type": "openai",        // 或 "anthropic", "google"
      "apiKey": "your-api-key",
      "model": "gpt-4o-mini",
      "baseURL": "https://api.openai.com/v1"
    }
  }
}
```

#### 本地模式（Ollama）

```json
{
  "ai": {
    "provider": "local",
    "local": {
      "type": "ollama",
      "baseURL": "http://localhost:11434/api",
      "model": "llama3.1:8b"
    }
  }
}
```

### 方式二：环境变量

你也可以通过环境变量配置 AI（适合 CI/CD 或不想提交配置文件时使用）：

```bash
# 切换到 API 或本地模式
export AI_PROVIDER=local

# API 模式配置
export OPENAI_API_KEY=your-key
export AI_MODEL=gpt-4o-mini

# 本地模式配置
export OLLAMA_BASE_URL=http://localhost:11434/api
export OLLAMA_MODEL=llama3.1:8b

# 启动服务
./start.sh
```

### Ollama 本地部署

如果你选择本地模式，需要先安装 Ollama：

```bash
# macOS
brew install ollama

# 启动服务
ollama serve

# 下载模型
ollama pull llama3.1:8b
```

支持的模型：Llama 3.1, Qwen, Mistral, Codellama 等。

## 📝 任务树格式

### 状态符号
- `✅` 已完成
- `🔄` 进行中
- `⏳` 待办

### 示例格式
```markdown
- ✅ 主线任务：搭建 ERP 生产环境
  - ✅ 配置 MySQL 容器
  - 🔄 解决后端连接问题
    - ✅ 修复 MySQL 授权
    - ⏳ 处理端口占用
- ⏳ 主线任务：搭建测试版 ERP
```

## 🔧 常见问题（FAQ）

### Q: 服务启动后无法访问？
**A:** 检查端口 3000 是否被占用，或修改 `watch.js` 中的端口号。

### Q: AI 不更新任务树？
**A:** 确保输入了正确的指令：`更新任务树`，并检查规则文件是否正确加载。

### Q: 导图不显示？
**A:** 检查 `project_timeline.md` 文件格式是否正确，确保使用 Markdown 列表格式。

### Q: 如何停止服务？
**A:** 在终端中按 `Ctrl+C` 停止服务。

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

MIT License - 详见 [LICENSE](LICENSE) 文件

## 🌟 支持

如果这个项目对你有帮助，请给它一个 ⭐️ 吧！

---

**让 AI 编程更有头绪，让项目进度一目了然！** 🎯
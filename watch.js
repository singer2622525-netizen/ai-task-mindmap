const fs = require('fs');
const path = require('path');
const http = require('http');
const { exec } = require('child_process');

const MARKDOWN_FILE = path.join(__dirname, 'project_timeline.md');
const HTML_FILE = path.join(__dirname, 'project_mindmap.html');
const CONFIG_FILE = path.join(__dirname, 'config.json');

let config;
try {
  config = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
} catch (e) {
  console.error('配置文件加载失败，请确保 config.json 存在');
  console.error('请复制 config.example.json 为 config.json 并进行配置');
  process.exit(1);
}

if (process.env.AI_PROVIDER) {
  config.ai.provider = process.env.AI_PROVIDER;
}
if (process.env.OPENAI_API_KEY) {
  config.ai.api.apiKey = process.env.OPENAI_API_KEY;
}
if (process.env.ANTHROPIC_API_KEY) {
  config.ai.api.apiKey = process.env.ANTHROPIC_API_KEY;
}
if (process.env.GOOGLE_API_KEY) {
  config.ai.api.apiKey = process.env.GOOGLE_API_KEY;
}
if (process.env.OLLAMA_BASE_URL) {
  config.ai.local.baseURL = process.env.OLLAMA_BASE_URL;
}
if (process.env.OLLAMA_MODEL) {
  config.ai.local.model = process.env.OLLAMA_MODEL;
}
if (process.env.AI_MODEL) {
  config.ai.api.model = process.env.AI_MODEL;
}

const PORT = process.env.PORT || config.server.port || 3000;

// 导入 AI 服务
const AIService = require('./ai-service');
const aiService = new AIService(config);

// 对话历史记录
let conversationHistory = [];

function generateHTML(markdownContent, aiAnalysis = null) {
  const escaped = markdownContent
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>项目实时导图</title>
    <script src="https://cdn.jsdelivr.net/npm/markmap-autoloader@latest"></script>
    <script src="https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js"></script>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            min-height: 100vh;
            transition: all 0.3s ease;
        }
        body.dark {
            background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
            color: #eee;
        }
        body.light {
            background: linear-gradient(135deg, #f5f5f5 0%, #e0e0e0 50%, #d0d0d0 100%);
            color: #333;
        }
        body.colorful {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%);
            color: #fff;
        }
        .header {
            padding: 15px 25px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            transition: all 0.3s ease;
        }
        body.dark .header {
            background: rgba(0, 0, 0, 0.3);
            border-bottom: 1px solid rgba(255,255,255,0.1);
        }
        body.light .header {
            background: rgba(255, 255, 255, 0.8);
            border-bottom: 1px solid rgba(0,0,0,0.1);
        }
        body.colorful .header {
            background: rgba(0, 0, 0, 0.2);
            border-bottom: 1px solid rgba(255,255,255,0.2);
        }
        .header h1 {
            font-size: 1.2rem;
            font-weight: 500;
            transition: all 0.3s ease;
        }
        body.dark .header h1 {
            color: #eee;
        }
        body.light .header h1 {
            color: #333;
        }
        body.colorful .header h1 {
            color: #fff;
        }
        .status {
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 0.85rem;
            transition: all 0.3s ease;
        }
        body.dark .status {
            color: #eee;
        }
        body.light .status {
            color: #333;
        }
        body.colorful .status {
            color: #fff;
        }
        .status-dot {
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background: #4ade80;
            animation: pulse 2s infinite;
        }
        @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.5; }
        }
        .theme-info {
            font-size: 0.75rem;
            opacity: 0.7;
        }
        .ai-info {
            margin-left: 15px;
            padding: 5px 10px;
            border-radius: 15px;
            font-size: 0.75rem;
            background: rgba(74, 222, 128, 0.2);
            border: 1px solid rgba(74, 222, 128, 0.3);
        }
        body.light .ai-info {
            background: rgba(74, 222, 128, 0.1);
            border: 1px solid rgba(74, 222, 128, 0.2);
        }
        .export-buttons {
            display: flex;
            gap: 10px;
            margin-left: 15px;
        }
        .export-btn {
            padding: 5px 10px;
            border: none;
            border-radius: 15px;
            font-size: 0.75rem;
            cursor: pointer;
            transition: all 0.3s ease;
        }
        body.dark .export-btn {
            background: rgba(255, 255, 255, 0.2);
            color: #eee;
        }
        body.light .export-btn {
            background: rgba(0, 0, 0, 0.1);
            color: #333;
        }
        body.colorful .export-btn {
            background: rgba(255, 255, 255, 0.2);
            color: #fff;
        }
        body.dark .export-btn:hover {
            background: rgba(255, 255, 255, 0.3);
            transform: translateY(-2px);
        }
        body.light .export-btn:hover {
            background: rgba(0, 0, 0, 0.2);
            transform: translateY(-2px);
        }
        body.colorful .export-btn:hover {
            background: rgba(255, 255, 255, 0.3);
            transform: translateY(-2px);
        }
        #mindmap {
            width: 100%;
            min-height: 500px;
            flex: 1;
            overflow: hidden;
        }
        .markmap-container {
            padding: 20px;
        }
        svg {
            background: transparent !important;
        }
        body.dark .markmap-node {
            fill: #fff !important;
        }
        body.light .markmap-node {
            fill: #333 !important;
        }
        body.colorful .markmap-node {
            fill: #fff !important;
        }
        body.dark .markmap-link {
            stroke: rgba(255,255,255,0.3) !important;
        }
        body.light .markmap-link {
            stroke: rgba(0,0,0,0.3) !important;
        }
        body.colorful .markmap-link {
            stroke: rgba(255,255,255,0.5) !important;
        }
        .main-content {
            display: flex;
            flex-direction: column;
            min-height: calc(100vh - 60px);
        }
        .ai-analysis {
            margin: 20px;
            padding: 20px;
            border-radius: 10px;
            background: rgba(0, 0, 0, 0.2);
            border: 1px solid rgba(255, 255, 255, 0.1);
            transition: all 0.3s ease;
        }
        body.light .ai-analysis {
            background: rgba(255, 255, 255, 0.8);
            border: 1px solid rgba(0, 0, 0, 0.1);
        }
        body.colorful .ai-analysis {
            background: rgba(0, 0, 0, 0.1);
            border: 1px solid rgba(255, 255, 255, 0.2);
        }
        .ai-analysis h3 {
            font-size: 1rem;
            margin-bottom: 15px;
            display: flex;
            align-items: center;
            gap: 8px;
        }
        .ai-metrics {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 15px;
            margin-bottom: 20px;
        }
        .metric-card {
            padding: 15px;
            border-radius: 8px;
            background: rgba(255, 255, 255, 0.1);
            transition: all 0.3s ease;
        }
        body.light .metric-card {
            background: rgba(0, 0, 0, 0.05);
        }
        .metric-title {
            font-size: 0.8rem;
            opacity: 0.7;
            margin-bottom: 5px;
        }
        .metric-value {
            font-size: 1.2rem;
            font-weight: bold;
        }
        .health-score {
            display: flex;
            align-items: center;
            gap: 10px;
        }
        .health-bar {
            flex: 1;
            height: 8px;
            background: rgba(255, 255, 255, 0.2);
            border-radius: 4px;
            overflow: hidden;
        }
        body.light .health-bar {
            background: rgba(0, 0, 0, 0.2);
        }
        .health-fill {
            height: 100%;
            border-radius: 4px;
            transition: width 0.5s ease;
        }
        .health-excellent {
            background: #4ade80;
        }
        .health-good {
            background: #facc15;
        }
        .health-poor {
            background: #f87171;
        }
        .suggestions {
            margin-top: 20px;
        }
        .suggestions h4 {
            font-size: 0.9rem;
            margin-bottom: 10px;
        }
        .suggestion-list {
            list-style: none;
        }
        .suggestion-item {
            padding: 10px;
            margin-bottom: 8px;
            border-radius: 6px;
            background: rgba(255, 255, 255, 0.1);
            font-size: 0.85rem;
            transition: all 0.3s ease;
        }
        body.light .suggestion-item {
            background: rgba(0, 0, 0, 0.05);
        }
        .suggestion-item:hover {
            transform: translateX(5px);
            background: rgba(255, 255, 255, 0.15);
        }
        body.light .suggestion-item:hover {
            background: rgba(0, 0, 0, 0.1);
        }
        .bottlenecks {
            margin-top: 15px;
        }
        .bottlenecks h4 {
            font-size: 0.9rem;
            margin-bottom: 10px;
        }
        .bottleneck-list {
            list-style: none;
        }
        .bottleneck-item {
            padding: 8px;
            margin-bottom: 6px;
            border-radius: 6px;
            background: rgba(248, 113, 113, 0.2);
            font-size: 0.85rem;
            border-left: 3px solid #f87171;
        }
        body.light .bottleneck-item {
            background: rgba(248, 113, 113, 0.1);
        }
        .refresh-ai {
            margin-top: 15px;
            text-align: right;
        }
        .refresh-btn {
            padding: 8px 16px;
            border: none;
            border-radius: 20px;
            background: #4ade80;
            color: #000;
            font-size: 0.8rem;
            font-weight: 500;
            cursor: pointer;
            transition: all 0.3s ease;
        }
        .refresh-btn:hover {
            background: #22c55e;
            transform: translateY(-2px);
        }
        .refresh-btn:disabled {
            background: #64748b;
            cursor: not-allowed;
            transform: none;
        }
    </style>
</head>
<body class="dark">
    <div class="header">
        <h1>🗺️ 项目实时导图</h1>
        <div class="status">
            <span class="status-dot"></span>
            <span>自动更新中</span>
            <span class="theme-info">[L:浅色, C:彩色, D:深色]</span>
            <span class="ai-info">AI 增强</span>
            <div class="export-buttons">
                <button class="export-btn" onclick="exportAsImage()">🖼️ 导出图片</button>
                <button class="export-btn" onclick="exportAsPDF()">📄 导出 PDF</button>
            </div>
        </div>
    </div>
    <div class="main-content">
        <div id="mindmap">
            <div class="markmap-container">
<pre>
${escaped}
</pre>
            </div>
        </div>
        ${aiAnalysis ? `
        <div class="ai-analysis">
            <h3>🤖 AI 智能分析</h3>
            <div class="ai-metrics">
                <div class="metric-card">
                    <div class="metric-title">任务完成率</div>
                    <div class="metric-value">${(aiAnalysis.analysis.completionRate * 100).toFixed(1)}%</div>
                </div>
                <div class="metric-card">
                    <div class="metric-title">项目健康度</div>
                    <div class="health-score">
                        <span class="metric-value">${aiAnalysis.analysis.healthScore.toFixed(0)}</span>
                        <div class="health-bar">
                            <div class="health-fill ${aiAnalysis.analysis.healthScore >= 80 ? 'health-excellent' : aiAnalysis.analysis.healthScore >= 50 ? 'health-good' : 'health-poor'}" style="width: ${aiAnalysis.analysis.healthScore}%"></div>
                        </div>
                    </div>
                </div>
            </div>
            ${aiAnalysis.analysis.bottlenecks && aiAnalysis.analysis.bottlenecks.length > 0 ? `
            <div class="bottlenecks">
                <h4>⚠️ 瓶颈任务</h4>
                <ul class="bottleneck-list">
                    ${aiAnalysis.analysis.bottlenecks.map(bottleneck => `<li class="bottleneck-item">${bottleneck}</li>`).join('')}
                </ul>
            </div>
            ` : ''}
            ${aiAnalysis.suggestions && aiAnalysis.suggestions.length > 0 ? `
            <div class="suggestions">
                <h4>💡 智能建议</h4>
                <ul class="suggestion-list">
                    ${aiAnalysis.suggestions.map(suggestion => `<li class="suggestion-item">${suggestion}</li>`).join('')}
                </ul>
            </div>
            ` : ''}
            <div class="refresh-ai">
                <button class="refresh-btn" onclick="refreshAIAnalysis()">🔄 刷新分析</button>
            </div>
        </div>
        ` : `
        <div class="ai-analysis">
            <h3>🤖 AI 智能分析</h3>
            <p style="text-align: center; opacity: 0.7; padding: 30px;">点击下方按钮获取 AI 分析</p>
            <div class="refresh-ai">
                <button class="refresh-btn" onclick="refreshAIAnalysis()">📊 生成分析</button>
            </div>
        </div>
        `}
    </div>
    <script>
        let lastContent = '';
        let currentTheme = 'dark';
        
        function setTheme(theme) {
            document.body.className = theme;
            currentTheme = theme;
            localStorage.setItem('ai-task-mindmap-theme', theme);
        }
        
        // 从本地存储加载主题
        const savedTheme = localStorage.getItem('ai-task-mindmap-theme');
        if (savedTheme) {
            setTheme(savedTheme);
        }
        
        // 键盘快捷键
        document.addEventListener('keydown', (e) => {
            if (e.key === 'L' || e.key === 'l') {
                setTheme('light');
            } else if (e.key === 'C' || e.key === 'c') {
                setTheme('colorful');
            } else if (e.key === 'D' || e.key === 'd') {
                setTheme('dark');
            }
        });
        
        async function refreshAIAnalysis() {
            const btn = document.querySelector('.refresh-btn');
            btn.disabled = true;
            btn.textContent = '分析中...';
            
            try {
                const response = await fetch('/api/analyze');
                if (response.ok) {
                    location.reload();
                } else {
                    alert('AI 分析失败，请检查配置');
                }
            } catch (e) {
                alert('AI 分析失败，请检查网络连接');
            } finally {
                btn.disabled = false;
                btn.textContent = '🔄 刷新分析';
            }
        }
        
        async function checkForUpdates() {
            try {
                const response = await fetch('project_timeline.md');
                const content = await response.text();
                if (content !== lastContent && content.trim()) {
                    lastContent = content;
                    location.reload();
                }
            } catch (e) {
                console.log('等待文件...');
            }
        }
        
        setInterval(checkForUpdates, 2000);
        
        async function exportAsImage() {
            try {
                const mindmapElement = document.getElementById('mindmap');
                const canvas = await html2canvas(mindmapElement, {
                    scale: 2,
                    useCORS: true
                });
                
                const image = canvas.toDataURL('image/png');
                const link = document.createElement('a');
                link.download = 'mindmap-' + new Date().toISOString().slice(0, 10) + '.png';
                link.href = image;
                link.click();
            } catch (error) {
                console.error('导出图片失败:', error);
                alert('导出图片失败，请重试');
            }
        }
        
        async function exportAsPDF() {
            try {
                const mindmapElement = document.getElementById('mindmap');
                const canvas = await html2canvas(mindmapElement, {
                    scale: 2,
                    useCORS: true
                });
                
                const imgData = canvas.toDataURL('image/png');
                const { jsPDF } = window.jspdf;
                const pdf = new jsPDF({ orientation: 'landscape' });
                
                const imgWidth = pdf.internal.pageSize.getWidth() - 40;
                const imgHeight = (canvas.height * imgWidth) / canvas.width;
                
                pdf.addImage(imgData, 'PNG', 20, 20, imgWidth, imgHeight);
                pdf.save('mindmap-' + new Date().toISOString().slice(0, 10) + '.pdf');
            } catch (error) {
                console.error('导出 PDF 失败:', error);
                alert('导出 PDF 失败，请重试');
            }
        }
    </script>
</body>
</html>`;
}

function updateHTML() {
  try {
    console.log(`[${new Date().toLocaleTimeString()}] ✅ 导图已更新`);
  } catch (err) {
    console.error(`[${new Date().toLocaleTimeString()}] ❌ 错误: ${err.message}`);
  }
}

function openBrowser() {
  const url = `http://localhost:${PORT}/project_mindmap.html`;
  exec(`open "${url}"`, (err) => {
    if (err) console.log('请手动打开浏览器访问:', url);
  });
}

function startServer() {
  const server = http.createServer(async (req, res) => {
    // 处理 API 请求
    if (req.url === '/api/analyze' && req.method === 'GET') {
      try {
        const markdown = fs.readFileSync(MARKDOWN_FILE, 'utf8');
        const analysis = await aiService.analyzeTaskTree(markdown, conversationHistory);
        
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(analysis));
      } catch (error) {
        console.error('AI 分析错误:', error);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: error.message }));
      }
      return;
    }
    
    if (req.url === '/api/config' && req.method === 'GET') {
      try {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(config));
      } catch (error) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: error.message }));
      }
      return;
    }
    
    if (req.url === '/api/config' && req.method === 'POST') {
      try {
        let body = '';
        req.on('data', chunk => {
          body += chunk.toString();
        });
        req.on('end', () => {
          const newConfig = JSON.parse(body);
          fs.writeFileSync(CONFIG_FILE, JSON.stringify(newConfig, null, 2));
          
          // 重新加载配置
          Object.assign(config, newConfig);
          
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: true }));
        });
      } catch (error) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: error.message }));
      }
      return;
    }
    
    // 处理静态文件
    let filePath = path.join(__dirname, req.url === '/' ? 'project_mindmap.html' : req.url);
    
    // 只在 HTML 文件不存在时生成
    if (!fs.existsSync(filePath) && req.url === '/project_mindmap.html') {
        const markdown = fs.readFileSync(MARKDOWN_FILE, 'utf8');
        const html = generateHTML(markdown);
        fs.writeFileSync(HTML_FILE, html, 'utf8');
        filePath = HTML_FILE;
    } else if (req.url === '/project_mindmap.html') {
        filePath = HTML_FILE;
    }
    
    const ext = path.extname(filePath);
    const contentTypes = {
      '.html': 'text/html',
      '.md': 'text/markdown',
      '.css': 'text/css',
      '.js': 'application/javascript',
      '.json': 'application/json'
    };
    
    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }
      res.writeHead(200, { 'Content-Type': contentTypes[ext] || 'text/plain' });
      res.end(data);
    });
  });
  
  server.listen(PORT, () => {
    console.log(`\n🎯 服务已启动: http://localhost:${PORT}/project_mindmap.html`);
    console.log('📁 监听文件:', MARKDOWN_FILE);
    console.log('🤖 AI 服务:', config.ai.provider === 'api' ? 'API 模式' : '本地模式');
    console.log('🔧 API 端点:');
    console.log('   - GET /api/analyze - AI 分析任务树');
    console.log('   - GET /api/config - 获取配置');
    console.log('   - POST /api/config - 更新配置');
    console.log('按 Ctrl+C 停止服务\n');
    openBrowser();
  });
}

console.log('🔍 初始化监控...');
updateHTML();

let lastStat = null;
setInterval(() => {
  const stat = fs.statSync(MARKDOWN_FILE);
  if (lastStat && stat.mtime.getTime() !== lastStat.getTime()) {
    updateHTML();
  }
  lastStat = stat.mtime;
}, 1000);

startServer();
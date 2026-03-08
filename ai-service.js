const fs = require('fs');
const path = require('path');

class AIService {
  constructor(config) {
    this.config = config;
    this.provider = config.ai.provider;
  }

  async analyzeTaskTree(markdownContent, conversationHistory = []) {
    if (this.provider === 'api') {
      return this._callAPI(markdownContent, conversationHistory);
    } else if (this.provider === 'local') {
      return this._callLocalModel(markdownContent, conversationHistory);
    }
    throw new Error('Invalid AI provider');
  }

  async _callAPI(markdownContent, conversationHistory) {
    const { type, apiKey, model, baseURL } = this.config.ai.api;
    
    if (!apiKey) {
      throw new Error('API key is required for API provider');
    }

    let messages = [
      {
        role: 'system',
        content: `你是一个项目任务分析助手，负责基于对话历史和当前任务树，提供智能分析和建议。

任务分析要求：
1. 分析当前任务树的完成情况
2. 基于对话历史，识别可能的新任务或任务状态变化
3. 提供项目健康度评估
4. 生成智能任务建议

输出格式：
{
  "analysis": {
    "completionRate": 0.0, // 任务完成率
    "healthScore": 0.0, // 项目健康度评分 (0-100)
    "bottlenecks": ["任务1", "任务2"] // 瓶颈任务
  },
  "suggestions": [
    "建议1",
    "建议2"
  ],
  "updatedTasks": "更新后的任务树 Markdown"
}`
      },
      {
        role: 'user',
        content: `当前任务树：
${markdownContent}

对话历史：
${conversationHistory.join('\n')}

请进行分析并提供建议。`
      }
    ];

    let response;
    if (type === 'openai') {
      response = await this._callOpenAI(messages, model, apiKey, baseURL);
    } else if (type === 'anthropic') {
      response = await this._callAnthropic(messages, model, apiKey, baseURL);
    } else if (type === 'google') {
      response = await this._callGoogle(messages, model, apiKey, baseURL);
    } else {
      throw new Error('Unsupported API type');
    }

    return this._parseAIResponse(response);
  }

  async _callLocalModel(markdownContent, conversationHistory) {
    const { type, baseURL, model } = this.config.ai.local;

    let messages = [
      {
        role: 'system',
        content: `你是一个项目任务分析助手，负责基于对话历史和当前任务树，提供智能分析和建议。

任务分析要求：
1. 分析当前任务树的完成情况
2. 基于对话历史，识别可能的新任务或任务状态变化
3. 提供项目健康度评估
4. 生成智能任务建议

输出格式：
{
  "analysis": {
    "completionRate": 0.0, // 任务完成率
    "healthScore": 0.0, // 项目健康度评分 (0-100)
    "bottlenecks": ["任务1", "任务2"] // 瓶颈任务
  },
  "suggestions": [
    "建议1",
    "建议2"
  ],
  "updatedTasks": "更新后的任务树 Markdown"
}`
      },
      {
        role: 'user',
        content: `当前任务树：
${markdownContent}

对话历史：
${conversationHistory.join('\n')}

请进行分析并提供建议。`
      }
    ];

    if (type === 'ollama') {
      const response = await this._callOllama(messages, model, baseURL);
      return this._parseAIResponse(response);
    } else {
      throw new Error('Unsupported local model type');
    }
  }

  async _callOpenAI(messages, model, apiKey, baseURL) {
    const response = await fetch(`${baseURL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        messages,
        response_format: { type: 'json_object' }
      })
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${await response.text()}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  }

  async _callAnthropic(messages, model, apiKey, baseURL) {
    const response = await fetch(`${baseURL}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey
      },
      body: JSON.stringify({
        model,
        messages,
        max_tokens: 1024,
        temperature: 0.7
      })
    });

    if (!response.ok) {
      throw new Error(`Anthropic API error: ${await response.text()}`);
    }

    const data = await response.json();
    return data.content[0].text;
  }

  async _callGoogle(messages, model, apiKey, baseURL) {
    const response = await fetch(`${baseURL}/models/${model}:generateContent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify({
        contents: messages.map(msg => ({
          role: msg.role,
          parts: [{ text: msg.content }]
        })),
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 1024
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Google AI API error: ${await response.text()}`);
    }

    const data = await response.json();
    return data.candidates[0].content.parts[0].text;
  }

  async _callOllama(messages, model, baseURL) {
    const response = await fetch(`${baseURL}/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model,
        messages,
        format: 'json'
      })
    });

    if (!response.ok) {
      throw new Error(`Ollama API error: ${await response.text()}`);
    }

    const data = await response.json();
    return data.message.content;
  }

  _parseAIResponse(response) {
    try {
      return JSON.parse(response);
    } catch (error) {
      throw new Error(`Failed to parse AI response: ${error.message}`);
    }
  }

  async generateSmartSuggestions(markdownContent, conversationHistory = []) {
    const result = await this.analyzeTaskTree(markdownContent, conversationHistory);
    return result.suggestions;
  }

  async getProjectHealthScore(markdownContent, conversationHistory = []) {
    const result = await this.analyzeTaskTree(markdownContent, conversationHistory);
    return result.analysis.healthScore;
  }

  async getTaskCompletionAnalysis(markdownContent, conversationHistory = []) {
    const result = await this.analyzeTaskTree(markdownContent, conversationHistory);
    return result.analysis;
  }
}

module.exports = AIService;
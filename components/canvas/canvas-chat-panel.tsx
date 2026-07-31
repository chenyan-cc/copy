'use client';

import { useState, useRef, useEffect } from 'react';
import { Send, Paperclip, Sparkles, ChevronDown, Mic, Image as ImageIcon, Loader2, Copy, RotateCcw, Check } from 'lucide-react';

type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  status?: 'thinking' | 'done' | 'error';
  actionType?: 'param_confirm' | 'generating' | 'generated' | 'info';
  actionData?: Record<string, unknown>;
};

type SkillInput = {
  name: string;
  type: 'text' | 'select' | 'image' | 'textarea';
  required: boolean;
  placeholder?: string;
  options?: string[];
};

type Skill = {
  id: string;
  name: string;
  version: string;
  description: string;
  icon: string;
  inputs?: SkillInput[];
  params?: Record<string, string>;
};

type CanvasChatPanelProps = {
  skill: Skill | null;
  onGenerate: (prompt: string, imageUrl?: string) => void;
  onSkillComplete?: (imageUrl: string) => void;
};

export default function CanvasChatPanel({ skill, onGenerate, onSkillComplete }: CanvasChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [isThinking, setIsThinking] = useState(false);
  const [executionMode, setExecutionMode] = useState<'auto' | 'confirm'>('confirm');
  const [skillStarted, setSkillStarted] = useState(false);
  const [paramStep, setParamStep] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // 自动滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // 技能启动时，AI 主动发起对话
  useEffect(() => {
    if (skill && !skillStarted) {
      setSkillStarted(true);
      const greeting = `我来帮你执行「${skill.name}」技能。${skill.description}`;
      setMessages([
        {
          id: `msg-${Date.now()}`,
          role: 'assistant',
          content: greeting,
          timestamp: Date.now(),
          status: 'done',
        },
      ]);

      // 如果已有预填参数，直接使用
      if (skill.params && Object.keys(skill.params).length > 0) {
        setFormData(skill.params);
        setTimeout(() => {
          const paramSummary = Object.entries(skill.params!)
            .map(([k, v]) => `- ${k}：${v}`)
            .join('\n');
          setMessages((prev) => [
            ...prev,
            {
              id: `msg-${Date.now()}`,
              role: 'assistant',
              content: `已收到您的参数配置：\n\n${paramSummary}\n\n确认后立即启动生成。`,
              timestamp: Date.now(),
              status: 'done',
              actionType: 'param_confirm',
              actionData: { params: skill.params },
            },
          ]);
        }, 800);
      } else if (skill.inputs && skill.inputs.length > 0) {
        // 如果有输入参数，AI 开始收集
        setTimeout(() => {
          const firstInput = skill.inputs![0];
          setMessages((prev) => [
            ...prev,
            {
              id: `msg-${Date.now()}`,
              role: 'assistant',
              content: `我需要您提供一些基本信息才能开始制作，麻烦填写一下：\n\n**${firstInput.name}**${firstInput.required ? ' *' : ''}\n${firstInput.placeholder || '请输入'}`,
              timestamp: Date.now(),
              status: 'done',
              actionType: 'param_confirm',
              actionData: { inputName: firstInput.name, step: 0 },
            },
          ]);
        }, 800);
      } else {
        // 无参数，直接执行
        setTimeout(() => {
          setMessages((prev) => [
            ...prev,
            {
              id: `msg-${Date.now()}`,
              role: 'assistant',
              content: '该技能无需额外参数，我将立即开始执行。',
              timestamp: Date.now(),
              status: 'done',
            },
          ]);
          executeSkill({});
        }, 800);
      }
    }
  }, [skill, skillStarted]);

  const executeSkill = async (params: Record<string, string>) => {
    setIsThinking(true);
    setMessages((prev) => [
      ...prev,
      {
        id: `msg-${Date.now()}`,
        role: 'assistant',
        content: '深度思考中...',
        timestamp: Date.now(),
        status: 'thinking',
      },
    ]);

    // 模拟执行延迟
    await new Promise((resolve) => setTimeout(resolve, 2000));

    const prompt = Object.values(params).filter(Boolean).join(', ') || skill?.description || 'abstract art';
    const encodedPrompt = encodeURIComponent(prompt);
    const imageUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=512&height=512&nologo=true&seed=${Date.now()}`;

    // 更新 thinking 消息为完成状态
    setMessages((prev) =>
      prev.map((msg) =>
        msg.status === 'thinking'
          ? { ...msg, content: `${skill?.name || '技能'} 已完成任务`, status: 'done' as const, actionType: 'generated' as const }
          : msg,
      ),
    );

    // 通知画布生成图片
    onGenerate(prompt, imageUrl);

    // 通知父组件技能完成
    onSkillComplete?.(imageUrl);

    setIsThinking(false);

    // AI 总结
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-${Date.now()}`,
          role: 'assistant',
          content: `生成内容已添加到画布。${skill?.inputs && skill.inputs.length > 1 ? '如需调整参数，可以告诉我重新生成。' : '满意的话告诉我，我们可以继续创作。'}`,
          timestamp: Date.now(),
          status: 'done',
        },
      ]);
    }, 500);
  };

  const handleSend = () => {
    const text = inputValue.trim();
    if (!text) return;

    // 添加用户消息
    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');

    // 如果正在收集参数
    if (skill?.inputs && paramStep < skill.inputs.length) {
      const currentInput = skill.inputs[paramStep];
      setFormData((prev) => ({ ...prev, [currentInput.name]: text }));
      const nextStep = paramStep + 1;
      setParamStep(nextStep);

      if (nextStep < skill.inputs.length) {
        const nextInput = skill.inputs[nextStep];
        setTimeout(() => {
          setMessages((prev) => [
            ...prev,
            {
              id: `msg-${Date.now()}`,
              role: 'assistant',
              content: `好的，接下来请提供：\n\n**${nextInput.name}**${nextInput.required ? ' *' : ''}\n${nextInput.placeholder || '请输入'}`,
              timestamp: Date.now(),
              status: 'done',
              actionType: 'param_confirm',
              actionData: { inputName: nextInput.name, step: nextStep },
            },
          ]);
        }, 500);
      } else {
        // 所有参数收集完毕，确认执行
        setTimeout(() => {
          const paramSummary = Object.entries({ ...formData, [currentInput.name]: text })
            .map(([k, v]) => `- ${k}：${v}`)
            .join('\n');
          setMessages((prev) => [
            ...prev,
            {
              id: `msg-${Date.now()}`,
              role: 'assistant',
              content: `好的，方向已定——我来为这套方案规划执行：\n\n${paramSummary}\n\n确认后立即启动生成。`,
              timestamp: Date.now(),
              status: 'done',
              actionType: 'param_confirm',
              actionData: { params: { ...formData, [currentInput.name]: text } },
            },
          ]);
        }, 500);
      }
      return;
    }

    // 如果用户确认执行
    if (text === '启动' || text === '确认' || text === '开始' || text === '好的' || text === 'ok' || text === 'OK') {
      const lastAssistantMsg = [...messages].reverse().find((m) => m.role === 'assistant' && m.actionType === 'param_confirm');
      if (lastAssistantMsg?.actionData?.params) {
        setTimeout(() => {
          setMessages((prev) => [
            ...prev,
            {
              id: `msg-${Date.now()}`,
              role: 'assistant',
              content: '参数已确认，正在启动生成...',
              timestamp: Date.now(),
              status: 'done',
              actionType: 'generating',
            },
          ]);
          executeSkill(lastAssistantMsg.actionData!.params as Record<string, string>);
        }, 500);
        return;
      }
    }

    // 普通对话 - 直接生成图片到画布
    setIsThinking(true);
    setMessages((prev) => [
      ...prev,
      {
        id: `msg-${Date.now()}`,
        role: 'assistant',
        content: '好的，正在为你生成...',
        timestamp: Date.now(),
        status: 'thinking',
      },
    ]);

    setTimeout(() => {
      const encodedPrompt = encodeURIComponent(text);
      const imageUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=768&height=432&nologo=true&seed=${Date.now()}`;

      // 更新 thinking 消息为完成状态
      setMessages((prev) =>
        prev.map((msg) =>
          msg.status === 'thinking'
            ? { ...msg, content: '已为你生成到画布', status: 'done' as const, actionType: 'generated' as const }
            : msg,
        ),
      );

      // 通知画布生成图片
      onGenerate(text, imageUrl);

      setIsThinking(false);
    }, 1000);
  };

  const handleConfirmParam = (params: Record<string, string>) => {
    setMessages((prev) => [
      ...prev,
      {
        id: `msg-${Date.now()}`,
        role: 'user',
        content: '启动！先生成，审核通过后继续。',
        timestamp: Date.now(),
      },
    ]);
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-${Date.now()}`,
          role: 'assistant',
          content: '参数已确认，正在启动生成...',
          timestamp: Date.now(),
          status: 'done',
          actionType: 'generating',
        },
      ]);
      executeSkill(params);
    }, 500);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const getActionButtons = (msg: ChatMessage) => {
    if (msg.actionType === 'param_confirm' && msg.actionData?.params) {
      return (
        <div className="flex gap-2 mt-2">
          <button
            onClick={() => handleConfirmParam(msg.actionData!.params as Record<string, string>)}
            className="px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors"
            style={{ background: '#00c8d4', color: '#0F0F12' }}
          >
            确认
          </button>
          <button
            onClick={() => {
              setMessages((prev) => [
                ...prev,
                {
                  id: `msg-${Date.now()}`,
                  role: 'user',
                  content: '我想调整一下参数',
                  timestamp: Date.now(),
                },
              ]);
              setParamStep(0);
              setFormData({});
              if (skill?.inputs && skill.inputs.length > 0) {
                const firstInput = skill.inputs[0];
                setTimeout(() => {
                  setMessages((prev) => [
                    ...prev,
                    {
                      id: `msg-${Date.now()}`,
                      role: 'assistant',
                      content: `好的，请重新提供：\n\n**${firstInput.name}**${firstInput.required ? ' *' : ''}\n${firstInput.placeholder || '请输入'}`,
                      timestamp: Date.now(),
                      status: 'done',
                    },
                  ]);
                }, 300);
              }
            }}
            className="px-3 py-1.5 rounded-lg text-[12px] transition-colors"
            style={{ background: 'rgba(255,255,255,0.06)', color: '#b0b1b4' }}
          >
            拒绝
          </button>
        </div>
      );
    }
    if (msg.actionType === 'generated') {
      return (
        <div className="flex items-center gap-1.5 mt-2">
          <span className="text-[11px]" style={{ color: '#00c8d4' }}>
            <Check size={12} className="inline mr-1" />
            已确认图片生成参数
          </span>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="flex flex-col h-full" style={{ background: '#1B1C21' }}>
      {/* 标题栏 */}
      <div
        className="flex items-center justify-between px-4 py-3 shrink-0"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}
      >
        <div className="flex items-center gap-2">
          {skill && (
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[14px]"
              style={{ background: 'rgba(0,200,212,0.1)' }}
            >
              {skill.icon}
            </div>
          )}
          <span className="text-[13px] font-medium" style={{ color: '#ffffff' }}>
            {skill ? skill.name : '画布助手'}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            className="flex items-center gap-1 px-2 py-1 rounded text-[11px] transition-colors"
            style={{ background: 'rgba(255,255,255,0.06)', color: '#b0b1b4' }}
            onClick={() => setExecutionMode(executionMode === 'auto' ? 'confirm' : 'auto')}
          >
            {executionMode === 'auto' ? '自动' : '询问'}
            <ChevronDown size={12} />
          </button>
        </div>
      </div>

      {/* 消息列表 */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className="max-w-[85%] rounded-xl px-3.5 py-2.5"
              style={{
                background: msg.role === 'user' ? 'rgba(0,200,212,0.12)' : 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.06)',
              }}
            >
              {msg.role === 'assistant' && msg.status === 'thinking' && (
                <div className="flex items-center gap-2">
                  <Loader2 size={13} className="animate-spin" style={{ color: '#00c8d4' }} />
                  <span className="text-[12px]" style={{ color: '#b0b1b4' }}>
                    {msg.content}
                  </span>
                </div>
              )}
              {msg.role === 'assistant' && msg.status !== 'thinking' && (
                <>
                  <p className="text-[13px] leading-relaxed whitespace-pre-wrap" style={{ color: '#e0e1e4' }}>
                    {msg.content}
                  </p>
                  {getActionButtons(msg)}
                </>
              )}
              {msg.role === 'user' && (
                <p className="text-[13px] leading-relaxed" style={{ color: '#ffffff' }}>
                  {msg.content}
                </p>
              )}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* 输入栏 */}
      <div className="shrink-0 px-4 pb-4 pt-2" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        <div
          className="flex items-end gap-2 rounded-xl px-3 py-2"
          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}
        >
          <button
            className="shrink-0 p-1 rounded transition-colors hover:bg-[rgba(255,255,255,0.06)]"
            style={{ color: '#8b8c8f' }}
            title="附件"
          >
            <Paperclip size={16} />
          </button>
          <button
            className="shrink-0 p-1 rounded transition-colors hover:bg-[rgba(255,255,255,0.06)]"
            style={{ color: '#8b8c8f' }}
            title="图片"
          >
            <ImageIcon size={16} />
          </button>
          <textarea
            ref={inputRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="输入其他要求…"
            rows={1}
            className="flex-1 bg-transparent text-[13px] outline-none resize-none max-h-[120px] py-1"
            style={{ color: '#ffffff' }}
          />
          <button
            className="shrink-0 p-1 rounded transition-colors hover:bg-[rgba(255,255,255,0.06)]"
            style={{ color: '#8b8c8f' }}
            title="语音"
          >
            <Mic size={16} />
          </button>
          <button
            onClick={handleSend}
            disabled={!inputValue.trim() && !isThinking}
            className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center transition-colors disabled:opacity-30"
            style={{ background: '#00c8d4', color: '#0F0F12' }}
          >
            <Send size={14} />
          </button>
        </div>
        <div className="flex items-center justify-between mt-2 px-1">
          <div className="flex items-center gap-1.5">
            <Sparkles size={12} style={{ color: '#00c8d4' }} />
            <span className="text-[11px]" style={{ color: '#6b6c70' }}>
              {executionMode === 'auto' ? '自动执行' : '当前：询问执行（生成前确认参数）'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

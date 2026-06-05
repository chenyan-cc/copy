'use client';

import { useState } from 'react';

interface HistoryPanelProps {
  onCollapse?: () => void;
  onNewChat?: () => void;
  onCreationClick?: () => void;
  activeSubTab?: 'newChat' | 'creation';
}

interface HistoryItem {
  id: string;
  title: string;
  color: string;
}

const historyItems: HistoryItem[] = [
  { id: '1', title: '生成绿色氛围图纯色背景', color: '#4CAF50' },
  { id: '2', title: '用户输入香榭信息', color: '#8B6914' },
  { id: '3', title: '3D墙壁动画设定要求', color: '#2196F3' },
  { id: '4', title: '参考图片生成积存金空态', color: '#FF9800' },
];

export default function HistoryPanel({ onCollapse, onNewChat, onCreationClick, activeSubTab = 'newChat' }: HistoryPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');

  return (
    <div
      className="flex flex-col h-full"
      style={{
        width: '280px',
        minWidth: '280px',
        background: '#131316',
        borderRight: '1px solid rgba(255,255,255,0.06)',
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-3 pt-3 pb-2">
        <div className="flex items-center gap-1.5 px-3 h-[32px] rounded-lg bg-[rgba(255,255,255,0.06)]">
          <span className="text-[13px] text-[#b0b1b4]">
            {activeSubTab === 'newChat' ? '新对话' : '默认创作'}
          </span>
          <div className="w-[1px] h-[12px] bg-[rgba(255,255,255,0.1)]" />
          <button
            onClick={onCollapse}
            className="w-[18px] h-[18px] flex items-center justify-center rounded-md hover:bg-[rgba(255,255,255,0.06)] transition-colors"
            title="收起面板"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <rect x="2" y="2" width="8" height="8" rx="2" stroke="#8b8c8f" strokeWidth="1.2" />
              <path d="M5 2v8" stroke="#8b8c8f" strokeWidth="1.2" />
            </svg>
          </button>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="px-3 pb-2">
        {/* New Chat */}
        <button
          onClick={onNewChat}
          className={`w-full h-[36px] flex items-center gap-2 px-3 rounded-xl transition-colors text-[13px] ${
            activeSubTab === 'newChat'
              ? 'bg-[rgba(255,255,255,0.1)] text-white'
              : 'bg-[rgba(255,255,255,0.04)] hover:bg-[rgba(255,255,255,0.08)] text-[#b0b1b4]'
          }`}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M3 3h8v6H3z" stroke="currentColor" strokeWidth="1.2" />
            <path d="M5 5h4M5 7h2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
          新对话
        </button>
      </div>

      <div className="px-3 pb-3">
        {/* Default Creation */}
        <button
          onClick={onCreationClick}
          className={`w-full h-[36px] flex items-center gap-2 px-3 rounded-xl transition-colors text-[13px] ${
            activeSubTab === 'creation'
              ? 'bg-[rgba(0,200,212,0.14)] text-[#00c8d4]'
              : 'bg-[rgba(0,200,212,0.08)] hover:bg-[rgba(0,200,212,0.14)] text-[#00c8d4]'
          }`}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <circle cx="7" cy="7" r="5" stroke="currentColor" strokeWidth="1.2" />
            <path d="M5 7l1.5 1.5L9 5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          默认创作
        </button>
      </div>

      {/* Search */}
      <div className="px-3 pb-2">
        <div className="relative">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
            <circle cx="6" cy="6" r="4" stroke="#6b6c70" strokeWidth="1.2" />
            <path d="M9 9l3 3" stroke="#6b6c70" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜索"
            className="w-full h-[32px] pl-9 pr-3 rounded-lg bg-[rgba(255,255,255,0.04)] text-[12px] text-white placeholder:text-[#6b6c70] outline-none border border-[rgba(255,255,255,0.06)] focus:border-[rgba(0,200,212,0.3)] transition-colors"
          />
        </div>
      </div>

      {/* Section Title */}
      <div className="px-4 pt-2 pb-1">
        <span className="text-[11px] text-[#6b6c70]">最近</span>
      </div>

      {/* History List */}
      <div className="flex-1 overflow-y-auto px-2 pb-3">
        {historyItems.map((item) => (
          <button
            key={item.id}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-[rgba(255,255,255,0.06)] transition-colors text-left group mb-0.5"
          >
            {/* Thumbnail */}
            <div
              className="w-[40px] h-[40px] rounded-xl flex-shrink-0 flex items-center justify-center"
              style={{ background: `${item.color}18` }}
            >
              <div
                className="w-[22px] h-[22px] rounded-lg"
                style={{ background: `${item.color}30` }}
              />
            </div>
            {/* Title */}
            <span className="text-[13px] text-[#b0b1b4] leading-[18px] line-clamp-2 group-hover:text-white transition-colors flex-1">
              {item.title}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

'use client';

import { useState } from 'react';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  prompt?: string;
  images?: string[];
  model?: string;
}

interface HistoryItem {
  id: string;
  title: string;
  color: string;
  timestamp: number;
  messages?: Message[];
}

interface HistoryPanelProps {
  onCollapse?: () => void;
  onNewChat?: () => void;
  onCreationClick?: () => void;
  activeSubTab?: 'newChat' | 'creation';
  conversations?: HistoryItem[];
  onSelectConversation?: (id: string) => void;
  onDeleteConversation?: (id: string) => void;
  currentConversationId?: string;
}

export default function HistoryPanel({
  onCollapse,
  onNewChat,
  onCreationClick,
  activeSubTab = 'newChat',
  conversations = [],
  onSelectConversation,
  onDeleteConversation,
  currentConversationId,
}: HistoryPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const filteredItems = conversations
    .filter(item =>
      searchQuery === '' || item.title.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => b.timestamp - a.timestamp);

  const getLatestImageUrl = (item: HistoryItem): string | null => {
    if (item.messages && item.messages.length > 0) {
      // 从后往前查找最新的有图片的助手消息
      for (let i = item.messages.length - 1; i >= 0; i--) {
        const msg = item.messages[i];
        if (msg.role === 'assistant' && msg.images && msg.images.length > 0) {
          // 返回该消息中的最后一张图片
          return msg.images[msg.images.length - 1];
        }
      }
    }
    return null;
  };

  const handleDeleteClick = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    e.preventDefault();
    setDeleteConfirmId(id);
  };

  const handleConfirmDelete = () => {
    if (deleteConfirmId) {
      onDeleteConversation?.(deleteConfirmId);
      setDeleteConfirmId(null);
    }
  };

  const handleCancelDelete = () => {
    setDeleteConfirmId(null);
  };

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
            {activeSubTab === 'newChat' ? '创作对话' : '默认创作'}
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
          新建创作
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
        <span className="text-[11px] text-[#6b6c70]">历史对话</span>
      </div>

      {/* History List */}
      <div className="flex-1 overflow-y-auto px-2 pb-3">
        {filteredItems.length === 0 && (
          <div className="flex flex-col items-center justify-center py-10">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none" className="mb-3">
              <circle cx="16" cy="16" r="10" stroke="#6b6c70" strokeWidth="1.5" />
              <path d="M16 10v6l4 2" stroke="#6b6c70" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <span className="text-[12px] text-[#6b6c70]">暂无历史对话</span>
          </div>
        )}
        {filteredItems.map((item) => {
          const latestImageUrl = getLatestImageUrl(item);
          const isActive = currentConversationId === item.id;
          const isDeleting = deleteConfirmId === item.id;

          return (
            <div
              key={item.id}
              className={`relative w-full flex items-center gap-3 px-3 py-2 rounded-xl transition-colors text-left group mb-0.5 ${
                isActive
                  ? 'bg-[rgba(255,255,255,0.1)]'
                  : 'hover:bg-[rgba(255,255,255,0.06)]'
              }`}
            >
              {/* Thumbnail - latest generated image or color placeholder */}
              <button
                onClick={() => !isDeleting && onSelectConversation?.(item.id)}
                disabled={isDeleting}
                className="flex items-center gap-3 flex-1 min-w-0"
              >
                <div
                  className="w-[40px] h-[40px] rounded-xl flex-shrink-0 overflow-hidden"
                  style={latestImageUrl ? {} : { background: `${item.color}18` }}
                >
                  {latestImageUrl ? (
                    <img
                      src={latestImageUrl}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div
                      className="w-full h-full flex items-center justify-center"
                      style={{ background: `${item.color}30` }}
                    />
                  )}
                </div>
                {/* Title */}
                <span className={`text-[13px] leading-[18px] line-clamp-2 flex-1 text-left ${
                  isActive ? 'text-white' : 'text-[#b0b1b4] group-hover:text-white'
                }`}>
                  {item.title}
                </span>
              </button>
              
              {/* Delete Button */}
              <button
                onClick={(e) => handleDeleteClick(e, item.id)}
                className="absolute top-2 right-2 w-5 h-5 flex items-center justify-center rounded opacity-0 group-hover:opacity-100 hover:bg-[rgba(255,255,255,0.12)] transition-all"
                title="删除对话"
              >
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <path d="M2 2l8 8M10 2l-8 8" stroke="#8b8c8f" strokeWidth="1.2" strokeLinecap="round" />
                </svg>
              </button>

              {/* Delete Confirmation Dialog */}
              {isDeleting && (
                <div className="absolute inset-0 z-10 flex items-center justify-center bg-[rgba(0,0,0,0.6)] rounded-xl backdrop-blur-[2px]">
                  <div className="bg-[#2a2a2e] rounded-lg p-3 mx-2 shadow-lg border border-[rgba(255,255,255,0.08)]">
                    <p className="text-[12px] text-white mb-2.5">确认删除该对话？</p>
                    <div className="flex gap-2">
                      <button
                        onClick={handleCancelDelete}
                        className="flex-1 h-7 rounded-lg text-[12px] bg-[rgba(255,255,255,0.06)] text-[#b0b1b4] hover:bg-[rgba(255,255,255,0.1)] transition-colors"
                      >
                        取消
                      </button>
                      <button
                        onClick={handleConfirmDelete}
                        className="flex-1 h-7 rounded-lg text-[12px] bg-[#ef4444] text-white hover:bg-[#dc2626] transition-colors"
                      >
                        删除
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

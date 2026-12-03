'use client';

import { useState, useEffect } from 'react';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  prompt?: string;
  images?: string[];
  model?: string;
}

interface Conversation {
  id: string;
  title: string;
  color: string;
  timestamp: number;
  messages: Message[];
}

interface ImageGroup {
  date: string;
  dateKey: string;
  items: { url: string; prompt?: string; conversationId: string; messageId: string }[];
}

interface FavoriteItem {
  url: string;
  title: string;
  timestamp: number;
}

// 按日期分组图片
const groupImagesByDate = (conversations: Conversation[]): ImageGroup[] => {
  const imageMap = new Map<string, { date: string; items: { url: string; prompt?: string; conversationId: string; messageId: string }[] }>();
  
  conversations.forEach(conv => {
    conv.messages.forEach(msg => {
      if (msg.role === 'assistant' && msg.images && msg.images.length > 0) {
        const date = new Date(conv.timestamp);
        const dateKey = date.toISOString().split('T')[0];
        const dateLabel = date.toLocaleDateString('zh-CN', { 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        });
        
        if (!imageMap.has(dateKey)) {
          imageMap.set(dateKey, { date: dateLabel, items: [] });
        }
        
        msg.images.forEach(imageUrl => {
          imageMap.get(dateKey)!.items.push({
            url: imageUrl,
            prompt: conv.messages.find(m => m.role === 'user')?.prompt,
            conversationId: conv.id,
            messageId: msg.id,
          });
        });
      }
    });
  });
  
  const groups: ImageGroup[] = [];
  imageMap.forEach((value, key) => {
    groups.push({ date: value.date, dateKey: key, items: value.items });
  });
  
  return groups.sort((a, b) => {
    return b.dateKey.localeCompare(a.dateKey);
  });
};

export default function AssetsTab() {
  const [activeTab, setActiveTab] = useState<'history' | 'favorites'>('history');
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [batchMode, setBatchMode] = useState(false);
  const [selectedAssets, setSelectedAssets] = useState<Set<string>>(new Set());
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

  useEffect(() => {
    const convStr = localStorage.getItem('conversations');
    if (convStr) {
      try {
        const convs = JSON.parse(convStr);
        setConversations(convs);
        setExpandedGroups(new Set(convs.length > 0 ? [new Date(convs[0].timestamp).toISOString().split('T')[0]] : []));
      } catch {}
    }
    // Load favorites
    const favStr = localStorage.getItem('favorites');
    if (favStr) {
      try {
        setFavorites(JSON.parse(favStr));
      } catch {}
    }
  }, []);

  // Listen for favorites changes
  useEffect(() => {
    const handleFavoritesChange = () => {
      const favStr = localStorage.getItem('favorites');
      if (favStr) {
        try {
          setFavorites(JSON.parse(favStr));
        } catch {}
      } else {
        setFavorites([]);
      }
    };
    window.addEventListener('favoritesChanged', handleFavoritesChange);
    window.addEventListener('storage', handleFavoritesChange);
    return () => {
      window.removeEventListener('favoritesChanged', handleFavoritesChange);
      window.removeEventListener('storage', handleFavoritesChange);
    };
  }, []);

  const imageGroups = groupImagesByDate(conversations);

  const toggleSelect = (id: string) => {
    const next = new Set(selectedAssets);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedAssets(next);
  };

  const toggleGroup = (date: string) => {
    const next = new Set(expandedGroups);
    if (next.has(date)) {
      next.delete(date);
    } else {
      next.add(date);
    }
    setExpandedGroups(next);
  };

  const getVisibleItems = (items: ImageGroup['items'], date: string) => {
    if (expandedGroups.has(date)) return items;
    return items.slice(0, 12);
  };

  return (
    <div className="flex-1 flex flex-col h-full" style={{ background: '#0F0F12' }}>
      {/* Header with Tabs */}
      <div className="flex items-center justify-between px-6 pt-4 pb-2">
        <div className="flex items-center gap-6">
          <button
            onClick={() => setActiveTab('history')}
            className={`text-[18px] font-medium transition-colors ${
              activeTab === 'history' ? 'text-white' : 'text-[#6b6c70] hover:text-[#8b8c8f]'
            }`}
          >
            生成历史
          </button>
          <button
            onClick={() => setActiveTab('favorites')}
            className={`text-[18px] font-medium transition-colors ${
              activeTab === 'favorites' ? 'text-white' : 'text-[#6b6c70] hover:text-[#8b8c8f]'
            }`}
          >
            我的收藏
          </button>
        </div>

        <div className="flex items-center gap-2">
          {/* Batch Operation */}
          <button
            onClick={() => { setBatchMode(!batchMode); setSelectedAssets(new Set()); }}
            className={`flex items-center gap-1.5 px-3 h-[32px] rounded-lg text-[13px] transition-colors ${
              batchMode
                ? 'bg-[rgba(0,200,212,0.12)] text-[#00c8d4]'
                : 'bg-[rgba(255,255,255,0.06)] text-[#b0b1b4] hover:bg-[rgba(255,255,255,0.1)]'
            }`}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <rect x="2" y="2" width="10" height="10" rx="2" stroke="currentColor" strokeWidth="1.2" />
              {batchMode && (
                <path d="M4.5 7l2 2 3-3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
              )}
            </svg>
            批量操作
          </button>
        </div>
      </div>

      {/* Batch toolbar */}
      {batchMode && selectedAssets.size > 0 && (
        <div className="mx-6 mb-2 px-4 h-[36px] rounded-lg bg-[rgba(0,200,212,0.08)] flex items-center gap-3 text-[13px] text-[#00c8d4]">
          <span>已选择 {selectedAssets.size} 项</span>
          <div className="flex items-center gap-3">
            <button className="hover:text-white transition-colors">下载</button>
            <button className="hover:text-white transition-colors">删除</button>
          </div>
        </div>
      )}

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto px-6 pb-6">
        {activeTab === 'history' ? (
          // 生成历史
          imageGroups.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20">
              <svg width="48" height="48" viewBox="0 0 48 48" fill="none" className="mb-4">
                <rect x="8" y="8" width="32" height="32" rx="4" stroke="#6b6c70" strokeWidth="2" />
                <circle cx="18" cy="18" r="4" stroke="#6b6c70" strokeWidth="1.5" />
                <path d="M8 32l10-10 8 8 6-6 8 8" stroke="#6b6c70" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <p className="text-[14px] text-[#6b6c70]">暂无生成图片</p>
              <p className="text-[12px] text-[#6b6c70] mt-1">在生成模块创建对话后，生成的图片会显示在这里</p>
            </div>
          ) : (
            imageGroups.map((group) => {
              const visibleItems = getVisibleItems(group.items, group.dateKey);
              const hasMore = group.items.length > 12;
              const isExpanded = expandedGroups.has(group.dateKey);

              return (
                <div key={group.dateKey} className="mb-6">
                  <h3 className="text-[16px] font-medium text-white mb-3">{group.date}</h3>
                  <div className="grid grid-cols-4 gap-1.5">
                    {visibleItems.map((item, i) => {
                      const assetId = `${group.dateKey}-${item.messageId}-${i}`;
                      return (
                        <div
                          key={assetId}
                          className="relative aspect-square rounded-lg overflow-hidden bg-[#1a1b1e] group cursor-pointer"
                          onClick={() => batchMode && toggleSelect(assetId)}
                        >
                          <img
                            src={item.url}
                            alt={item.prompt || '生成的图片'}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.style.display = 'none';
                            }}
                          />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors" />
                          {batchMode && (
                            <div className="absolute top-2 left-2 w-[18px] h-[18px] rounded-[4px] border-[1.5px] border-white/60 flex items-center justify-center" style={{
                              background: selectedAssets.has(assetId) ? 'rgba(0,200,212,0.8)' : 'rgba(0,0,0,0.3)',
                              borderColor: selectedAssets.has(assetId) ? '#00c8d4' : 'rgba(255,255,255,0.5)',
                            }}>
                              {selectedAssets.has(assetId) && (
                                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                                  <path d="M3 6l2.5 2.5L9 4" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  {hasMore && (
                    <button
                      onClick={() => toggleGroup(group.dateKey)}
                      className="mt-3 h-[32px] px-4 rounded-lg bg-[rgba(255,255,255,0.06)] hover:bg-[rgba(255,255,255,0.1)] transition-colors text-[12px] text-[#8b8c8f] flex items-center gap-1.5"
                    >
                      {isExpanded ? '收起' : `展开更多 (${group.items.length - 12}项)`}
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className={`transition-transform ${isExpanded ? 'rotate-180' : ''}`}>
                        <path d="M3 4.5l3 3 3-3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                      </svg>
                    </button>
                  )}
                </div>
              );
            })
          )
        ) : (
          // 我的收藏
          favorites.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20">
              <svg width="48" height="48" viewBox="0 0 48 48" fill="none" className="mb-4">
                <path d="M24 8l5.5 11.5L42 21l-9 8.5L35 42 24 36l-11 6 2-12.5L6 21l12.5-1.5L24 8z" stroke="#6b6c70" strokeWidth="2" strokeLinejoin="round" />
              </svg>
              <p className="text-[14px] text-[#6b6c70]">暂无收藏</p>
              <p className="text-[12px] text-[#6b6c70] mt-1">点击图片上的收藏按钮，即可收藏到这里</p>
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-1.5">
              {favorites.map((item, i) => {
                const assetId = `fav-${i}`;
                return (
                  <div
                    key={assetId}
                    className="relative aspect-square rounded-lg overflow-hidden bg-[#1a1b1e] group cursor-pointer"
                    onClick={() => batchMode && toggleSelect(assetId)}
                  >
                    <img
                      src={item.url}
                      alt={item.title || '收藏的图片'}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                      }}
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors" />
                    {batchMode && (
                      <div className="absolute top-2 left-2 w-[18px] h-[18px] rounded-[4px] border-[1.5px] border-white/60 flex items-center justify-center" style={{
                        background: selectedAssets.has(assetId) ? 'rgba(0,200,212,0.8)' : 'rgba(0,0,0,0.3)',
                        borderColor: selectedAssets.has(assetId) ? '#00c8d4' : 'rgba(255,255,255,0.5)',
                      }}>
                        {selectedAssets.has(assetId) && (
                          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                            <path d="M3 6l2.5 2.5L9 4" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )
        )}
      </div>
    </div>
  );
}

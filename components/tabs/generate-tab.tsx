'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import GenerationComponent from '@/components/generation-component';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  prompt?: string;
  images?: string[];
  ratio?: string;
  count?: number;
  resolution?: string;
  referenceImageUrl?: string;
  error?: string;
  model?: string;
}

interface ImageItem {
  url: string;
  title: string;
  prompt: string;
  model?: string;
  ratio?: string;
}

interface GenerateTabProps {
  modeSwitch?: React.ReactNode;
  onNavigateToAssets?: () => void;
  initialData?: { prompt: string; images: string[]; messages?: Message[]; ratio?: string; count?: number; resolution?: string; referenceImageUrl?: string; modelKey?: string } | null;
  currentConversationId?: string | null;
  onConversationCreated?: (id: string, messages: Message[]) => void;
  onConversationUpdated?: (id: string, messages: Message[], title?: string) => void;
}

interface ImagePreviewModalProps {
  imageUrl: string;
  prompt?: string;
  modelName?: string;
  ratio?: string;
  onClose: () => void;
  onFavorite: (imageUrl: string, prompt: string, model?: string, ratio?: string) => void;
  isFavorite: boolean;
  onEdit?: (prompt: string, imageUrl: string) => void;
  onRegenerate?: (prompt: string) => void;
}

function ImagePreviewModal({ imageUrl, prompt, modelName, ratio, onClose, onFavorite, isFavorite, onEdit, onRegenerate }: ImagePreviewModalProps) {
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = 'auto';
    };
  }, []);

  const handleDownload = () => {
    try {
      // 创建临时a标签触发下载
      const a = document.createElement('a');
      a.href = imageUrl;
      a.download = `generated-image-${Date.now()}.png`;
      a.target = '_blank';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (error) {
      console.error('下载失败:', error);
    }
  };

  const handleFavorite = () => {
    onFavorite(imageUrl, prompt || '', modelName, ratio);
  };

  const handleEdit = () => {
    if (prompt) {
      onEdit?.(prompt, imageUrl);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/90" />
      
      {/* Main Content */}
      <div
        className="relative w-full h-full flex"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 left-4 z-10 w-8 h-8 rounded-full bg-[rgba(255,255,255,0.1)] flex items-center justify-center text-white hover:bg-[rgba(255,255,255,0.2)] transition-colors"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>

        {/* Left - Image */}
        <div className="flex-1 flex items-center justify-center p-8">
          <img
            src={imageUrl}
            alt="preview"
            className="max-w-full max-h-full object-contain rounded-lg"
          />
        </div>

        {/* Right - Info Panel */}
        <div className="w-[400px] bg-[#15161A] flex flex-col border-l border-[rgba(255,255,255,0.08)] overflow-y-auto">
          {/* Top Actions */}
          <div className="flex items-center justify-between p-4 border-b border-[rgba(255,255,255,0.08)]">
            <button
              onClick={handleDownload}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[rgba(255,255,255,0.08)] text-[13px] text-white hover:bg-[rgba(255,255,255,0.12)] transition-colors"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M8 3v7M4 7l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              下载
            </button>
            <div className="flex items-center gap-3">
              <button
                onClick={handleFavorite}
                className={`transition-colors ${isFavorite ? 'text-[#fbbf24]' : 'text-[#8b8c8f] hover:text-white'}`}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill={isFavorite ? 'currentColor' : 'none'}>
                  <path d="M8 2.5L9.5 5.5L12.8 6L10.4 8.3L11 11.6L8 10L5 11.6L5.6 8.3L3.2 6L6.5 5.5L8 2.5Z" stroke="currentColor" strokeWidth="1.2" />
                </svg>
              </button>
            </div>
          </div>

          {/* Prompt Section */}
          {prompt && (
            <div className="p-4 border-b border-[rgba(255,255,255,0.08)]">
              <h3 className="text-[13px] text-[#8b8c8f] mb-2">图片提示词</h3>
              <p className="text-[13px] text-[#e0e0e0] leading-relaxed whitespace-pre-wrap">
                {prompt}
              </p>
            </div>
          )}

          {/* Parameters */}
          <div className="p-4 border-b border-[rgba(255,255,255,0.08)]">
            <div className="flex items-center gap-3 text-[12px] text-[#8b8c8f]">
              <span>{modelName || '未知模型'}</span>
              <span>·</span>
              <span>{ratio || '未知比例'}</span>
              <span>·</span>
              <span>2K</span>
              <span>·</span>
              <span className="flex items-center gap-1">
                详细信息
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <circle cx="6" cy="6" r="5" stroke="currentColor" strokeWidth="1" />
                  <text x="6" y="8" textAnchor="middle" fontSize="6" fill="currentColor">i</text>
                </svg>
              </span>
            </div>
          </div>

          {/* Bottom Actions */}
          <div className="p-4 border-t border-[rgba(255,255,255,0.08)] grid grid-cols-2 gap-2">
            <button
              onClick={handleEdit}
              className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-[#1a1b1e] text-[13px] text-white hover:bg-[#25272c] transition-colors"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
              重新编辑
            </button>
            <button
              onClick={() => prompt && onRegenerate?.(prompt)}
              className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-[#1a1b1e] text-[13px] text-white hover:bg-[#25272c] transition-colors"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
              再次生成
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function GenerateTab({
  modeSwitch,
  onNavigateToAssets,
  initialData,
  currentConversationId,
  onConversationCreated,
  onConversationUpdated,
}: GenerateTabProps) {
  const [messages, setMessages] = useState<Message[]>(() => {
    if (initialData?.messages && initialData.messages.length > 0) {
      return initialData.messages;
    }
    if (initialData && initialData.images.length > 0) {
      return [
        { id: '1', role: 'user', prompt: initialData.prompt },
        { id: '2', role: 'assistant', images: initialData.images },
      ];
    }
    return [];
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const isGeneratingRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const [previewImage, setPreviewImage] = useState<{ url: string; prompt?: string; modelName?: string; ratio?: string } | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [bottomInputExpanded, setBottomInputExpanded] = useState(false);
  const [editPrompt, setEditPrompt] = useState<string | null>(null);
  const [editReferenceImage, setEditReferenceImage] = useState<string | null>(null);
  const [currentModelKey, setCurrentModelKey] = useState<string>('doubao-seedream-5-0-260128');
  const [modelNameMap, setModelNameMap] = useState<Record<string, string>>({});
  const lastApiError = useRef<string | null>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const favStr = localStorage.getItem('favorites');
    if (favStr) {
      try {
        const favData = JSON.parse(favStr);
        const urls = Array.isArray(favData) 
          ? favData.map((item: any) => typeof item === 'string' ? item : item.url)
          : [];
        setFavorites(urls);
      } catch {}
    }
    // 加载模型列表，建立 key -> name 映射
    fetch('/api/models?category=image')
      .then(res => res.ok ? res.json() : { data: [] })
      .then(data => {
        const map: Record<string, string> = {};
        for (const m of (data.data || [])) {
          map[m.key] = m.name;
        }
        setModelNameMap(map);
      })
      .catch(() => {});
  }, []);

  const handleToggleFavorite = async (imageUrl: string, prompt: string, model?: string, ratio?: string) => {
    const isFav = favorites.includes(imageUrl);
    const next = isFav ? favorites.filter(f => f !== imageUrl) : [...favorites, imageUrl];
    
    // Get current user info
    const userStr = localStorage.getItem('user');
    let userId: string | null = null;
    let isAdmin = false;
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        userId = user.id;
        isAdmin = user.role === 'ADMIN';
      } catch {}
    }
    
    // Update state
    setFavorites(next);
    
    // Store full image objects in localStorage for favorites tab
    const favObjects = next.map(url => {
      // Find the prompt for this URL from existing favorites or use the current prompt
      const existingFavStr = localStorage.getItem('favorites');
      let existingPrompt = prompt;
      if (existingFavStr) {
        try {
          const existingFavs = JSON.parse(existingFavStr);
          const existing = existingFavs.find((f: any) => f.url === url);
          if (existing && existing.prompt) {
            existingPrompt = existing.prompt;
          }
        } catch {}
      }
      return {
        url,
        title: existingPrompt ? existingPrompt.substring(0, 30) + (existingPrompt.length > 30 ? '...' : '') : '收藏图片',
        prompt: existingPrompt,
        model: model || '未知模型',
        ratio: ratio || '未知比例',
      };
    });
    
    localStorage.setItem('favorites', JSON.stringify(favObjects));
    
    // Save collected images with prompts to discovery section
    if (!isFav) {
      const collectedStr = localStorage.getItem('collectedImages');
      let collected: ImageItem[] = [];
      if (collectedStr) {
        try {
          collected = JSON.parse(collectedStr);
        } catch {}
      }
      
      const exists = collected.some(img => img.url === imageUrl);
      if (!exists) {
        const newCollected: ImageItem = {
          url: imageUrl,
          title: prompt ? prompt.substring(0, 30) + (prompt.length > 30 ? '...' : '') : '收藏图片',
          prompt,
          model: model || '未知模型',
          ratio: ratio || '未知比例',
        };
        collected.unshift(newCollected);
        localStorage.setItem('collectedImages', JSON.stringify(collected));
        
        // 如果是管理员，同步保存到数据库（所有用户可见）
        if (isAdmin && userId) {
          try {
            await fetch('/api/collected-images', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                url: imageUrl,
                title: newCollected.title,
                prompt,
                model: newCollected.model,
                ratio: newCollected.ratio,
                userId,
              }),
            });
          } catch (error) {
            console.error('Failed to save collected image to database:', error);
          }
        }
      }
    } else {
      const collectedStr = localStorage.getItem('collectedImages');
      if (collectedStr) {
        try {
          let collected: ImageItem[] = JSON.parse(collectedStr);
          collected = collected.filter(img => img.url !== imageUrl);
          localStorage.setItem('collectedImages', JSON.stringify(collected));
          
          // 如果是管理员，同步从数据库删除
          if (isAdmin && userId) {
            try {
              const response = await fetch('/api/collected-images');
              if (response.ok) {
                const data = await response.json();
                const itemToDelete = data.data.find((item: any) => item.url === imageUrl);
                if (itemToDelete) {
                  await fetch(`/api/collected-images?id=${itemToDelete.id}&userId=${userId}`, {
                    method: 'DELETE',
                  });
                }
              }
            } catch (error) {
              console.error('Failed to delete collected image from database:', error);
            }
          }
        } catch {}
      }
    }
    
    // Dispatch custom event to notify other components
    window.dispatchEvent(new CustomEvent('favoritesChanged'));
    window.dispatchEvent(new CustomEvent('collectedImagesChanged'));
  };

  const isImageFavorite = (imageUrl: string) => favorites.includes(imageUrl);

  // Use ref to track current messages to avoid stale closure issues
  const messagesRef = useRef<Message[]>([]);
  
  // Keep messagesRef in sync
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // 提取对话历史用于上下文记忆（最多保留最近5轮对话）
  const getConversationHistory = useCallback(() => {
    const history: { role: string; prompt?: string }[] = [];
    const msgs = messagesRef.current;
    // 只取最近10条消息（5轮对话）
    const recentMsgs = msgs.slice(-10);
    for (const m of recentMsgs) {
      if (m.role === 'user' && m.prompt) {
        history.push({ role: 'user', prompt: m.prompt });
      } else if (m.role === 'assistant') {
        history.push({ role: 'assistant', prompt: m.images ? `${m.images.length}张图片已生成` : undefined });
      }
    }
    return history;
  }, []);

  const handleEditPrompt = (prompt: string, imageUrl?: string) => {
    setEditPrompt(prompt);
    setEditReferenceImage(imageUrl || null);
    setBottomInputExpanded(true);
    setPreviewImage(null);
  };

  const callImageAPI = async (prompt: string, ratio?: string, count?: number, resolution?: string, referenceImageUrl?: string, conversationHistory?: { role: string; prompt?: string }[], model?: string): Promise<string[]> => {
    console.log('GenerateTab: Calling image API (via proxy) for prompt:', prompt, 'ratio:', ratio, 'count:', count, 'resolution:', resolution, 'model:', model, 'referenceImage:', !!referenceImageUrl, 'history:', conversationHistory?.length || 0);
    // 创建新的 AbortController
    const controller = new AbortController();
    abortControllerRef.current = controller;
    lastApiError.current = null;
    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, count: count ?? 2, ratio, resolution, referenceImageUrl, conversationHistory, model: model || currentModelKey }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        console.error('GenerateTab: proxy API error', response.status, err);
        lastApiError.current = err.error || `API 请求失败 (${response.status})`;
        return [];
      }

      const data = await response.json();
      const images: string[] = data.images || [];
      console.log('GenerateTab: Total images:', images.length);
      return images;
    } catch (error: any) {
      if (error?.name === 'AbortError') {
        console.log('GenerateTab: API call aborted by user');
        lastApiError.current = null;
        return [];
      }
      console.error('GenerateTab: API call failed:', error);
      lastApiError.current = '网络请求失败，请检查网络连接';
      return [];
    } finally {
      abortControllerRef.current = null;
    }
  };

  const handleRegeneratePrompt = async (prompt: string) => {
    console.log('GenerateTab: handleRegeneratePrompt called');
    setPreviewImage(null);
    
    // 立即在原对话中添加用户消息和 loading 状态的助手消息
    const userMsg: Message = { id: Date.now().toString(), role: 'user', prompt };
    const loadingMsg: Message = { id: (Date.now() + 1).toString(), role: 'assistant' };
    const updatedWithLoading = [...messagesRef.current, userMsg, loadingMsg];
    setMessages(updatedWithLoading);
    
    // 滚动到底部
    setTimeout(() => {
      if (chatContainerRef.current) {
        chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
      }
    }, 100);
    
    try {
      setIsGenerating(true);
      isGeneratingRef.current = true;
      const history = getConversationHistory();
      const allImages = await callImageAPI(prompt, undefined, undefined, undefined, undefined, history, currentModelKey);
      
      // 更新 loading 消息为实际图片
      setMessages(prev => {
        const updated = [...prev];
        const lastIdx = updated.length - 1;
        if (lastIdx >= 0 && updated[lastIdx].role === 'assistant') {
          updated[lastIdx] = { ...updated[lastIdx], images: allImages, model: currentModelKey, error: allImages.length === 0 ? (lastApiError.current || undefined) : undefined };
        }
        return updated;
      });
      
      // 通知父组件更新对话
      const convId = currentConversationId || Date.now().toString();
      setTimeout(() => {
        setMessages(currentMessages => {
          notifyParentWithId(currentMessages, convId);
          return currentMessages;
        });
      }, 0);
    } catch (error) {
      console.error('GenerateTab: Regeneration failed:', error);
      // 移除 loading 消息
      setMessages(prev => prev.filter(m => m.id !== loadingMsg.id));
    } finally {
      setIsGenerating(false);
      isGeneratingRef.current = false;
    }
  };

  // When initialData or currentConversationId changes, update messages and decide whether to trigger API
  useEffect(() => {
    const hasMessages = !!(initialData?.messages && initialData.messages.length > 0);
    const hasExistingImages = initialData?.messages?.some(m => 
      m.role === 'assistant' && m.images && m.images.length > 0
    ) || (initialData?.images && initialData.images.length > 0);
    
    console.log('GenerateTab: useEffect triggered, hasMessages:', hasMessages, 'hasImages:', hasExistingImages, 'convId:', currentConversationId);
    
    // 情况1：历史对话（从存储加载）- 有完整的消息记录，直接展示，不触发API
    if (hasMessages && initialData.messages) {
      console.log('GenerateTab: Loading historical conversation from storage with', initialData.messages.length, 'messages');
      // 修复：历史对话中不应有 loading 状态，将 undefined/null images 转为空数组（错误态）
      // 但如果当前正在生成中，则保留 loading 状态
      const sanitizedMessages = initialData.messages.map(m => {
        if (m.role === 'assistant' && (m.images === undefined || m.images === null) && !isGeneratingRef.current) {
          return { ...m, images: [] };
        }
        return m;
      });
      setMessages(sanitizedMessages);
      console.log('GenerateTab: Historical conversation loaded from storage, skipping API generation');
      return;
    } 
    
    // 情况2：有预生成图片的对话（如灵感跳转时已生成）- 直接展示，不触发API
    if (hasExistingImages && initialData) {
      console.log('GenerateTab: Has pre-generated images, setting messages without API');
      setMessages([
        { id: '1', role: 'user', prompt: initialData.prompt || '' },
        { id: '2', role: 'assistant', images: initialData.images || [] },
      ]);
      return;
    }
    
    // 情况3：新对话（从灵感跳转 / 数据库加载后无图片）- 触发API生成
    if (initialData?.prompt && !hasMessages && !hasExistingImages) {
      console.log('GenerateTab: New conversation, triggering API...');
      const prompt = initialData.prompt;
      const ratio = initialData.ratio;
      const count = initialData.count;
      const resolution = initialData.resolution;
      const referenceImageUrl = initialData.referenceImageUrl;
      const modelKey = initialData.modelKey || currentModelKey;
      const capturedConvId = currentConversationId; // 捕获当前 convId（由 handleNavigateToGenerate 设置）

      // 更新当前模型状态
      if (initialData.modelKey) {
        setCurrentModelKey(initialData.modelKey);
      }

      // 不设置 images 字段 → undefined → 渲染层识别为 loading
      setMessages([
        { id: '1', role: 'user', prompt, referenceImageUrl },
        { id: '2', role: 'assistant', ratio, model: modelKey },
      ]);

      setIsGenerating(true);
      isGeneratingRef.current = true;
      const history = getConversationHistory();
      callImageAPI(prompt, ratio, count, resolution, referenceImageUrl, history, modelKey).then(allImages => {
        console.log('GenerateTab: API completed with', allImages.length, 'images');
        const finalImages = allImages.length > 0 ? allImages : [];
        setMessages(prev => {
          const updated = [...prev];
          if (updated.length > 0 && updated[updated.length - 1].role === 'assistant') {
            updated[updated.length - 1] = { ...updated[updated.length - 1], images: finalImages, model: modelKey, error: finalImages.length === 0 ? (lastApiError.current || undefined) : undefined };
          }
          return updated;
        });
        if (capturedConvId) {
          const updatedMsgs: Message[] = [
            { id: '1', role: 'user', prompt, referenceImageUrl },
            { id: '2', role: 'assistant', images: finalImages, ratio, count, resolution, referenceImageUrl, model: modelKey },
          ];
          onConversationUpdated?.(capturedConvId, updatedMsgs, prompt.substring(0, 50));
        }
      }).catch(err => {
        console.error('GenerateTab: API failed:', err);
        setMessages(prev => {
          const updated = [...prev];
          if (updated.length > 0 && updated[updated.length - 1].role === 'assistant') {
            updated[updated.length - 1] = { ...updated[updated.length - 1], images: [], model: currentModelKey, error: lastApiError.current || undefined }; // [] = 错误态
          }
          return updated;
        });
      }).finally(() => {
        setIsGenerating(false);
        isGeneratingRef.current = false;
      });
    } else if (!currentConversationId && !initialData?.prompt) {
      // 情况4：空状态 - 清空消息
      console.log('GenerateTab: Empty state, clearing messages');
      setMessages([]);
    }
  }, [initialData, currentConversationId]);

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsGenerating(false);
    isGeneratingRef.current = false;
    // 将最后一条 loading 助手消息标记为空数组（终止态）
    setMessages(prev => {
      if (prev.length > 0 && prev[prev.length - 1].role === 'assistant' && prev[prev.length - 1].images === undefined) {
        const updated = [...prev];
        updated[updated.length - 1] = { ...updated[updated.length - 1], images: [] };
        return updated;
      }
      return prev;
    });
  };

  const triggerGeneration = async (prompt: string, convId?: string, ratio?: string, count?: number, resolution?: string, referenceImageUrl?: string, model?: string) => {
    console.log('GenerateTab: triggerGeneration called for prompt:', prompt, 'convId:', convId, 'ratio:', ratio, 'count:', count, 'resolution:', resolution, 'model:', model);
    setIsGenerating(true);
    isGeneratingRef.current = true;
    const targetConvId = convId || currentConversationId;

    try {
      const history = getConversationHistory();
      const allImages = await callImageAPI(prompt, ratio, count, resolution, referenceImageUrl, history, model);
      console.log('GenerateTab: Total generated images:', allImages.length);

      // 更新消息状态（在 setState 外收集 updatedMessages，避免在 updater 内做副作用）
      let updatedMessages: Message[] = [];
      setMessages(prev => {
        if (prev.length > 0 && prev[prev.length - 1].role === 'assistant') {
          const updated = [...prev];
          updated[updated.length - 1] = { ...updated[updated.length - 1], images: allImages, model: model || currentModelKey, ratio, count, resolution, error: allImages.length === 0 ? (lastApiError.current || undefined) : undefined };
          updatedMessages = updated;
          return updated;
        }
        return prev;
      });

      // 在 setState 外面通知父组件
      if (targetConvId && updatedMessages.length > 0) {
        notifyParentWithId(updatedMessages, targetConvId);
      }
    } catch (error) {
      console.error('GenerateTab: Error generating images:', error);
      setMessages(prev => {
        if (prev.length > 0 && prev[prev.length - 1].role === 'assistant') {
          const updated = [...prev];
          updated[updated.length - 1] = { ...updated[updated.length - 1], images: [], model: model || currentModelKey, error: lastApiError.current || undefined };  // [] = 错误态
          return updated;
        }
        return prev;
      });
    } finally {
      setIsGenerating(false);
      isGeneratingRef.current = false;
    }
  };

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  const notifyParentWithId = useCallback((updatedMessages: Message[], convId: string) => {
    const title = updatedMessages.find(m => m.role === 'user')?.prompt?.substring(0, 50) || '对话';
    onConversationUpdated?.(convId, updatedMessages, title);
  }, [onConversationUpdated]);

  const notifyParent = useCallback((updatedMessages: Message[]) => {
    if (currentConversationId) {
      onConversationUpdated?.(currentConversationId, updatedMessages, updatedMessages[0]?.prompt);
    }
  }, [currentConversationId, onConversationUpdated]);

  const handleNewGeneration = async (value: string, images: string[]) => {
    console.log('GenerateTab: handleNewGeneration called', { value, imagesCount: images.length });
    const userMsg: Message = { id: Date.now().toString(), role: 'user', prompt: value };
    const assistantMsg: Message = { id: (Date.now() + 1).toString(), role: 'assistant', images };
    const updated = [...messagesRef.current, userMsg, assistantMsg];

    // 先更新消息，再在外部调用副作用（避免在 setState updater 中触发副作用）
    setMessages(updated);

    if (currentConversationId) {
      console.log('GenerateTab: updating existing conversation');
      notifyParentWithId(updated, currentConversationId);
    } else {
      const convId = Date.now().toString();
      console.log('GenerateTab: creating new conversation:', convId);
      onConversationCreated?.(convId, updated);
    }

    // Scroll to bottom after adding messages
    setTimeout(() => {
      if (chatContainerRef.current) {
        chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
      }
    }, 100);
  };

  const handleGenerateAndNavigate = async (data: { prompt: string; images: string[]; ratio?: string; count?: number; resolution?: string; referenceImageUrl?: string; modelKey?: string }) => {
    console.log('GenerateTab: handleGenerateAndNavigate called', { prompt: data.prompt, imagesCount: data.images.length, modelKey: data.modelKey });
    setEditPrompt(null);
    setEditReferenceImage(null);
    setBottomInputExpanded(false);

    // 更新当前模型
    if (data.modelKey) {
      setCurrentModelKey(data.modelKey);
    }
    
    // If images are already provided, update the last message
    if (data.images.length > 0) {
      console.log('GenerateTab: updating last message with', data.images.length, 'images');
      setMessages(prev => {
        const updated = [...prev];
        for (let i = updated.length - 1; i >= 0; i--) {
          const msg = updated[i];
          if (msg && msg.role === 'assistant' && (!msg.images || msg.images.length === 0)) {
            updated[i] = { ...msg, images: data.images };
            break;
          }
        }
        return updated;
      });
      const convId = currentConversationId || Date.now().toString();
      setTimeout(() => {
        setMessages(currentMessages => {
          notifyParentWithId(currentMessages, convId);
          return currentMessages;
        });
      }, 0);
    } else if (data.prompt) {
      // 追加用户消息和 loading 助手消息（images: undefined = loading 态）
      console.log('GenerateTab: adding user message and loading state, then triggering generation');
      const userMsg: Message = { id: Date.now().toString(), role: 'user', prompt: data.prompt, referenceImageUrl: data.referenceImageUrl };
      const loadingMsg: Message = { id: (Date.now() + 1).toString(), role: 'assistant', ratio: data.ratio, count: data.count, resolution: data.resolution, referenceImageUrl: data.referenceImageUrl, model: data.modelKey || currentModelKey };

      // 如果已有对话，复用当前 convId；否则创建新对话
      const existingConvId = currentConversationId;
      const convId = existingConvId || Date.now().toString();
      const newMessages = [...messagesRef.current, userMsg, loadingMsg];

      // 先设置生成状态，防止 useEffect 清理 loading 状态
      setIsGenerating(true);
      isGeneratingRef.current = true;

      // 先设置状态，再在外部触发副作用（避免在 setState updater 中触发导致 Strict Mode 双调用问题）
      setMessages(newMessages);

      if (existingConvId) {
        // 追加到已有对话，只更新，不新建
        onConversationUpdated?.(existingConvId, newMessages, data.prompt.substring(0, 50));
      } else {
        // 首次对话，新建
        onConversationCreated?.(convId, newMessages);
      }

      // Trigger the actual API generation
      setTimeout(() => {
        triggerGeneration(data.prompt, convId, data.ratio, data.count, data.resolution, data.referenceImageUrl, data.modelKey || currentModelKey);
      }, 100);
    }
  };

  const hasContent = messages.length > 0;

  if (hasContent) {
    return (
      <div className="flex-1 flex" style={{ background: '#0F0F12', height: '100vh', overflow: 'hidden' }}>
        {/* 主内容区 */}
        <div className="flex-1 flex flex-col overflow-hidden relative">
          {/* 顶部工具栏 */}
          <div className="flex items-center justify-between px-6 py-3 flex-shrink-0">
            <div className="flex items-center gap-2">
              <h2 className="text-[18px] text-white font-medium">今天</h2>{modeSwitch}
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={onNavigateToAssets}
                className="flex items-center gap-1.5 h-[32px] px-3 rounded-lg bg-[rgba(255,255,255,0.06)] hover:bg-[rgba(255,255,255,0.1)] transition-colors text-[13px] text-[#b0b1b4]"
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <rect x="1" y="1" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.2" />
                  <path d="M1 5h12" stroke="currentColor" strokeWidth="1.2" />
                </svg>
                资产库
              </button>
            </div>
          </div>

          {/* 聊天内容区域 */}
          <div ref={chatContainerRef} className="flex-1 overflow-y-auto px-6 pb-4">
            {messages.map((msg, msgIndex) => {
              const userPrompt = msg.role === 'assistant' 
                ? messages.slice(0, msgIndex).reverse().find(m => m.role === 'user')?.prompt
                : undefined;

              return (
              <div key={msg.id} className="mb-8">
                {msg.role === 'user' && msg.prompt && (
                  <div className="flex justify-end mb-4">
                    <div className="px-4 py-2.5 rounded-2xl bg-[rgba(255,255,255,0.08)] text-[14px] text-white max-w-[400px]">
                      {/* 参考图显示在提示词上方 */}
                      {msg.referenceImageUrl && (
                        <div className="mb-3">
                          <div className="relative rounded-xl overflow-hidden" style={{ maxHeight: 200 }}>
                            <img
                              src={msg.referenceImageUrl}
                              alt="参考图"
                              className="w-full object-cover rounded-xl"
                              style={{ maxHeight: 200 }}
                            />
                            <div className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-full bg-black/60 text-[10px] text-white">
                              图生图模式
                            </div>
                          </div>
                        </div>
                      )}
                      {msg.prompt}
                    </div>
                  </div>
                )}
                {msg.role === 'assistant' && (
                  <div>
                    {msg.images && msg.images.length > 0 ? (
                      <>
                        <div className="flex items-center gap-2 mb-3">
                          <span className="text-[14px] text-[#8b8c8f]">已完成</span>
                          {msg.model && modelNameMap[msg.model] && (
                            <>
                              <span className="text-[14px] text-[#555]">·</span>
                              <span className="text-[14px] text-[#8b8c8f]">{modelNameMap[msg.model]}</span>
                            </>
                          )}
                          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                            <path d="M4.5 3l3 3-3 3" stroke="#8b8c8f" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </div>
                        <p className="text-[14px] text-white leading-relaxed mb-4">
                          {msg.images.length}张图片已生成好啊，请查看以下结果：
                        </p>
                        <div className={`grid gap-2 mb-4 max-w-[50%] ${
                          (() => {
                            const imgCount = msg.images.length;
                            if (imgCount === 1) return 'grid-cols-1';
                            if (imgCount === 4) return 'grid-cols-2';
                            // 2张：横向甶11列，其他 2 列
                            const [rW, rH] = (msg.ratio || '1:1').split(':').map(Number);
                            return rW > rH ? 'grid-cols-1' : 'grid-cols-2';
                          })()
                        }`}>
                          {msg.images.map((img, index) => {
                            const [rW, rH] = (msg.ratio || '1:1').split(':').map(Number);
                            return (
                            <div
                              key={index}
                              className="relative rounded-xl overflow-hidden group cursor-pointer"
                              style={{ aspectRatio: `${rW}/${rH}` }}
                              onClick={() => setPreviewImage({ url: img, prompt: userPrompt, modelName: modelNameMap[msg.model || currentModelKey] || (msg.model || currentModelKey), ratio: msg.ratio })}
                            >
                              <img
                                src={img}
                                alt={`generated-${index}`}
                                className="w-full h-full object-cover transition-transform group-hover:scale-105"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                            );
                          })}
                        </div>
                        <div className="flex items-center gap-2 mb-4 px-1">
                          <svg width="16" height="16" viewBox="0 0 14 14" fill="none" className="text-[#00c8d4]">
                            <path d="M7 1l1.76 3.57 3.94.57-2.85 2.78.67 3.93L7 10.27l-3.52 1.58.67-3.93L1.3 5.14l3.94-.57L7 1z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                          <span className="text-[14px] text-[#b0b1b4]">
                            {modelNameMap[msg.model || currentModelKey] || (msg.model || currentModelKey)}
                          </span>
                          <button
                            onClick={() => userPrompt && handleRegeneratePrompt(userPrompt)}
                            className="ml-2 p-1 rounded-md hover:bg-[rgba(255,255,255,0.08)] transition-colors group"
                            title="重新生成"
                          >
                            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-[#8b8c8f] group-hover:text-[#00c8d4] transition-colors">
                              <path d="M11.5 7a4.5 4.5 0 1 1-1.33-3.18M11.5 2.5v2h-2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </button>
                        </div>
                      </>
                    ) : msg.images !== undefined ? (
                      // images === [] → API 返回失败或返回空结果
                      <div className="flex flex-col items-center justify-center py-8">
                        <svg width="32" height="32" viewBox="0 0 32 32" fill="none" className="mb-3">
                          <circle cx="16" cy="16" r="14" stroke="#ef4444" strokeWidth="1.5" />
                          <path d="M16 10v8M16 22v1" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                        <p className="text-[14px] text-[#8b8c8f]">{msg.error || 'AI 生成失败，请重试'}</p>
                      </div>
                    ) : (
                      <>
                        {/* Dynamic Loading Animation */}
                        <div className="flex flex-col items-center justify-center py-8">
                          {/* Animated dots */}
                          <div className="flex items-center gap-2 mb-4">
                            <div className="w-2 h-2 rounded-full bg-[#00c8d4] animate-bounce" style={{ animationDelay: '0ms' }} />
                            <div className="w-2 h-2 rounded-full bg-[#00c8d4] animate-bounce" style={{ animationDelay: '150ms' }} />
                            <div className="w-2 h-2 rounded-full bg-[#00c8d4] animate-bounce" style={{ animationDelay: '300ms' }} />
                          </div>
                          
                          {/* Loading text */}
                          <p className="text-[14px] text-[#8b8c8f] leading-relaxed mb-4">
                            AI 正在为你生成图片，请稍候...
                          </p>
                          
                          {/* Progress bar animation */}
                          <div className="w-full max-w-[300px] h-1 rounded-full bg-[rgba(255,255,255,0.06)] overflow-hidden">
                            <div className="h-full rounded-full bg-gradient-to-r from-[#00c8d4] to-[#0088aa] animate-[loading_1.5s_ease-in-out_infinite]" 
                                 style={{ 
                                   width: '60%',
                                   backgroundSize: '200% 100%',
                                   animation: 'loading 1.5s ease-in-out infinite'
                                 }} 
                            />
                          </div>
                          
                          {/* Tips */}
                          <p className="text-[12px] text-[#6b6c70] mt-3">
                            生成可能需要几秒钟的时间
                          </p>
                        </div>
                        
                        {/* Loading animation keyframes */}
                        <style>{`
                          @keyframes loading {
                            0% { transform: translateX(-100%); }
                            50% { transform: translateX(0%); }
                            100% { transform: translateX(100%); }
                          }
                        `}</style>
                      </>
                    )}
                  </div>
                )}
              </div>
              );
            })}
            
            {/* 底部建议文字 */}
            <div className="text-[13px] text-[#8b8c8f] leading-relaxed">
              以上内容均由 AI 生成
            </div>
          </div>

          {/* 底部输入框 */}
          <div className="flex justify-center pb-6 pt-4 flex-shrink-0">
            <div className="w-full max-w-[720px]">
              {editPrompt ? (
                <GenerationComponent
                  key="edit"
                  variant="full"
                  showTitle={false}
                  placeholder={'输入想法、剧本或上传参考，@添加主体，和Agent一起创作'}
                  onNavigateToGenerate={handleGenerateAndNavigate}
                  initialValue={editPrompt}
                  initialImage={editReferenceImage || undefined}
                  isGenerating={isGenerating}
                  onStop={handleStop}
                />
              ) : (
                <GenerationComponent
                  key="new"
                  variant="full"
                  showTitle={false}
                  placeholder={'输入想法、剧本或上传参考，@添加主体，和Agent一起创作'}
                  onNavigateToGenerate={handleGenerateAndNavigate}
                  isGenerating={isGenerating}
                  onStop={handleStop}
                />
              )}
            </div>
          </div>

          {/* 右下角帮助按钮 */}
          <button className="absolute bottom-6 right-4 w-[36px] h-[36px] rounded-full bg-[rgba(255,255,255,0.06)] flex items-center justify-center hover:bg-[rgba(255,255,255,0.1)] transition-colors">
            <span className="text-[14px] text-[#8b8c8f]">?</span>
          </button>

          {/* 图片预览弹窗 */}
          {previewImage && (
            <ImagePreviewModal
              imageUrl={previewImage.url}
              prompt={previewImage.prompt}
              modelName={previewImage.modelName}
              ratio={previewImage.ratio}
              onClose={() => setPreviewImage(null)}
              onFavorite={handleToggleFavorite}
              isFavorite={isImageFavorite(previewImage.url)}
              onEdit={handleEditPrompt}
              onRegenerate={handleRegeneratePrompt}
            />
          )}
        </div>
      </div>
    );
  }

  // 默认状态 - 没有生成数据时
  return (
    <div className="flex-1 flex" style={{ background: '#0F0F12', height: '100vh', overflow: 'hidden' }}>
      {/* 主内容区 */}
      <div className="flex-1 flex flex-col items-center justify-center relative">
        {/* 右上角资产库按钮 */}
        <button
          onClick={onNavigateToAssets}
          className="absolute top-4 right-4 flex items-center gap-1.5 h-[32px] px-3 rounded-lg bg-[rgba(255,255,255,0.06)] hover:bg-[rgba(255,255,255,0.1)] transition-colors text-[13px] text-[#b0b1b4]"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <rect x="1" y="1" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.2" />
            <path d="M1 5h12" stroke="currentColor" strokeWidth="1.2" />
          </svg>
          资产库
        </button>

        {/* 标题 */}
        <h1 className="text-[22px] font-medium text-white mb-8">
          你好，想创作什么？
        </h1>

        <div className="creation-mode-switch">{modeSwitch}</div>
        {/* 生成组件 */}
        <div className="w-full max-w-[720px] px-4">
          <GenerationComponent
            variant="full"
            showTitle={false}
            placeholder={'输入想法、剧本或上传参考，支持 "/"使用技能， @添加主体，和Agent一起创作'}
            onNavigateToGenerate={handleGenerateAndNavigate}
            isGenerating={isGenerating}
            onStop={handleStop}
          />
        </div>

        {/* 右下角帮助按钮 */}
        <button className="absolute bottom-4 right-4 w-[36px] h-[36px] rounded-full bg-[rgba(255,255,255,0.06)] flex items-center justify-center hover:bg-[rgba(255,255,255,0.1)] transition-colors">
          <span className="text-[14px] text-[#8b8c8f]">?</span>
        </button>

        {/* 图片预览弹窗 */}
        {previewImage && (
          <ImagePreviewModal
            imageUrl={previewImage.url}
            prompt={previewImage.prompt}
            modelName={previewImage.modelName}
            ratio={previewImage.ratio}
            onClose={() => setPreviewImage(null)}
            onFavorite={handleToggleFavorite}
            isFavorite={isImageFavorite(previewImage.url)}
            onEdit={handleEditPrompt}
            onRegenerate={handleRegeneratePrompt}
          />
        )}
      </div>
    </div>
  );
}

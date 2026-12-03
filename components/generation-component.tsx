'use client';

import { useState, useRef, useEffect, useCallback } from 'react';

// Model interface for backend models
interface ModelOption {
  id: string;
  name: string;
  key: string;
  description: string;
  category: string;
}

const resolutionOptions = [
  { key: '2k', label: '高清 2K', selected: true },
  { key: '1080p', label: '高清 1080P' },
  { key: '720p', label: '标清 720P' },
];

// Creation types with icons
const creationTypes = [
  { key: 'agent', label: 'Agent 模式', icon: '🤖', desc: '智能创作助手', selected: true },
  { key: 'image', label: '图片生成', icon: '🖼️', desc: 'AI 图片创作' },
  { key: 'video', label: '视频生成', icon: '🎬', desc: 'AI 视频创作' },
  { key: 'digital', label: '数字人', icon: '👤', desc: '数字人视频' },
  { key: 'voice', label: '配音生成', icon: '️', desc: 'AI 语音合成' },
  { key: 'motion', label: '动作模仿', icon: '💃', desc: '动作迁移生成' },
];

const aspectRatios = [
  { key: '21:9', label: '21:9' },
  { key: '16:9', label: '16:9' },
  { key: '3:2', label: '3:2' },
  { key: '4:3', label: '4:3' },
  { key: '1:1', label: '1:1' },
  { key: '3:4', label: '3:4' },
  { key: '2:3', label: '2:3' },
  { key: '9:16', label: '9:16' },
];

const skills = [
  { name: '剧情短片', tag: '官方', desc: '帮你自动生成故事大纲、分镜脚本并产出短片' },
  { name: '电商套图', tag: '官方', desc: '生成风格统一的商品全套视觉素材，适用于各大电商平台' },
  { name: '海报设计', tag: '官方', desc: '生成更有创意的海报内容，擅长营销场景和节日热点' },
  { name: '品牌设计', tag: '官方', desc: '根据公司名称、业务与客群，生成品牌 Logo 与视觉方案' },
];

export interface GenerationComponentProps {
  onGenerate?: (value: string, options?: {
    mode: string;
    contentType: 'image' | 'video';
    ratio: string;
    model: string;
    resolution: string;
  }) => void;
  onUpload?: (files: FileList) => void;
  className?: string;
  variant?: 'full' | 'compact';
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  placeholder?: string;
  showTitle?: boolean;
  onNavigateToGenerate?: (data: { prompt: string; images: string[]; ratio?: string; count?: number; resolution?: string; referenceImageUrl?: string; modelKey?: string }) => void;
  initialValue?: string;
  initialImage?: string;
  skipGeneration?: boolean;
  isGenerating?: boolean;
  onStop?: () => void;
}

export default function GenerationComponent({ onGenerate, onUpload, className = '', variant = 'full', expanded, onExpandedChange, placeholder, showTitle = true, onNavigateToGenerate, initialValue, initialImage, skipGeneration, isGenerating, onStop }: GenerationComponentProps) {
  const [selectedMode, setSelectedMode] = useState('Agent 模式');
  const [modeDropdownOpen, setModeDropdownOpen] = useState(false);
  const [inputModeDropdownOpen, setInputModeDropdownOpen] = useState(false);
  const [autoDropdownOpen, setAutoDropdownOpen] = useState(false);
  const [skillsDropdownOpen, setSkillsDropdownOpen] = useState(false);
  const [atDropdownOpen, setAtDropdownOpen] = useState(false);
  const [autoMode, setAutoMode] = useState(true);
  const [selectedRatio, setSelectedRatio] = useState('1:1');
  const [selectedCount, setSelectedCount] = useState(2);
  const [inputValue, setInputValue] = useState(initialValue || '');
  const [modelDropdownOpen, setModelDropdownOpen] = useState(false);
  const [selectedModel, setSelectedModel] = useState('');
  const [selectedModelKey, setSelectedModelKey] = useState('');
  const [resolutionDropdownOpen, setResolutionDropdownOpen] = useState(false);
  const [selectedResolution, setSelectedResolution] = useState('高清 2K');
  // Fetch models from backend
  const [imageModels, setImageModels] = useState<ModelOption[]>([]);
  useEffect(() => {
    const fetchModels = async () => {
      try {
        const res = await fetch('/api/models?category=image');
        if (res.ok) {
          const data = await res.json();
          const models = data.data || [];
          setImageModels(models);
          // Set first model as default if none selected
          if (models.length > 0 && !selectedModel) {
            // 检查 localStorage 中是否有保存的模型
            const savedModelKey = localStorage.getItem('selectedModelKey');
            const savedModel = models.find((m: ModelOption) => m.key === savedModelKey);
            if (savedModel) {
              setSelectedModel(savedModel.name);
              setSelectedModelKey(savedModel.key);
            } else {
              setSelectedModel(models[0].name);
              setSelectedModelKey(models[0].key);
            }
          }
        }
      } catch (error) {
        console.error('Failed to fetch models:', error);
      }
    };
    fetchModels();
  }, []);

  // 组件挂载后从 localStorage 恢复用户选择（避免 hydration 不匹配）
  useEffect(() => {
    const savedRatio = localStorage.getItem('selectedRatio');
    if (savedRatio) {
      setSelectedRatio(savedRatio);
    }
    const savedResolution = localStorage.getItem('selectedResolution');
    if (savedResolution) {
      setSelectedResolution(savedResolution);
    }
  }, []);
  // uploadedImages: { preview: Data URL for display, url: Qiniu URL after upload }
  const [uploadedImages, setUploadedImages] = useState<{ preview: string; url?: string }[]>(
    initialImage ? [{ preview: initialImage, url: initialImage }] : []
  );
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const modeRef = useRef<HTMLDivElement>(null);
  const autoRef = useRef<HTMLDivElement>(null);
  const skillsRef = useRef<HTMLDivElement>(null);
  const atRef = useRef<HTMLDivElement>(null);
  const modelRef = useRef<HTMLDivElement>(null);
  const resolutionRef = useRef<HTMLDivElement>(null);
  const inputModeRef = useRef<HTMLDivElement>(null);

  // State for tracking dropdown directions (for full version)
  const [inputModeDirection, setInputModeDirection] = useState<'up' | 'down'>('down');
  const [autoDirection, setAutoDirection] = useState<'up' | 'down'>('down');
  const [skillsDirection, setSkillsDirection] = useState<'up' | 'down'>('down');
  const [atDirection, setAtDirection] = useState<'up' | 'down'>('down');
  const [modelDirection, setModelDirection] = useState<'up' | 'down'>('down');
  const [resolutionDirection, setResolutionDirection] = useState<'up' | 'down'>('down');

  // Calculate dropdown direction based on available space
  const calculateDirection = useCallback((ref: React.RefObject<HTMLDivElement | null>, dropdownHeight = 200): 'up' | 'down' => {
    if (!ref.current) return 'up';
    const rect = ref.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    return spaceBelow < dropdownHeight ? 'up' : 'down';
  }, []);

  // For compact variant, use controlled expanded state
  const isCompactExpanded = variant === 'compact' ? (expanded ?? false) : false;

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modeRef.current && !modeRef.current.contains(event.target as Node)) {
        setModeDropdownOpen(false);
      }
      if (autoRef.current && !autoRef.current.contains(event.target as Node)) {
        setAutoDropdownOpen(false);
      }
      if (skillsRef.current && !skillsRef.current.contains(event.target as Node)) {
        setSkillsDropdownOpen(false);
      }
      if (atRef.current && !atRef.current.contains(event.target as Node)) {
        setAtDropdownOpen(false);
      }
      if (modelRef.current && !modelRef.current.contains(event.target as Node)) {
        setModelDropdownOpen(false);
      }
      if (resolutionRef.current && !resolutionRef.current.contains(event.target as Node)) {
        setResolutionDropdownOpen(false);
      }
      if (inputModeRef.current && !inputModeRef.current.contains(event.target as Node)) {
        setInputModeDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileList = Array.from(files);
    // 重置 input 以支持重复选择同一文件
    e.target.value = '';
    onUpload?.(files);
    setIsUploading(true);

    // 异步上传：立即显示预览，后台上传到七牛云
    const uploadAll = async () => {
      for (const file of fileList) {
        // 先读取本地预览
        const preview = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (ev) => resolve(ev.target!.result as string);
          reader.onerror = () => reject(new Error('FileReader failed'));
          reader.readAsDataURL(file);
        });

        // 插入占位预览（无 url = 加载中）
        setUploadedImages(prev => [...prev, { preview }]);

        // 上传到七牛云
        try {
          const formData = new FormData();
          formData.append('file', file);
          const res = await fetch('/api/upload', { method: 'POST', body: formData });
          const json = await res.json();
          if (res.ok && json.url) {
            // 替换匹配的占位项，写入 url
            setUploadedImages(prev => {
              const next = [...prev];
              const idx = next.findIndex(item => item.preview === preview && !item.url);
              if (idx !== -1) next[idx] = { preview, url: json.url };
              return next;
            });
          } else {
            // 上传失败：删除占位预览
            console.error('七牛上传失败:', json.error || res.status);
            setUploadedImages(prev => prev.filter(item => item.preview !== preview));
            alert(`图片上传失败: ${json.error || '请重试'}`);
          }
        } catch (err: any) {
          console.error('上传异常:', err);
          setUploadedImages(prev => prev.filter(item => item.preview !== preview));
          alert(`图片上传失败: 网络错误，请重试`);
        }
      }
      setIsUploading(false);
    };

    uploadAll().catch(err => {
      console.error('上传流程异常:', err);
      setIsUploading(false);
    });
  };

  const removeImage = (index: number) => {
    setUploadedImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleGenerate = () => {
    if (!inputValue.trim()) return;
    
    const prompt = inputValue;
    setInputValue('');

    // 取第一张已上传至七牛的图片 URL 作为参考图（图生图模式）
    const referenceImageUrl = uploadedImages.find(img => img.url)?.url;

    // 提交后清空已上传图片
    setUploadedImages([]);
    
    console.log('GenerationComponent: handleGenerate called, selectedModelKey:', selectedModelKey, 'selectedModel:', selectedModel);
    onNavigateToGenerate?.({ prompt, images: [], ratio: selectedRatio, count: selectedCount, resolution: selectedResolution, referenceImageUrl, modelKey: selectedModelKey });
    
    // 保留原有回调兼容
    const promptWithRatio = `${prompt} --ar ${selectedRatio}`;
    onGenerate?.(promptWithRatio, {
      mode: selectedMode,
      contentType: 'image',
      ratio: selectedRatio,
      model: selectedModel,
      resolution: selectedResolution,
    });
  };

  const handleInputClick = () => {
    if (variant === 'compact') {
      onExpandedChange?.(true);
    }
  };

  const handleCollapse = () => {
    onExpandedChange?.(false);
  };

  // Toggle handlers that calculate optimal dropdown direction
  const toggleInputMode = () => {
    const dir = calculateDirection(inputModeRef, 300);
    setInputModeDirection(dir);
    setInputModeDropdownOpen(!inputModeDropdownOpen);
  };

  const toggleAuto = () => {
    const dir = calculateDirection(autoRef, 400);
    setAutoDirection(dir);
    setAutoDropdownOpen(!autoDropdownOpen);
  };

  const toggleSkills = () => {
    const dir = calculateDirection(skillsRef, 350);
    setSkillsDirection(dir);
    setSkillsDropdownOpen(!skillsDropdownOpen);
  };

  const toggleAt = () => {
    const dir = calculateDirection(atRef, 300);
    setAtDirection(dir);
    setAtDropdownOpen(!atDropdownOpen);
  };

  const toggleModel = () => {
    const dir = calculateDirection(modelRef, 350);
    setModelDirection(dir);
    setModelDropdownOpen(!modelDropdownOpen);
  };

  const toggleResolution = () => {
    const dir = calculateDirection(resolutionRef, 250);
    setResolutionDirection(dir);
    setResolutionDropdownOpen(!resolutionDropdownOpen);
  };

  // Compact version for bottom fixed bar
  if (variant === 'compact') {
    return (
      <>
        {/* Collapsed state - simple input bar */}
        {!isCompactExpanded && (
          <div className="w-[600px] h-[72px] bg-[#1B1C21] rounded-2xl flex items-center px-4 gap-3 cursor-pointer hover:bg-[#23242a] transition-colors" onClick={handleInputClick}>
            {/* Upload button */}
            <div className="w-[36px] h-[36px] rounded-lg bg-[#3a3c42] flex items-center justify-center flex-shrink-0 -rotate-[15deg]">
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" className="rotate-[15deg]">
                <path d="M8 3v10M3 8h10" stroke="#8b8c8f" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </div>
            
            {/* Placeholder text */}
            <span className="text-[14px] text-[#6b6c70] flex-1 truncate">输入想法、剧本或上传参考，支持 "/"使用技能， @添加主体，和Agent一起创作</span>
            
            {/* Submit button */}
            <div className="w-[32px] h-[32px] rounded-full bg-[#3a3c42] flex items-center justify-center flex-shrink-0">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                <path d="M8 12V4M4 7l4-4 4 4" stroke="#6b6c70" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        )}

        {/* Expanded state - full input area */}
        {isCompactExpanded && (
          <div className="w-full flex flex-col items-center">
            <div className="input-area w-[704px]">
              {/* Close button */}
              <div className="flex justify-end mb-2">
                <button onClick={handleCollapse} className="w-[28px] h-[28px] rounded-full flex items-center justify-center hover:bg-[rgba(255,255,255,0.06)] transition-colors">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M4 4l8 8M12 4l-8 8" stroke="#8b8c8f" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </button>
              </div>

              {/* Uploaded Images Preview */}
              {uploadedImages.length > 0 && (
                <div className="flex gap-2 mb-3 flex-wrap">
                  {uploadedImages.map((img, index) => (
                    <div key={index} className="relative w-[56px] h-[56px] rounded-lg overflow-hidden">
                      <img src={img.preview} alt={`uploaded-${index}`} className="w-full h-full object-cover" />
                      {!img.url && (
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                          <div className="w-3 h-3 border border-white border-t-transparent rounded-full animate-spin" />
                        </div>
                      )}
                      <button
                        onClick={() => removeImage(index)}
                        className="absolute top-0.5 right-0.5 w-[16px] h-[16px] rounded-full bg-[rgba(0,0,0,0.6)] flex items-center justify-center"
                      >
                        <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                          <path d="M1 1l6 6M7 1l-6 6" stroke="white" strokeWidth="1.2" strokeLinecap="round" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Upload and Textarea Row */}
              <div className="flex items-start gap-4">
                {/* Upload Button */}
                <button
                  type="button"
                  onClick={handleUploadClick}
                  className="w-[56px] h-[70px] rounded-xl bg-[#3a3c42] flex items-center justify-center flex-shrink-0 hover:bg-[#45474e] transition-all -rotate-[15deg] hover:rotate-0"
                >
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="rotate-[15deg]">
                    <path d="M10 4v12M4 10h12" stroke="#8b8c8f" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </button>

                {/* Textarea */}
                <textarea
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder={placeholder || '输入想法、剧本或上传参考，支持 "/"使用技能， @添加主体，和Agent一起创作'}
                  className="flex-1 bg-transparent text-[14px] text-white placeholder:text-[#6b6c70] resize-none outline-none min-h-[40px] leading-[22px] mt-0.5"
                  rows={1}
                  autoFocus
                />
              </div>

              {/* Bottom Controls */}
              <div className="flex items-center justify-between mt-3">
                <div className="flex items-center gap-1.5">
                  {/* Agent Mode Button */}
                  <div className="relative" ref={inputModeRef}>
                    <button
                      onClick={toggleInputMode}
                      className="flex items-center gap-1.5 h-[32px] px-3 rounded-full bg-transparent hover:bg-[rgba(255,255,255,0.06)] transition-colors"
                    >
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M2 8h4l2-4 4 8 2-4h2" stroke="#00c8d4" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      <span className="text-[13px] text-[#00c8d4]">Agent 模式</span>
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className={`transition-transform ${inputModeDropdownOpen ? 'rotate-180' : ''}`}>
                        <path d="M3 4.5l3 3 3-3" stroke="#6b6c70" strokeWidth="1.2" strokeLinecap="round" />
                      </svg>
                    </button>

                    {/* Agent Mode Dropdown - smart direction */}
                    {inputModeDropdownOpen && (
                      <div className={`absolute left-0 w-[280px] bg-[rgba(26,27,30,0.98)] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.5)] border border-[rgba(255,255,255,0.06)] overflow-hidden z-50 ${
                        inputModeDirection === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
                      }`}>
                        {creationTypes.map((item) => (
                          <button
                            key={item.key}
                            onClick={() => {
                              setSelectedMode(item.label);
                              setInputModeDropdownOpen(false);
                            }}
                            className={`w-full px-4 py-3 flex items-center gap-3 transition-colors ${
                              item.selected
                                ? 'bg-[rgba(0,200,212,0.08)]'
                                : 'hover:bg-[rgba(255,255,255,0.04)]'
                            }`}
                          >
                            <div className="w-[36px] h-[36px] rounded-lg bg-[#2d2f34] flex items-center justify-center text-[18px]">
                              {item.icon}
                            </div>
                            <div className="flex-1 text-left">
                              <div className={`text-[14px] font-medium ${
                                item.selected ? 'text-[#00c8d4]' : 'text-white'
                              }`}>
                                {item.label}
                              </div>
                              <div className="text-[12px] text-[#8b8c8f] mt-0.5">{item.desc}</div>
                            </div>
                            {item.selected && (
                              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                <path d="M3 8l4 4 6-6" stroke="#00c8d4" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Model Selection Button - compact version */}
                  <div className="relative" ref={modelRef}>
                    <button
                      onClick={toggleModel}
                      className="flex items-center gap-1.5 h-[32px] px-3 rounded-full bg-transparent hover:bg-[rgba(255,255,255,0.06)] transition-colors"
                    >
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M8 2l6 3v6l-6 3-6-3V5l6-3z" stroke="#6b6c70" strokeWidth="1.2" />
                      </svg>
                      <span className="text-[13px] text-[#b0b1b4]">{selectedModel || '选择模型'}</span>
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className={`transition-transform ${modelDropdownOpen ? 'rotate-180' : ''}`}>
                        <path d="M3 4.5l3 3 3-3" stroke="#6b6c70" strokeWidth="1.2" strokeLinecap="round" />
                      </svg>
                    </button>

                    {modelDropdownOpen && imageModels.length > 0 && (
                      <div className={`absolute left-0 w-[280px] bg-[#25272c] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.4)] border border-[rgba(255,255,255,0.06)] overflow-hidden z-50 ${
                        modelDirection === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
                      }`}>
                        <div className="py-2 max-h-[300px] overflow-y-auto">
                          {imageModels.map((model) => (
                            <button
                              key={model.key}
                              onClick={() => {
                                setSelectedModel(model.name);
                                setSelectedModelKey(model.key);
                                localStorage.setItem('selectedModelKey', model.key);
                                setModelDropdownOpen(false);
                              }}
                              className={`w-full px-4 py-3 flex items-center justify-between transition-colors ${
                                model.key === selectedModelKey
                                  ? 'bg-[#2d2f34]'
                                  : 'hover:bg-[rgba(255,255,255,0.04)]'
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-[32px] h-[32px] rounded-lg bg-[#35373c] flex items-center justify-center">
                                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                    <path d="M8 2l6 3v6l-6 3-6-3V5l6-3z" fill="#00c8d4" />
                                  </svg>
                                </div>
                                <div className="text-left">
                                  <div className="text-[13px] text-white font-medium">{model.name}</div>
                                  {model.description && (
                                    <div className="text-[11px] text-[#8b8c8f] mt-0.5">{model.description}</div>
                                  )}
                                </div>
                              </div>
                              {model.key === selectedModelKey && (
                                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                  <path d="M4 8l3 3 5-5" stroke="#00c8d4" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Custom Button */}
                  <div className="relative" ref={autoRef}>
                    <button
                      onClick={toggleAuto}
                      className="flex items-center gap-1.5 h-[32px] px-3 rounded-full bg-transparent hover:bg-[rgba(255,255,255,0.06)] transition-colors"
                    >
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M3 4h10M3 8h6M3 12h8" stroke="#6b6c70" strokeWidth="1.2" strokeLinecap="round" />
                      </svg>
                      <span className="text-[13px] text-[#b0b1b4]">自定义</span>
                    </button>

                    {autoDropdownOpen && (
                      <div className={`absolute left-0 w-[440px] bg-[#25272c] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.4)] border border-[rgba(255,255,255,0.06)] z-50 ${
                        autoDirection === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
                      }`}>
                        <div className="p-5">
                          <div className="flex items-center justify-between mb-5">
                            <span className="text-[16px] font-medium text-white">生成偏好</span>
                            <div className="flex items-center gap-2">
                              <span className="text-[13px] text-[#8b8c8f]">自动</span>
                              <button
                                onClick={() => setAutoMode(!autoMode)}
                                className={`w-[40px] h-[22px] rounded-full relative transition-colors ${autoMode ? 'bg-[#00c8d4]' : 'bg-[#3a3b3e]'}`}
                              >
                                <div className={`absolute top-[3px] w-[16px] h-[16px] rounded-full bg-white transition-all ${autoMode ? 'left-[21px]' : 'left-[3px]'}`} />
                              </button>
                            </div>
                          </div>

                          {/* Count Selector */}
                          <div className="mb-6">
                            <span className="text-[13px] text-[#8b8c8f] mb-3 block">生成数量</span>
                            <div className="flex gap-2">
                              {[1, 2, 4].map((count) => (
                                <button
                                  key={count}
                                  onClick={() => setSelectedCount(count)}
                                  className={`flex items-center justify-center h-[40px] w-[80px] rounded-xl text-[13px] font-medium transition-colors ${
                                    selectedCount === count
                                      ? 'bg-[#2d2f34] border border-[#00c8d4] text-[#00c8d4]'
                                      : 'bg-transparent border border-[rgba(255,255,255,0.1)] hover:bg-[rgba(255,255,255,0.04)] text-[#8b8c8f]'
                                  }`}
                                >
                                  {count}张
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Other Settings */}
                          <div>
                            <span className="text-[13px] text-[#8b8c8f] mb-3 block">其他设置</span>
                            <div className="flex gap-3">
                              {/* Image Model Dropdown */}
                              <div className="relative flex-1" ref={modelRef}>
                                <button
                                  onClick={toggleModel}
                                  className="w-full h-[40px] rounded-lg bg-[#2d2f34] flex items-center justify-center gap-2 text-[13px] text-white hover:bg-[#35373c] transition-colors"
                                >
                                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                    <path d="M8 2l6 3v6l-6 3-6-3V5l6-3z" stroke="currentColor" strokeWidth="1" />
                                  </svg>
                                  {selectedModel}
                                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className={`transition-transform ${modelDropdownOpen ? 'rotate-180' : ''}`}>
                                    <path d="M3 4.5l3 3 3-3" stroke="#8b8c8f" strokeWidth="1.2" strokeLinecap="round" />
                                  </svg>
                                </button>

                                {modelDropdownOpen && (
                                  <div className={`absolute left-0 w-full bg-[#25272c] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.4)] border border-[rgba(255,255,255,0.06)] overflow-hidden z-50 ${
                                    modelDirection === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
                                  }`}>
                                    <div className="py-2 max-h-[300px] overflow-y-auto">
                                      {imageModels.map((model) => (
                                        <button
                                          key={model.key}
                                          onClick={() => {
                                            setSelectedModel(model.name);
                                            setSelectedModelKey(model.key);
                                            localStorage.setItem('selectedModelKey', model.key);
                                            setModelDropdownOpen(false);
                                          }}
                                          className={`w-full px-4 py-3 flex items-center justify-between transition-colors ${
                                            model.key === selectedModelKey
                                              ? 'bg-[#2d2f34]'
                                              : 'hover:bg-[rgba(255,255,255,0.04)]'
                                          }`}
                                        >
                                          <div className="flex items-center gap-3">
                                            <div className="w-[36px] h-[36px] rounded-lg bg-[#35373c] flex items-center justify-center">
                                              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                                                <path d="M9 2l7 7-7 7-7-7 7-7z" fill="#00c8d4" />
                                              </svg>
                                            </div>
                                            <div className="text-left">
                                              <div className="text-[14px] text-white font-medium">{model.name}</div>
                                              <div className="text-[12px] text-[#8b8c8f]">{model.description}</div>
                                            </div>
                                          </div>
                                          {model.key === selectedModelKey && (
                                            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                                              <path d="M4 9l4 4 6-6" stroke="#00c8d4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                            </svg>
                                          )}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>

                              {/* Resolution Dropdown */}
                              <div className="relative flex-1" ref={resolutionRef}>
                                <button
                                  onClick={toggleResolution}
                                  className="w-full h-[40px] rounded-lg bg-[#2d2f34] flex items-center justify-center gap-2 text-[13px] text-white hover:bg-[#35373c] transition-colors"
                                >
                                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                    <rect x="2" y="2" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1" />
                                    <text x="8" y="11" textAnchor="middle" fontSize="7" fill="currentColor">2K</text>
                                  </svg>
                                  {selectedResolution}
                                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className={`transition-transform ${resolutionDropdownOpen ? 'rotate-180' : ''}`}>
                                    <path d="M3 4.5l3 3 3-3" stroke="#8b8c8f" strokeWidth="1.2" strokeLinecap="round" />
                                  </svg>
                                </button>

                                {resolutionDropdownOpen && (
                                  <div className={`absolute left-0 w-full bg-[#25272c] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.4)] border border-[rgba(255,255,255,0.06)] overflow-hidden z-50 ${
                                    resolutionDirection === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
                                  }`}>
                                    <div className="p-3">
                                      <span className="text-[13px] text-[#8b8c8f]">选择清晰度</span>
                                    </div>
                                    <div className="py-1">
                                      {resolutionOptions.map((res) => (
                                        <button
                                          key={res.key}
                                          onClick={() => {
                                            setSelectedResolution(res.label);
                                            localStorage.setItem('selectedResolution', res.label);
                                            setResolutionDropdownOpen(false);
                                          }}
                                          className={`w-full px-4 py-3 flex items-center justify-between transition-colors ${
                                            res.selected
                                              ? 'bg-[#2d2f34]'
                                              : 'hover:bg-[rgba(255,255,255,0.04)]'
                                          }`}
                                        >
                                          <div className="flex items-center gap-3">
                                            <div className="w-[20px] h-[20px] rounded border border-[#8b8c8f] flex items-center justify-center">
                                              <span className="text-[8px] text-[#8b8c8f]">2K</span>
                                            </div>
                                            <span className="text-[14px] text-white">{res.label}</span>
                                          </div>
                                          {res.selected && (
                                            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                                              <path d="M4 9l4 4 6-6" stroke="#00c8d4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                            </svg>
                                          )}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Selected Ratio Display Button */}
                  <div className="relative" ref={skillsRef}>
                    <button
                      onClick={toggleSkills}
                      className="flex items-center gap-1.5 h-[32px] px-3 rounded-full bg-transparent hover:bg-[rgba(255,255,255,0.06)] transition-colors"
                    >
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <rect x="2" y="2" width="12" height="12" rx="2" stroke="#6b6c70" strokeWidth="1.2" />
                      </svg>
                      <span className="text-[13px] text-[#b0b1b4]">{selectedRatio}</span>
                    </button>

                    {skillsDropdownOpen && (
                      <div className={`absolute left-0 w-[440px] bg-[#25272c] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.4)] border border-[rgba(255,255,255,0.06)] z-50 ${
                        skillsDirection === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
                      }`}>
                        <div className="p-5">
                          <span className="text-[16px] font-medium text-white mb-4 block">选择比例</span>
                          <div className="flex gap-2 flex-wrap">
                            {aspectRatios.map((ratio) => {
                              const isSelected = selectedRatio === ratio.key;
                              const [w, h] = ratio.key.split(':').map(Number);
                              const aspectW = Math.min(w / h * 24, 32);
                              const aspectH = Math.min(h / w * 24, 32);
                              return (
                                <button
                                  key={ratio.key}
                                  onClick={() => {
                                    setSelectedRatio(ratio.key);
                                    localStorage.setItem('selectedRatio', ratio.key);
                                    setSkillsDropdownOpen(false);
                                  }}
                                  className={`flex flex-col items-center justify-center w-[64px] h-[72px] rounded-xl transition-colors ${
                                    isSelected
                                      ? 'bg-[#2d2f34] border border-[#00c8d4]'
                                      : 'bg-transparent border border-transparent hover:bg-[rgba(255,255,255,0.04)]'
                                  }`}
                                >
                                  <div
                                    className={`rounded-sm border-2 ${isSelected ? 'border-[#00c8d4] bg-[#00c8d4]/10' : 'border-[#8b8c8f] bg-transparent'}`}
                                    style={{
                                      width: `${aspectW}px`,
                                      height: `${aspectH}px`,
                                    }}
                                  />
                                  <span className={`text-[11px] mt-1.5 ${isSelected ? 'text-[#00c8d4]' : 'text-[#8b8c8f]'}`}>
                                    {ratio.label}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                </div>

                {/* Submit / Stop Button */}
                {isGenerating ? (
                  <button
                    onClick={onStop}
                    className="w-[36px] h-[36px] rounded-full flex items-center justify-center transition-all bg-[#3a3c42] hover:bg-[rgba(255,255,255,0.12)]"
                  >
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <rect x="3" y="3" width="8" height="8" rx="1.5" fill="#b0b1b4" />
                    </svg>
                  </button>
                ) : (
                  <button
                    onClick={handleGenerate}
                    disabled={!inputValue.trim()}
                    className={`w-[36px] h-[36px] rounded-full flex items-center justify-center transition-all ${
                      inputValue.trim()
                        ? 'bg-[#00c8d4] hover:bg-[#00b8c4]'
                        : 'bg-[#3a3c42]'
                    }`}
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M8 12V4M4 7l4-4 4 4" stroke={inputValue.trim() ? 'white' : '#6b6c70'} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleFileChange}
          className="hidden"
        />
      </>
    );
  }

  // Full version with title
  return (
    <div className={`w-full flex flex-col items-center ${className}`}>
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Hero Text */}
      {showTitle && (
      <div className="flex items-center gap-1 mt-[48px] mb-[24px] relative">
        <span className="text-[22px] font-medium text-white">嘿！我是口袋画匠小助手</span>
      </div>
      )}

      {/* Input Area */}
      <div className="input-area">
        {/* Uploaded Images Preview */}
        {uploadedImages.length > 0 && (
          <div className="flex gap-2 mb-3 flex-wrap">
            {uploadedImages.map((img, index) => (
              <div key={index} className="relative w-[56px] h-[56px] rounded-lg overflow-hidden">
                <img src={img.preview} alt={`uploaded-${index}`} className="w-full h-full object-cover" />
                {!img.url && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                    <div className="w-3 h-3 border border-white border-t-transparent rounded-full animate-spin" />
                  </div>
                )}
                <button
                  onClick={() => removeImage(index)}
                  className="absolute top-0.5 right-0.5 w-[16px] h-[16px] rounded-full bg-[rgba(0,0,0,0.6)] flex items-center justify-center"
                >
                  <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                    <path d="M1 1l6 6M7 1l-6 6" stroke="white" strokeWidth="1.2" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Upload and Textarea Row */}
        <div className="flex items-start gap-4">
          {/* Upload Button (rotated square) */}
          <button
            type="button"
            onClick={handleUploadClick}
            className="w-[56px] h-[70px] rounded-xl bg-[#3a3c42] flex items-center justify-center flex-shrink-0 hover:bg-[#45474e] transition-all -rotate-[15deg] hover:rotate-0"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="rotate-[15deg]">
              <path d="M10 4v12M4 10h12" stroke="#8b8c8f" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>

          {/* Textarea */}
          <textarea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={placeholder || '输入想法、剧本或上传参考，支持 "/"使用技能， @添加主体，和Agent一起创作'}
            className="flex-1 bg-transparent text-[14px] text-white placeholder:text-[#6b6c70] resize-none outline-none min-h-[40px] leading-[22px] mt-0.5"
            rows={1}
          />
        </div>

        {/* Bottom Controls */}
        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center gap-1.5">
            {/* Agent Mode Button */}
            <div className="relative" ref={inputModeRef}>
              <button
                onClick={toggleInputMode}
                className="flex items-center gap-1.5 h-[32px] px-3 rounded-full bg-transparent hover:bg-[rgba(255,255,255,0.06)] transition-colors"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M2 8h4l2-4 4 8 2-4h2" stroke="#00c8d4" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span className="text-[13px] text-[#00c8d4]">Agent 模式</span>
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className={`transition-transform ${inputModeDropdownOpen ? 'rotate-180' : ''}`}>
                  <path d="M3 4.5l3 3 3-3" stroke="#6b6c70" strokeWidth="1.2" strokeLinecap="round" />
                </svg>
              </button>

              {/* Agent Mode Dropdown for input area - smart direction */}
              {inputModeDropdownOpen && (
                <div className={`absolute left-0 w-[280px] bg-[rgba(26,27,30,0.98)] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.5)] border border-[rgba(255,255,255,0.06)] overflow-hidden z-50 ${
                  inputModeDirection === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
                }`}>
                  {creationTypes.map((item) => (
                    <button
                      key={item.key}
                      onClick={() => {
                        setSelectedMode(item.label);
                        setInputModeDropdownOpen(false);
                      }}
                      className={`w-full px-4 py-3 flex items-center gap-3 transition-colors ${
                        item.selected
                          ? 'bg-[rgba(0,200,212,0.08)]'
                          : 'hover:bg-[rgba(255,255,255,0.04)]'
                      }`}
                    >
                      <div className="w-[36px] h-[36px] rounded-lg bg-[#2d2f34] flex items-center justify-center text-[18px]">
                        {item.icon}
                      </div>
                      <div className="flex-1 text-left">
                        <div className={`text-[14px] font-medium ${
                          item.selected ? 'text-[#00c8d4]' : 'text-white'
                        }`}>
                          {item.label}
                        </div>
                        <div className="text-[12px] text-[#8b8c8f] mt-0.5">{item.desc}</div>
                      </div>
                      {item.selected && (
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                          <path d="M3 8l4 4 6-6" stroke="#00c8d4" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Model Selection Button - shows current model from backend */}
            <div className="relative" ref={modelRef}>
              <button
                onClick={toggleModel}
                className="flex items-center gap-1.5 h-[32px] px-3 rounded-full bg-transparent hover:bg-[rgba(255,255,255,0.06)] transition-colors"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M8 2l6 3v6l-6 3-6-3V5l6-3z" stroke="#6b6c70" strokeWidth="1.2" />
                </svg>
                <span className="text-[13px] text-[#b0b1b4]">{selectedModel || '选择模型'}</span>
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className={`transition-transform ${modelDropdownOpen ? 'rotate-180' : ''}`}>
                  <path d="M3 4.5l3 3 3-3" stroke="#6b6c70" strokeWidth="1.2" strokeLinecap="round" />
                </svg>
              </button>

              {modelDropdownOpen && imageModels.length > 0 && (
                <div className={`absolute left-0 w-[280px] bg-[#25272c] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.4)] border border-[rgba(255,255,255,0.06)] overflow-hidden z-50 ${
                  modelDirection === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
                }`}>
                  <div className="py-2 max-h-[300px] overflow-y-auto">
                    {imageModels.map((model) => (
                      <button
                        key={model.key}
                        onClick={() => {
                          setSelectedModel(model.name);
                          setSelectedModelKey(model.key);
                          localStorage.setItem('selectedModelKey', model.key);
                          setModelDropdownOpen(false);
                        }}
                        className={`w-full px-4 py-3 flex items-center justify-between transition-colors ${
                          model.key === selectedModelKey
                            ? 'bg-[#2d2f34]'
                            : 'hover:bg-[rgba(255,255,255,0.04)]'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-[32px] h-[32px] rounded-lg bg-[#35373c] flex items-center justify-center">
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                              <path d="M8 2l6 3v6l-6 3-6-3V5l6-3z" fill="#00c8d4" />
                            </svg>
                          </div>
                          <div className="text-left">
                            <div className="text-[13px] text-white font-medium">{model.name}</div>
                            {model.description && (
                              <div className="text-[11px] text-[#8b8c8f] mt-0.5">{model.description}</div>
                            )}
                          </div>
                        </div>
                        {model.key === selectedModelKey && (
                          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M4 8l3 3 5-5" stroke="#00c8d4" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Custom Button */}
            <div className="relative" ref={autoRef}>
              <button
                onClick={toggleAuto}
                className="flex items-center gap-1.5 h-[32px] px-3 rounded-full bg-transparent hover:bg-[rgba(255,255,255,0.06)] transition-colors"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M3 4h10M3 8h6M3 12h8" stroke="#6b6c70" strokeWidth="1.2" strokeLinecap="round" />
                </svg>
                <span className="text-[13px] text-[#b0b1b4]">自定义</span>
              </button>

              {autoDropdownOpen && (
                <div className={`absolute left-0 w-[440px] bg-[#25272c] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.4)] border border-[rgba(255,255,255,0.06)] z-50 ${
                  autoDirection === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
                }`}>
                  <div className="p-5">
                    {/* Header */}
                    <div className="flex items-center justify-between mb-5">
                      <span className="text-[16px] font-medium text-white">生成偏好</span>
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] text-[#8b8c8f]">自动</span>
                        <button
                          onClick={() => setAutoMode(!autoMode)}
                          className={`w-[40px] h-[22px] rounded-full relative transition-colors ${autoMode ? 'bg-[#00c8d4]' : 'bg-[#3a3b3e]'}`}
                        >
                          <div className={`absolute top-[3px] w-[16px] h-[16px] rounded-full bg-white transition-all ${autoMode ? 'left-[21px]' : 'left-[3px]'}`} />
                        </button>
                      </div>
                    </div>

                    {/* Count Selector */}
                    <div className="mb-6">
                      <span className="text-[13px] text-[#8b8c8f] mb-3 block">生成数量</span>
                      <div className="flex gap-2">
                        {[1, 2, 4].map((count) => (
                          <button
                            key={count}
                            onClick={() => setSelectedCount(count)}
                            className={`flex items-center justify-center h-[40px] w-[80px] rounded-xl text-[13px] font-medium transition-colors ${
                              selectedCount === count
                                ? 'bg-[#2d2f34] border border-[#00c8d4] text-[#00c8d4]'
                                : 'bg-transparent border border-[rgba(255,255,255,0.1)] hover:bg-[rgba(255,255,255,0.04)] text-[#8b8c8f]'
                            }`}
                          >
                            {count}张
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Other Settings */}
                    <div>
                      <span className="text-[13px] text-[#8b8c8f] mb-3 block">其他设置</span>
                      <div className="flex gap-3">
                        {/* Image Model Dropdown */}
                        <div className="relative flex-1" ref={modelRef}>
                          <button
                            onClick={toggleModel}
                            className="w-full h-[40px] rounded-lg bg-[#2d2f34] flex items-center justify-center gap-2 text-[13px] text-white hover:bg-[#35373c] transition-colors"
                          >
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                              <path d="M8 2l6 3v6l-6 3-6-3V5l6-3z" stroke="currentColor" strokeWidth="1" />
                            </svg>
                            {selectedModel}
                            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className={`transition-transform ${modelDropdownOpen ? 'rotate-180' : ''}`}>
                              <path d="M3 4.5l3 3 3-3" stroke="#8b8c8f" strokeWidth="1.2" strokeLinecap="round" />
                            </svg>
                          </button>

                          {modelDropdownOpen && (
                            <div className={`absolute left-0 w-full bg-[#25272c] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.4)] border border-[rgba(255,255,255,0.06)] overflow-hidden z-50 ${
                              modelDirection === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
                            }`}>
                              <div className="py-2 max-h-[300px] overflow-y-auto">
                                {imageModels.map((model) => (
                                  <button
                                    key={model.key}
                                    onClick={() => {
                                      setSelectedModel(model.name);
                                      setSelectedModelKey(model.key);
                                      localStorage.setItem('selectedModelKey', model.key);
                                      setModelDropdownOpen(false);
                                    }}
                                    className={`w-full px-4 py-3 flex items-center justify-between transition-colors ${
                                      model.key === selectedModelKey
                                        ? 'bg-[#2d2f34]'
                                        : 'hover:bg-[rgba(255,255,255,0.04)]'
                                    }`}
                                  >
                                    <div className="flex items-center gap-3">
                                      <div className="w-[36px] h-[36px] rounded-lg bg-[#35373c] flex items-center justify-center">
                                        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                                          <path d="M9 2l7 7-7 7-7-7 7-7z" fill="#00c8d4" />
                                        </svg>
                                      </div>
                                      <div className="text-left">
                                        <div className="text-[14px] text-white font-medium">{model.name}</div>
                                        <div className="text-[12px] text-[#8b8c8f]">{model.description}</div>
                                      </div>
                                    </div>
                                    {model.key === selectedModelKey && (
                                      <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                                        <path d="M4 9l4 4 6-6" stroke="#00c8d4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                      </svg>
                                    )}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Resolution Dropdown */}
                        <div className="relative flex-1" ref={resolutionRef}>
                          <button
                            onClick={toggleResolution}
                            className="w-full h-[40px] rounded-lg bg-[#2d2f34] flex items-center justify-center gap-2 text-[13px] text-white hover:bg-[#35373c] transition-colors"
                          >
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                              <rect x="2" y="2" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1" />
                              <text x="8" y="11" textAnchor="middle" fontSize="7" fill="currentColor">2K</text>
                            </svg>
                            {selectedResolution}
                            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className={`transition-transform ${resolutionDropdownOpen ? 'rotate-180' : ''}`}>
                              <path d="M3 4.5l3 3 3-3" stroke="#8b8c8f" strokeWidth="1.2" strokeLinecap="round" />
                            </svg>
                          </button>

                          {resolutionDropdownOpen && (
                            <div className={`absolute left-0 w-full bg-[#25272c] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.4)] border border-[rgba(255,255,255,0.06)] overflow-hidden z-50 ${
                              resolutionDirection === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
                            }`}>
                              <div className="p-3">
                                <span className="text-[13px] text-[#8b8c8f]">选择清晰度</span>
                              </div>
                              <div className="py-1">
                                {resolutionOptions.map((res) => (
                                  <button
                                    key={res.key}
                                    onClick={() => {
                                      setSelectedResolution(res.label);
                                      localStorage.setItem('selectedResolution', res.label);
                                      setResolutionDropdownOpen(false);
                                    }}
                                    className={`w-full px-4 py-3 flex items-center justify-between transition-colors ${
                                      res.selected
                                        ? 'bg-[#2d2f34]'
                                        : 'hover:bg-[rgba(255,255,255,0.04)]'
                                    }`}
                                  >
                                    <div className="flex items-center gap-3">
                                      <div className="w-[20px] h-[20px] rounded border border-[#8b8c8f] flex items-center justify-center">
                                        <span className="text-[8px] text-[#8b8c8f]">2K</span>
                                      </div>
                                      <span className="text-[14px] text-white">{res.label}</span>
                                    </div>
                                    {res.selected && (
                                      <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                                        <path d="M4 9l4 4 6-6" stroke="#00c8d4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                      </svg>
                                    )}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Selected Ratio Display Button */}
            <div className="relative" ref={skillsRef}>
              <button
                onClick={toggleSkills}
                className="flex items-center gap-1.5 h-[32px] px-3 rounded-full bg-transparent hover:bg-[rgba(255,255,255,0.06)] transition-colors"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <rect x="2" y="2" width="12" height="12" rx="2" stroke="#6b6c70" strokeWidth="1.2" />
                </svg>
                <span className="text-[13px] text-[#b0b1b4]">{selectedRatio}</span>
              </button>

              {skillsDropdownOpen && (
                <div className={`absolute left-0 w-[440px] bg-[#25272c] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.4)] border border-[rgba(255,255,255,0.06)] z-50 ${
                  skillsDirection === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
                }`}>
                  <div className="p-5">
                    <span className="text-[16px] font-medium text-white mb-4 block">选择比例</span>
                    <div className="flex gap-2 flex-wrap">
                      {aspectRatios.map((ratio) => {
                        const isSelected = selectedRatio === ratio.key;
                        const [w, h] = ratio.key.split(':').map(Number);
                        const aspectW = Math.min(w / h * 24, 32);
                        const aspectH = Math.min(h / w * 24, 32);
                        return (
                          <button
                            key={ratio.key}
                            onClick={() => {
                              setSelectedRatio(ratio.key);
                              localStorage.setItem('selectedRatio', ratio.key);
                              setSkillsDropdownOpen(false);
                            }}
                            className={`flex flex-col items-center justify-center w-[64px] h-[72px] rounded-xl transition-colors ${
                              isSelected
                                ? 'bg-[#2d2f34] border border-[#00c8d4]'
                                : 'bg-transparent border border-transparent hover:bg-[rgba(255,255,255,0.04)]'
                            }`}
                          >
                            <div
                              className={`rounded-sm border-2 ${isSelected ? 'border-[#00c8d4] bg-[#00c8d4]/10' : 'border-[#8b8c8f] bg-transparent'}`}
                              style={{
                                width: `${aspectW}px`,
                                height: `${aspectH}px`,
                              }}
                            />
                            <span className={`text-[11px] mt-1.5 ${isSelected ? 'text-[#00c8d4]' : 'text-[#8b8c8f]'}`}>
                              {ratio.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

          </div>

          {/* Submit / Stop Button */}
          {isGenerating ? (
            <button
              onClick={onStop}
              className="w-[36px] h-[36px] rounded-full flex items-center justify-center transition-all bg-[#3a3c42] hover:bg-[rgba(255,255,255,0.12)]"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <rect x="3" y="3" width="8" height="8" rx="1.5" fill="#b0b1b4" />
              </svg>
            </button>
          ) : (
            <button
              onClick={handleGenerate}
              disabled={!inputValue.trim()}
              className={`w-[36px] h-[36px] rounded-full flex items-center justify-center transition-all ${
                inputValue.trim()
                  ? 'bg-[#00c8d4] hover:bg-[#00b8c4]'
                  : 'bg-[#3a3c42]'
              }`}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M8 12V4M4 7l4-4 4 4" stroke={inputValue.trim() ? 'white' : '#6b6c70'} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

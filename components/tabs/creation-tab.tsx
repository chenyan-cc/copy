'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import GenerationComponent from '@/components/generation-component';

// Filter options
const timeOptions = ['全部', '最近一周', '最近一个月', '最近三个月'];
const modeOptions = ['图片', '视频', '对口型', 'Agent 模式', '动作模仿', '音频'];
const operationOptions = ['收藏', '超清', '补帧'];

// Mock creation data grouped by date
const creationData = [
  {
    date: '4月21日',
    items: [
      {
        id: '1',
        title: '把背景替换成纯黑的',
        model: '图片 3.0',
        ratio: '16:9',
        resolution: '1K',
        avatar: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=orange%20shield%20icon%20simple%20flat%20design&image_size=square',
        images: [
          'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=orange%20shield%20icon%20with%20smile%20simple%20flat%20design&image_size=landscape_16_9',
          'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=shield%20icon%20with%20helmet%20character%20cute%20design&image_size=landscape_16_9',
          'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=orange%20shield%20icon%20with%20coins%20sparkle%20design&image_size=landscape_16_9',
          'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=orange%20shield%20icon%20with%20small%20figure%20cute%20design&image_size=landscape_16_9',
        ],
      },
    ],
  },
  {
    date: '4月20日',
    items: [
      {
        id: '2',
        title: '生成绿色氛围图纯色背景',
        model: '图片 4.0',
        ratio: '1:1',
        resolution: '2K',
        avatar: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=green%20background%20atmosphere%20simple%20design&image_size=square',
        images: [
          'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=green%20atmosphere%20background%20minimalist&image_size=landscape_16_9',
          'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=green%20glow%20effect%20background&image_size=landscape_16_9',
          'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=green%20gradient%20smooth%20background&image_size=landscape_16_9',
          'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=green%20solid%20color%20atmosphere&image_size=landscape_16_9',
        ],
      },
    ],
  },
];

interface CreationTabProps {
  onNavigateToAssets?: () => void;
}

export default function CreationTab({ onNavigateToAssets }: CreationTabProps) {
  const [timeDropdownOpen, setTimeDropdownOpen] = useState(false);
  const [modeDropdownOpen, setModeDropdownOpen] = useState(false);
  const [operationDropdownOpen, setOperationDropdownOpen] = useState(false);
  const [selectedTime, setSelectedTime] = useState('全部');
  const [selectedMode, setSelectedMode] = useState('');
  const [selectedOperation, setSelectedOperation] = useState('');
  const [bottomInputExpanded, setBottomInputExpanded] = useState(false);

  const timeRef = useRef<HTMLDivElement>(null);
  const modeRef = useRef<HTMLDivElement>(null);
  const operationRef = useRef<HTMLDivElement>(null);

  // Calculate dropdown direction
  const calculateDirection = useCallback((ref: React.RefObject<HTMLDivElement | null>, dropdownHeight = 200): 'up' | 'down' => {
    if (!ref.current) return 'down';
    const rect = ref.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    return spaceBelow < dropdownHeight ? 'up' : 'down';
  }, []);

  const [timeDirection, setTimeDirection] = useState<'up' | 'down'>('down');
  const [modeDirection, setModeDirection] = useState<'up' | 'down'>('down');
  const [operationDirection, setOperationDirection] = useState<'up' | 'down'>('down');

  const toggleTime = () => {
    const dir = calculateDirection(timeRef, 300);
    setTimeDirection(dir);
    setTimeDropdownOpen(!timeDropdownOpen);
  };

  const toggleMode = () => {
    const dir = calculateDirection(modeRef, 300);
    setModeDirection(dir);
    setModeDropdownOpen(!modeDropdownOpen);
  };

  const toggleOperation = () => {
    const dir = calculateDirection(operationRef, 300);
    setOperationDirection(dir);
    setOperationDropdownOpen(!operationDropdownOpen);
  };

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (timeRef.current && !timeRef.current.contains(event.target as Node)) {
        setTimeDropdownOpen(false);
      }
      if (modeRef.current && !modeRef.current.contains(event.target as Node)) {
        setModeDropdownOpen(false);
      }
      if (operationRef.current && !operationRef.current.contains(event.target as Node)) {
        setOperationDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const DropdownMenu = ({
    title,
    options,
    selectedValue,
    onSelect,
  }: {
    title?: string;
    options: string[];
    selectedValue: string;
    onSelect: (value: string) => void;
  }) => (
    <div className="py-1">
      {title && (
        <div className="px-4 py-2 text-[13px] text-[#6b6c70]">{title}</div>
      )}
      {options.map((option) => (
        <button
          key={option}
          onClick={() => {
            onSelect(option);
          }}
          className="w-full px-4 py-2.5 flex items-center justify-between text-left hover:bg-[rgba(255,255,255,0.06)] transition-colors"
        >
          <span className={`text-[14px] ${selectedValue === option ? 'text-white' : 'text-[#b0b1b4]'}`}>
            {option}
          </span>
          {selectedValue === option && (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M3 8l4 4 6-6" stroke="#00c8d4" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </button>
      ))}
    </div>
  );

  const TwoSectionDropdown = ({
    section1Title,
    section1Options,
    section1Selected,
    section2Title,
    section2Options,
    section2Selected,
    onSelect1,
    onSelect2,
  }: {
    section1Title?: string;
    section1Options: string[];
    section1Selected: string;
    section2Title?: string;
    section2Options: string[];
    section2Selected: string;
    onSelect1: (value: string) => void;
    onSelect2: (value: string) => void;
  }) => (
    <div className="py-1">
      {section1Title && (
        <div className="px-4 py-2 text-[13px] text-[#6b6c70]">{section1Title}</div>
      )}
      {section1Options.map((option) => (
        <button
          key={option}
          onClick={() => onSelect1(option)}
          className="w-full px-4 py-2.5 flex items-center justify-between text-left hover:bg-[rgba(255,255,255,0.06)] transition-colors"
        >
          <span className={`text-[14px] ${section1Selected === option ? 'text-white' : 'text-[#b0b1b4]'}`}>
            {option}
          </span>
          {section1Selected === option && (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M3 8l4 4 6-6" stroke="#00c8d4" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </button>
      ))}
      <div className="mx-4 my-1 border-t border-[rgba(255,255,255,0.06)]" />
      {section2Title && (
        <div className="px-4 py-2 text-[13px] text-[#6b6c70]">{section2Title}</div>
      )}
      {section2Options.map((option) => (
        <button
          key={option}
          onClick={() => onSelect2(option)}
          className="w-full px-4 py-2.5 flex items-center justify-between text-left hover:bg-[rgba(255,255,255,0.06)] transition-colors"
        >
          <span className={`text-[14px] ${section2Selected === option ? 'text-white' : 'text-[#b0b1b4]'}`}>
            {option}
          </span>
          {section2Selected === option && (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M3 8l4 4 6-6" stroke="#00c8d4" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </button>
      ))}
    </div>
  );

  return (
    <div className="flex-1 flex flex-col h-full" style={{ background: '#0F0F12' }}>
      {/* Filter Bar */}
      <div className="flex items-center justify-between px-4 py-2">
        <div className="flex items-center gap-2">
          {/* Search */}
          <button className="flex items-center gap-1.5 px-3 h-[32px] rounded-lg bg-[rgba(255,255,255,0.06)] hover:bg-[rgba(255,255,255,0.1)] transition-colors">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <circle cx="6" cy="6" r="4" stroke="#8b8c8f" strokeWidth="1.2" />
              <path d="M9 9l3 3" stroke="#8b8c8f" strokeWidth="1.2" strokeLinecap="round" />
            </svg>
          </button>

          {/* Divider */}
          <div className="w-[1px] h-[16px] bg-[rgba(255,255,255,0.1)]" />

          {/* Time Filter */}
          <div className="relative" ref={timeRef}>
            <button
              onClick={toggleTime}
              className="flex items-center gap-1.5 px-3 h-[32px] rounded-lg bg-[rgba(255,255,255,0.06)] hover:bg-[rgba(255,255,255,0.1)] transition-colors"
            >
              <span className="text-[13px] text-[#b0b1b4]">时间</span>
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className={`transition-transform ${timeDropdownOpen ? 'rotate-180' : ''}`}>
                <path d="M3 4.5l3 3 3-3" stroke="#8b8c8f" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
            </button>
            {timeDropdownOpen && (
              <div className={`absolute left-0 w-[240px] bg-[rgba(35,36,40,0.98)] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.5)] border border-[rgba(255,255,255,0.06)] overflow-hidden z-50 ${
                timeDirection === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
              }`}>
                {/* Date Range Picker */}
                <div className="px-4 py-3 flex items-center gap-2 border-b border-[rgba(255,255,255,0.06)]">
                  <div className="flex items-center gap-2 flex-1 h-[36px] px-3 rounded-lg bg-[rgba(255,255,255,0.06)]">
                    <span className="text-[13px] text-[#6b6c70]">开始日期</span>
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="ml-auto">
                      <rect x="2" y="3" width="10" height="9" rx="2" stroke="#6b6c70" strokeWidth="1.2" />
                      <path d="M5 1v4M9 1v4M2 6h10" stroke="#6b6c70" strokeWidth="1.2" strokeLinecap="round" />
                    </svg>
                  </div>
                  <span className="text-[#6b6c70]">-</span>
                  <div className="flex items-center gap-2 flex-1 h-[36px] px-3 rounded-lg bg-[rgba(255,255,255,0.06)]">
                    <span className="text-[13px] text-[#b0b1b4]">26-06-05</span>
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <rect x="2" y="3" width="10" height="9" rx="2" stroke="#6b6c70" strokeWidth="1.2" />
                      <path d="M5 1v4M9 1v4M2 6h10" stroke="#6b6c70" strokeWidth="1.2" strokeLinecap="round" />
                    </svg>
                  </div>
                </div>
                {/* Time Options */}
                <DropdownMenu
                  options={timeOptions}
                  selectedValue={selectedTime}
                  onSelect={(v) => {
                    setSelectedTime(v);
                    setTimeDropdownOpen(false);
                  }}
                />
              </div>
            )}
          </div>

          {/* Mode Filter */}
          <div className="relative" ref={modeRef}>
            <button
              onClick={toggleMode}
              className="flex items-center gap-1.5 px-3 h-[32px] rounded-lg bg-[rgba(255,255,255,0.06)] hover:bg-[rgba(255,255,255,0.1)] transition-colors"
            >
              <span className="text-[13px] text-[#b0b1b4]">生成模式</span>
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className={`transition-transform ${modeDropdownOpen ? 'rotate-180' : ''}`}>
                <path d="M3 4.5l3 3 3-3" stroke="#8b8c8f" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
            </button>
            {modeDropdownOpen && (
              <div className={`absolute left-0 w-[200px] bg-[rgba(35,36,40,0.98)] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.5)] border border-[rgba(255,255,255,0.06)] overflow-hidden z-50 ${
                modeDirection === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
              }`}>
                <DropdownMenu
                  title="生成模式"
                  options={modeOptions}
                  selectedValue={selectedMode}
                  onSelect={(v) => {
                    setSelectedMode(v);
                    setModeDropdownOpen(false);
                  }}
                />
              </div>
            )}
          </div>

          {/* Operation Filter */}
          <div className="relative" ref={operationRef}>
            <button
              onClick={toggleOperation}
              className="flex items-center gap-1.5 px-3 h-[32px] rounded-lg bg-[rgba(255,255,255,0.06)] hover:bg-[rgba(255,255,255,0.1)] transition-colors"
            >
              <span className="text-[13px] text-[#b0b1b4]">操作类型</span>
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className={`transition-transform ${operationDropdownOpen ? 'rotate-180' : ''}`}>
                <path d="M3 4.5l3 3 3-3" stroke="#8b8c8f" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
            </button>
            {operationDropdownOpen && (
              <div className={`absolute left-0 w-[200px] bg-[rgba(35,36,40,0.98)] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.5)] border border-[rgba(255,255,255,0.06)] overflow-hidden z-50 ${
                operationDirection === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
              }`}>
                <TwoSectionDropdown
                  section1Title="操作"
                  section1Options={['收藏']}
                  section1Selected={selectedOperation}
                  section2Title="类型"
                  section2Options={['超清', '补帧']}
                  section2Selected={selectedOperation}
                  onSelect1={(v) => {
                    setSelectedOperation(v);
                    setOperationDropdownOpen(false);
                  }}
                  onSelect2={(v) => {
                    setSelectedOperation(v);
                    setOperationDropdownOpen(false);
                  }}
                />
              </div>
            )}
          </div>
        </div>

        {/* Asset Library */}
        <button
          onClick={onNavigateToAssets}
          className="flex items-center gap-1.5 px-3 h-[32px] rounded-lg bg-[rgba(255,255,255,0.06)] hover:bg-[rgba(255,255,255,0.1)] transition-colors text-[13px] text-[#b0b1b4]"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <rect x="1" y="1" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.2" />
            <path d="M1 5h12" stroke="currentColor" strokeWidth="1.2" />
          </svg>
          资产库
        </button>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto px-8 pb-32" style={{ paddingLeft: '348px' }}>
        {creationData.map((group) => (
          <div key={group.date} className="mb-8">
            {/* Date Header */}
            <h3 className="text-[18px] font-medium text-white mb-4">{group.date}</h3>

            {group.items.map((item) => (
              <div key={item.id} className="mb-6">
                {/* Item Header */}
                <div className="flex items-center gap-3 mb-3">
                  {/* Avatar */}
                  <div className="w-[28px] h-[28px] rounded-full overflow-hidden bg-[#2d2f34] flex-shrink-0">
                    <div className="w-full h-full bg-gradient-to-br from-[#ff8e53] to-[#ff6b6b]" />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[14px] text-white">{item.title}</span>
                    <span className="text-[12px] text-[#6b6c70]">{item.model}</span>
                    <span className="text-[12px] text-[#6b6c70]">{item.ratio}</span>
                    <span className="text-[12px] text-[#6b6c70]">{item.resolution}</span>
                  </div>
                </div>

                {/* Image Grid */}
                <div className="grid grid-cols-4 gap-3 mb-3">
                  {item.images.map((img, i) => (
                    <div key={i} className="relative rounded-lg overflow-hidden aspect-video bg-[#1a1b1e] group cursor-pointer">
                      <img
                        src={img}
                        alt={`${item.title}-${i}`}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.style.display = 'none';
                          const colors = [
                            'from-[#ff8e53] to-[#ff6b6b]',
                            'from-[#667eea] to-[#764ba2]',
                            'from-[#4facfe] to-[#00f2fe]',
                            'from-[#f093fb] to-[#f5576c]',
                          ];
                          target.parentElement!.className = `relative rounded-lg overflow-hidden aspect-video bg-gradient-to-br ${colors[i]} group cursor-pointer`;
                        }}
                      />
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />
                    </div>
                  ))}
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2">
                  <button className="flex items-center gap-1.5 h-[28px] px-3 rounded-lg bg-[rgba(255,255,255,0.06)] hover:bg-[rgba(255,255,255,0.1)] transition-colors text-[12px] text-[#b0b1b4]">
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <path d="M2 6h8M5 3l3 3-3 3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    重新编辑
                  </button>
                  <button className="flex items-center gap-1.5 h-[28px] px-3 rounded-lg bg-[rgba(255,255,255,0.06)] hover:bg-[rgba(255,255,255,0.1)] transition-colors text-[12px] text-[#b0b1b4]">
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <path d="M2 3l4 4-4 4M6 3h4M6 7h4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                    </svg>
                    再次生成
                  </button>
                  <button className="w-[28px] h-[28px] rounded-lg bg-[rgba(255,255,255,0.06)] hover:bg-[rgba(255,255,255,0.1)] transition-colors flex items-center justify-center">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <circle cx="7" cy="3" r="1" fill="#8b8c8f" />
                      <circle cx="7" cy="7" r="1" fill="#8b8c8f" />
                      <circle cx="7" cy="11" r="1" fill="#8b8c8f" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Bottom Input - only on the right side */}
      <div className="absolute bottom-6 right-8 flex justify-center z-30" style={{ left: '280px' }}>
        <GenerationComponent
          variant="compact"
          expanded={bottomInputExpanded}
          onExpandedChange={setBottomInputExpanded}
        />
      </div>
    </div>
  );
}

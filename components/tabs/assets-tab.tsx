'use client';

import { useState, useEffect, useRef } from 'react';

const subTabs = {
  history: ['图片', '视频', '音频', '文档'],
  subject: ['全部'],
  canvas: ['无限画布'],
};

const filterOptions = {
  history: [
    { label: '操作', options: ['收藏'] },
    { label: '类型', options: ['超清', '补帧'] },
  ],
  subject: [
    { label: '操作', options: ['收藏'] },
  ],
  canvas: [
    { label: '操作', options: ['收藏'] },
  ],
};

// Mock asset data grouped by date, newest first
const assetGroups = [
  {
    date: '4月21日',
    items: [
      'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=orange%20shield%20icon%20with%20smile%20cute%20design%20dark%20background&image_size=square',
      'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=shield%20icon%20with%20helmet%20character%20cute%20dark%20background&image_size=square',
      'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=orange%20shield%20icon%20with%20star%20badge%20dark%20background&image_size=square',
      'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=orange%20shield%20icon%20with%20sparkles%20cute%20dark%20background&image_size=square',
    ],
  },
  {
    date: '4月20日',
    items: Array.from({ length: 16 }, (_, i) =>
      `https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=3d%20orange%20gold%20coin%20icon%20with%20chinese%20character%20积%20glass%20crystal%20transparent%20design%20${i % 3 === 0 ? 'dark%20background' : 'light%20background'}&image_size=square`
    ),
  },
  {
    date: '4月19日',
    items: Array.from({ length: 20 }, (_, i) =>
      `https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=3d%20orange%20gold%20shield%20icon%20glass%20crystal%20design%20${i % 2 === 0 ? 'dark' : 'light'}%20background&image_size=square`
    ),
  },
];

// Mock canvas data
const canvasProjects = [
  { id: '1', name: '未命名项目', type: '画布', modified: '1小时前', images: [
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=blue%20crystal%20gem%20icon%203d%20design&image_size=square',
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=blue%20crystal%20gem%20splash%20water%203d%20design&image_size=square',
  ]},
  { id: '2', name: '未命名项目', type: '画布', modified: '05月16日修改', images: [
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=cute%20orange%20money%20bag%20character%203d&image_size=square',
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=cute%20orange%20money%20bag%20character%20with%20coins%203d&image_size=square',
  ]},
  { id: '3', name: '未命名项目', type: '画布', modified: '04月20日修改', images: [
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=3d%20orange%20gold%20coin%20icon%20glass%20crystal&image_size=square',
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=3d%20orange%20gold%20coin%20icon%20close%20up%20glass%20crystal&image_size=square',
  ]},
  { id: '4', name: '未命名项目', type: '画布', modified: '01月30日修改', images: [
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=stack%20of%20gold%20and%20silver%20coins%20realistic&image_size=square',
  ]},
  { id: '5', name: '未命名项目', type: '画布', modified: '01月12日修改', images: [
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=panda%20logo%20design%20white%20background&image_size=square',
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=panda%20logo%20yellow%20coin%20design&image_size=square',
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=panda%20logo%20gold%20coin%20design&image_size=square',
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=panda%20logo%20dark%20background%20design&image_size=square',
  ]},
];

// Mock subject data
const subjectItems = [
  { id: '1', name: '未命名主体', modified: '1小时前' },
  { id: '2', name: '未命名主体', modified: '昨天' },
  { id: '3', name: '未命名主体', modified: '3天前' },
];

type FilterSection = { label: string; options: string[] };

interface FilterDropdownProps {
  options: FilterSection[];
  selectedFilter: string;
  onSelect: (value: string) => void;
  open: boolean;
  onToggle: () => void;
}

function FilterDropdown({ options, selectedFilter, onSelect, open, onToggle }: FilterDropdownProps) {
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        onToggle();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={onToggle}
        className={`flex items-center gap-1 h-[28px] px-3 rounded-lg text-[12px] transition-colors ${
          open
            ? 'bg-[rgba(255,255,255,0.08)] text-white'
            : 'text-[#8b8c8f] hover:text-white'
        }`}
      >
        筛选
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className={`transition-transform ${open ? 'rotate-180' : ''}`}>
          <path d="M3 4.5l3 3 3-3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      </button>
      {open && (
        <div className="absolute left-0 top-full mt-2 w-[200px] bg-[rgba(35,36,40,0.98)] rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.5)] border border-[rgba(255,255,255,0.06)] overflow-hidden z-50">
          <div className="py-1">
            {options.map((section, si) => (
              <div key={si}>
                <div className="px-4 py-2 text-[13px] text-[#6b6c70]">{section.label}</div>
                {section.options.map((opt) => (
                  <button
                    key={opt}
                    onClick={() => { onSelect(opt); }}
                    className="w-full px-4 py-2.5 flex items-center justify-between text-left hover:bg-[rgba(255,255,255,0.06)] transition-colors"
                  >
                    <span className={`text-[14px] ${selectedFilter === opt ? 'text-white' : 'text-[#b0b1b4]'}`}>{opt}</span>
                    {selectedFilter === opt && (
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M3 8l4 4 6-6" stroke="#00c8d4" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </button>
                ))}
                {si < options.length - 1 && <div className="mx-4 my-1 border-t border-[rgba(255,255,255,0.06)]" />}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AssetsTab() {
  const [activeMainTab, setActiveMainTab] = useState<'history' | 'subject' | 'canvas'>('history');
  const [activeSubTab, setActiveSubTab] = useState('图片');
  const [batchMode, setBatchMode] = useState(false);
  const [selectedAssets, setSelectedAssets] = useState<Set<string>>(new Set());
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set(assetGroups.map(g => g.date)));
  const [filterOpen, setFilterOpen] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState('');

  const handleTabChange = (tab: 'history' | 'subject' | 'canvas') => {
    setActiveMainTab(tab);
    const tabs = subTabs[tab];
    setActiveSubTab(tabs[0]);
    setSelectedFilter('');
    setFilterOpen(false);
  };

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

  const getVisibleItems = (items: string[], date: string) => {
    if (expandedGroups.has(date)) return items;
    return items.slice(0, 12);
  };

  const currentFilterOptions = filterOptions[activeMainTab];

  return (
    <div className="flex-1 flex flex-col h-full" style={{ background: '#0F0F12' }}>
      {/* Top Tabs */}
      <div className="flex items-center gap-1 px-6 pt-4">
        {[
          { key: 'history' as const, label: '生成历史' },
          { key: 'subject' as const, label: '主体' },
          { key: 'canvas' as const, label: '画布' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => handleTabChange(tab.key)}
            className={`h-[32px] px-4 rounded-lg text-[13px] transition-colors ${
              activeMainTab === tab.key
                ? 'bg-[rgba(255,255,255,0.1)] text-white'
                : 'text-[#8b8c8f] hover:text-white hover:bg-[rgba(255,255,255,0.06)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Sub Tabs & Toolbar */}
      <div className="flex items-center justify-between px-6 pt-3 pb-2">
        <div className="flex items-center gap-1">
          {subTabs[activeMainTab].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveSubTab(tab)}
              className={`h-[28px] px-3 rounded-lg text-[12px] transition-colors ${
                activeSubTab === tab
                  ? 'bg-[rgba(255,255,255,0.08)] text-white'
                  : 'text-[#8b8c8f] hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}

          {/* Filter Dropdown */}
          <FilterDropdown
            options={currentFilterOptions}
            selectedFilter={selectedFilter}
            onSelect={(v) => { setSelectedFilter(v); setFilterOpen(false); }}
            open={filterOpen}
            onToggle={() => setFilterOpen(!filterOpen)}
          />
        </div>

        <div className="flex items-center gap-2">
          {/* Search */}
          <div className="flex items-center gap-1.5 px-3 h-[32px] rounded-lg bg-[rgba(255,255,255,0.06)]">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <circle cx="6" cy="6" r="4" stroke="#8b8c8f" strokeWidth="1.2" />
              <path d="M9 9l3 3" stroke="#8b8c8f" strokeWidth="1.2" strokeLinecap="round" />
            </svg>
          </div>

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

          {/* Sync to CapCut */}
          <button className="flex items-center gap-1.5 px-3 h-[32px] rounded-lg bg-[rgba(255,255,255,0.06)] text-[13px] text-[#b0b1b4] hover:bg-[rgba(255,255,255,0.1)] transition-colors">
            同步到剪映
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M2 7h10M8 3l4 4-4 4" stroke="#8b8c8f" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>

      {/* Batch toolbar */}
      {batchMode && selectedAssets.size > 0 && (
        <div className="mx-6 mb-2 px-4 h-[36px] rounded-lg bg-[rgba(0,200,212,0.08)] flex items-center gap-3 text-[13px] text-[#00c8d4]">
          <span>已选择 {selectedAssets.size} 项</span>
          <div className="flex items-center gap-3">
            <button className="hover:text-white transition-colors">下载</button>
            <button className="hover:text-white transition-colors">移动</button>
            <button className="hover:text-white transition-colors">删除</button>
          </div>
        </div>
      )}

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto px-6 pb-6">
        {activeMainTab === 'history' && (
          <>
            {assetGroups.map((group) => {
              const visibleItems = getVisibleItems(group.items, group.date);
              const hasMore = group.items.length > 12;
              const isExpanded = expandedGroups.has(group.date);

              return (
                <div key={group.date} className="mb-6">
                  <h3 className="text-[16px] font-medium text-white mb-3">{group.date}</h3>
                  <div className="grid grid-cols-4 gap-1.5">
                    {visibleItems.map((img, i) => {
                      const assetId = `${group.date}-${i}`;
                      return (
                        <div
                          key={assetId}
                          className="relative aspect-square rounded-lg overflow-hidden bg-[#1a1b1e] group cursor-pointer"
                          onClick={() => batchMode && toggleSelect(assetId)}
                        >
                          <img
                            src={img}
                            alt={`${group.date}-${i}`}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.style.display = 'none';
                            }}
                          />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors" />
                          {i === 2 && (
                            <div className="absolute top-2 right-2 w-[20px] h-[20px] rounded-[4px] bg-black/40 flex items-center justify-center">
                              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                                <path d="M6 1l1.5 3.5L11 5l-2.5 2.5L9 11 6 9.5 3 11l.5-3.5L1 5l3.5-.5L6 1z" stroke="white" strokeWidth="1" />
                              </svg>
                            </div>
                          )}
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
                      onClick={() => toggleGroup(group.date)}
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
            })}
          </>
        )}

        {activeMainTab === 'subject' && (
          <div className="grid grid-cols-4 gap-4">
            {/* New Subject Card */}
            <div className="aspect-square rounded-xl bg-[rgba(255,255,255,0.04)] border border-dashed border-[rgba(255,255,255,0.08)] flex flex-col items-center justify-center cursor-pointer hover:bg-[rgba(255,255,255,0.06)] transition-colors">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path d="M12 5v14M5 12h14" stroke="#8b8c8f" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <span className="text-[12px] text-[#8b8c8f] mt-2">新建主体</span>
            </div>
            {/* Subject Items */}
            {subjectItems.map((item) => (
              <div
                key={item.id}
                className="aspect-square rounded-xl bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.06)] flex flex-col items-center justify-center cursor-pointer hover:bg-[rgba(255,255,255,0.06)] transition-colors"
              >
                <div className="w-[60px] h-[60px] rounded-full bg-gradient-to-br from-[#ff8e53] to-[#ff6b6b] mb-3" />
                <span className="text-[13px] text-white">{item.name}</span>
                <span className="text-[11px] text-[#6b6c70] mt-1">{item.modified}</span>
              </div>
            ))}
          </div>
        )}

        {activeMainTab === 'canvas' && (
          <>
            {/* New Project Card */}
            <div className="mb-6">
              <div className="grid grid-cols-4 gap-4">
                <div className="rounded-xl bg-[rgba(255,255,255,0.04)] border border-dashed border-[rgba(255,255,255,0.08)] flex flex-col items-center justify-center cursor-pointer hover:bg-[rgba(255,255,255,0.06)] transition-colors" style={{ aspectRatio: '16/9' }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <path d="M12 5v14M5 12h14" stroke="#8b8c8f" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                  <span className="text-[12px] text-[#8b8c8f] mt-2">新建项目</span>
                </div>
              </div>
            </div>

            {/* Canvas Projects Grid */}
            <div className="grid grid-cols-4 gap-4">
              {canvasProjects.map((project) => (
                <div key={project.id} className="cursor-pointer group">
                  {/* Thumbnail Preview */}
                  <div className="relative rounded-xl overflow-hidden bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.06)] mb-2" style={{ aspectRatio: '16/9' }}>
                    <div className="grid grid-cols-2 h-full">
                      {project.images.map((img, i) => (
                        <div key={i} className="relative overflow-hidden">
                          <img
                            src={img}
                            alt={`${project.name}-${i}`}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.style.display = 'none';
                            }}
                          />
                        </div>
                      ))}
                    </div>
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />
                  </div>
                  {/* Project Info */}
                  <div className="px-1">
                    <p className="text-[13px] text-white truncate">{project.name}</p>
                    <p className="text-[11px] text-[#6b6c70] mt-0.5">{project.type} · {project.modified}</p>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

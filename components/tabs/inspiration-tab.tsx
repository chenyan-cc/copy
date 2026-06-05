'use client';

import { useState, useRef, useEffect } from 'react';
import GenerationComponent from '@/components/generation-component';

// AI generated image URLs
const aiImages = {
  banner: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20creator%20growth%20plan%20poster%2C%20blue%20gradient%20background%2C%20modern%20tech%20style%2C%20digital%20art&image_size=landscape_16_9',
  discovery: [
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20generated%20cyberpunk%20city%20landscape%20neon%20lights%20futuristic%20digital%20art&image_size=landscape_16_9',
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20generated%20ancient%20chinese%20beauty%20traditional%20costume%20elegant%20portrait&image_size=portrait_4_3',
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20generated%20cute%20robot%20character%20cartoon%20style%203d%20render&image_size=square',
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20generated%20abstract%20gradient%20colorful%20minimalist%20wallpaper&image_size=landscape_16_9',
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20generated%20festival%20concert%20poster%20vibrant%20colors%20summer%20music&image_size=landscape_16_9',
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20generated%20dragon%20boat%20festival%20zongzi%20traditional%20chinese%20food&image_size=landscape_16_9',
  ],
  shortVideo: [
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20generated%20short%20video%20thumbnail%20cinematic%20scene%20dramatic%20lighting&image_size=portrait_4_3',
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20generated%20anime%20style%20character%20dynamic%20pose%20colorful&image_size=portrait_4_3',
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20generated%20nature%20landscape%20sunset%20mountains%20cinematic&image_size=portrait_4_3',
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20generated%20sci-fi%20space%20station%20futuristic%20interior&image_size=portrait_4_3',
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20generated%20fantasy%20forest%20magical%20creatures%20enchanted&image_size=portrait_4_3',
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20generated%20urban%20street%20photography%20neon%20night%20city&image_size=portrait_4_3',
  ],
  activity: [
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20generated%20youth%20creative%20contest%20poster%20modern%20art%20style&image_size=landscape_16_9',
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20generated%20summer%20music%20festival%20poster%20vibrant%20colorful&image_size=landscape_4_3',
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20generated%20traditional%20festival%20creative%20season%20poster&image_size=landscape_4_3',
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20generated%20national%20trend%20design%20contest%20chinese%20style&image_size=landscape_4_3',
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20generated%20art%20exhibition%20gallery%20modern%20abstract&image_size=landscape_4_3',
  ],
};

export default function InspirationTab() {
  const [activeSubTab, setActiveSubTab] = useState<'discovery' | 'short' | 'activity'>('discovery');
  const [showBottomInput, setShowBottomInput] = useState(false);
  const [bottomInputExpanded, setBottomInputExpanded] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Monitor scroll position to handle sticky header and bottom input visibility
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const scrollTop = container.scrollTop;
      const shouldShow = scrollTop > 300;

      setShowBottomInput(shouldShow);

      // If scrolled back to top, collapse expanded bottom input
      if (!shouldShow && bottomInputExpanded) {
        setBottomInputExpanded(false);
      }
    };

    container.addEventListener('scroll', handleScroll);
    return () => container.removeEventListener('scroll', handleScroll);
  }, [bottomInputExpanded]);

  return (
    <div ref={scrollContainerRef} className="flex-1 flex flex-col items-center overflow-y-auto relative h-full w-full">
      {/* Generation Component */}
      <GenerationComponent />

      {/* Feature Cards */}
      <div className="flex gap-3 mt-6 mb-8 px-4">
        <button className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[#15161A] hover:bg-[#1e1f24] transition-colors relative">
          <div className="w-[40px] h-[40px] rounded-lg bg-gradient-to-br from-[#ff6b6b] to-[#ff8e53] flex items-center justify-center">
            <span className="text-[16px] font-bold text-white">O</span>
          </div>
          <div className="text-left">
            <div className="flex items-center gap-1.5">
              <span className="text-[14px] text-white font-medium">Octo</span>
              <span className="text-[10px] px-1 py-0.5 rounded bg-[rgba(0,200,212,0.2)] text-[#00c8d4]">Beta</span>
            </div>
            <span className="text-[12px] text-[#8b8c8f]">Vibe create，创作自然流动</span>
          </div>
        </button>

        <button className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[#15161A] hover:bg-[#1e1f24] transition-colors">
          <div className="w-[40px] h-[40px] rounded-lg bg-gradient-to-br from-[#667eea] to-[#764ba2] flex items-center justify-center">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <rect x="3" y="3" width="14" height="14" rx="2" stroke="white" strokeWidth="1.5" />
              <path d="M7 7h6M7 10h6M7 13h4" stroke="white" strokeWidth="1" strokeLinecap="round" />
            </svg>
          </div>
          <div className="text-left">
            <span className="text-[14px] text-white font-medium">无限画布</span>
            <span className="text-[12px] text-[#8b8c8f] block">自由创作</span>
          </div>
        </button>

        <button className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[#15161A] hover:bg-[#1e1f24] transition-colors">
          <div className="w-[40px] h-[40px] rounded-lg bg-gradient-to-br from-[#00c8d4] to-[#0088aa] flex items-center justify-center">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M2 10h6l3-6 5 12 2-6h2" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="text-left">
            <span className="text-[14px] text-white font-medium">Agent 模式</span>
            <span className="text-[12px] text-[#8b8c8f] block">S2.0视频创作</span>
          </div>
        </button>

        <button className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[#15161A] hover:bg-[#1e1f24] transition-colors">
          <div className="w-[40px] h-[40px] rounded-lg bg-gradient-to-br from-[#f093fb] to-[#f5576c] flex items-center justify-center">
            <span className="text-[16px] font-bold text-white">4.1</span>
          </div>
          <div className="text-left">
            <span className="text-[14px] text-white font-medium">图片生成</span>
            <span className="text-[12px] text-[#8b8c8f] block">智能美学提升</span>
          </div>
        </button>

        <button className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[#15161A] hover:bg-[#1e1f24] transition-colors">
          <div className="w-[40px] h-[40px] rounded-lg bg-gradient-to-br from-[#4facfe] to-[#00f2fe] flex items-center justify-center">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M5 3v14l12-7L5 3z" fill="white" />
            </svg>
          </div>
          <div className="text-left">
            <span className="text-[14px] text-white font-medium">视频生成</span>
            <span className="text-[12px] text-[#8b8c8f] block">一键到顶</span>
          </div>
        </button>
      </div>

      {/* Sticky Tab Navigation */}
      <div className="sticky top-0 z-40 w-full bg-[#0F0F12]" style={{ left: 0, right: 0 }}>
        <div className="flex items-center gap-4 py-3" style={{ paddingLeft: '100px', paddingRight: '16px', maxWidth: '100%', width: '100%' }}>
          <button
            onClick={() => setActiveSubTab('discovery')}
            className={`px-4 py-2 rounded-lg text-[14px] transition-colors ${
              activeSubTab === 'discovery' ? 'bg-[#25272c] text-white font-medium' : 'text-[#8b8c8f] hover:text-white'
            }`}
          >
            发现
          </button>
          <button
            onClick={() => setActiveSubTab('short')}
            className={`px-4 py-2 rounded-lg text-[14px] transition-colors ${
              activeSubTab === 'short' ? 'bg-[#25272c] text-white font-medium' : 'text-[#8b8c8f] hover:text-white'
            }`}
          >
            短片
          </button>
          <button
            onClick={() => setActiveSubTab('activity')}
            className={`px-4 py-2 rounded-lg text-[14px] transition-colors ${
              activeSubTab === 'activity' ? 'bg-[#25272c] text-white font-medium' : 'text-[#8b8c8f] hover:text-white'
            }`}
          >
            活动
          </button>
          <div className="flex items-center gap-2 ml-auto">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <circle cx="6" cy="6" r="5" stroke="#8b8c8f" strokeWidth="1.2" />
              <path d="M10 10l2.5 2.5" stroke="#8b8c8f" strokeWidth="1.2" strokeLinecap="round" />
            </svg>
            <input
              type="text"
              placeholder="二次元"
              className="w-[140px] h-[32px] px-3 rounded-lg bg-[#1a1b1e] border border-[rgba(255,255,255,0.1)] text-[13px] text-white placeholder:text-[#8b8c8f] outline-none"
            />
          </div>
        </div>
      </div>

      {/* Discovery Content */}
      {activeSubTab === 'discovery' && (
        <div className="w-full px-4 pb-8" style={{ paddingLeft: '100px', paddingRight: '16px' }}>
          {/* Banner */}
          <div className="relative w-full h-[200px] rounded-2xl overflow-hidden mb-6">
            <img
              src={aiImages.banner}
              alt="creator plan"
              className="w-full h-full object-cover"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.style.display = 'none';
                target.parentElement!.style.background = 'linear-gradient(to right, #2d4a7a, #1a2a4a)';
              }}
            />
            <div className="absolute inset-0 flex flex-col justify-end p-6 bg-gradient-to-t from-black/60 to-transparent">
              <span className="text-[10px] px-2 py-0.5 rounded bg-[#ffe066] text-black w-fit mb-2">本视觉</span>
              <h3 className="text-[24px] font-bold text-white leading-tight">创作者成长计划</h3>
              <p className="text-[14px] text-white/80 mt-2">即梦AI 创作者成长计划 · 新视觉</p>
            </div>
          </div>

          {/* Image Grid */}
          <div className="grid grid-cols-4 gap-3">
            {/* Large card */}
            <div className="col-span-2 row-span-2 relative rounded-xl overflow-hidden aspect-square">
              <img
                src={aiImages.discovery[0]}
                alt="discovery 1"
                className="w-full h-full object-cover"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'none';
                  target.parentElement!.style.background = 'linear-gradient(to bottom right, #1a3a5a, #0a1a2a)';
                }}
              />
            </div>

            {/* Small cards */}
            {aiImages.discovery.slice(1).map((img, i) => (
              <div key={i} className="relative rounded-xl overflow-hidden aspect-square group cursor-pointer">
                <img
                  src={img}
                  alt={`discovery ${i + 2}`}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.style.display = 'none';
                    const colors = [
                      'from-[#2a1a3a] to-[#1a0a2a]',
                      'from-[#1a3a2a] to-[#0a2a1a]',
                      'from-[#3a2a1a] to-[#2a1a0a]',
                      'from-[#1a2a3a] to-[#0a1a2a]',
                      'from-[#3a1a2a] to-[#2a0a1a]',
                    ];
                    target.parentElement!.className = `relative rounded-xl overflow-hidden aspect-square group cursor-pointer bg-gradient-to-br ${colors[i]}`;
                  }}
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Short Video Content */}
      {activeSubTab === 'short' && (
        <div className="w-full px-4 pb-8" style={{ paddingLeft: '100px', paddingRight: '16px' }}>
          <div className="grid grid-cols-3 gap-4">
            {aiImages.shortVideo.map((img, i) => (
              <div key={i} className="relative rounded-xl overflow-hidden aspect-[9/16] group cursor-pointer">
                <img
                  src={img}
                  alt={`short video ${i + 1}`}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.style.display = 'none';
                    const bgClass = i % 2 === 0 ? 'from-[#1a2a4a] to-[#0a1a2a]' : 'from-[#2a1a3a] to-[#1a0a2a]';
                    target.parentElement!.className = `relative rounded-xl overflow-hidden aspect-[9/16] group cursor-pointer bg-gradient-to-b ${bgClass}`;
                  }}
                />
                {/* Duration badge */}
                <div className="absolute bottom-3 left-3 px-2 py-1 rounded bg-black/60 text-[11px] text-white">
                  00:{10 + i * 5}
                </div>
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Activity Content */}
      {activeSubTab === 'activity' && (
        <div className="w-full px-4 pb-8" style={{ paddingLeft: '100px', paddingRight: '16px' }}>
          <div className="space-y-4">
            {/* Activity Banner */}
            <div className="relative w-full h-[160px] rounded-2xl overflow-hidden">
              <img
                src={aiImages.activity[0]}
                alt="activity banner"
                className="w-full h-full object-cover"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'none';
                  target.parentElement!.style.background = 'linear-gradient(to right, #4a2a1a, #2a1a0a)';
                }}
              />
              <div className="absolute inset-0 flex items-center p-6 bg-gradient-to-r from-black/50 to-transparent">
                <div>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-[#ff6b6b] text-white w-fit mb-2">热门活动</span>
                  <h3 className="text-[20px] font-bold text-white">即梦AI青年创意大赛</h3>
                  <p className="text-[13px] text-white/70 mt-1">大学生广告艺术学院奖 × 即梦AI</p>
                  <div className="mt-3 flex items-center gap-2">
                    <span className="text-[12px] text-[#00c8d4]">已有 3029 人参与</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Activity Cards */}
            <div className="grid grid-cols-2 gap-4">
              {aiImages.activity.slice(1).map((img, index) => {
                const titles = ['夏日音乐会', '端午创作季', '国潮设计大赛', 'AI艺术展'];
                const participants = ['1,234', '892', '2,156', '567'];
                return (
                  <div key={index} className="relative h-[120px] rounded-xl overflow-hidden cursor-pointer group">
                    <img
                      src={img}
                      alt={titles[index]}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                        const colors = [
                          'from-[#ff6b6b] to-[#ff8e53]',
                          'from-[#4facfe] to-[#00f2fe]',
                          'from-[#f093fb] to-[#f5576c]',
                          'from-[#667eea] to-[#764ba2]',
                        ];
                        target.parentElement!.className = `relative h-[120px] rounded-xl overflow-hidden cursor-pointer group bg-gradient-to-br ${colors[index]}`;
                      }}
                    />
                    <div className="absolute inset-0 bg-black/40 group-hover:bg-black/30 transition-colors p-4 flex flex-col justify-end">
                      <h4 className="text-[16px] font-bold text-white">{titles[index]}</h4>
                      <p className="text-[12px] text-white/80 mt-1">{participants[index]} 人参与</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Fixed Bottom Input */}
      {showBottomInput && (
        <div className="fixed bottom-6 left-[80px] right-0 flex justify-center z-30 transition-all duration-300">
          <GenerationComponent
            variant="compact"
            expanded={bottomInputExpanded}
            onExpandedChange={setBottomInputExpanded}
          />
        </div>
      )}
    </div>
  );
}

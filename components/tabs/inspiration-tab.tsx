'use client';

import { useState, useRef, useEffect } from 'react';
import GenerationComponent from '@/components/generation-component';
import ImageDetailModal from '@/components/image-detail-modal';

interface ImageItem {
  id?: string;
  url: string;
  title: string;
  prompt: string;
  model?: string;
  ratio?: string;
}

const aiImages = {
  discovery: [
    {
      url: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20generated%20dreamy%20watercolor%20landscape%20mountains%20and%20lake%20soft%20colors&image_size=portrait_4_3',
      title: '梦幻水彩山水',
      prompt: 'Dreamy watercolor landscape with mountains and lake, soft pastel colors, artistic rendering, peaceful atmosphere',
      model: '豆包 Seedream 5.0',
      ratio: '3:4',
    },
    {
      url: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20generated%20cyberpunk%20city%20neon%20lights%20night%20scene&image_size=portrait_4_3',
      title: '赛博朋克城市',
      prompt: 'Cyberpunk city with neon lights, futuristic architecture, night scene, atmospheric rain',
      model: 'Qwen Image 2.0',
      ratio: '3:4',
    },
    {
      url: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20generated%20cute%20cat%20kawaii%20illustration%20soft%20pastel&image_size=square',
      title: '可爱猫咪插画',
      prompt: 'Cute cat kawaii illustration, soft pastel colors, chibi style, adorable expression',
      model: '豆包 Seedream 5.0',
      ratio: '1:1',
    },
    {
      url: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20generated%20traditional%20chinese%20ink%20painting%20landscape&image_size=landscape_16_9',
      title: '传统水墨画',
      prompt: 'Traditional Chinese ink painting landscape, misty mountains, poetic atmosphere, monochrome tones',
      model: '通义万相 2.0',
      ratio: '16:9',
    },
    {
      url: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20generated%20fantasy%20forest%20with%20glowing%20mushrooms%20and%20fireflies&image_size=portrait_4_3',
      title: '奇幻发光森林',
      prompt: 'Fantasy forest with glowing mushrooms and fireflies, magical atmosphere, bioluminescent plants',
      model: 'Qwen Image 2.0',
      ratio: '3:4',
    },
    {
      url: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20generated%20abstract%20fluid%20art%20colorful%20swirls%20gradient&image_size=landscape_16_9',
      title: '抽象流体艺术',
      prompt: 'Abstract fluid art with colorful swirls and gradients, dynamic composition, vibrant colors',
      model: '豆包 Seedream 5.0',
      ratio: '16:9',
    },
    {
      url: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20generated%20ancient%20temple%20at%20sunset%20golden%20light&image_size=portrait_4_3',
      title: '日落古寺',
      prompt: 'Ancient temple at sunset with golden light, serene atmosphere, traditional architecture',
      model: 'Qwen Image 2.0',
      ratio: '3:4',
    },
    {
      url: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20generated%20space%20nebula%20cosmic%20art%20stunning%20colors&image_size=square',
      title: '宇宙星云',
      prompt: 'Space nebula cosmic art, stunning colors, deep space photography style, stars and galaxies',
      model: '通义万相 2.0',
      ratio: '1:1',
    },
    {
      url: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20generated%20cherry%20blossom%20garden%20spring%20scene%20pink%20petals&image_size=portrait_4_3',
      title: '樱花花园',
      prompt: 'Cherry blossom garden in spring, pink petals falling, romantic atmosphere, soft lighting',
      model: '豆包 Seedream 5.0',
      ratio: '3:4',
    },
  ] as ImageItem[],
};

export default function InspirationTab({ onNavigateToGenerate }: { onNavigateToGenerate?: (data: { prompt: string; images: string[] }) => void }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showBottomInput, setShowBottomInput] = useState(false);
  const [bottomInputExpanded, setBottomInputExpanded] = useState(false);
  const [selectedImage, setSelectedImage] = useState<ImageItem | null>(null);
  const [makeSamePrompt, setMakeSamePrompt] = useState<string | null>(null);
  const [makeSameImage, setMakeSameImage] = useState<string | null>(null);
  const [showMakeSameModal, setShowMakeSameModal] = useState(false);
  const [activeTab] = useState<'discovery'>('discovery');
  const [collectedImages, setCollectedImages] = useState<ImageItem[]>([]);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const discoveryImages = [...collectedImages, ...aiImages.discovery];

  const filteredImages = discoveryImages.filter(img =>
    searchQuery === '' ||
    img.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    img.prompt.toLowerCase().includes(searchQuery.toLowerCase())
  );

  useEffect(() => {
    const loadCollectedImages = async () => {
      try {
        const response = await fetch('/api/collected-images');
        if (response.ok) {
          const data = await response.json();
          const items: ImageItem[] = (data.data || []).map((item: any) => ({
            url: item.url,
            title: item.title,
            prompt: item.prompt,
            model: item.model,
            ratio: item.ratio,
            id: item.id,
          }));
          setCollectedImages(items);
        }
      } catch (error) {
        console.error('Failed to load collected images:', error);
      }
    };
    
    loadCollectedImages();
    window.addEventListener('collectedImagesChanged', loadCollectedImages);
    return () => {
      window.removeEventListener('collectedImagesChanged', loadCollectedImages);
    };
  }, []);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const scrollTop = container.scrollTop;
      const shouldShow = scrollTop > 300;

      setShowBottomInput(shouldShow);

      if (!shouldShow && bottomInputExpanded) {
        setBottomInputExpanded(false);
      }
    };

    container.addEventListener('scroll', handleScroll);
    return () => container.removeEventListener('scroll', handleScroll);
  }, [bottomInputExpanded]);

  const handleImageClick = (image: ImageItem) => {
    setSelectedImage(image);
  };

  const handleFavoriteFromDetail = async (imageUrl: string, prompt: string, model?: string, ratio?: string) => {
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
      setCollectedImages(collected);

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
    } else {
      collected = collected.filter(img => img.url !== imageUrl);
      localStorage.setItem('collectedImages', JSON.stringify(collected));
      setCollectedImages(collected);

      // 如果是管理员，同步从数据库删除
      if (isAdmin && userId) {
        try {
          // 先获取要删除的图片的ID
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
    }

    window.dispatchEvent(new CustomEvent('collectedImagesChanged'));
  };

  const handleMakeSame = (prompt: string) => {
    setMakeSamePrompt(prompt);
    setMakeSameImage(null);
    setShowMakeSameModal(true);
  };

  const handleUseAsReference = (prompt: string, imageUrl: string) => {
    setMakeSamePrompt(prompt);
    setMakeSameImage(imageUrl);
    setShowMakeSameModal(true);
  };

  const handleCloseMakeSame = () => {
    setShowMakeSameModal(false);
    setMakeSamePrompt(null);
    setMakeSameImage(null);
  };

  console.log('InspirationTab: onNavigateToGenerate is', typeof onNavigateToGenerate);
  return (
    <div ref={scrollContainerRef} className="flex-1 flex flex-col items-center overflow-y-auto relative h-full w-full">
      <GenerationComponent onNavigateToGenerate={onNavigateToGenerate} skipGeneration={true} />

      {/* Sub-tabs Navigation */}
      <div className="sticky top-0 z-40 w-full bg-[#0F0F12]" style={{ left: 0, right: 0 }}>
        <div className="flex items-center gap-4 py-3" style={{ paddingLeft: '100px', paddingRight: '16px', maxWidth: '100%', width: '100%' }}>
          <div className="flex items-center gap-2">
            <button
              className="px-4 py-2 text-[14px] font-medium text-white"
            >
              发现
            </button>
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <circle cx="6" cy="6" r="5" stroke="#8b8c8f" strokeWidth="1.2" />
              <path d="M10 10l2.5 2.5" stroke="#8b8c8f" strokeWidth="1.2" strokeLinecap="round" />
            </svg>
            <input
              type="text"
              placeholder="搜索图片..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-[140px] h-[32px] px-3 rounded-lg bg-[#1a1b1e] border border-[rgba(255,255,255,0.1)] text-[13px] text-white placeholder:text-[#8b8c8f] outline-none"
            />
          </div>
        </div>
      </div>

      {/* Image Grid */}
      <div className="w-full px-4 pb-8" style={{ paddingLeft: '100px', paddingRight: '16px' }}>
        {/* Discovery tab content */}
        {filteredImages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <svg width="64" height="64" viewBox="0 0 64 64" fill="none" className="mb-4">
              <circle cx="28" cy="28" r="16" stroke="#8b8c8f" strokeWidth="2" />
              <path d="M40 40l16 16" stroke="#8b8c8f" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <p className="text-[14px] text-[#8b8c8f]">未找到相关图片</p>
            <button
              onClick={() => setSearchQuery('')}
              className="mt-3 px-4 py-2 rounded-lg bg-[#25272c] text-[13px] text-white hover:bg-[#303238] transition-colors"
            >
              清除搜索
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-3">
            {/* Featured image (first one) */}
            <div
              className="col-span-2 row-span-2 relative rounded-xl overflow-hidden aspect-square cursor-pointer group"
              onClick={() => handleImageClick(filteredImages[0])}
            >
              <img
                src={filteredImages[0].url}
                alt={filteredImages[0].title}
                className="w-full h-full object-cover transition-transform group-hover:scale-105"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'none';
                  target.parentElement!.style.background = 'linear-gradient(to bottom right, #1a3a5a, #0a1a2a)';
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="absolute bottom-3 left-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                <p className="text-[13px] text-white font-medium truncate">{filteredImages[0].title}</p>
              </div>
            </div>

            {/* Other images */}
            {filteredImages.slice(1).map((img, i) => (
              <div
                key={i}
                className="relative rounded-xl overflow-hidden aspect-square group cursor-pointer"
                onClick={() => handleImageClick(img)}
              >
                <img
                  src={img.url}
                  alt={img.title}
                  className="w-full h-full object-cover transition-transform group-hover:scale-105"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.style.display = 'none';
                    const colors = [
                      'from-[#2a1a3a] to-[#1a0a2a]',
                      'from-[#1a3a2a] to-[#0a2a1a]',
                      'from-[#3a2a1a] to-[#2a1a0a]',
                      'from-[#1a2a3a] to-[#0a1a2a]',
                      'from-[#3a1a2a] to-[#2a0a1a]',
                      'from-[#2a3a1a] to-[#1a2a0a]',
                      'from-[#1a2a4a] to-[#0a1a3a]',
                      'from-[#3a2a3a] to-[#2a1a2a]',
                    ];
                    target.parentElement!.className = `relative rounded-xl overflow-hidden aspect-square group cursor-pointer bg-gradient-to-br ${colors[i]}`;
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="absolute bottom-2 left-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <p className="text-[12px] text-white font-medium truncate">{img.title}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Image Detail Modal */}
      {selectedImage && (
        <ImageDetailModal
          imageUrl={selectedImage.url}
          title={selectedImage.title}
          prompt={selectedImage.prompt}
          model={selectedImage.model}
          ratio={selectedImage.ratio}
          onClose={() => setSelectedImage(null)}
          onMakeSame={handleMakeSame}
          onUseAsReference={handleUseAsReference}
          onFavorite={handleFavoriteFromDetail}
          isFavorite={collectedImages.some(img => img.url === selectedImage.url)}
        />
      )}

      {/* Bottom Input */}
      {showBottomInput && (
        <div className="fixed bottom-6 left-[80px] right-0 flex justify-center z-30 transition-all duration-300">
          <GenerationComponent
            variant="compact"
            expanded={bottomInputExpanded}
            onExpandedChange={setBottomInputExpanded}
            initialValue={makeSamePrompt || undefined}
            onNavigateToGenerate={onNavigateToGenerate}
            skipGeneration={true}
          />
        </div>
      )}

      {/* Make Same Modal - Popup GenerationComponent */}
      {showMakeSameModal && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center pointer-events-none"
        >
          {/* Modal Content */}
          <div
            className="relative w-[704px] mb-[100px] z-10 pointer-events-auto"
          >
            {/* Close Button */}
            <button
              onClick={handleCloseMakeSame}
              className="absolute -top-10 right-0 w-8 h-8 rounded-full bg-[rgba(255,255,255,0.1)] flex items-center justify-center text-white hover:bg-[rgba(255,255,255,0.2)] transition-colors"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
            
            {/* GenerationComponent */}
            <div className="bg-[#1B1C21] rounded-2xl p-4 shadow-[0_8px_32px_rgba(0,0,0,0.6)]">
              <GenerationComponent
                variant="full"
                showTitle={false}
                initialValue={makeSamePrompt || undefined}
                initialImage={makeSameImage || undefined}
                onNavigateToGenerate={onNavigateToGenerate}
                skipGeneration={true}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

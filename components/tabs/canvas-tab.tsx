'use client';

import { useState, useEffect } from 'react';
import GenerationComponent from '@/components/generation-component';
import CanvasWorkspace from '@/components/canvas/canvas-workspace';

type OpenProject = {
  id: string;
  title: string;
  seedImage?: string;
};

type SkillInfo = {
  id: string;
  name: string;
  version: string;
  description: string;
  icon: string;
  inputs?: {
    name: string;
    type: 'text' | 'select' | 'image' | 'textarea';
    required: boolean;
    placeholder?: string;
    options?: string[];
  }[];
  params?: Record<string, string>;
};

type CanvasTabProps = {
  skill?: SkillInfo | null;
  onSkillConsumed?: () => void;
};

const quickStartItems = [
  { id: '1', title: '中式茶饮品牌VI设计', image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=chinese%20tea%20brand%20VI%20design%20moon%20landscape%20elegant%20style&image_size=landscape_16_9' },
  { id: '2', title: 'IP潮玩人偶设定及表情包', image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=cute%20anime%20character%20blue%20hair%20three%20poses%20chibi%20style&image_size=landscape_16_9' },
  { id: '3', title: '宇宙迷航短片分镜', image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=space%20movie%20storyboard%20moon%20planet%20sci%20fi%20cinematic&image_size=landscape_16_9' },
  { id: '4', title: '香水产品系列海报', image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=perfume%20product%20poster%20luxury%20elegant%20minimalist&image_size=landscape_16_9' },
  { id: '5', title: '治愈系插画故事绘本', image: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=healing%20illustration%20storybook%20warm%20cozy%20style&image_size=landscape_16_9' },
];

const recentProjects = [
  { id: '1', name: '未命名项目', modified: '1小时前', images: [
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=blue%20crystal%20gem%20icon%203d%20design&image_size=square',
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=blue%20crystal%20gem%20splash%20water%203d%20design&image_size=square',
  ]},
  { id: '2', name: '未命名项目', modified: '05月16日修改', images: [
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=cute%20orange%20money%20bag%20character%203d&image_size=square',
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=cute%20orange%20money%20bag%20character%20with%20coins%203d&image_size=square',
  ]},
  { id: '3', name: '未命名项目', modified: '04月20日修改', images: [
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=3d%20orange%20gold%20coin%20icon%20glass%20crystal&image_size=square',
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=3d%20orange%20gold%20coin%20icon%20close%20up%20glass%20crystal&image_size=square',
  ]},
  { id: '4', name: '未命名项目', modified: '01月30日修改', images: [
    'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=stack%20of%20gold%20and%20silver%20coins%20realistic&image_size=square',
  ]},
];

export default function CanvasTab({ skill, onSkillConsumed }: CanvasTabProps) {
  const [openProject, setOpenProject] = useState<OpenProject | null>(null);
  const [currentSkill, setCurrentSkill] = useState<SkillInfo | null>(null);

  // 当 skill 传入时，保存到本地状态并自动打开画布项目
  useEffect(() => {
    if (skill) {
      setCurrentSkill(skill);
      setOpenProject({
        id: `skill-${skill.id}-${Date.now()}`,
        title: `${skill.name} - 创作`,
      });
    }
  }, [skill]);

  // 进入无限画布工作区
  if (openProject) {
    return (
      <CanvasWorkspace
        projectId={openProject.id}
        title={openProject.title}
        seedImage={openProject.seedImage}
        skill={currentSkill}
        onBack={() => {
          setOpenProject(null);
          setCurrentSkill(null);
          onSkillConsumed?.();
        }}
      />
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto" style={{ background: '#0F0F12' }}>
      {/* Title */}
      <h1 className="text-[22px] font-medium text-white text-center pt-8 pb-6">
        今天想在无限画布创作什么？
      </h1>

      {/* Generation Component */}
      <div className="w-full max-w-[720px] px-4 mx-auto mb-12">
        <GenerationComponent
          variant="full"
          placeholder={'输入想法、剧本或上传参考，支持 "/"使用技能， @添加主体，和Agent一起创作'}
          showTitle={false}
        />
      </div>

      {/* Quick Start */}
      <div className="px-8 mb-8">
        <h3 className="text-[14px] font-medium text-white mb-4">快速开始</h3>
        <div className="grid grid-cols-5 gap-4">
          {quickStartItems.map((item) => (
            <div
              key={item.id}
              className="rounded-xl overflow-hidden bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.06)] cursor-pointer hover:bg-[rgba(255,255,255,0.06)] transition-colors group"
              onClick={() => setOpenProject({ id: `quick-${item.id}`, title: item.title, seedImage: item.image })}
            >
              <div className="relative aspect-video">
                <img
                  src={item.image}
                  alt={item.title}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.style.display = 'none';
                    const colors = [
                      'from-[#1a3a2a] to-[#0d2137]',
                      'from-[#1a2a4a] to-[#0d1f37]',
                      'from-[#1a1a3a] to-[#0d0d27]',
                      'from-[#2a1a1a] to-[#170d0d]',
                      'from-[#2a2a1a] to-[#17170d]',
                    ];
                    target.parentElement!.className = `relative aspect-video bg-gradient-to-br ${colors[parseInt(item.id) - 1]}`;
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              </div>
              <div className="px-3 py-2.5">
                <span className="text-[12px] text-[#b0b1b4] leading-[18px] group-hover:text-white transition-colors">
                  {item.title} →
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Projects */}
      <div className="px-8 pb-8">
        <h3 className="text-[14px] font-medium text-white mb-4">最近项目</h3>
        <div className="grid grid-cols-5 gap-4">
          {/* New Project */}
          <div
            className="rounded-xl bg-[rgba(255,255,255,0.04)] border border-dashed border-[rgba(255,255,255,0.08)] flex flex-col items-center justify-center cursor-pointer hover:bg-[rgba(255,255,255,0.06)] transition-colors"
            style={{ aspectRatio: '16/10' }}
            onClick={() => setOpenProject({ id: `draft-${Date.now()}`, title: '未命名画布' })}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M12 5v14M5 12h14" stroke="#8b8c8f" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>

          {/* Projects */}
          {recentProjects.map((project) => (
            <div
              key={project.id}
              className="cursor-pointer group"
              onClick={() => setOpenProject({ id: `recent-${project.id}`, title: project.name, seedImage: project.images[0] })}
            >
              <div className="relative rounded-xl overflow-hidden bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.06)] mb-2" style={{ aspectRatio: '16/10' }}>
                <div className="grid grid-cols-2 h-full">
                  {project.images.map((img, i) => (
                    <div key={i} className="overflow-hidden">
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
              <div className="px-1">
                <p className="text-[12px] text-white truncate">{project.name}</p>
                <p className="text-[10px] text-[#6b6c70] mt-0.5">{project.modified}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

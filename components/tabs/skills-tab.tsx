'use client';

import { useState, useEffect } from 'react';
import { Search, Upload, MessageSquare, Send, Plus, FolderOpen, MoreHorizontal, X, Play, Download, Trash2 } from 'lucide-react';
import SkillDetailModal from '@/components/skills/skill-detail-modal';
import SkillUploadModal from '@/components/skills/skill-upload-modal';

type SkillInput = {
  name: string;
  type: 'text' | 'select' | 'image' | 'textarea';
  required: boolean;
  placeholder?: string;
  options?: string[];
};

type SkillExecution = {
  runtime: 'comfyui' | 'python' | 'nodejs';
  entry: string;
};

type Skill = {
  id: string;
  name: string;
  version: string;
  description: string;
  icon: string;
  author?: string;
  installs?: number;
  installed?: boolean;
  enabled?: boolean;
  inputs?: SkillInput[];
  execution?: SkillExecution;
};

const defaultSkills: Skill[] = [
  {
    id: '1',
    name: '品牌视觉全案',
    version: '1.3.1',
    description: '一站式生成 Logo、VI、物料、IP 与品牌视觉延展',
    icon: '🎨',
    author: '官方',
    installs: 12000,
    installed: true,
    enabled: true,
    inputs: [
      { name: '品牌名称', type: 'text', required: true, placeholder: '输入品牌名称' },
      { name: '行业', type: 'select', required: true, options: ['科技', '餐饮', '时尚', '教育', '其他'] },
      { name: '风格偏好', type: 'select', required: false, options: ['现代简约', '复古经典', '活泼可爱', '高端大气'] },
    ],
    execution: { runtime: 'comfyui', entry: 'brand-visual-workflow.json' },
  },
  {
    id: '2',
    name: '创意表情包制作',
    version: '1.0.1',
    description: '快速生成趣味表情包，让聊天更有表达力',
    icon: '😊',
    author: '官方',
    installs: 8500,
    installed: true,
    enabled: true,
    inputs: [
      { name: '主题', type: 'text', required: true, placeholder: '输入表情包主题，如：打工人的周一' },
      { name: '风格', type: 'select', required: true, options: ['卡通', '萌宠', '沙雕', '文艺'] },
      { name: '参考图', type: 'image', required: false },
    ],
    execution: { runtime: 'comfyui', entry: 'meme-workflow.json' },
  },
  {
    id: '3',
    name: '插画与视觉叙事',
    version: '1.0.1',
    description: '用插画讲述品牌故事，强化情感连接',
    icon: '️',
    author: '官方',
    installs: 6200,
    installed: true,
    enabled: true,
    inputs: [
      { name: '故事主题', type: 'textarea', required: true, placeholder: '描述你想要讲述的故事' },
      { name: '画风', type: 'select', required: true, options: ['水彩', '油画', '扁平插画', '赛博朋克'] },
    ],
    execution: { runtime: 'comfyui', entry: 'illustration-workflow.json' },
  },
  {
    id: '4',
    name: '素材成片',
    version: '2.0.0',
    description: '将已有图片、视频等素材按顺序整理并合成为一段视频',
    icon: '',
    author: '官方',
    installs: 5400,
    installed: true,
    enabled: true,
    inputs: [
      { name: '素材文件', type: 'image', required: true },
      { name: '视频时长', type: 'select', required: true, options: ['15秒', '30秒', '60秒'] },
      { name: '转场效果', type: 'select', required: false, options: ['淡入淡出', '滑动', '缩放', '无'] },
    ],
    execution: { runtime: 'comfyui', entry: 'video-compile-workflow.json' },
  },
  {
    id: '5',
    name: '拼接视频',
    version: '1.0.0',
    description: '将多段视频稳健地拼接为一段，自动探测输入一致性',
    icon: '📹',
    author: '官方',
    installs: 3800,
    installed: true,
    enabled: true,
    inputs: [
      { name: '视频素材', type: 'image', required: true },
      { name: '是否需要字幕', type: 'select', required: false, options: ['是', '否'] },
    ],
    execution: { runtime: 'comfyui', entry: 'video-merge-workflow.json' },
  },
  {
    id: '6',
    name: 'APP 界面设计',
    version: '2.0.0',
    description: '从线框到高保真，输出可交付的 UI 方案',
    icon: '📱',
    author: '官方',
    installs: 6000,
    inputs: [
      { name: '应用类型', type: 'select', required: true, options: ['社交', '电商', '工具', '娱乐'] },
      { name: '线框图', type: 'image', required: false },
      { name: '设计风格', type: 'select', required: true, options: ['iOS风格', 'Material Design', '极简', '拟物'] },
    ],
    execution: { runtime: 'comfyui', entry: 'app-ui-workflow.json' },
  },
  {
    id: '7',
    name: 'IP 设计全案',
    version: '1.0.0',
    description: '从零完成 IP 角色设计并做全品类物料延展',
    icon: '🎭',
    author: '官方',
    installs: 5800,
    inputs: [
      { name: 'IP 名称', type: 'text', required: true, placeholder: '输入 IP 角色名称' },
      { name: '角色性格', type: 'textarea', required: true, placeholder: '描述角色性格特点' },
      { name: '延展物料', type: 'select', required: true, options: ['表情包', '手办', '海报', '全套'] },
    ],
    execution: { runtime: 'comfyui', entry: 'ip-design-workflow.json' },
  },
  {
    id: '8',
    name: 'Logo生成器',
    version: '1.0.0',
    description: '一键生成专业 Logo 多方案，快速打造独特品牌标识',
    icon: '️',
    author: '官方',
    installs: 4200,
    inputs: [
      { name: '品牌名称', type: 'text', required: true, placeholder: '输入品牌名称' },
      { name: '行业', type: 'select', required: true, options: ['科技', '餐饮', '时尚', '教育', '其他'] },
    ],
    execution: { runtime: 'comfyui', entry: 'logo-workflow.json' },
  },
  {
    id: '9',
    name: '电商详情页生成',
    version: '1.0.0',
    description: '上传产品图后 AI 自动分析产品特征，推荐合适风格与排版',
    icon: '🛍️',
    author: '官方',
    installs: 3100,
    inputs: [
      { name: '产品图', type: 'image', required: true },
      { name: '产品卖点', type: 'textarea', required: true, placeholder: '描述产品核心卖点' },
    ],
    execution: { runtime: 'comfyui', entry: 'ecommerce-detail-workflow.json' },
  },
  {
    id: '10',
    name: 'TikTok 带货短视频',
    version: '1.0.0',
    description: '一键产出带货短视频，打造具备爆款内容基因的高转化内容',
    icon: '',
    author: '官方',
    installs: 2200,
    inputs: [
      { name: '产品图', type: 'image', required: true },
      { name: '视频风格', type: 'select', required: true, options: ['开箱', '测评', '剧情', '展示'] },
    ],
    execution: { runtime: 'comfyui', entry: 'tiktok-video-workflow.json' },
  },
  {
    id: '11',
    name: '真人角色库',
    version: '1.0.0',
    description: '创建高质量真人角色，为视频创作提供真人角色资产',
    icon: '👤',
    author: '官方',
    installs: 1700,
    inputs: [
      { name: '角色描述', type: 'textarea', required: true, placeholder: '描述角色外貌特征' },
      { name: '参考图', type: 'image', required: false },
    ],
    execution: { runtime: 'comfyui', entry: 'real-person-workflow.json' },
  },
  {
    id: '12',
    name: '品牌 IP 形象生成',
    version: '1.0.0',
    description: '一句话生成品牌 IP 形象，风格锁定不跑偏',
    icon: '',
    author: '官方',
    installs: 1700,
    inputs: [
      { name: '品牌描述', type: 'textarea', required: true, placeholder: '描述品牌特点和想要传达的形象' },
    ],
    execution: { runtime: 'comfyui', entry: 'brand-ip-workflow.json' },
  },
  {
    id: '13',
    name: '广告创意生成',
    version: '1.0.0',
    description: '一键生成高点击广告图，适配多平台版位',
    icon: '📢',
    author: '官方',
    installs: 1400,
    inputs: [
      { name: '广告文案', type: 'textarea', required: true, placeholder: '输入广告文案' },
      { name: '版位尺寸', type: 'select', required: true, options: ['信息流方图', '竖屏故事', '网页横幅', '缩略图'] },
    ],
    execution: { runtime: 'comfyui', entry: 'ad-creative-workflow.json' },
  },
  {
    id: '14',
    name: '电商设计全套',
    version: '1.0.0',
    description: '上传产品图，一键生成主图、详情页、缩略图等全套电商物料',
    icon: '🎯',
    author: '官方',
    installs: 1200,
    inputs: [
      { name: '产品图', type: 'image', required: true },
      { name: '平台', type: 'select', required: true, options: ['淘宝', '京东', '拼多多', '抖音'] },
    ],
    execution: { runtime: 'comfyui', entry: 'ecommerce-full-workflow.json' },
  },
  {
    id: '15',
    name: 'App 图标生成',
    version: '1.0.0',
    description: '一键生成专业 App Icons，确保统一设计风格',
    icon: '',
    author: '官方',
    installs: 1100,
    inputs: [
      { name: '应用名称', type: 'text', required: true, placeholder: '输入应用名称' },
      { name: '图标风格', type: 'select', required: true, options: ['扁平', '拟物', '渐变', '极简'] },
    ],
    execution: { runtime: 'comfyui', entry: 'app-icon-workflow.json' },
  },
];

type TabType = 'all' | 'mine' | 'market';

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
};

type SkillsTabProps = {
  onSkillExecute?: (skill: SkillInfo) => void;
};

export default function SkillsTab({ onSkillExecute }: SkillsTabProps) {
  const [activeTab, setActiveTab] = useState<TabType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [skills, setSkills] = useState<Skill[]>([]);
  const [selectedSkill, setSelectedSkill] = useState<Skill | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);

  // 从 localStorage 加载已安装的技能
  useEffect(() => {
    const saved = localStorage.getItem('installed-skills');
    let installedIds: string[] | null = null;
    if (saved) {
      try {
        installedIds = JSON.parse(saved);
      } catch {}
    }
    // 初始化技能数据：首次加载时前5个技能默认已安装
    const initialized = defaultSkills.map((skill) => {
      if (installedIds !== null) {
        return {
          ...skill,
          installed: installedIds.includes(skill.id),
          enabled: installedIds.includes(skill.id),
        };
      }
      // 首次加载，前5个默认安装
      const defaultInstalled = ['1', '2', '3', '4', '5'];
      const isInstalled = defaultInstalled.includes(skill.id);
      return {
        ...skill,
        installed: isInstalled,
        enabled: isInstalled,
      };
    });
    setSkills(initialized);
    // 首次加载时保存默认安装状态
    if (installedIds === null) {
      const defaultIds = initialized.filter((s) => s.installed).map((s) => s.id);
      localStorage.setItem('installed-skills', JSON.stringify(defaultIds));
    }
  }, []);

  // 保存已安装的技能到 localStorage
  const saveInstalledSkills = (installedIds: string[]) => {
    localStorage.setItem('installed-skills', JSON.stringify(installedIds));
  };

  const toggleSkillEnabled = (id: string) => {
    setSkills((prev) => {
      const updated = prev.map((skill) =>
        skill.id === id ? { ...skill, enabled: !skill.enabled } : skill
      );
      // 同步更新 localStorage
      const installedIds = updated.filter((s) => s.installed).map((s) => s.id);
      saveInstalledSkills(installedIds);
      return updated;
    });
  };

  const installSkill = (id: string) => {
    setSkills((prev) => {
      const updated = prev.map((skill) =>
        skill.id === id ? { ...skill, installed: true, enabled: true } : skill
      );
      const installedIds = updated.filter((s) => s.installed).map((s) => s.id);
      saveInstalledSkills(installedIds);
      return updated;
    });
  };

  const uninstallSkill = (id: string) => {
    setSkills((prev) => {
      const updated = prev.map((skill) =>
        skill.id === id ? { ...skill, installed: false, enabled: false } : skill
      );
      const installedIds = updated.filter((s) => s.installed).map((s) => s.id);
      saveInstalledSkills(installedIds);
      return updated;
    });
  };

  const formatInstalls = (count: number) => {
    if (count >= 1000) {
      return `${(count / 1000).toFixed(1)}k`;
    }
    return count.toString();
  };

  const filteredSkills = skills.filter((skill) => {
    const matchesSearch = skill.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      skill.description.toLowerCase().includes(searchQuery.toLowerCase());

    if (activeTab === 'all') return matchesSearch;
    if (activeTab === 'mine') return matchesSearch && skill.installed;
    if (activeTab === 'market') return matchesSearch && !skill.installed;
    return matchesSearch;
  });

  const installedList = filteredSkills.filter((s) => s.installed);
  const marketList = filteredSkills.filter((s) => !s.installed);

  const handleSkillClick = (skill: Skill) => {
    if (skill.installed) {
      setSelectedSkill(skill);
    } else {
      installSkill(skill.id);
      setSelectedSkill({ ...skill, installed: true, enabled: true });
    }
  };

  return (
    <div className="h-full overflow-y-auto" style={{ background: '#0F0F12' }}>
      {/* Header */}
      <div className="sticky top-0 z-10 px-8 py-6" style={{ background: '#0F0F12' }}>
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-[28px] font-semibold" style={{ color: '#ffffff' }}>
            技能
          </h1>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowUploadModal(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] transition-colors hover:opacity-80"
              style={{ background: 'rgba(255,255,255,0.06)', color: '#b0b1b4' }}
            >
              <Upload size={14} />
              上传 skill
            </button>
            <button
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] transition-colors hover:opacity-80"
              style={{ background: 'rgba(255,255,255,0.06)', color: '#b0b1b4' }}
            >
              <MessageSquare size={14} />
              通过对话创建技能
            </button>
            <button
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-medium transition-colors hover:opacity-80"
              style={{ background: '#00c8d4', color: '#0F0F12' }}
            >
              <Send size={14} />
              发布 Skill
            </button>
          </div>
        </div>

        {/* Search and Tabs */}
        <div className="flex items-center gap-4 mb-6">
          <div className="flex-1 max-w-[400px] relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2"
              style={{ color: '#8b8c8f' }}
            />
            <input
              type="text"
              placeholder="搜索 Skill"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-lg text-[13px] outline-none transition-colors"
              style={{
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.08)',
                color: '#ffffff',
              }}
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('all')}
              className="px-4 py-2 rounded-lg text-[13px] font-medium transition-colors"
              style={{
                background: activeTab === 'all' ? '#00c8d4' : 'transparent',
                color: activeTab === 'all' ? '#0F0F12' : '#b0b1b4',
              }}
            >
              全部
            </button>
            <button
              onClick={() => setActiveTab('mine')}
              className="px-4 py-2 rounded-lg text-[13px] font-medium transition-colors"
              style={{
                background: activeTab === 'mine' ? '#00c8d4' : 'transparent',
                color: activeTab === 'mine' ? '#0F0F12' : '#b0b1b4',
              }}
            >
              我创建的
            </button>
            <button
              onClick={() => setActiveTab('market')}
              className="px-4 py-2 rounded-lg text-[13px] font-medium transition-colors"
              style={{
                background: activeTab === 'market' ? '#00c8d4' : 'transparent',
                color: activeTab === 'market' ? '#0F0F12' : '#b0b1b4',
              }}
            >
              从市场安装的
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="px-8 pb-8">
        {/* Installed Skills */}
        {activeTab !== 'market' && installedList.length > 0 && (
          <div className="mb-8">
            <h2 className="text-[16px] font-semibold mb-4" style={{ color: '#ffffff' }}>
              已安装
            </h2>
            <div className="grid grid-cols-2 gap-4">
              {installedList.map((skill) => (
                <div
                  key={skill.id}
                  onClick={() => handleSkillClick(skill)}
                  className="rounded-xl p-4 transition-all hover:scale-[1.01] cursor-pointer"
                  style={{
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.06)',
                  }}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className="w-12 h-12 rounded-lg flex items-center justify-center text-[24px] flex-shrink-0"
                      style={{ background: 'rgba(0,200,212,0.1)' }}
                    >
                      {skill.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-[14px] font-medium truncate" style={{ color: '#ffffff' }}>
                          {skill.name}
                        </h3>
                        <span className="text-[11px]" style={{ color: '#8b8c8f' }}>
                          {skill.version}
                        </span>
                      </div>
                      <p className="text-[12px] leading-relaxed line-clamp-2" style={{ color: '#b0b1b4' }}>
                        {skill.description}
                      </p>
                    </div>
                    <label
                      className="relative inline-flex items-center cursor-pointer flex-shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={skill.enabled}
                        onChange={() => toggleSkillEnabled(skill.id)}
                        className="sr-only peer"
                      />
                      <div
                        className="w-9 h-5 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all"
                        style={{
                          background: skill.enabled ? '#00c8d4' : 'rgba(255,255,255,0.2)',
                        }}
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Market Skills */}
        {activeTab !== 'mine' && marketList.length > 0 && (
          <div>
            <h2 className="text-[16px] font-semibold mb-4" style={{ color: '#ffffff' }}>
              未安装
            </h2>
            <div className="grid grid-cols-2 gap-4">
              {marketList.map((skill) => (
                <div
                  key={skill.id}
                  className="rounded-xl p-4 transition-all hover:scale-[1.01]"
                  style={{
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.06)',
                  }}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className="w-12 h-12 rounded-lg flex items-center justify-center text-[24px] flex-shrink-0"
                      style={{ background: 'rgba(0,200,212,0.1)' }}
                    >
                      {skill.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-[14px] font-medium truncate" style={{ color: '#ffffff' }}>
                          {skill.name}
                        </h3>
                        <span className="text-[11px]" style={{ color: '#8b8c8f' }}>
                          {skill.version}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[11px]" style={{ color: '#00c8d4' }}>
                          ↓ {skill.installs ? formatInstalls(skill.installs) : '0'}
                        </span>
                      </div>
                      <p className="text-[12px] leading-relaxed line-clamp-2" style={{ color: '#b0b1b4' }}>
                        {skill.description}
                      </p>
                    </div>
                    <button
                      onClick={() => installSkill(skill.id)}
                      className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center transition-colors hover:opacity-80"
                      style={{
                        background: 'rgba(255,255,255,0.06)',
                        color: '#b0b1b4',
                      }}
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {filteredSkills.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20">
            <FolderOpen size={48} style={{ color: '#8b8c8f' }} />
            <p className="mt-4 text-[14px]" style={{ color: '#8b8c8f' }}>
              暂无相关技能
            </p>
          </div>
        )}
      </div>

      {/* Skill Detail Modal */}
      {selectedSkill && (
        <SkillDetailModal
          skill={selectedSkill}
          onClose={() => setSelectedSkill(null)}
          onUninstall={() => {
            uninstallSkill(selectedSkill.id);
            setSelectedSkill(null);
          }}
          onSendToCanvas={(imageUrl) => {
            onSkillExecute?.({
              id: selectedSkill.id,
              name: selectedSkill.name,
              version: selectedSkill.version,
              description: selectedSkill.description,
              icon: selectedSkill.icon,
              inputs: selectedSkill.inputs,
            });
            setSelectedSkill(null);
          }}
          onExecuteSkill={(skill, params) => {
            onSkillExecute?.({
              id: skill.id,
              name: skill.name,
              version: skill.version,
              description: skill.description,
              icon: skill.icon,
              inputs: skill.inputs,
              params,
            });
          }}
        />
      )}

      {/* Upload Modal */}
      {showUploadModal && (
        <SkillUploadModal
          onClose={() => setShowUploadModal(false)}
          onUpload={(newSkill) => {
            setSkills((prev) => [...prev, { ...newSkill, installed: true, enabled: true }]);
            setShowUploadModal(false);
          }}
        />
      )}
    </div>
  );
}

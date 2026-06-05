'use client';

import { useState } from 'react';
import GenerationComponent from '@/components/generation-component';

interface HistoryItem {
  id: string;
  title: string;
  thumbnail?: string;
  isRecent?: boolean;
}

const recentItems: HistoryItem[] = [
  { id: '1', title: '生成绿色氛围图纯色背景', thumbnail: 'green' },
  { id: '2', title: '用户输入香榭信息', thumbnail: 'xiangxie' },
  { id: '3', title: '3D墙壁动画设定要求', thumbnail: '3d' },
  { id: '4', title: '参考图片生成积存金空态', thumbnail: 'gold' },
];

export default function GenerateTab({ onNavigateToAssets }: { onNavigateToAssets?: () => void }) {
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

        {/* 生成组件 */}
        <div className="w-full max-w-[720px] px-4">
          <GenerationComponent
            variant="full"
            showTitle={false}
            placeholder={'输入想法、剧本或上传参考，支持 "/"使用技能， @添加主体，和Agent一起创作'}
          />
        </div>

        {/* 右下角帮助按钮 */}
        <button className="absolute bottom-4 right-4 w-[36px] h-[36px] rounded-full bg-[rgba(255,255,255,0.06)] flex items-center justify-center hover:bg-[rgba(255,255,255,0.1)] transition-colors">
          <span className="text-[14px] text-[#8b8c8f]">?</span>
        </button>
      </div>
    </div>
  );
}

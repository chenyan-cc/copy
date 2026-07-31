'use client';

import { useState } from 'react';
import Sidebar from '@/components/sidebar';
import InspirationTab from '@/components/tabs/inspiration-tab';
import GenerateTab from '@/components/tabs/generate-tab';
import CreationTab from '@/components/tabs/creation-tab';
import AssetsTab from '@/components/tabs/assets-tab';
import CanvasTab from '@/components/tabs/canvas-tab';
import SkillsTab from '@/components/tabs/skills-tab';
import HistoryPanel from '@/components/history-panel';
import LoginModal from '@/components/login-modal';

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

export default function Home() {
  const [activeTab, setActiveTab] = useState<'inspiration' | 'generate' | 'assets' | 'canvas' | 'skills'>('inspiration');
  const [showLogin, setShowLogin] = useState(false);
  const [historyExpanded, setHistoryExpanded] = useState(false);
  const [generateSubTab, setGenerateSubTab] = useState<'newChat' | 'creation'>('newChat');
  const [activeSkill, setActiveSkill] = useState<SkillInfo | null>(null);

  const handleSidebarClick = (item: string) => {
    switch (item) {
      case '灵感':
        setActiveTab('inspiration');
        setHistoryExpanded(false);
        break;
      case '生成':
        setActiveTab('generate');
        setHistoryExpanded(true);
        setGenerateSubTab('newChat');
        break;
      case '资产':
        setActiveTab('assets');
        setHistoryExpanded(false);
        break;
      case '画布':
        setActiveTab('canvas');
        setHistoryExpanded(false);
        break;
      case '技能':
        setActiveTab('skills');
        setHistoryExpanded(false);
        break;
    }
  };

  const handleToggleHistory = () => {
    setHistoryExpanded(!historyExpanded);
  };

  const handleNavigateToAssets = () => {
    setActiveTab('assets');
  };

  // 技能触发时，跳转到画布并传入技能信息
  const handleSkillExecute = (skill: SkillInfo) => {
    setActiveSkill(skill);
    setActiveTab('canvas');
  };

  return (
    <div className="app-root">
      <div className="dreamina-container">
        {/* Sidebar - narrow icon bar */}
        <Sidebar
          activeItem={
            activeTab === 'inspiration' ? '灵感' :
            activeTab === 'generate' ? '生成' :
            activeTab === 'assets' ? '资产' :
            activeTab === 'canvas' ? '画布' : '技能'
          }
          onItemClick={handleSidebarClick}
          onLoginClick={() => setShowLogin(true)}
          onToggleHistory={handleToggleHistory}
          historyExpanded={historyExpanded}
        />

        {/* Main Content Area */}
        <div className="flex flex-1 h-full overflow-hidden">
          {/* History Panel - only for generate tab */}
          {activeTab === 'generate' && historyExpanded && (
            <HistoryPanel
              onCollapse={() => setHistoryExpanded(false)}
              onNewChat={() => setGenerateSubTab('newChat')}
              onCreationClick={() => setGenerateSubTab('creation')}
              activeSubTab={generateSubTab}
            />
          )}

          {/* Tab Content */}
          <div className="flex-1 h-full overflow-hidden">
            {activeTab === 'inspiration' && <InspirationTab />}
            {activeTab === 'generate' && (
              generateSubTab === 'newChat' ? (
                <GenerateTab onNavigateToAssets={handleNavigateToAssets} />
              ) : (
                <CreationTab onNavigateToAssets={handleNavigateToAssets} />
              )
            )}
            {activeTab === 'assets' && <AssetsTab />}
            {activeTab === 'canvas' && <CanvasTab skill={activeSkill} onSkillConsumed={() => setActiveSkill(null)} />}
            {activeTab === 'skills' && <SkillsTab onSkillExecute={handleSkillExecute} />}
          </div>
        </div>
      </div>

      {/* Login Modal */}
      {showLogin && <LoginModal onClose={() => setShowLogin(false)} />}
    </div>
  );
}

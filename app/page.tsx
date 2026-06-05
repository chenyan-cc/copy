'use client';

import { useState } from 'react';
import Sidebar from '@/components/sidebar';
import InspirationTab from '@/components/tabs/inspiration-tab';
import GenerateTab from '@/components/tabs/generate-tab';
import AssetsTab from '@/components/tabs/assets-tab';
import CanvasTab from '@/components/tabs/canvas-tab';
import LoginModal from '@/components/login-modal';

export default function Home() {
  const [activeTab, setActiveTab] = useState<'inspiration' | 'generate' | 'assets' | 'canvas'>('inspiration');
  const [showLogin, setShowLogin] = useState(false);

  const handleSidebarClick = (item: string) => {
    switch (item) {
      case '灵感':
        setActiveTab('inspiration');
        break;
      case '生成':
        setActiveTab('generate');
        break;
      case '资产':
        setActiveTab('assets');
        break;
      case '画布':
        setActiveTab('canvas');
        break;
    }
  };

  return (
    <div className="app-root">
      <div className="dreamina-container">
        {/* Sidebar */}
        <Sidebar
          activeItem={
            activeTab === 'inspiration' ? '灵感' :
            activeTab === 'generate' ? '生成' :
            activeTab === 'assets' ? '资产' : '画布'
          }
          onItemClick={handleSidebarClick}
          onLoginClick={() => setShowLogin(true)}
        />

        {/* Main Content */}
        <div className="main-content">
          {activeTab === 'inspiration' && <InspirationTab />}
          {activeTab === 'generate' && <GenerateTab />}
          {activeTab === 'assets' && <AssetsTab />}
          {activeTab === 'canvas' && <CanvasTab />}
        </div>
      </div>

      {/* Login Modal */}
      {showLogin && <LoginModal onClose={() => setShowLogin(false)} />}
    </div>
  );
}

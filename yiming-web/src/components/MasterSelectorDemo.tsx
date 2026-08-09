/**
 * 大师选择器演示组件
 * 用于测试和展示大师选择功能
 */

import React from 'react';
import { MasterSelector } from '../masters';
import { useMaster, useUI } from '../core/store';
import { nightVoyageGradient, serifFontFamily } from '../styles/designTokens';

export const MasterSelectorDemo: React.FC = () => {
  const { selectedMaster, setSelectedMaster } = useMaster();
  const { loading } = useUI();

  return (
    <div className="min-h-screen bg-void-950 p-6">
      <div className="max-w-6xl mx-auto">
        <div
          className="mb-8 rounded-[2rem] border border-lan-700/50 p-8 text-center shadow-2xl shadow-lan-900/40"
          style={{ background: nightVoyageGradient }}
        >
          <h1 className="text-3xl font-bold text-white" style={{ fontFamily: serifFontFamily }}>
            易明 - 大师选择
          </h1>
        </div>

        <div className="rounded-2xl border border-lan-700/40 bg-void-900">
          <MasterSelector
            selectedMaster={selectedMaster}
            onMasterChange={setSelectedMaster}
            loading={loading}
          />
        </div>

        {/* 调试信息 */}
        {selectedMaster && (
          <div className="mt-8 rounded-2xl border border-void-750 bg-void-850 p-4">
            <h3 className="text-white font-medium mb-4">调试信息</h3>
            <div className="space-y-2 text-sm">
              <div className="text-gray-300">
                <span className="text-gray-500">选中大师ID:</span> {selectedMaster.id}
              </div>
              <div className="text-gray-300">
                <span className="text-gray-500">大师名称:</span> {selectedMaster.name}
              </div>
              <div className="text-gray-300">
                <span className="text-gray-500">描述:</span> {selectedMaster.description}
              </div>
              <div className="text-gray-300">
                <span className="text-gray-500">提示词长度:</span> {selectedMaster.prompt.length} 字符
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
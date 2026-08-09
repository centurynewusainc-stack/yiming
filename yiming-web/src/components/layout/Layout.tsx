import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import MainContent from './MainContent';
import { MarqueeNotification, GitHubLink } from '../common';
import AppShell from '../shell/AppShell';
import { useSettings, useMaster, useUI, useStore } from '../../core/store';
import { fetchMasters, getDefaultMaster } from '../../masters/service';
import { getDefaultServerUrl } from '../../utils/url';

const Layout: React.FC = () => {
  const { settings } = useSettings();
  const { updateSettings } = useStore();
  const { selectedMaster, setSelectedMaster, setAvailableMasters, initializeDefaultMaster } = useMaster();
  const { clearError } = useUI();
  const location = useLocation();
  const isHome = location.pathname === '/';
  const settingsInitializedRef = useRef(false);
  const mastersInitializedRef = useRef(false);

  // 路由变化时清除错误状态
  useEffect(() => {
    clearError();
  }, [location.pathname, clearError]);

  // 初始化设置 - 确保默认serverUrl被保存
  useEffect(() => {
    if (settingsInitializedRef.current) return;
    settingsInitializedRef.current = true;

    const initializeSettings = async () => {
      // 如果没有设置serverUrl，保存默认值
      if (!settings.serverUrl) {
        try {
          console.log('初始化默认服务器URL设置...');
          await updateSettings({ 
            serverUrl: getDefaultServerUrl()
          });
          console.log('默认服务器URL已设置');
        } catch (error) {
          console.error('初始化默认设置失败:', error);
        }
      }
    };

    initializeSettings();
  }, [settings.serverUrl, updateSettings]);

  // 初始化大师列表
  useEffect(() => {
    if (mastersInitializedRef.current) return;
    mastersInitializedRef.current = true;

    const initializeMasters = async () => {
      try {
        console.log('正在初始化大师列表...');
        const masters = await fetchMasters();
        setAvailableMasters(masters);
        
        // 如果没有选中的大师，设置默认大师
        if (!selectedMaster) {
          const defaultMaster = getDefaultMaster(masters);
          if (defaultMaster) {
            console.log('设置默认大师:', defaultMaster);
            setSelectedMaster(defaultMaster);
          }
        } else {
          // 如果有选中的大师，但不在可用列表中，重新设置默认大师
          const masterExists = masters.find(m => m.id === selectedMaster.id);
          if (!masterExists) {
            const defaultMaster = getDefaultMaster(masters);
            if (defaultMaster) {
              console.log('重新设置默认大师:', defaultMaster);
              setSelectedMaster(defaultMaster);
            }
          }
        }
        
        // 调用初始化默认大师方法
        initializeDefaultMaster();
        
      } catch (error) {
        console.error('初始化大师列表失败:', error);
      }
    };

    initializeMasters();
  }, [initializeDefaultMaster, selectedMaster, setAvailableMasters, setSelectedMaster]);

  return (
    <div className={isHome ? 'destiny-app destiny-app--home min-h-screen' : 'destiny-app destiny-app--workspace min-h-screen'}>
      {/* 跑马灯通知 - 全局覆盖 */}
      {!isHome && <MarqueeNotification apiBaseUrl={settings.serverUrl} />}
      
      {/* GitHub 链接 - 固定在右上角 */}
      {!isHome && <GitHubLink />}
      
      {/* 「长河 · 拾级」三态壳：mobile BottomTab / pad Rail / pc Sidebar */}
      <AppShell>
        <MainContent />
      </AppShell>
    </div>
  );
};

export default Layout; 

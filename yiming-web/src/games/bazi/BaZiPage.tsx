import React, { useState, useEffect } from 'react';
import CelestialPageHero from '../../components/ambient/CelestialPageHero';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  generateBaZiChart, 
  getWuxingColor,
  getGanZhiWuxing,
  getTimeRangeByHour,
  type BaZiChartData,
  type BirthInfo
} from './logic';
import { getAIAnalysisStream } from '../../masters/service';
import { addRecord } from '../../core/history';
import { inferGameConsultationCategory } from '../inferGameCategory';
import { recordGameMemory } from '../recordGameMemory';
import { hasSubstantialChartText, readSubstantialChartString } from '../shared/chartString';
import { omitBlankBaziDecorFields } from './guardianBuddhaHint';
import { useMaster, useUI } from '../../core/store';
import { StreamingMarkdown, ErrorToast, useAutoScroll } from '../../components/common';
import { MethodReadingBoundary } from '../../consultation/MethodReadingBoundary';
import { CategoryActionHint } from '../../consultation/CategoryActionHint';
import { getVideoPath } from '../../utils/resources';
import type { DivinationRecord } from '../../types';
import { getAnonymousBirthProfile } from '../../core/anonymousProfile';

const initialBirthDate = () => {
  const profile = getAnonymousBirthProfile()
  if (profile?.birthDate && profile.birthTime) { const value = new Date(`${profile.birthDate}T${profile.birthTime}:00`); if (!Number.isNaN(value.getTime())) return value }
  const value = new Date(); value.setFullYear(1990); value.setMonth(0); value.setDate(1); value.setHours(12,0,0,0); return value
}

const BaZiPage = () => {
  const [chartData, setChartData] = useState<BaZiChartData | null>(null);
  const [birthInfo, setBirthInfo] = useState<BirthInfo>({
    name: '',
    gender: '男',
    birthDate: initialBirthDate(),
    isLunar: false, // 固定为阳历
    birthTime: 12
  });
  const [selectedBirthTime, setSelectedBirthTime] = useState<Date>(initialBirthDate);
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiAnalysis, setAIAnalysis] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisComplete, setAnalysisComplete] = useState(false);
  const [question, setQuestion] = useState<string>(''); // 改为问事，可选
  const [hasPerformedDivination, setHasPerformedDivination] = useState(false);

  const { selectedMaster } = useMaster();
  const { error, setError } = useUI();
  const navigate = useNavigate();
  
  // 使用通用的自动滚动Hook
  const { contentRef: analysisRef } = useAutoScroll({
    isAnalyzing: isAnalyzing,
    content: aiAnalysis
  });

  // 自动清除错误提示
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => {
        setError(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [error, setError]);

  // 动画变体
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        duration: 0.6,
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5 }
    }
  };

  // 格式化时间为输入控件格式
  const formatDateTimeForInput = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  // 处理时间变化
  const handleBirthTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputDateTime = e.target.value;
    const selectedDate = new Date(inputDateTime);
    setSelectedBirthTime(selectedDate);
    
    // 更新birthInfo
    setBirthInfo(prev => ({ 
      ...prev, 
      birthDate: selectedDate,
      birthTime: selectedDate.getHours()
    }));
    
    // 清理当前盘局，需要重新起盘
    setChartData(null);
    setHasPerformedDivination(false);
    setAIAnalysis('');
    setAnalysisComplete(false);
  };

  // 视频播放完成的回调
  const handleVideoEnded = () => {
    generateChart();
    setIsGenerating(false);
    setHasPerformedDivination(true);
  };

  // 执行起盘
  const performDivination = async () => {
    if (!readSubstantialChartString(birthInfo.name)) {
      setError('请输入您的姓名');
      return;
    }

    setIsGenerating(true);
    setChartData(null);
    setAIAnalysis('');
    setIsAnalyzing(false);
    setAnalysisComplete(false);
    setHasPerformedDivination(false);
    
    // 备用超时机制，防止视频加载失败（最长等待8秒）
    setTimeout(() => {
      if (isGenerating) {
        console.log('视频超时，使用备用机制完成起盘');
        handleVideoEnded();
      }
    }, 8000);
  };

  const generateChart = () => {
    try {
      const substantialName = readSubstantialChartString(birthInfo.name)
      if (!substantialName) {
        setError('请输入您的姓名')
        return
      }
      // 使用选择的出生时间
      const finalBirthInfo = {
        ...birthInfo,
        name: substantialName,
        birthDate: selectedBirthTime,
        birthTime: selectedBirthTime.getHours(),
        isLunar: false, // 固定为阳历
        ...(() => { const profile=getAnonymousBirthProfile(); const localDate=formatDateTimeForInput(selectedBirthTime); return profile?.preciseBirth && `${profile.preciseBirth.localDate}T${profile.preciseBirth.localTime}`===localDate ? { preciseBirth: profile.preciseBirth } : {} })()
      };
      
      const chart = generateBaZiChart(finalBirthInfo);
      setChartData(chart);
      setAIAnalysis(''); // 清除之前的分析
      
      console.log('八字推命起盘成功:', {
        finalBirthInfo,
        chart
      });
    } catch (error) {
      console.error('生成八字盘失败:', error);
      setError('起盘失败，请重试');
    }
  };

  // 处理姓名变化
  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setBirthInfo(prev => ({ ...prev, name: e.target.value }));
  };

  // 处理性别变化
  const handleGenderChange = (gender: '男' | '女') => {
    setBirthInfo(prev => ({ ...prev, gender }));
  };

  // 获取AI分析（流式处理）
  const getAnalysis = async () => {
    if (!chartData) {
      setError('请先起盘');
      return;
    }

    if (!selectedMaster) {
      setError('请先选择大师');
      return;
    }

    setIsAnalyzing(true);
    setAnalysisComplete(false);
    setError(null);
    setAIAnalysis(''); // 清空之前的分析结果

    try {
      // 根据是否有问事内容来调整分析方式
      const substantialQuestion = readSubstantialChartString(question)
      const hasQuestion = Boolean(substantialQuestion)
      
      // 准备分析数据：空壳本命佛/空性格数组不进入载荷（含嵌套 chartData）
      const analysisData = omitBlankBaziDecorFields({
        type: 'bazi',
        question: hasQuestion ? substantialQuestion! : '个人命盘综合报告',
        chartData,
        name: chartData.name,
        gender: chartData.gender,
        birthTime: getTimeRangeByHour(chartData.birthTime),
        zodiacAnimal: chartData.zodiacAnimal,
        guardianBuddha: chartData.guardianBuddha,
        constellation: chartData.constellation,
        fourPillars: chartData.fourPillars,
        wuxingAnalysis: chartData.wuxingAnalysis,
        personalityTraits: chartData.personalityTraits,
        timestamp: chartData.timestamp
      });


      const userInfoForAI = { question: hasQuestion ? substantialQuestion! : '' };

      // 使用流式分析，实时更新结果
      const analysisResult = await getAIAnalysisStream(
        analysisData, 
        selectedMaster, 
        'bazi',
        userInfoForAI, // 传递问事信息
        (streamText) => {
          // 流式更新：仅实质正文才写入，拒空壳/仅标点
          if (hasSubstantialChartText(streamText)) {
            setAIAnalysis(streamText);
          }
        }
      );

      // 分析完成
      setAnalysisComplete(true);

      // 保存到历史记录：拒空壳/仅标点解盘正文
      const substantialAnalysis = readSubstantialChartString(analysisResult) ?? ''
      if (substantialAnalysis) setAIAnalysis(substantialAnalysis)
      const record: DivinationRecord = {
        id: chartData.id,
        type: 'bazi',
        timestamp: chartData.timestamp,
        data: analysisData,
        master: selectedMaster ? {
          id: selectedMaster.id,
          name: selectedMaster.name,
          description: selectedMaster.description
        } : null,
        analysis: substantialAnalysis
      };

      addRecord(record);
      try {
        recordGameMemory({
          threadId: `game_${record.id}`,
          category: inferGameConsultationCategory(question),
          method: 'bazi',
          title:
            readSubstantialChartString(question)?.slice(0, 24) ||
            readSubstantialChartString(birthInfo?.name)?.slice(0, 24) ||
            chartData.dayMaster ||
            '八字解盘',
          createdAt: record.timestamp,
          divinationData: chartData,
          question: readSubstantialChartString(question) || '游戏解盘',
        })
      } catch (memoryError) {
        console.warn('Failed to append memory timeline event', memoryError)
      }

      console.log('八字推命AI分析完成，结果已保存到历史记录');
      
    } catch (error) {
      console.error('AI分析失败:', error);
      setError(error instanceof Error ? error.message : '分析过程中发生错误');
      setAnalysisComplete(false);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <motion.div
      className="destiny-secondary-page min-h-screen bg-black text-white divination-page theme-bazi"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <div className="max-w-7xl mx-auto px-4 py-12">
        {/* 页面标题 */}
        <motion.div variants={itemVariants} className="destiny-special-hero-wrap">
          <CelestialPageHero
            variant="chart"
            icon="chart"
            eyebrow="四柱星历 · 确定性排盘"
            title="八字推命"
            description="从可信出生时刻进入四柱、十神、大运与流年结构，再把阶段节奏落成可观察、可执行的小调整。"
            visualLabel="古金四柱星历仪"
            facts={[
              { label: '计算方式', value: '规则引擎' },
              { label: '时间政策', value: '可追溯' },
              { label: 'AI 职责', value: '解释结构' },
            ]}
          />
          <div className="celestial-boundary-strip">
            <MethodReadingBoundary method="bazi" />
            <CategoryActionHint
              category={hasSubstantialChartText(question.trim()) ? inferGameConsultationCategory(question) : 'fortune'}
              className="text-sm leading-7 text-[#AAAAAA]"
            />
          </div>
        </motion.div>

        <div className="space-y-8">
          {/* 信息输入区域 */}
          <motion.div className="destiny-panel p-8" variants={itemVariants}>
            {/* 姓名输入 - 排在首位，必填 */}
            <div className="flex justify-center mb-4">
              <div className="flex items-center gap-4 w-full max-w-xl">
                <label className="w-24 whitespace-nowrap text-right text-lg font-medium text-[#17171B]">
                * 姓名
                </label>
                <input
                  type="text"
                  value={birthInfo.name}
                  onChange={handleNameChange}
                   className="w-48 rounded-lg border border-black/10 bg-[#fffdf8] px-6 py-3 text-lg font-medium text-[#17171B] focus:outline-none focus:ring-0 focus:border-[#a84b2a] placeholder:text-[#8a8177]"
                  placeholder="请输入您的姓名"
                  disabled={isGenerating}
                />
              </div>
            </div>

            {/* 问事输入 - 可选 */}
            <div className="flex justify-center mb-4">
              <div className="flex items-center gap-4 w-full max-w-xl">
                 <label className="w-24 whitespace-nowrap text-right text-lg font-medium text-[#17171B]">
                  问事
                </label>
                <input
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="有具体想问的事情吗？"
                   className="flex-1 rounded-lg border border-black/10 bg-[#fffdf8] px-6 py-3 text-lg font-medium text-[#17171B] focus:outline-none focus:ring-0 focus:border-[#a84b2a] placeholder:text-[#8a8177]"
                  disabled={isGenerating}
                />
              </div>
            </div>

            {/* 性别和出生时间 - 同一行 */}
            <div className="flex justify-center mb-6">
              <div className="w-full max-w-xl">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* 性别 */}
                  <div className="flex items-center gap-4">
                    <label className="w-24 whitespace-nowrap text-right text-lg font-medium text-[#17171B]">
                      性别
                    </label>
                    <div className="flex gap-1">
                      {(['男', '女'] as const).map(gender => (
                        <label key={gender} className="flex items-center">
                          <input
                            type="radio"
                            name="gender"
                            value={gender}
                            checked={birthInfo.gender === gender}
                            onChange={() => handleGenderChange(gender)}
                            className="w-4 h-4 text-[#FF9900] border-[#333333] focus:ring-[#FF9900]"
                            disabled={isGenerating}
                          />
                          <span className="ml-2 text-lg text-[#5B5960]">{gender}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* 出生时间 */}
                  <div className="flex items-center gap-4">
                    <label className="w-24 whitespace-nowrap text-right text-lg font-medium text-[#17171B]">
                      出生时间
                    </label>
                    <input
                      type="datetime-local"
                      value={formatDateTimeForInput(selectedBirthTime)}
                      onChange={handleBirthTimeChange}
                      className="flex-1 rounded-lg border border-black/10 bg-[#fffdf8] px-3 py-2 text-base text-[#17171B] focus:border-[#a84b2a] focus:outline-none"
                      style={{ minHeight: '44px', lineHeight: '1.4', fontSize: '16px' }}
                      disabled={isGenerating}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 开始起盘按钮 */}
            <div className="flex justify-center">
              <motion.button 
                onClick={performDivination}
                disabled={isGenerating || !hasSubstantialChartText(birthInfo.name.trim())}
                className={`px-12 py-4 rounded-xl font-bold text-xl transition duration-300 shadow-lg flex items-center justify-center ${
                  isGenerating || !hasSubstantialChartText(birthInfo.name.trim())
                    ? 'bg-[#444444] text-[#888888] cursor-not-allowed'
                    : 'bg-[#17171B] text-[#f7f0dd] hover:bg-[#2a2c3d]'
                }`}
                whileHover={!isGenerating && hasSubstantialChartText(birthInfo.name.trim()) ? { scale: 1.05, y: -2 } : {}}
                whileTap={!isGenerating && hasSubstantialChartText(birthInfo.name.trim()) ? { scale: 0.98 } : {}}
              >
                {isGenerating ? (
                  <span className="flex items-center gap-3">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-current"></div>
                    正在起盘...
                  </span>
                ) : (
                  '开始八字推命'
                )}
              </motion.button>
            </div>
          </motion.div>

          {/* 起盘动画区域 */}
          <AnimatePresence>
            {isGenerating && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.3 }}
              >
                <div className="text-center">
                  <h3 className="mb-6 text-2xl font-semibold text-[#17171B]">八字推演，命理推测</h3>
                  
                  {/* 起盘动画区域 */}
                  <div className="flex justify-center">
                    <div className="relative flex items-center justify-center overflow-hidden rounded-xl border border-black/10 bg-[#efe7d8]" style={{ width: '560px', height: '315px' }}>
                      {/* 实际使用MP4视频 */}
                      <video 
                        autoPlay 
                        muted 
                        playsInline
                        preload="metadata"
                        className="w-full h-full object-cover rounded-xl"
                        style={{ width: '560px', height: '315px' }}
                        onEnded={handleVideoEnded}
                        onError={(e) => {
                          console.log('八字视频加载失败，显示备用动画');
                          const video = e.target as HTMLVideoElement;
                          video.style.display = 'none';
                        }}
                        onCanPlayThrough={() => {
                          console.log('八字视频可以播放');
                        }}
                      >
                        <source src={getVideoPath('bazi.mp4')} type="video/mp4" />
                        {/* 如果视频加载失败，显示备用动画 */}
                        <div className="relative">
                          <motion.div
                            className="w-16 h-16 border-4 border-[#FF9900] border-t-transparent rounded-full"
                            animate={{ rotate: 360 }}
                            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                          />
                          <motion.div
                            className="absolute inset-4 border-2 border-[#CCCCCC] border-b-transparent rounded-full"
                            animate={{ rotate: -360 }}
                            transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                          />
                          <motion.div
                            className="absolute inset-8 w-16 h-16 flex items-center justify-center"
                            animate={{ scale: [1, 1.2, 1] }}
                            transition={{ duration: 2, repeat: Infinity }}
                          >
                            <span className="text-[#FF9900] text-2xl font-bold">命</span>
                          </motion.div>
                        </div>
                      </video>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* 八字排盘结果 */}
          {chartData && !isGenerating && hasPerformedDivination && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              {/* 与视频相同尺寸的八字盘显示容器 */}
              <div className="flex justify-center">
                <div style={{ width: '560px', minHeight: '315px' }}>
                  {/* 基本信息条 */}
                  <motion.div 
                    style={{
                      background: '#1a1a1a',
                      border: '1px solid #333',
                      padding: '20px 24px',
                      borderRadius: '12px 12px 0 0'
                    }}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.1 }}
                  >
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr 1fr 1fr',
                      gap: '32px',
                      textAlign: 'center'
                    }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <div style={{ color: '#CCCCCC', fontSize: '14px', fontWeight: '500' }}>生肖</div>
                        <div style={{ color: '#FF9900', fontSize: '16px', fontWeight: '700', whiteSpace: 'nowrap' }}>属{chartData.zodiacAnimal}</div>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <div style={{ color: '#CCCCCC', fontSize: '14px', fontWeight: '500' }}>本命佛</div>
                        <div style={{ color: '#FBBF24', fontSize: '16px', fontWeight: '600', whiteSpace: 'nowrap' }}>{chartData.guardianBuddha || '—'}</div>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <div style={{ color: '#CCCCCC', fontSize: '14px', fontWeight: '500' }}>星座</div>
                        <div style={{ color: '#34D399', fontSize: '16px', fontWeight: '600', whiteSpace: 'nowrap' }}>{chartData.constellation || '—'}</div>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <div style={{ color: '#CCCCCC', fontSize: '14px', fontWeight: '500' }}>时辰</div>
                        <div style={{ color: 'white', fontSize: '16px', fontWeight: '600', whiteSpace: 'nowrap' }}>{getTimeRangeByHour(chartData.birthTime)}</div>
                      </div>
                    </div>
                  </motion.div>

                  {/* 八字盘主体 - 深色卡片 */}
                  <motion.div 
                    className="bg-[#1a1a1a] border border-[#333] p-6 flex flex-col"
                    style={{ 
                      minHeight: '400px',
                      borderRadius: '0 0 16px 16px',
                      overflow: 'hidden'
                    }}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.2 }}
                  >
                                          {/* 四柱八字 */}
                      <div className="flex-1 overflow-hidden mb-4">
                        <h4 className="text-lg font-medium text-white mb-4 text-center">四柱八字</h4>
                        <div className="grid grid-cols-4 gap-4 mb-6">
                          {[
                            { name: '年柱', pillar: chartData.fourPillars.year },
                            { name: '月柱', pillar: chartData.fourPillars.month },
                            { name: '日柱', pillar: chartData.fourPillars.day },
                            { name: '时柱', pillar: chartData.fourPillars.hour }
                          ].map(({ name, pillar }, index) => {
                            const stemColor = getWuxingColor(getGanZhiWuxing(pillar.stem));
                            const branchColor = getWuxingColor(getGanZhiWuxing(pillar.branch));
                            return (
                              <div key={index} className="text-center">
                                <div className="text-sm text-[#CCCCCC] mb-2">{name}</div>
                                <div className="space-y-2">
                                  <div 
                                    className="w-12 h-12 mx-auto rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-lg transition-shadow duration-300 hover:shadow-xl"
                                    style={{ 
                                      backgroundColor: `${stemColor}30`,
                                      border: `2px solid ${stemColor}CC`,
                                      boxShadow: `0 0 8px ${stemColor}60`,
                                      textShadow: `0 0 4px ${stemColor}AA`
                                    }}
                                  >
                                    {pillar.stem}
                                  </div>
                                  <div 
                                    className="w-12 h-12 mx-auto rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-lg transition-shadow duration-300 hover:shadow-xl"
                                    style={{ 
                                      backgroundColor: `${branchColor}30`,
                                      border: `2px solid ${branchColor}CC`,
                                      boxShadow: `0 0 8px ${branchColor}60`,
                                      textShadow: `0 0 4px ${branchColor}AA`
                                    }}
                                  >
                                    {pillar.branch}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        
                        {/* 五行分析 */}
                        <h4 className="text-lg font-medium text-white mb-6 text-center">五行分析</h4>
                        <div className="space-y-4">
                          {Object.entries(chartData.wuxingAnalysis).map(([element, count]) => {
                            const color = getWuxingColor(element);
                            const maxCount = Math.max(...Object.values(chartData.wuxingAnalysis));
                            const fillPercentage = maxCount > 0 ? (count / maxCount) * 100 : 0;
                            
                            return (
                              <div key={element} className="flex items-center gap-2">
                                {/* 五行艺术字标签 */}
                                <div className="w-8 flex justify-center">
                                  <span 
                                    className="text-2xl font-black tracking-tight"
                                    style={{ 
                                      color: color,
                                      textShadow: `
                                        0 0 8px ${color}80,
                                        0 0 12px ${color}60,
                                        1px 1px 2px rgba(0,0,0,0.8)
                                      `,
                                      filter: `drop-shadow(0 0 4px ${color}60)`
                                    }}
                                  >
                                    {element}
                                  </span>
                                </div>
                                
                                {/* 能量条容器 */}
                                <div className="flex-1 relative">
                                  {/* 背景轨道 */}
                                  <div 
                                    className="h-6 rounded border"
                                    style={{
                                      backgroundColor: '#0f0f0f',
                                      borderColor: '#333333'
                                    }}
                                  />
                                  
                                  {/* 能量填充条 */}
                                  <div 
                                    className="absolute top-0 left-0 h-6 rounded overflow-hidden"
                                    style={{
                                      width: `${fillPercentage}%`,
                                      background: `linear-gradient(90deg, ${color}FF, ${color}CC, ${color}AA)`,
                                      boxShadow: `
                                        0 0 8px ${color}80,
                                        inset 0 2px 4px rgba(255,255,255,0.1),
                                        inset 0 -2px 4px rgba(0,0,0,0.2)
                                      `,
                                      border: `1px solid ${color}AA`
                                    }}
                                  >
                                    {/* 能量条内部闪光效果 */}
                                    <div 
                                      className="absolute inset-0 opacity-30"
                                      style={{
                                        background: `linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)`,
                                        animation: count > 0 ? 'shimmer 2s infinite' : 'none'
                                      }}
                                    />
                                  </div>
                                  
                                  {/* 数量和状态标签 */}
                                  <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex items-center gap-2">
                                    <span className="text-white font-bold text-sm">{count}</span>
                                  </div>
                                </div>
                                
                                {/* 状态指示 */}
                                <div className="w-12 text-right">
                                  <span 
                                    className="text-xs font-medium px-2 py-1 rounded-full"
                                    style={{
                                      backgroundColor: count > 2 ? '#ff6b6b20' : count > 1 ? '#ffd93d20' : count === 1 ? '#4ecdc420' : '#66666620',
                                      color: count > 2 ? '#FF6B6B' : count > 1 ? '#FFD93D' : count === 1 ? '#4ECDC4' : '#666666',
                                      border: `1px solid ${count > 2 ? '#FF6B6B' : count > 1 ? '#FFD93D' : count === 1 ? '#4ECDC4' : '#666666'}40`
                                    }}
                                  >
                                    {count > 2 ? '旺' : count > 1 ? '平' : count === 1 ? '弱' : '缺'}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                    {/* 大师分析按钮 - 底部固定 */}
                    <div style={{ margin: '15px' }}>
                      <motion.button 
                        onClick={getAnalysis}
                        disabled={isAnalyzing || !selectedMaster || analysisComplete}
                        className={`w-full px-4 py-3 rounded-xl font-bold text-lg transition duration-300 shadow-lg flex items-center justify-center ${
                          isAnalyzing || !selectedMaster || analysisComplete
                            ? 'bg-[#444444] cursor-not-allowed'
                            : 'bg-gradient-to-r from-[#FF9900] to-[#E68A00] hover:from-[#E68A00] hover:to-[#CC7700] hover:shadow-xl hover:shadow-[#FF9900]/30'
                        }`}
                        style={{
                          color: isAnalyzing || !selectedMaster || analysisComplete ? '#888888' : '#000000'
                        }}
                        whileHover={!isAnalyzing && selectedMaster && !analysisComplete ? { scale: 1.02 } : {}}
                        whileTap={!isAnalyzing && selectedMaster && !analysisComplete ? { scale: 0.98 } : {}}
                      >
                        {isAnalyzing ? (
                          <span 
                            className="flex items-center justify-center gap-3"
                            style={{ color: '#888888' }}
                          >
                            <div 
                              className="animate-spin rounded-full h-4 w-4 border-b-2"
                              style={{ borderColor: '#888888' }}
                            ></div>
                            <span style={{ color: '#888888' }}>
                              {aiAnalysis ? `${selectedMaster?.name}正在分析...` : `${selectedMaster?.name}解盘中...`}
                            </span>
                          </span>
                        ) : (
                          <span style={{ color: isAnalyzing || !selectedMaster || analysisComplete ? '#888888' : '#000000' }}>
                            {analysisComplete ? `${selectedMaster?.name}解盘完成` : (hasSubstantialChartText(question.trim()) ? '问事解析' : '命盘解读')}
                          </span>
                        )}
                      </motion.button>
                      
                      {!selectedMaster && (
                        <motion.button 
                          onClick={() => navigate('/profile')}
                          className="w-full mt-2 bg-gradient-to-r from-[#FF9900] to-[#E68A00] text-black px-4 py-3 rounded-xl font-bold text-sm hover:from-[#E68A00] hover:to-[#CC7700] transition duration-300 shadow-lg hover:shadow-[#FF9900]/30 flex items-center justify-center"
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                        >
                          前往设置选择大师
                        </motion.button>
                      )}
                    </div>
                  </motion.div>
                </div>
              </div>
              {chartData.timeCycles ? (
                <section className="mx-auto mt-6 max-w-5xl rounded-2xl border border-[#333] bg-[#111] p-6">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold tracking-[0.25em] text-[#FF9900]">确定性时间底座</p>
                      <h3 className="mt-2 text-xl font-bold">大运年谱</h3>
                    </div>
                    <p className="text-xs text-[#888]">{chartData.timeCycles.forward ? '顺排' : '逆排'} · 起运 {chartData.timeCycles.startSolar} · {chartData.timeCycles.policy.version}</p>
                  </div>
                  <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    {chartData.timeCycles.daYun.map((period) => (
                      <article key={period.index} className="rounded-xl border border-[#2d2d2d] bg-black p-3">
                        <p className="text-lg font-bold text-[#FFD699]">{period.ganZhi}</p>
                        <p className="mt-1 text-xs text-[#999]">{period.startYear}–{period.endYear}</p>
                        <p className="mt-1 text-xs text-[#777]">虚岁 {period.startNominalAge}–{period.endNominalAge}</p>
                      </article>
                    ))}
                  </div>
                  {chartData.currentTime ? (
                    <div className="mt-5 rounded-xl border border-[#3b3326] bg-[#17130d] p-4 text-sm leading-7 text-[#ccc]">
                      <span className="font-semibold text-[#FFD699]">当前 {chartData.currentTime.year}：</span>
                      大运 {chartData.currentTime.daYun.ganZhi}{chartData.currentTime.daYunFacts ? `（${chartData.currentTime.daYunFacts.stemTenGod}）` : ''}，
                      流年 {chartData.currentTime.liuNian.ganZhi}（{chartData.currentTime.liuNianFacts.stemTenGod}）。
                      当前流转：{chartData.currentTime.transit.monthGanZhi}月、{chartData.currentTime.transit.dayGanZhi}日、{chartData.currentTime.transit.hourGanZhi}时。
                      {[...(chartData.currentTime.daYunFacts?.relations ?? []), ...chartData.currentTime.liuNianFacts.relations].length
                        ? `程序检出：${[...(chartData.currentTime.daYunFacts?.relations ?? []), ...chartData.currentTime.liuNianFacts.relations].slice(0, 4).map((item) => `${({ year: '年', month: '月', day: '日', hour: '时' } as const)[item.natalPillar]}柱${item.kind}`).join('、')}。`
                        : '程序未检出优先级较高的地支冲合刑害半合。'}
                    </div>
                  ) : null}
                  <p className="mt-4 text-xs leading-6 text-[#777]">大运、流年和顺逆排由固定历法政策计算；AI 只能解释这些结构化结果，不能修改计算值。</p>
                </section>
              ) : null}
            </motion.div>
          )}

          {/* 大师分析结果 */}
          {aiAnalysis && (
            <motion.div 
              ref={analysisRef}
              className="p-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div 
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginBottom: '20rem',
                }}
              >
                <StreamingMarkdown
                  content={aiAnalysis}
                  showCursor={isAnalyzing && !analysisComplete}
                  isStreaming={isAnalyzing}
                />
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* 错误提示 */}
      <ErrorToast
        isVisible={!!error}
        message={error || ''}
        onClose={() => setError(null)}
      />
    </motion.div>
  );
};

export default BaZiPage; 

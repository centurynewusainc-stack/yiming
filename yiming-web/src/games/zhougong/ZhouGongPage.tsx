import { useState, useEffect } from 'react';
import MethodGlyph from '../../components/ambient/MethodGlyph';
import { serifFontFamily } from '../../styles/designTokens';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { getAIAnalysisStream } from '../../masters/service';
import { useMaster, useUI } from '../../core/store';
import { addRecord } from '../../core/history';
import { recordGameMemory } from '../recordGameMemory';
import { hasSubstantialChartText, readSubstantialChartString } from '../shared/chartString';
import { analyzeDream } from './logic';
import { StreamingMarkdown, ErrorToast, useAutoScroll } from '../../components/common';
import { MethodReadingBoundary } from '../../consultation/MethodReadingBoundary';
import { CategoryActionHint } from '../../consultation/CategoryActionHint';
import { getRandomQuestions } from '../../core/quickQuestions';
import { getVideoPath } from '../../utils/resources';
import type { DivinationRecord } from '../../types';

const ZhouGongPage = () => {
  const [dreamDescription, setDreamDescription] = useState<string>('');
  const [analysis, setAnalysis] = useState<string>('');
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisComplete, setAnalysisComplete] = useState(false);
  const [showLoadingAnimation, setShowLoadingAnimation] = useState(false);
  const [quickQuestions, setQuickQuestions] = useState<string[]>([]);
  const [videoLoaded, setVideoLoaded] = useState(true);

  const { selectedMaster } = useMaster();
  const { error, setError } = useUI();
  const navigate = useNavigate();
  
  // 使用通用的自动滚动Hook
  const { contentRef: analysisRef } = useAutoScroll({
    isAnalyzing: analyzing,
    content: analysis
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

  // 初始化随机问题
  useEffect(() => {
    setQuickQuestions(getRandomQuestions('zhougong', 3));
  }, []);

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

  /**
   * 快速开始解梦
   */
  const quickStart = async (selectedDream: string) => {
    setDreamDescription(selectedDream);
    
    setTimeout(() => {
      performDreamAnalysis(selectedDream);
    }, 200);
  };

  /**
   * 执行梦境分析 - 直接调用大模型
   */
  const performDreamAnalysis = async (dreamText?: string) => {
    const dreamToAnalyze = dreamText || dreamDescription;
    
    if (!readSubstantialChartString(dreamToAnalyze)) {
      setError('请输入您的梦境内容');
      return;
    }

    if (!selectedMaster) {
      setError('请先在设置中选择一位大师');
      return;
    }

    try {
      setAnalyzing(true);
      setError(null);
      setAnalysis('');
      setAnalysisComplete(false);
      setShowLoadingAnimation(true);
      setVideoLoaded(true);

      // 构建解梦数据（analyzeDream 与咨询主路径同源，避免手写空壳核心意象）
      const divinationData = {
        type: 'zhougong' as const,
        ...analyzeDream(readSubstantialChartString(dreamToAnalyze) ?? ''),
      };

      // 使用流式分析，实时更新结果
      const analysisResult = await getAIAnalysisStream(
        divinationData, 
        selectedMaster, 
        'zhougong',
        undefined,
        (streamText) => {
          // 流式更新：仅实质正文才切结果，拒空壳/仅标点
          if (hasSubstantialChartText(streamText)) {
            setShowLoadingAnimation(false);
            setAnalysis(streamText);
          }
        }
      );

      setAnalysisComplete(true);

      // 保存到历史记录：拒空壳/仅标点解盘正文
      const substantialAnalysis = readSubstantialChartString(analysisResult) ?? ''
      if (substantialAnalysis) setAnalysis(substantialAnalysis)
      const record: DivinationRecord = {
        id: `zhougong-${Date.now()}`,
        type: 'zhougong',
        timestamp: Date.now(),
        data: divinationData,
        master: {
          id: selectedMaster.id,
          name: selectedMaster.name,
          description: selectedMaster.description
        },
        analysis: substantialAnalysis
      };
      await addRecord(record);
      try {
        recordGameMemory({
          threadId: `game_${record.id}`,
          category: 'dream',
          method: 'zhougong',
          title: readSubstantialChartString(dreamDescription)?.slice(0, 24) || '解梦',
          createdAt: record.timestamp,
          divinationData,
          question: readSubstantialChartString(dreamDescription) || '游戏解盘',
        })
      } catch (memoryError) {
        console.warn('Failed to append memory timeline event', memoryError)
      }

    } catch (error) {
      console.error('AI分析失败:', error);
      setError(error instanceof Error ? error.message : '分析过程中发生错误');
      setAnalysisComplete(false);
    } finally {
      setAnalyzing(false);
      setShowLoadingAnimation(false);
    }
  };

  const canStartAnalysis =
    hasSubstantialChartText(dreamDescription.trim()) && selectedMaster && !analyzing && !analysisComplete;

  return (
    <motion.div 
      className="min-h-screen bg-black text-white divination-page theme-zhougong"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <div className="max-w-7xl mx-auto px-4 py-12">
        {/* 页面标题 */}
        <motion.div 
          className="text-center mb-2"
          variants={itemVariants}
        >
          <div className="mb-3 flex justify-center text-lan-300">
            <MethodGlyph method="zhougong" size={34} />
          </div>
          <h1 className="mb-4 text-4xl font-bold md:text-5xl" style={{ fontFamily: serifFontFamily }}>
            周公解梦
          </h1>
          <p className="mx-auto max-w-3xl text-xl leading-relaxed text-[#5B5960]">
            抓核心意象与醒后情绪，把梦读成象征提醒与可执行动作
          </p>
          <div className="mx-auto mt-5 max-w-3xl text-left space-y-3">
            <MethodReadingBoundary method="zhougong" />
            <CategoryActionHint category="dream" className="text-sm leading-7 text-[#AAAAAA]" />
          </div>
        </motion.div>

        <div className="space-y-8">
          {/* 梦境描述输入区域 */}
          <motion.div variants={itemVariants}>
            {/* 输入框和按钮水平排列 - 居中 */}
            <div className="flex justify-center items-center gap-4 mb-8">
              <motion.textarea
                value={dreamDescription}
                onChange={(e) => setDreamDescription(e.target.value)}
                placeholder="请详细描述您的梦境..."
                className="h-[100px] w-[400px] resize-none rounded-lg border border-black/10 bg-[#fffdf8] px-6 py-3 !text-lg !font-bold !text-[#17171B] placeholder:!text-[#8a8177] transition duration-300 focus:border-[#647653] focus:outline-none"
                style={{ 
                  color: 'white',
                  fontSize: '16px',
                  fontWeight: 'bold',
                  backgroundColor: '#222222',
                  borderRadius: '12px'
                }}
                disabled={analyzing}
              />
              <motion.button 
                onClick={() => performDreamAnalysis()}
                disabled={!canStartAnalysis}
                className={`px-8 py-3 h-[46px] rounded-xl font-bold text-lg transition duration-300 shadow-lg whitespace-nowrap flex items-center justify-center ${
                  !canStartAnalysis
                    ? 'bg-[#444444] text-[#888888] cursor-not-allowed'
                    : 'bg-[#17171B] text-[#f7f0dd] hover:bg-[#2a2c3d]'
                }`}
                whileHover={canStartAnalysis ? { scale: 1.05, y: -2 } : {}}
                whileTap={canStartAnalysis ? { scale: 0.98 } : {}}
              >
                {analyzing ? (
                  <span className="flex items-center gap-3">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-current"></div>
                    正在解梦...
                  </span>
                ) : (
                  '开始解梦'
                )}
              </motion.button>
            </div>

            {/* 快速开始水平布局 - 居中 */}
            <div className="flex justify-center items-center gap-3">
              <h4 className="whitespace-nowrap text-lg font-medium text-[#17171B]">快速开始：</h4>
              <div className="flex flex-wrap gap-4">
                {quickQuestions.map((quickDream, index) => (
                  <motion.span
                    key={index}
                    onClick={() => !analyzing && quickStart(quickDream)}
                    className={`px-4 py-2 text-sm text-[#5B5960] cursor-pointer transition duration-300 hover:text-[#647653] ${
                      analyzing ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                    whileHover={!analyzing ? { scale: 1.05, y: -2 } : {}}
                    whileTap={!analyzing ? { scale: 0.98 } : {}}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    {quickDream}
                  </motion.span>
                ))}
              </div>
            </div>

            {/* 没有选择大师时的提示 */}
            {!selectedMaster && (
              <div className="flex justify-center mt-4">
                <motion.button 
                  onClick={() => navigate('/profile')}
                  className="rounded-lg bg-[#17171B] px-6 py-3 text-sm font-bold text-[#f7f0dd] transition hover:bg-[#2a2c3d]"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  前往设置选择大师
                </motion.button>
              </div>
            )}
          </motion.div>

          {/* 解梦动画区域 */}
          <AnimatePresence>
            {showLoadingAnimation && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.3 }}
              >
                <div className="text-center">
                  <h3 className="mb-6 text-2xl font-semibold text-[#17171B]">梦境解析，天机显现</h3>
                  
                  {/* 解梦动画区域 */}
                  <div className="flex justify-center">
                    <div className="relative flex items-center justify-center overflow-hidden rounded-xl border border-black/10 bg-[#e4e8db]" style={{ width: '560px', height: '315px' }}>
                      {/* 使用解梦视频 */}
                      <video 
                        autoPlay 
                        muted 
                        loop 
                        playsInline
                        preload="metadata"
                        className="w-full h-full object-cover rounded-xl"
                        style={{ 
                          width: '560px', 
                          height: '315px',
                          display: videoLoaded ? 'block' : 'none'
                        }}
                        onError={() => {
                          console.log('视频加载失败，显示备用动画');
                          setVideoLoaded(false);
                        }}
                        onCanPlayThrough={() => {
                          setVideoLoaded(true);
                        }}
                      >
                        <source src={getVideoPath("zhougong.mp4")} type="video/mp4" />
                      </video>
                      
                      {/* 备用动画 */}
                      {!videoLoaded && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="relative">
                            <motion.div
                              className="w-20 h-20 border-4 border-[#FF9900] rounded-full flex items-center justify-center"
                              animate={{ 
                                rotate: 360,
                                scale: [1, 1.1, 1]
                              }}
                              transition={{ 
                                rotate: { duration: 3, repeat: Infinity, ease: "linear" },
                                scale: { duration: 2, repeat: Infinity }
                              }}
                            >
                              <motion.div
                                className="text-[#FF9900] text-3xl font-bold"
                                animate={{ opacity: [0.5, 1, 0.5] }}
                                transition={{ duration: 1.5, repeat: Infinity }}
                              >
                                梦
                              </motion.div>
                            </motion.div>
                            
                            {/* 环绕的小星星 */}
                            {[...Array(8)].map((_, i) => (
                              <motion.div
                                key={i}
                                className="absolute w-2 h-2 bg-[#CCCCCC] rounded-full"
                                style={{
                                  top: '50%',
                                  left: '50%',
                                  transformOrigin: `${40 * Math.cos(i * Math.PI / 4)}px ${40 * Math.sin(i * Math.PI / 4)}px`
                                }}
                                animate={{ 
                                  rotate: 360,
                                  scale: [0.5, 1, 0.5]
                                }}
                                transition={{ 
                                  rotate: { duration: 4, repeat: Infinity, ease: "linear" },
                                  scale: { duration: 2, repeat: Infinity, delay: i * 0.2 }
                                }}
                              />
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* 大师分析结果 */}
          {analysis && !showLoadingAnimation && (
            <motion.div 
              ref={analysisRef}
              className="p-4"
              style={{ marginTop: '2rem' }}
              variants={itemVariants}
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
                  content={analysis}
                  showCursor={analyzing && !analysisComplete}
                  isStreaming={analyzing}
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

export default ZhouGongPage; 

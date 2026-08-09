import React, { useState, useEffect } from 'react';
import MethodGlyph from '../../components/ambient/MethodGlyph';
import { serifFontFamily } from '../../styles/designTokens';
import { motion } from 'framer-motion';
import { TrendingUp, Sparkles } from 'lucide-react';
import { KlineChart } from './components/KlineChart';
import { buildKlineFromBaziTimeCycles } from './logic';
import type { KlineData } from './logic';
import { calculateBaziTimeCycles } from '../bazi/time';
import { getAIAnalysis } from '../../masters/service';
import { addRecord } from '../../core/history';
import { useMaster, useUI } from '../../core/store';
import { ErrorToast } from '../../components/common';
import { hasSubstantialChartText, readSubstantialChartString } from '../shared/chartString';
import LifeKlineMarkdown from './components/LifeKlineMarkdown';
import type { DivinationRecord } from '../../types';
import { ProductSectionTabs } from '../../portals/ProductSectionTabs';
import { HistoricalCaseInsight } from '../../portals/HistoricalCaseInsight';
import { EINSTEIN_CASE_SUBJECT, fetchEinsteinLifeKlineCase } from '../../core/historicalCase';

const summarizeKline = (data: KlineData[]) => {
  const scores = data.map((item) => item.score)
  const maxScore = Math.max(...scores)
  const minScore = Math.min(...scores)
  const average = scores.reduce((sum, score) => sum + score, 0) / scores.length
  const variance = scores.reduce((sum, score) => sum + Math.pow(score - average, 2), 0) / scores.length
  return {
    bestYear: data.find((item) => item.score === maxScore)?.year || 0,
    worstYear: data.find((item) => item.score === minScore)?.year || 0,
    averageScore: Math.round(average),
    volatility: Math.round(Math.sqrt(variance)),
  }
}

const LifeKlinePage: React.FC = () => {
  type AIYearData = Pick<KlineData, 'age' | 'year' | 'yearGanZhi' | 'daYun' | 'score' | 'summary'>;

  interface AIResponseData {
    years?: Partial<AIYearData>[];
    summary?: unknown;
  }

  const [name, setName] = useState<string>('');
  const [gender, setGender] = useState<'男' | '女'>('男');
  const [birthDate, setBirthDate] = useState<string>('');
  const [birthTime, setBirthTime] = useState<string>('12:00');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiAnalysis, setAIAnalysis] = useState<string>('');
  const [analysisComplete, setAnalysisComplete] = useState(false);
  const [klineData, setKlineData] = useState<KlineData[]>([]);
  const [stats, setStats] = useState({
    bestYear: 0,
    worstYear: 0,
    averageScore: 0,
    volatility: 0
  });
  const [hasPerformedAnalysis, setHasPerformedAnalysis] = useState(false);

  const { selectedMaster } = useMaster();
  const { error, setError } = useUI();

  // 自动清除错误提示
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => {
        setError(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [error, setError]);

  useEffect(() => {
    let active = true
    fetchEinsteinLifeKlineCase()
      .then((historicalCase) => {
        if (!active) return
        const data = historicalCase.kline as KlineData[]
        setName(EINSTEIN_CASE_SUBJECT.name)
        setGender('男')
        setBirthDate(EINSTEIN_CASE_SUBJECT.birthDate)
        setBirthTime('11:30')
        setKlineData(data)
        setStats(summarizeKline(data))
        setAIAnalysis(historicalCase.insight.conclusion)
        setAnalysisComplete(true)
        setHasPerformedAnalysis(true)
      })
      .catch(() => undefined)
    return () => { active = false }
  }, [])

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

  // 过滤掉不需要显示的内容（JSON数据块和说明文字），保留Markdown格式
  const filterDisplayText = (text: string): string => {
    let filtered = text;
    
    // 1. 移除所有JSON代码块（```json ... ```）
    filtered = filtered.replace(/```json[\s\S]*?```/g, '');
    
    // 2. 移除说明文字
    filtered = filtered.replace(/以下乃汝[^：]*百年运势[^：]*关键节点[^：]*：[\s\S]*?算法参详[：：]?/g, '');
    
    // 3. 移除JSON对象（{...}）
    filtered = filtered.replace(/\{[^{}]*"years"[\s\S]*?\}/g, '');
    
    // 4. 清理多余的空行（保留最多两个连续换行）
    filtered = filtered.replace(/\n{3,}/g, '\n\n');
    
    return filtered.trim();
  };

  // 解析AI返回的JSON数据
  const parseAIResponse = (text: string): AIResponseData | null => {
    try {
      // 尝试提取JSON部分
      const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/) || text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const jsonStr = jsonMatch[1] || jsonMatch[0];
        return JSON.parse(jsonStr) as AIResponseData;
      }
      return null;
    } catch (e) {
      console.error('解析AI返回数据失败:', e);
      return null;
    }
  };

  // 执行分析
  const performAnalysis = async () => {
    const substantialName = readSubstantialChartString(name)
    if (!substantialName) {
      setError('请输入您的姓名');
      return;
    }

    if (!selectedMaster) {
      setError('请先选择一位大师');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate) || !/^\d{2}:\d{2}$/.test(birthTime)) {
      setError('请填写完整的公历出生日期与时间，大运不能只按年份推算');
      return;
    }

    setIsAnalyzing(true);
    setAIAnalysis('');
    setAnalysisComplete(false);
    setKlineData([]);
    setHasPerformedAnalysis(false);
    setError(null);

    try {
      const [hourText, minuteText] = birthTime.split(':')
      const birth = new Date(`${birthDate}T${birthTime}:00`)
      if (Number.isNaN(birth.getTime())) throw new Error('出生日期或时间无效')
      const birthYear = birth.getFullYear()
      const cycles = calculateBaziTimeCycles({
        year: birthYear,
        month: birth.getMonth() + 1,
        day: birth.getDate(),
        hour: Number(hourText),
        minute: Number(minuteText),
      }, gender)
      const deterministicYears = [...(cycles.childLimit ? [cycles.childLimit] : []), ...cycles.daYun]
        .flatMap((period) => period.years.map((year) => ({ age: year.nominalAge, year: year.year, yearGanZhi: year.ganZhi, daYun: period.ganZhi })))
      // 准备分析数据
      const analysisData = {
        type: 'lifekline',
        name: substantialName,
        gender,
        birthDate,
        birthTime,
        timePolicy: cycles.policy,
        deterministicYears,
        timestamp: Date.now()
      };

      // 使用非流式分析，一次性返回结果（更快）
      const analysisResult = await getAIAnalysis(
        analysisData,
        selectedMaster,
        'lifekline',
        undefined
      );
      
      // 接口返回后，过滤并一次性设置显示内容
      // 确保保留Markdown格式，只移除不需要的JSON和说明文字
      const filteredAnalysis = filterDisplayText(analysisResult);
      const displayAnalysis =
        readSubstantialChartString(filteredAnalysis) ||
        readSubstantialChartString(analysisResult.replace(/```json[\s\S]*?```/g, '')) ||
        ''
      if (displayAnalysis) {
        setAIAnalysis(displayAnalysis);
      }

      // 分析完成，尝试解析JSON数据
      const parsedData = parseAIResponse(analysisResult);
      
      if (parsedData && parsedData.years && Array.isArray(parsedData.years)) {
        // AI返回的是稀疏数据点（每5年一个），需要插值生成完整的100年数据
        const sparseData = parsedData.years
          .map((item) => ({
            age: item.age || 0,
            year: item.year || 0,
            yearGanZhi: readSubstantialChartString(item.yearGanZhi) || '',
            daYun: readSubstantialChartString(item.daYun) || '',
            score: typeof item.score === 'number' && Number.isFinite(item.score) ? item.score : 50,
            summary: readSubstantialChartString(item.summary) || '',
          }))
          .sort((a, b) => a.age - b.age); // 按年龄排序，确保插值正确
        
        // AI 只能补解释性评分；大运、流年、年龄全部覆盖为确定性引擎数据
        const aiKlineData = buildKlineFromBaziTimeCycles(cycles, sparseData);

        setKlineData(aiKlineData);

        setStats(summarizeKline(aiKlineData));
      } else {
        // 没有有效评分时仍展示确定性年谱，中性 50 分不冒充吉凶判断
        console.warn('AI未返回有效JSON数据，仅展示确定性大运流年年谱');
        const deterministicData = buildKlineFromBaziTimeCycles(cycles);
        setKlineData(deterministicData);
        
        setStats(summarizeKline(deterministicData));
      }

      setAnalysisComplete(true);
      setHasPerformedAnalysis(true);

      // 保存到历史记录：拒空壳/仅标点解盘正文
      const substantialAnalysis = readSubstantialChartString(displayAnalysis) ?? ''
      const record: DivinationRecord = {
        id: `lifekline_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: 'lifekline',
        timestamp: Date.now(),
        data: analysisData,
        master: selectedMaster ? {
          id: selectedMaster.id,
          name: selectedMaster.name,
          description: selectedMaster.description
        } : null,
        analysis: substantialAnalysis
      };

      addRecord(record);

      console.log('人生K线AI分析完成，结果已保存到历史记录');
      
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
      className="min-h-screen bg-black text-white divination-page theme-lifekline"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <div className="max-w-7xl mx-auto px-4 py-12">
        <ProductSectionTabs kind="forecast" />
        {/* 页面标题 */}
        <motion.div variants={itemVariants} className="text-center mb-2">
          <div className="mb-3 flex justify-center text-lan-300">
            <MethodGlyph method="lifekline" size={34} />
          </div>
          <h1 className="mb-4 text-4xl font-bold md:text-5xl" style={{ fontFamily: serifFontFamily }}>
            人生K线
          </h1>
          <p className="mx-auto max-w-3xl text-xl leading-relaxed text-[#5B5960]">
            把百岁起伏整理成年谱，重点看高峰、低谷和需要慢行的阶段节点
          </p>
        </motion.div>

        <HistoricalCaseInsight topic="lifekline" />

        <div className="space-y-8">
          {/* 信息输入区域 */}
          <motion.div className="p-8" variants={itemVariants}>
            {/* 姓名输入 */}
            <div className="flex justify-center mb-4">
              <div className="flex items-center gap-4 w-full max-w-xl">
                <label className="w-24 whitespace-nowrap text-right text-lg font-medium text-[#17171B]">
                  * 姓名
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-48 rounded-lg border border-black/10 bg-[#fffdf8] px-6 py-3 text-lg font-medium text-[#17171B] focus:outline-none focus:ring-0 focus:border-[#356f70] placeholder:text-[#8a8177]"
                  placeholder="请输入您的姓名"
                  disabled={isAnalyzing}
                />
              </div>
            </div>

            {/* 性别与完整出生时间 */}
            <div className="flex justify-center mb-6">
              <div className="w-full max-w-xl">
                <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                  {/* 性别 */}
                  <div className="flex items-center gap-4">
                    <label className="w-24 whitespace-nowrap text-right text-lg font-medium text-[#17171B]">
                      性别
                    </label>
                    <div className="flex gap-1">
                      {(['男', '女'] as const).map(g => (
                        <label key={g} className="flex items-center">
                          <input
                            type="radio"
                            name="gender"
                            value={g}
                            checked={gender === g}
                            onChange={() => setGender(g)}
                            className="w-4 h-4 text-[#22C55E] border-[#333333] focus:ring-[#22C55E]"
                            disabled={isAnalyzing}
                          />
                          <span className="ml-2 text-lg text-[#5B5960]">{g}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* 出生日期 */}
                  <div className="flex items-center gap-4">
                    <label className="whitespace-nowrap text-right text-lg font-medium text-[#17171B]">
                      出生日期
                    </label>
                    <input
                      type="date"
                      value={birthDate}
                      onChange={(e) => setBirthDate(e.target.value)}
                      className="flex-1 rounded-lg border border-black/10 bg-[#fffdf8] px-6 py-3 text-lg font-medium text-[#17171B] focus:outline-none focus:ring-0 focus:border-[#356f70]"
                      disabled={isAnalyzing}
                    />
                  </div>
                  <div className="flex items-center gap-4">
                    <label className="whitespace-nowrap text-right text-lg font-medium text-[#17171B]">出生时间</label>
                    <input type="time" value={birthTime} onChange={(e) => setBirthTime(e.target.value)} className="flex-1 rounded-lg border border-black/10 bg-[#fffdf8] px-6 py-3 text-lg font-medium text-[#17171B] focus:outline-none focus:ring-0 focus:border-[#356f70]" disabled={isAnalyzing} />
                  </div>
                </div>
              </div>
            </div>

            {/* 开始分析按钮 */}
            <div className="flex justify-center">
              <motion.button
                onClick={performAnalysis}
                disabled={isAnalyzing || !hasSubstantialChartText(name.trim()) || !birthDate}
                className={`px-12 py-4 rounded-xl font-bold text-xl transition duration-300 shadow-lg flex items-center justify-center ${
                  isAnalyzing || !hasSubstantialChartText(name.trim()) || !birthDate
                    ? 'bg-[#444444] text-[#888888] cursor-not-allowed'
                    : 'bg-[#17171B] text-[#f7f0dd] hover:bg-[#2a2c3d]'
                }`}
                whileHover={!isAnalyzing && hasSubstantialChartText(name.trim()) && birthDate ? { scale: 1.05, y: -2 } : {}}
                whileTap={!isAnalyzing && hasSubstantialChartText(name.trim()) && birthDate ? { scale: 0.98 } : {}}
              >
                {isAnalyzing ? (
                  <span className="flex items-center gap-3">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-current"></div>
                    正在分析...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5" />
                    开始分析
                  </span>
                )}
              </motion.button>
            </div>
          </motion.div>

          {/* AI分析结果 - 只在分析完成后显示 */}
          {aiAnalysis && analysisComplete && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-xl border border-black/10 bg-[#fffdf8] p-6"
            >
              <div className="flex items-center gap-3 mb-6">
                <Sparkles className="w-5 h-5 text-[#22C55E]" />
                <h3 className="text-xl font-bold text-[#17171B]">命理分析</h3>
              </div>
              <div className="markdown-wrapper leading-relaxed text-[#5B5960]">
                <LifeKlineMarkdown content={aiAnalysis || ''} />
              </div>
            </motion.div>
          )}

          {/* K线图表 */}
          {klineData.length > 0 && hasPerformedAnalysis && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
            >
              <KlineChart data={klineData} height={500} />
              
              {/* 统计摘要 */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
                 <div className="flex items-center space-x-4 rounded-xl border border-black/10 bg-[#fffdf8] p-4 shadow-sm">
                  <div className="p-3 bg-blue-500/20 text-blue-400 rounded-lg">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="mb-1 text-xs text-[#7a7368]">平均运势分</p>
                    <p className="text-xl font-bold text-[#17171B]">{stats.averageScore}</p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-4 rounded-xl border border-black/10 bg-[#fffdf8] p-4 shadow-sm">
                  <div className="p-3 bg-green-500/20 text-green-400 rounded-lg">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="mb-1 text-xs text-[#7a7368]">人生巅峰</p>
                    <p className="text-xl font-bold text-[#17171B]">{stats.bestYear}年</p>
                  </div>
                </div>

                <div className="flex items-center space-x-4 rounded-xl border border-black/10 bg-[#fffdf8] p-4 shadow-sm">
                  <div className="p-3 bg-red-500/20 text-red-400 rounded-lg">
                    <TrendingUp className="w-5 h-5 transform rotate-180" />
                  </div>
                  <div>
                    <p className="mb-1 text-xs text-[#7a7368]">人生低谷</p>
                    <p className="text-xl font-bold text-[#17171B]">{stats.worstYear}年</p>
                  </div>
                </div>

                <div className="flex items-center space-x-4 rounded-xl border border-black/10 bg-[#fffdf8] p-4 shadow-sm">
                  <div className="p-3 bg-purple-500/20 text-purple-400 rounded-lg">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="mb-1 text-xs text-[#7a7368]">波折程度</p>
                    <p className="text-xl font-bold text-[#17171B]">
                      {stats.volatility > 10 ? '大起大落' : stats.volatility > 5 ? '平稳上升' : '四平八稳'}
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* 错误提示 */}
          <ErrorToast 
            isVisible={!!error}
            message={error || ''}
            onClose={() => setError(null)}
          />
        </div>
      </div>
    </motion.div>
  );
};

export default LifeKlinePage;

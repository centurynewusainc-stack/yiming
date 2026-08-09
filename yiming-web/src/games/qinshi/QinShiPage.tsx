/**
 * 古风头像生成页面
 * 支持图像上传、风格选择和AI生成功能
 */

import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Upload, Download, Sparkles, Image as ImageIcon, Loader, Palette } from 'lucide-react';
import { useUI } from '../../core/store';
import { ErrorToast } from '../../components/common';
import { getImageGeneration } from '../../masters/service';
import { 
  RENDER_STYLES,
  validateImageFile, 
  convertFileToBase64, 
  type RenderStyle,
  type ImageData
} from './logic';
import { buildCompletePrompt } from './prompts';
import { serifFontFamily } from '../../styles/designTokens';

const QinShiPage: React.FC = () => {
  const [imageData, setImageData] = useState<ImageData | null>(null);
  const [selectedRenderStyle, setSelectedRenderStyle] = useState<RenderStyle>(RENDER_STYLES[1]); // 默认水墨国画风格
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { error, setError } = useUI();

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

  // 处理文件选择
  const handleFileSelect = async (file: File) => {
    try {
      setError(null);
      const validation = validateImageFile(file);
      if (!validation.isValid) {
        throw new Error(validation.error);
      }

      const base64 = await convertFileToBase64(file);
      const preview = URL.createObjectURL(file);

      setImageData({
        file,
        base64,
        mimeType: file.type,
        preview
      });

      setGeneratedImage(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : '文件处理失败');
    }
  };

  const handleFileInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      if (imageData?.preview) {
        URL.revokeObjectURL(imageData.preview);
      }
      handleFileSelect(files[0]);
    }
  };

  // 拖拽处理
  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (event: React.DragEvent) => {
    event.preventDefault();
    setDragOver(false);
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    setDragOver(false);

    const files = event.dataTransfer.files;
    if (files && files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleUploadAreaClick = () => {
    fileInputRef.current?.click();
  };

  // 开始生成
  const handleGenerate = async () => {
    if (!imageData) {
      setError('请先上传人像图片');
      return;
    }

    try {
      setIsGenerating(true);
      setGeneratedImage(null);

      const prompt = buildCompletePrompt(selectedRenderStyle.id);
      
      // 临时调试：显示完整提示词
      console.log('🔍 完整提示词:', prompt);
      
      // 使用统一的图像生成服务
      const generatedImageUrl = await getImageGeneration(
        imageData.base64,
        imageData.mimeType,
        prompt
      );
      
      setGeneratedImage(generatedImageUrl);

      // 图片生成不保存到历史记录（避免localStorage配额超出）
      console.log('✅ 图片生成成功，风格:', selectedRenderStyle.name);

    } catch (error) {
      console.error('图像生成失败:', error);
      setError(error instanceof Error ? error.message : '图像生成失败，请重试');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = () => {
    if (!generatedImage) return;

    const link = document.createElement('a');
    link.href = generatedImage;
    link.download = `古风头像_${selectedRenderStyle.name}_${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <motion.div
      className="min-h-screen bg-black text-white divination-page theme-qinshi"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <div className="max-w-7xl mx-auto px-4 py-12">
        {/* 页面标题 */}
        <motion.div 
          className="text-center mb-8"
          variants={itemVariants}
        >
          <h1 className="mb-4 text-4xl font-bold" style={{ fontFamily: serifFontFamily }}>
            🎨 中国古风头像生成
          </h1>
          <p className="text-lg text-[#5B5960]">
            保留你的原样特征，体验传统古风魅力
          </p>
        </motion.div>

        <div className="grid grid-cols-1
         lg:grid-cols-2 gap-8">
          {/* 左侧：图片上传和风格选择 */}
          <div className="space-y-6">
            {/* 图片上传区域 */}
            <motion.div 
              className="rounded-xl border border-black/10 bg-[#fffdf8] p-6 shadow-sm"
              variants={itemVariants}
            >
              <h3 className="mb-4 flex items-center text-xl font-semibold text-[#17171B]">
                <Upload className="mr-2 text-[#86533d]" size={20} />
                上传你的照片
              </h3>

              <div
                className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition ${
                  dragOver ? 'border-[#86533d] bg-[#86533d]/10' : 'border-black/15 hover:border-[#86533d]/40 hover:bg-[#efe2d7]'
                }`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={handleUploadAreaClick}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileInputChange}
                  className="hidden"
                />

                {imageData?.preview ? (
                  <div className="space-y-4">
                    <img
                      src={imageData.preview}
                      alt="上传的照片"
                      className="mx-auto max-h-64 max-w-full rounded-lg border border-black/10 shadow-sm"
                    />
                    <div className="text-sm text-[#5B5960]">
                      <p className="font-medium">照片已上传</p>
                      <p>点击或拖拽新照片来替换</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex justify-center">
                      <Upload className="w-12 h-12 text-gray-400" />
                    </div>
                    <div className="text-[#5B5960]">
                      <p className="text-lg font-medium mb-2">拖拽或点击上传照片</p>
                      <p className="text-sm text-gray-400">
                        支持 JPG、PNG 格式，最大 10MB
                      </p>
                      <p className="text-sm text-gray-400 mt-2">
                        建议使用正面清晰的人像照片以获得最佳效果
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>

            {/* 渲染风格选择 */}
            <motion.div 
              className="rounded-xl border border-black/10 bg-[#fffdf8] p-6 shadow-sm"
              variants={itemVariants}
            >
              <h3 className="mb-4 flex items-center text-xl font-semibold text-[#17171B]">
                <Palette className="mr-2 text-[#86533d]" size={20} />
                选择渲染风格
              </h3>

              <div className="grid grid-cols-1 gap-4">
                {RENDER_STYLES.map((style) => (
                  <div
                    key={style.id}
                    className={`border-2 rounded-lg p-4 cursor-pointer transition ${
                      selectedRenderStyle.id === style.id
                        ? 'border-[#86533d] bg-[#86533d]/10'
                        : 'border-black/10 hover:border-[#86533d]/35 hover:bg-[#efe2d7]'
                    }`}
                    onClick={() => setSelectedRenderStyle(style)}
                  >
                    <div className="flex items-center space-x-4">
                      <div className="flex-shrink-0">
                         <div className={`flex h-12 w-12 items-center justify-center rounded-full ${
                           selectedRenderStyle.id === style.id 
                            ? 'bg-[#86533d] text-[#f7f0dd]' 
                            : 'bg-[#efe2d7] text-[#86533d]'
                         }`}>
                          {style.id === 'chibi' && '🧸'}
                          {style.id === 'shuimo' && '🎨'}
                          {style.id === 'cyberpunk' && '🌃'}
                        </div>
                      </div>
                      <div className="flex-1">
                         <div className="text-lg font-semibold text-[#17171B]">
                          {style.name}
                        </div>
                         <div className="text-sm text-[#5B5960]">
                          {style.description}
                        </div>
                      </div>
                      {selectedRenderStyle.id === style.id && (
                        <div className="flex-shrink-0">
                           <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#86533d]">
                             <div className="h-2 w-2 rounded-full bg-[#f7f0dd]"></div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* 生成按钮 */}
            <motion.div variants={itemVariants}>
              <button
                className={`w-full py-4 px-6 rounded-xl font-semibold text-lg transition shadow-lg ${
                  imageData && !isGenerating
                    ? 'bg-[#17171B] text-[#f7f0dd] hover:bg-[#2a2c3d]'
                    : 'bg-[#444444] text-[#888888] cursor-not-allowed'
                }`}
                disabled={!imageData || isGenerating}
                onClick={handleGenerate}
              >
                {isGenerating ? (
                  <div className="flex items-center justify-center">
                    <Loader className="animate-spin mr-2" size={20} />
                    生成古风头像中...
                  </div>
                ) : (
                  <div className="flex items-center justify-center">
                    <Sparkles className="mr-2" size={20} />
                    生成 {selectedRenderStyle.name} 头像
                  </div>
                )}
              </button>
            </motion.div>
          </div>

          {/* 右侧：生成结果 */}
          <div className="space-y-6">
            <motion.div 
              className="rounded-xl border border-black/10 bg-[#fffdf8] p-6 shadow-sm"
              variants={itemVariants}
            >
              <h3 className="mb-4 flex items-center text-xl font-semibold text-[#17171B]">
                <ImageIcon className="mr-2 text-[#86533d]" size={20} />
                生成结果
              </h3>

              {isGenerating ? (
                // 生成中的加载动画
                <div className="text-center py-12">
                  <div className="flex justify-center mb-6">
                    <div className="relative">
                      {/* 外圈旋转动画 */}
                      <motion.div
                      className="h-16 w-16 rounded-full border-4 border-[#86533d] border-t-transparent"
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                      />
                      {/* 内圈反向旋转 */}
                      <motion.div
                        className="absolute inset-2 border-2 border-gray-400 border-b-transparent rounded-full"
                        animate={{ rotate: -360 }}
                        transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                      />
                      {/* 中心图标 */}
                      <motion.div
                        className="absolute inset-0 flex items-center justify-center"
                        animate={{ scale: [1, 1.2, 1] }}
                        transition={{ duration: 2, repeat: Infinity }}
                      >
                        <Sparkles className="h-6 w-6 text-[#86533d]" />
                      </motion.div>
                    </div>
                  </div>
                  
                    <motion.h3 
                      className="mb-2 text-xl font-semibold text-[#17171B]"
                    animate={{ opacity: [0.5, 1, 0.5] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  >
                    正在生成 {selectedRenderStyle.name} 风格头像...
                  </motion.h3>
                  
                  <p className="text-sm text-[#5B5960]">
                    AI正在保持你的原样特征，添加古风渲染效果，请稍候
                  </p>
                </div>
              ) : generatedImage ? (
                <div className="space-y-4">
                  <img
                    src={generatedImage}
                    alt="生成的古风头像"
                    className="w-full rounded-lg shadow-md border border-gray-600"
                  />
                  
                  <div className="flex justify-center">
                    <button
                      className="flex items-center rounded-lg bg-[#17171B] px-6 py-3 font-semibold text-[#f7f0dd] transition hover:bg-[#2a2c3d]"
                      onClick={handleDownload}
                    >
                      <Download className="mr-2" size={20} />
                      下载图片
                    </button>
                  </div>

                  <div className="text-center text-sm text-[#5B5960]">
                    🎉 {selectedRenderStyle.name} 风格头像生成完成！
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <div className="flex justify-center mb-4">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#efe2d7]">
                      <ImageIcon className="h-8 w-8 text-[#8a8177]" />
                    </div>
                  </div>
                  <p className="text-[#7a7368]">
                    上传照片并选择渲染风格后，点击生成按钮开始创作
                  </p>
                </div>
              )}
            </motion.div>
          </div>
        </div>

        {/* 错误提示 */}
        <ErrorToast 
          isVisible={!!error}
          message={error || ''}
          onClose={() => setError(null)}
        />
      </div>
    </motion.div>
  );
};

export default QinShiPage; 

import type { ImageData, QinShiData, RenderStyle } from './types'

const TEN_MEBIBYTES = 10 * 1024 * 1024
const ACCEPTED_IMAGE_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp'])

export const RENDER_STYLES: RenderStyle[] = [
  { id: 'chibi', name: 'Q版古风', description: '圆润简练的古风角色插画，保留人物辨识特征' },
  { id: 'shuimo', name: '水墨国画', description: '以墨色层次、淡彩和留白呈现东方气韵' },
  { id: 'cyberpunk', name: '赛博古风', description: '将古典服饰纹样与未来光影语言融合' },
]

export const getRenderStyleById = (id: string): RenderStyle | undefined =>
  RENDER_STYLES.find((style) => style.id === id)

export const getAllRenderStyles = (): RenderStyle[] => [...RENDER_STYLES]

export const validateImageFile = (file: File): { isValid: boolean; error?: string } => {
  if (!file.type.startsWith('image/')) return { isValid: false, error: '请选择图片文件' }
  if (file.size > TEN_MEBIBYTES) return { isValid: false, error: '图片文件不能超过10MB' }
  if (!ACCEPTED_IMAGE_TYPES.has(file.type)) return { isValid: false, error: '请选择JPG、PNG或WebP格式的图片' }
  return { isValid: true }
}

export const convertFileToBase64 = (file: File): Promise<string> => new Promise((resolve, reject) => {
  const reader = new FileReader()
  reader.addEventListener('load', () => {
    if (typeof reader.result !== 'string') {
      reject(new Error('文件读取失败'))
      return
    }
    const separator = reader.result.indexOf(',')
    if (separator < 0) reject(new Error('图片数据格式无效'))
    else resolve(reader.result.slice(separator + 1))
  }, { once: true })
  reader.addEventListener('error', () => reject(new Error('文件读取失败')), { once: true })
  reader.readAsDataURL(file)
})

export type { ImageData, QinShiData, RenderStyle }

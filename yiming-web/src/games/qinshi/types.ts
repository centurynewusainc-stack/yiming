export type RenderStyle = Readonly<{
  id: string
  name: string
  description: string
}>

export interface ImageData {
  file: File
  base64: string
  mimeType: string
  preview: string
}

export interface GenerationRequest {
  image: string
  renderStyle: RenderStyle
  prompt: string
  additionalContext?: string
}

export interface GenerationResult {
  success: boolean
  imageUrl?: string
  error?: string
  generationTime?: number
}

export interface QinShiData {
  originalImage: string
  generatedImage: string
  renderStyle: RenderStyle
  timestamp: number
}

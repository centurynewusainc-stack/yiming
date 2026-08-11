import type { CSSProperties, FocusEvent, MouseEvent } from 'react'
import { lanColors, semanticColors, voidColors, xiColors } from './designTokens'

const gray = Object.freeze({
  50: '#F9FAFB', 100: '#F3F4F6', 200: '#E5E7EB', 300: '#D1D5DB', 400: '#9CA3AF',
  500: '#6B7280', 600: '#4B5563', 700: '#374151', 800: '#1F2937', 900: '#111827',
})

export const colors = Object.freeze({
  primary: xiColors[500], primaryLight: xiColors[400], primaryDark: xiColors[700],
  void: voidColors, lan: lanColors, gray,
  success: semanticColors.success, successLight: '#34D399', error: semanticColors.danger,
  errorLight: '#F87171', warning: semanticColors.warning, info: lanColors[300],
  white: '#FFFFFF', black: '#000000', transparent: 'transparent',
})

const linear = (from: string, to: string) => `linear-gradient(90deg, ${from} 0%, ${to} 100%)`
const overlay = (red: number, green: number, blue: number) => `linear-gradient(90deg, rgba(0, 0, 0, 0.7) 0%, rgba(${red}, ${green}, ${blue}, 0.2) 50%, rgba(0, 0, 0, 0.7) 100%)`

export const gradients = Object.freeze({
  primary: linear(colors.primary, colors.primaryLight),
  primaryReverse: linear(colors.primaryLight, colors.primary),
  primaryHover: linear(colors.primaryDark, '#D97706'),
  success: linear('#059669', '#047857'), successHover: linear('#047857', '#065F46'),
  error: linear('#DC2626', '#B91C1C'), errorHover: linear('#B91C1C', '#991B1B'),
  info: linear('#2563EB', '#1D4ED8'), infoHover: linear('#1D4ED8', '#1E40AF'),
  disabled: linear(colors.gray[500], colors.gray[600]),
  background: 'linear-gradient(135deg, rgba(5, 5, 7, 0.92), rgba(16, 16, 24, 0.95))',
  cardBackground: `linear-gradient(135deg, ${voidColors[850]}, ${voidColors[950]})`,
  nightVoyage: `radial-gradient(1200px 600px at 70% -10%, ${lanColors[900]}, ${voidColors[950]} 60%)`,
  overlaySuccess: overlay(34, 197, 94), overlayError: overlay(239, 68, 68),
  overlayWarning: overlay(245, 158, 11), overlayInfo: overlay(59, 130, 246),
})

const modalFrame: CSSProperties = {
  width: '100%', borderRadius: 16, overflow: 'hidden', maxHeight: '85vh',
  background: gradients.cardBackground, border: '1px solid rgba(226, 178, 94, 0.22)',
  boxShadow: '0 30px 70px rgba(0,0,0,.55), inset 0 1px rgba(255,255,255,.025)',
}

export const baseStyles = Object.freeze({
  modalOverlay: {
    position: 'fixed', inset: 0, zIndex: 9999, padding: 16, display: 'flex',
    alignItems: 'center', justifyContent: 'center', background: gradients.background, backdropFilter: 'blur(12px)',
  } satisfies CSSProperties,
  modalContainer: (maxWidth = '500px'): CSSProperties => ({ ...modalFrame, maxWidth }),
  modalHeader: {
    padding: '16px 24px', borderBottom: '1px solid rgba(226,178,94,.18)',
    background: 'linear-gradient(90deg, rgba(226,178,94,.09), rgba(107,72,149,.08))',
  } satisfies CSSProperties,
  modalContent: { maxHeight: 'calc(85vh - 80px)', overflowY: 'auto' } satisfies CSSProperties,
  contentContainer: (gap = '20px'): CSSProperties => ({ display: 'flex', flexDirection: 'column', gap, padding: 20 }),
  card: (padding = '18px'): CSSProperties => ({
    padding, borderRadius: 12, backdropFilter: 'blur(5px)',
    background: 'rgba(31,41,55,.48)', border: '1px solid rgba(148,163,184,.22)',
  }),
})

const buttonFoundation: CSSProperties = {
  padding: '10px 16px', border: 0, borderRadius: 8, fontWeight: 500, cursor: 'pointer',
  transition: 'background .2s ease, transform .2s ease, border-color .2s ease', fontSize: 14,
  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
}

export const interactiveStyles = Object.freeze({
  tabButton: (isActive: boolean): CSSProperties => ({
    padding: '12px 16px', borderRadius: 8, fontWeight: 500, fontSize: 14, cursor: 'pointer', transition: 'all .2s ease',
    background: isActive ? 'linear-gradient(90deg, rgba(226,178,94,.18), rgba(107,72,149,.16))' : 'transparent',
    color: isActive ? colors.primary : colors.gray[400],
    border: isActive ? '1px solid rgba(226,178,94,.28)' : '1px solid transparent',
  }),
  input: {
    flex: 1, padding: '10px 14px', borderRadius: 8, outline: 'none', fontSize: 14, color: colors.gray[200],
    background: 'rgba(0,0,0,.44)', border: `1px solid ${colors.gray[600]}`, transition: 'all .2s ease',
  } satisfies CSSProperties,
  inputFocus: { borderColor: 'rgba(226,178,94,.55)', boxShadow: '0 0 0 2px rgba(226,178,94,.1)' } satisfies CSSProperties,
  buttonBase: buttonFoundation,
  primaryButton: { background: gradients.primary, color: colors.white, boxShadow: '0 4px 16px rgba(226,178,94,.25)' } satisfies CSSProperties,
  secondaryButton: { background: gradients.info, color: colors.white } satisfies CSSProperties,
  dangerButton: { background: gradients.error, color: colors.white } satisfies CSSProperties,
  disabledButton: { background: gradients.disabled, color: colors.white, cursor: 'not-allowed' } satisfies CSSProperties,
})

const messageBase: CSSProperties = {
  padding: '12px 16px', borderRadius: 12, backdropFilter: 'blur(4px)', display: 'flex',
  alignItems: 'center', gap: 8, fontSize: 14,
}

export const messageStyles = Object.freeze({
  base: messageBase,
  success: { background: gradients.overlaySuccess, border: '1px solid rgba(34,197,94,.2)', color: '#86EFAC' },
  error: { background: gradients.overlayError, border: '1px solid rgba(239,68,68,.2)', color: '#FCA5A5' },
  info: { background: gradients.overlayInfo, border: '1px solid rgba(59,130,246,.2)', color: '#93C5FD' },
})

export const textStyles = Object.freeze({
  title: { fontSize: 20, fontWeight: 600, background: gradients.primary, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' } satisfies CSSProperties,
  label: { fontSize: 14, fontWeight: 500, color: colors.gray[300], marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 } satisfies CSSProperties,
  description: { fontSize: 12, color: colors.gray[400], lineHeight: 1.5, marginBottom: 12 } satisfies CSSProperties,
  sectionTitle: { fontSize: 14, fontWeight: 500, color: colors.gray[300], marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 } satisfies CSSProperties,
})

const assignStyle = (event: MouseEvent<HTMLElement> | FocusEvent<HTMLElement>, style: CSSProperties) => Object.assign(event.currentTarget.style, style)

export const styleUtils = Object.freeze({
  mergeStyles: (...styles: Array<CSSProperties | undefined>): CSSProperties => Object.assign({}, ...styles.filter(Boolean)),
  createHoverHandlers: (resting: CSSProperties, hovering: CSSProperties) => ({
    onMouseEnter: (event: MouseEvent<HTMLElement>) => assignStyle(event, hovering),
    onMouseLeave: (event: MouseEvent<HTMLElement>) => assignStyle(event, resting),
  }),
  createFocusHandlers: (resting: CSSProperties, focused: CSSProperties) => ({
    onFocus: (event: FocusEvent<HTMLElement>) => assignStyle(event, focused),
    onBlur: (event: FocusEvent<HTMLElement>) => assignStyle(event, resting),
  }),
  conditionalStyle: (condition: boolean, whenTrue: CSSProperties, whenFalse: CSSProperties = {}) => condition ? whenTrue : whenFalse,
  responsiveContainer: (mobileGap = '16px', desktopGap = '20px'): CSSProperties => ({
    display: 'flex', flexDirection: 'column', gap: typeof window !== 'undefined' && window.innerWidth < 768 ? mobileGap : desktopGap,
  }),
})

type ToastTone = 'success' | 'error' | 'warning' | 'info'
const toastTone = {
  success: [gradients.overlaySuccess, 'rgba(34,197,94,.2)', '#86EFAC'],
  error: [gradients.overlayError, 'rgba(239,68,68,.2)', '#FCA5A5'],
  warning: [gradients.overlayWarning, 'rgba(245,158,11,.2)', '#FCD34D'],
  info: [gradients.overlayInfo, 'rgba(59,130,246,.2)', '#93C5FD'],
} as const

export const toastStyles = Object.freeze({
  container: { position: 'fixed', inset: '0 0 auto', zIndex: 9999, display: 'flex', justifyContent: 'center', paddingTop: 24, pointerEvents: 'none' } satisfies CSSProperties,
  toast: (tone: ToastTone = 'error'): CSSProperties => {
    const [background, borderColor] = toastTone[tone]
    return { maxWidth: 500, width: '90%', padding: '16px 20px', borderRadius: 12, background, border: `1px solid ${borderColor}`, backdropFilter: 'blur(12px)', pointerEvents: 'auto', boxShadow: '0 24px 56px rgba(0,0,0,.5)' }
  },
  content: { display: 'flex', alignItems: 'center', gap: 12 } satisfies CSSProperties,
  icon: (tone: ToastTone = 'error'): CSSProperties => ({
    fontSize: 20,
    flexShrink: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: toastTone[tone][2],
  }),
  textArea: { flex: 1, minWidth: 0 } satisfies CSSProperties,
  title: { fontSize: 16, fontWeight: 600, margin: 0, marginBottom: 4 } satisfies CSSProperties,
  description: { fontSize: 14, lineHeight: 1.4, wordBreak: 'break-word', margin: 0 } satisfies CSSProperties,
  closeButton: { flexShrink: 0, padding: 4, borderRadius: 4, border: 0, background: 'transparent', cursor: 'pointer', transition: 'all .2s ease', display: 'flex', alignItems: 'center', justifyContent: 'center' } satisfies CSSProperties,
  closeIcon: { width: 16, height: 16 } satisfies CSSProperties,
})

const hoverBackground: Record<'primary' | 'secondary' | 'danger', string> = {
  primary: gradients.primaryHover, secondary: gradients.infoHover, danger: gradients.errorHover,
}

export const presetStyles = Object.freeze({
  inputWithEffects: (custom: CSSProperties = {}) => {
    const style = styleUtils.mergeStyles(interactiveStyles.input, custom)
    return { style, ...styleUtils.createFocusHandlers(style, { ...style, ...interactiveStyles.inputFocus }) }
  },
  buttonWithHover: (tone: 'primary' | 'secondary' | 'danger' = 'primary', disabled = false, custom: CSSProperties = {}) => {
    const toneStyle = { primary: interactiveStyles.primaryButton, secondary: interactiveStyles.secondaryButton, danger: interactiveStyles.dangerButton }[tone]
    const style = styleUtils.mergeStyles(buttonFoundation, disabled ? interactiveStyles.disabledButton : toneStyle, custom)
    return disabled ? { style } : { style, ...styleUtils.createHoverHandlers(style, { ...style, background: hoverBackground[tone] }) }
  },
  tabButtonWithHover: (active: boolean) => {
    const style = interactiveStyles.tabButton(active)
    return active ? { style } : { style, ...styleUtils.createHoverHandlers(style, { ...style, color: colors.white, backgroundColor: 'rgba(128,128,128,.5)' }) }
  },
  message: (tone: 'success' | 'error' | 'info') => styleUtils.mergeStyles(messageBase, messageStyles[tone]),
  toastNotification: (tone: ToastTone = 'error', title = '操作失败', message: string, onClose?: () => void) => {
    const textColor = { success: '#D1FAE5', error: '#FEE2E2', warning: '#FEF3C7', info: '#DBEAFE' }[tone]
    const icon = { success: '✅', error: '⚠️', warning: '⚠️', info: 'ℹ️' }[tone]
    const closeResting = { color: textColor }
    return {
      containerStyle: toastStyles.container, toastStyle: toastStyles.toast(tone), contentStyle: toastStyles.content,
      iconStyle: { ...toastStyles.icon(tone), color: colors.white }, textAreaStyle: toastStyles.textArea,
      titleStyle: { ...toastStyles.title, color: colors.white }, descriptionStyle: { ...toastStyles.description, color: textColor },
      closeButtonStyle: { ...toastStyles.closeButton, ...closeResting, ...styleUtils.createHoverHandlers(closeResting, { color: colors.white }) },
      closeIconStyle: toastStyles.closeIcon, icon, title, message, onClose,
    }
  },
})

export type Theme = 'dark' | 'light'
export const createThemeStyles = (theme: Theme) => ({
  ...baseStyles,
  modalOverlay: {
    ...baseStyles.modalOverlay,
    colorScheme: theme,
  } satisfies CSSProperties,
})
export const animations = Object.freeze({
  spin: { animation: 'yiming-modal-spin 1s linear infinite' },
  fadeIn: { animation: 'yiming-modal-fade .3s ease-in-out' },
  slideIn: { animation: 'yiming-modal-rise .3s ease-out' },
})

if (typeof document !== 'undefined' && !document.getElementById('yiming-modal-keyframes')) {
  const sheet = document.createElement('style')
  sheet.id = 'yiming-modal-keyframes'
  sheet.textContent = '@keyframes yiming-modal-spin{to{transform:rotate(360deg)}}@keyframes yiming-modal-fade{from{opacity:0}}@keyframes yiming-modal-rise{from{transform:translateY(20px);opacity:0}}'
  document.head.appendChild(sheet)
}

export default { colors, gradients, baseStyles, interactiveStyles, messageStyles, textStyles, styleUtils, toastStyles, presetStyles, createThemeStyles, animations }

import { AnimatePresence, motion } from 'framer-motion'

import { presetStyles } from '../../styles/modalStyles'

type ToastTone = 'success' | 'error' | 'warning' | 'info'

interface ErrorToastProps {
  isVisible: boolean
  message: string
  title?: string
  type?: ToastTone
  onClose: () => void
}

export function ErrorToast({
  isVisible,
  message,
  title = '操作失败',
  type = 'error',
  onClose,
}: ErrorToastProps) {
  const styles = presetStyles.toastNotification(type, title, message, onClose)

  return (
    <AnimatePresence>
      {isVisible ? (
        <motion.div
          role={type === 'error' ? 'alert' : 'status'}
          aria-live={type === 'error' ? 'assertive' : 'polite'}
          style={styles.containerStyle}
          initial={{ opacity: 0, y: -24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.24, ease: 'easeOut' }}
        >
          <div style={styles.toastStyle}>
            <div style={styles.contentStyle}>
              <div style={styles.iconStyle} aria-hidden="true">{styles.icon}</div>
              <div style={styles.textAreaStyle}>
                <h3 style={styles.titleStyle}>{styles.title}</h3>
                <p style={styles.descriptionStyle}>{styles.message}</p>
              </div>
              <button type="button" onClick={onClose} style={styles.closeButtonStyle} aria-label="关闭提示">
                <svg style={styles.closeIconStyle} viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M5 5l10 10M15 5L5 15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}

import { PlusOutlined, FileTextOutlined, UnorderedListOutlined } from '@ant-design/icons'
import { App } from 'antd'
import { useTranslation } from 'react-i18next'
import { useState } from 'react'
import { useAuth } from '../../contexts/AuthContext.js'
import { useDesignPreviewMode } from '../../contexts/DesignPreviewModeContext.js'
import { useAvaPatientLens } from '../ava/useAvaPatientLens.js'
import { requestQuickCaptureOpen } from '../../lib/quick-capture-bus.js'
import { requestConsultVisitOpen } from '../../lib/clinical-export-bus.js'

/** FAB + compact: registro, ver hoje, preparar consulta. */
export function AppMobileCaptureFabStack() {
  const { t } = useTranslation()
  const { message } = App.useApp()
  const designPreview = useDesignPreviewMode()
  const { configured, user } = useAuth()
  const { patientId, loading } = useAvaPatientLens()
  const [open, setOpen] = useState(false)

  const fabEnabled = designPreview || (configured && Boolean(user))
  if (!fabEnabled || loading) return null

  const previewToast = (key: 'register' | 'today' | 'consult') => {
    message.info(t(`mobileFab.designPreview.${key}`))
    setOpen(false)
  }

  const onRegister = () => {
    if (designPreview) {
      previewToast('register')
      return
    }
    requestQuickCaptureOpen()
    setOpen(false)
  }

  const onToday = () => {
    if (designPreview) {
      const panel = document.querySelector('.wallet-today-panel')
      if (panel) {
        panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
      } else {
        previewToast('today')
      }
      setOpen(false)
      return
    }
    document.querySelector('.wallet-today-panel')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    setOpen(false)
  }

  const onConsult = () => {
    if (designPreview) {
      previewToast('consult')
      return
    }
    if (!patientId) return
    requestConsultVisitOpen({ patientId })
    setOpen(false)
  }

  return (
    <div
      className={`app-mobile-fab-stack${open ? ' app-mobile-fab-stack--open' : ''}`}
      data-testid="app-mobile-fab-stack"
      onKeyDown={(e) => {
        if (e.key === 'Escape') setOpen(false)
      }}
    >
      {open && (
        <div className="app-mobile-fab-stack__actions">
          <button
            type="button"
            className="app-mobile-fab-stack__action app-mobile-fab-stack__action--pedido"
            disabled={!designPreview && !patientId}
            onClick={onConsult}
          >
            <FileTextOutlined />
            <span>{t('mobileFab.menu.prepareConsult')}</span>
          </button>
          <button
            type="button"
            className="app-mobile-fab-stack__action app-mobile-fab-stack__action--hoje"
            onClick={onToday}
          >
            <UnorderedListOutlined />
            <span>{t('mobileFab.menu.viewToday')}</span>
          </button>
          <button
            type="button"
            className="app-mobile-fab-stack__action app-mobile-fab-stack__action--registro"
            onClick={onRegister}
          >
            <PlusOutlined />
            <span>{t('mobileFab.menu.registerNow')}</span>
          </button>
        </div>
      )}
      <button
        type="button"
        className="app-mobile-fab-stack__main"
        aria-expanded={open}
        aria-label={open ? t('common.close') : t('mobileFab.expand')}
        onClick={() => setOpen((v) => !v)}
      >
        <PlusOutlined className={open ? 'app-mobile-fab-stack__main-icon--open' : undefined} />
      </button>
    </div>
  )
}
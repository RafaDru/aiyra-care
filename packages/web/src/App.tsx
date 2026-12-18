import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout.js'
import { RequireAuth } from './components/auth/RequireAuth.js'
import { RequireCompliance } from './components/auth/RequireCompliance.js'
import { Dashboard } from './pages/dashboard.js'
import { PatientDetail } from './pages/patient/detail.js'
import { IntegrationsPage } from './pages/integrations.js'
import { LandingPage } from './pages/landing.js'
import { LoginPage } from './pages/login.js'
import { OnboardingPage } from './pages/onboarding.js'
import { SettingsLayout } from './layouts/SettingsLayout.js'
import { SettingsGeneralPage } from './pages/settings/general.js'
import { SettingsAccountPage } from './pages/settings/account.js'
import { SettingsFamilyPage } from './pages/settings/family.js'
import { FamilyPage } from './pages/family.js'
import { SettingsPlanPage } from './pages/settings/plan.js'
import { SettingsLegalPage } from './pages/settings/legal.js'
import { RoadmapPage } from './pages/roadmap.js'
import { isInternalRoadmapEnabled } from './lib/internal-product-ui.js'
import { EmergencyPage } from './pages/emergency.js'
import { ComplianceAcceptPage } from './pages/compliance-accept.js'
import { LegalDocumentPage } from './pages/legal-document.js'
import { InviteAcceptPage } from './pages/invite-accept.js'
import { ClinicalExportSharePage } from './pages/clinical-export-share.js'
import { MobileOAuthReturnPage } from './pages/auth/mobile-oauth-return.js'
import { CentralAtendimentoPage } from './pages/central-atendimento.js'
import { CookieConsentBanner } from './components/legal/CookieConsentBanner.js'
import { SUPPORT_CENTER_PATH } from './lib/support-center-path.js'
import { isDesignPreviewRoutesEnabled } from './lib/design-preview-env.js'
import { DesignPreviewModeProvider } from './contexts/DesignPreviewModeContext.js'
import { DesignPatientChromePreview } from './pages/design/patient-chrome-preview.js'
import { DesignPatientChromeCompare } from './pages/design/patient-chrome-compare.js'
import { DesignGalleryIndex } from './pages/design/design-index.js'
import { DesignServicesPreview } from './pages/design/design-services-preview.js'
import { NeriChatDesignPreviewPage } from './pages/design/neri-chat-preview.js'

const internalRoadmap = isInternalRoadmapEnabled()
const designPreviewRoutes = isDesignPreviewRoutesEnabled()

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/mobile-oauth-return" element={<MobileOAuthReturnPage />} />
        <Route path="/home" element={<LandingPage />} />
        <Route path="/termos" element={<LegalDocumentPage kind="terms_of_use" />} />
        <Route path="/privacidade" element={<LegalDocumentPage kind="privacy_policy" />} />
        <Route path="/cookies" element={<LegalDocumentPage kind="cookie_policy" />} />
        <Route path="/consentimento-menor" element={<LegalDocumentPage kind="minor_guardian_consent" />} />
        <Route path={SUPPORT_CENTER_PATH} element={<CentralAtendimentoPage />} />
        <Route path="/clinical-export/:token" element={<ClinicalExportSharePage />} />
        {designPreviewRoutes ? (
          <>
            <Route path="/design/neri-chat" element={<NeriChatDesignPreviewPage />} />
            <Route
              path="/design"
              element={
                <DesignPreviewModeProvider>
                  <AppLayout />
                </DesignPreviewModeProvider>
              }
            >
              <Route index element={<DesignGalleryIndex />} />
              <Route path="home" element={<Dashboard />} />
              <Route path="family" element={<FamilyPage />} />
              <Route path="emergency" element={<EmergencyPage />} />
              <Route path="integrations" element={<IntegrationsPage />} />
              <Route path="services" element={<DesignServicesPreview />} />
              <Route path="patient-chrome" element={<DesignPatientChromePreview />} />
              <Route path="patient-chrome-compare" element={<DesignPatientChromeCompare />} />
            </Route>
          </>
        ) : null}
        <Route element={<RequireAuth />}>
          <Route path="/compliance/accept" element={<ComplianceAcceptPage />} />
          <Route element={<RequireCompliance />}>
            <Route path="/onboarding" element={<OnboardingPage />} />
            <Route element={<AppLayout />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/patients/:id" element={<PatientDetail />} />
              <Route
                path="/session"
                element={
                  <Navigate to={internalRoadmap ? '/roadmap#dev-sessions' : '/'} replace />
                }
              />
              <Route path="/emergency" element={<EmergencyPage />} />
              <Route path="/family" element={<FamilyPage />} />
              <Route path="/integrations" element={<IntegrationsPage />} />
              <Route
                path="/roadmap"
                element={internalRoadmap ? <RoadmapPage /> : <Navigate to="/" replace />}
              />
              <Route path="/invite/accept" element={<InviteAcceptPage />} />
              <Route path="/settings" element={<SettingsLayout />}>
                <Route index element={<Navigate to="general" replace />} />
                <Route path="general" element={<SettingsGeneralPage />} />
                <Route path="account" element={<SettingsAccountPage />} />
                <Route path="family" element={<SettingsFamilyPage />} />
                <Route path="plan" element={<SettingsPlanPage />} />
                <Route path="legal" element={<SettingsLegalPage />} />
              </Route>
            </Route>
          </Route>
        </Route>
      </Routes>
      <CookieConsentBanner />
    </BrowserRouter>
  )
}

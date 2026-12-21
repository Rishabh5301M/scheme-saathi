import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/common/AppShell';
import { LandingPage } from './pages/LandingPage';
import { ConsentPage } from './pages/ConsentPage';
import { WizardPage } from './pages/WizardPage';
import { ChatPage } from './pages/ChatPage';
import { ResultPage } from './pages/ResultPage';
import { CalculatorPage } from './pages/CalculatorPage';
import { PartnersPage } from './pages/PartnersPage';
import { ChecklistPage } from './pages/ChecklistPage';
import { AuditPage } from './pages/AuditPage';
import { LearnPage } from './pages/LearnPage';
import { AboutPage } from './pages/AboutPage';
import { OfficerPage } from './pages/OfficerPage';
import { NotFoundPage } from './pages/NotFoundPage';

export default function App() {
  return (
    <BrowserRouter>
      <AppShell>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/consent" element={<ConsentPage />} />
          <Route path="/start" element={<WizardPage />} />
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/result" element={<ResultPage />} />
          <Route path="/calculator" element={<CalculatorPage />} />
          <Route path="/partners" element={<PartnersPage />} />
          <Route path="/checklist" element={<ChecklistPage />} />
          <Route path="/audit" element={<AuditPage />} />
          <Route path="/learn" element={<LearnPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/officer" element={<OfficerPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  );
}

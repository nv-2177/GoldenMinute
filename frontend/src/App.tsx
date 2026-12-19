import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { AdminPage } from './pages/AdminPage';
import { BystanderPage } from './pages/BystanderPage';
import { DashboardPage } from './pages/DashboardPage';
import { ImpactPage } from './pages/ImpactPage';
import { LandingPage } from './pages/LandingPage';
import { PhoneDemoPage } from './pages/PhoneDemoPage';
import { ReadinessPage } from './pages/ReadinessPage';
import { SimulationPage } from './pages/SimulationPage';

export function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-[#FAF8F5] text-[#5B6575]">
        <Navbar />
        <main>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/phone" element={<PhoneDemoPage />} />
            <Route path="/bystander/:id" element={<BystanderPage />} />
            <Route path="/simulation" element={<SimulationPage />} />
            <Route path="/impact" element={<ImpactPage />} />
            <Route path="/readiness" element={<ReadinessPage />} />
            <Route path="/admin" element={<AdminPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;

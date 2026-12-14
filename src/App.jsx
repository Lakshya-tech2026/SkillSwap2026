import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import { SkillSwapProvider } from './context/SkillSwapContext';
import Dashboard from './pages/Dashboard';
import Marketplace from './pages/Marketplace';
import MentorDesk from './pages/MentorDesk';
import MySessions from './pages/MySessions';
import WalletPage from './pages/WalletPage';

export default function App() {
  return (
    <SkillSwapProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/marketplace" element={<Marketplace />} />
            <Route path="/wallet" element={<WalletPage />} />
            <Route path="/sessions" element={<MySessions />} />
            <Route path="/mentor-desk" element={<MentorDesk />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </SkillSwapProvider>
  );
}

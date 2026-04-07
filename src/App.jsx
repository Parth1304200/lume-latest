import React from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import Notebooks from './pages/Notebooks';
import ScanNotes from './pages/ScanNotes';
import SyllabusAI from './pages/SyllabusAI';
import StudyPlan from './pages/StudyPlan';
import AIAssistant from './pages/AIAssistant';
import FileConverter from './pages/FileConverter';
import AssignmentBuilder from './pages/AssignmentBuilder';
import Settings from './pages/Settings';
import Home from './pages/Home';
import MockTestGenerator from './pages/MockTestGenerator';
import Analytics from './pages/Analytics';
import AdminPayments from './pages/AdminPayments';

import { ThemeProvider } from './context/ThemeContext';
import { NotesProvider } from './context/NotesContext';
import { AuthProvider } from './context/AuthContext';
import PageWrapper from './components/layout/PageWrapper';
import ProtectedRoute from './components/routing/ProtectedRoute';

const AppRoutes = () => {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<PageWrapper><Home /></PageWrapper>} />
        <Route path="/login" element={<PageWrapper><Login /></PageWrapper>} />
        <Route path="/signup" element={<PageWrapper><Signup /></PageWrapper>} />

        {/* Protected Routes */}
        <Route path="/dashboard" element={<ProtectedRoute><PageWrapper><Dashboard /></PageWrapper></ProtectedRoute>} />
        <Route path="/notebooks" element={<ProtectedRoute><PageWrapper><Notebooks /></PageWrapper></ProtectedRoute>} />
        <Route path="/scan-notes" element={<ProtectedRoute><PageWrapper><ScanNotes /></PageWrapper></ProtectedRoute>} />
        <Route path="/syllabus-ai" element={<ProtectedRoute><PageWrapper><SyllabusAI /></PageWrapper></ProtectedRoute>} />
        <Route path="/study-plan" element={<ProtectedRoute><PageWrapper><StudyPlan /></PageWrapper></ProtectedRoute>} />
        <Route path="/ai-assistant" element={<ProtectedRoute><PageWrapper><AIAssistant /></PageWrapper></ProtectedRoute>} />
        <Route path="/file-converter" element={<ProtectedRoute><PageWrapper><FileConverter /></PageWrapper></ProtectedRoute>} />
        <Route path="/mock-test-generator" element={<ProtectedRoute><PageWrapper><MockTestGenerator /></PageWrapper></ProtectedRoute>} />
        <Route path="/analytics" element={<ProtectedRoute><PageWrapper><Analytics /></PageWrapper></ProtectedRoute>} />
        <Route path="/admin-payments" element={<ProtectedRoute><PageWrapper><AdminPayments /></PageWrapper></ProtectedRoute>} />
        <Route path="/assignment-builder" element={<ProtectedRoute><PageWrapper><AssignmentBuilder /></PageWrapper></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><PageWrapper><Settings /></PageWrapper></ProtectedRoute>} />
      </Routes>
    </AnimatePresence>
  );
};

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <NotesProvider>
          <Router>
            <AppRoutes />
          </Router>
        </NotesProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;

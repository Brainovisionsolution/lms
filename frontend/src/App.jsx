import React, { useState, useCallback, useRef } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProgramModal from './components/ProgramModal';
import HomePage from './pages/HomePage';
import AboutPage from './pages/AboutPage';
import ProgramsPage from './pages/ProgramsPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import WaitingRoomPage from './pages/WaitingRoomPage';
import StudentDashboard from './pages/StudentDashboard';
import AdminDashboard from './pages/AdminDashboard';
import { CheckCircle2, X } from 'lucide-react';

function LMSContent() {
  const [currentPage, setCurrentPage] = useState('home');
  const [modalProgram, setModalProgram] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);
  const toastTimerRef = useRef(null);
  const { user, programsList } = useAuth();

  const showToast = useCallback((message) => {
    setToastMessage(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 4000);
  }, []);

  const handleOpenProgramDetails = (programOrId) => {
    if (typeof programOrId === 'string') {
      const found = programsList.find((p) => p.id === programOrId);
      if (found) setModalProgram(found);
    } else {
      setModalProgram(programOrId);
    }
  };

  const handleEnrollFromModal = () => {
    setModalProgram(null);
    if (user?.role === 'admin') {
      setCurrentPage('admin');
    } else if (user?.approvalStatus === 'approved') {
      setCurrentPage('dashboard');
    } else if (user) {
      setCurrentPage('waiting-room');
    } else {
      setCurrentPage('register');
    }
  };

  const hideChrome =
    currentPage === 'admin' ||
    (currentPage === 'dashboard' && user?.role === 'student' && user?.approvalStatus === 'approved');

  return (
    <div className="min-h-screen flex flex-col bg-white selection:bg-sky-500 selection:text-white font-sans">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-gradient-to-r from-sky-500 via-blue-600 to-blue-700 text-white px-5 py-3 rounded-2xl shadow-2xl border border-sky-300 flex items-center gap-3">
          <CheckCircle2 className="w-4 h-4 text-white flex-shrink-0" />
          <p className="text-sm font-bold">{toastMessage}</p>
          <button onClick={() => setToastMessage(null)} className="text-sky-100 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {!hideChrome && (
        <Navbar currentPage={currentPage} setCurrentPage={setCurrentPage} onSelectProgram={handleOpenProgramDetails} />
      )}

      <main className="flex-1">
        {currentPage === 'home' && (
          <HomePage setCurrentPage={setCurrentPage} onOpenProgramDetails={handleOpenProgramDetails} />
        )}
        {currentPage === 'about' && <AboutPage setCurrentPage={setCurrentPage} />}
        {currentPage === 'programs' && (
          <ProgramsPage onOpenProgramDetails={handleOpenProgramDetails} setCurrentPage={setCurrentPage} />
        )}
        {currentPage === 'login' && <LoginPage setCurrentPage={setCurrentPage} onShowToast={showToast} />}
        {currentPage === 'register' && <RegisterPage setCurrentPage={setCurrentPage} onShowToast={showToast} />}
        {currentPage === 'waiting-room' && <WaitingRoomPage setCurrentPage={setCurrentPage} onShowToast={showToast} />}
        {currentPage === 'dashboard' && <StudentDashboard setCurrentPage={setCurrentPage} onShowToast={showToast} />}
        {currentPage === 'admin' && <AdminDashboard setCurrentPage={setCurrentPage} onShowToast={showToast} />}
      </main>

      {modalProgram && (
        <ProgramModal
          program={modalProgram}
          onClose={() => setModalProgram(null)}
          onEnroll={handleEnrollFromModal}
          isEnrolled={user?.enrolledPrograms?.includes(modalProgram.id)}
        />
      )}

      {!hideChrome && (
        <Footer setCurrentPage={setCurrentPage} onSelectProgram={handleOpenProgramDetails} />
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <LMSContent />
    </AuthProvider>
  );
}

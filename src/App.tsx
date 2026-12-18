import { useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { Dashboard } from './components/Dashboard';
import { LandingPage } from './components/LandingPage';
import { setAuthToken, studyApi } from './lib/api';
import type { Student } from './types/studyai';

export default function App() {
  const [student, setStudent] = useState<Student | null>(null);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup' | null>(null);

  function handleAuthSuccess(loggedInStudent: Student, token: string) {
    setAuthToken(token);
    setStudent(loggedInStudent);
    setAuthModalMode(null);
  }

  async function handleQuickDemo() {
    const res = await studyApi.login('learner@studyai.edu', 'studyai123');
    handleAuthSuccess(res.student, res.token);
  }

  function handleLogout() {
    setAuthToken(null);
    setStudent(null);
  }

  if (student) {
    return <Dashboard student={student} onLogout={handleLogout} />;
  }

  return (
    <>
      <LandingPage
        onOpenAuth={(mode) => setAuthModalMode(mode)}
        onQuickDemo={handleQuickDemo}
      />
      {authModalMode && (
        <AuthModal
          initialMode={authModalMode}
          onClose={() => setAuthModalMode(null)}
          onSuccess={handleAuthSuccess}
        />
      )}
    </>
  );
}

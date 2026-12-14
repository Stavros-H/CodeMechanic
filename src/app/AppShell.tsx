'use client';

import { useState, type ReactNode, type MouseEvent } from 'react';
import { Navbar, SaveModal } from '@/components';
import { useFirebaseAuth } from '@/components/Auth/FirebaseAuthContext';
import { FirebaseErrorBoundary } from '@/components/Auth/FirebaseErrorBoundary';
import { useGameStore } from '@/store/useGameStore';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { saveProjectToFirestore } from '@/lib/firebaseProjects';

export default function AppShell({ children }: { children: ReactNode }) {
  const { continueNavigation, handleNavigationClick } = useUnsavedChangesGuard();
  const { userId, isSignedIn } = useFirebaseAuth();
  const {
    isSaveModalOpen,
    setIsSaveModalOpen,
    clearProject,
  } = useGameStore();
  const [saveError, setSaveError] = useState<string | null>(null);

  const handleSaveAndContinue = async () => {
    setSaveError(null);
    const state = useGameStore.getState();

    if (state.currentProject && isSignedIn && userId) {
      try {
        const saved = await saveProjectToFirestore(state.currentProject, userId);
        useGameStore.getState().setCurrentProject(saved);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'The project could not be saved.';
        setSaveError(message);
        return;
      }
    } else {
      useGameStore.getState().markClean();
    }

    setIsSaveModalOpen(false);
    continueNavigation(true);
  };

  const handleDiscardChanges = () => {
    clearProject();
    setIsSaveModalOpen(false);
    continueNavigation(false);
  };

  return (
    <div
      onClickCapture={(event: MouseEvent<HTMLDivElement>) =>
        handleNavigationClick(event)
      }
    >
      <Navbar />
      <main>
        <FirebaseErrorBoundary>{children}</FirebaseErrorBoundary>
      </main>
      {isSaveModalOpen && (
        <SaveModal
          onSave={handleSaveAndContinue}
          onDiscard={handleDiscardChanges}
          onCancel={() => setIsSaveModalOpen(false)}
          error={saveError}
        />
      )}
    </div>
  );
}

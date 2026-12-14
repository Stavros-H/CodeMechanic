'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useGameStore } from '@/store/useGameStore';
import { useFirebaseAuth } from '@/components/Auth/FirebaseAuthContext';
import { useGuardedNavigation } from '@/hooks/useUnsavedChangesGuard';
import { createDefaultProject } from '@/lib/defaultProject';
import {
  getProjectById,
  saveProjectToFirestore,
} from '@/lib/firebaseProjects';

export type StudioTabId = 'art' | 'rules' | 'level';

type StudioChromeProps = {
  active: StudioTabId;
};

type StudioTab = {
  id: StudioTabId;
  href: string;
  label: string;
};

const STUDIO_TABS: StudioTab[] = [
  { id: 'art', href: '/art', label: 'Pixel & Hitbox Studio' },
  { id: 'rules', href: '/rules', label: 'Mechanics & AI Rules' },
  { id: 'level', href: '/level', label: 'Level & Wave Painter' },
];

export default function StudioChrome({ active }: StudioChromeProps) {
  const router = useRouter();
  const { isLoaded, isSignedIn, userId } = useFirebaseAuth();
  const currentProject = useGameStore((state) => state.currentProject);
  const isDirty = useGameStore((state) => state.isDirty);
  const setCurrentProject = useGameStore((state) => state.setCurrentProject);
  const remixProject = useGameStore((state) => state.remixProject);
  const createNewProject = useGameStore((state) => state.createNewProject);
  const { navigateTo } = useGuardedNavigation();
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const loadedParamRef = useRef<string | null>(null);
  useEffect(() => {
    if (!isLoaded) return;
    const params = new URLSearchParams(window.location.search);
    const editId = params.get('edit');
    const remixId = params.get('remix');
    const paramKey = editId
      ? `edit:${editId}`
      : remixId
        ? `remix:${remixId}`
        : null;
    if (!paramKey || loadedParamRef.current === paramKey) return;
    loadedParamRef.current = paramKey;

    const current = useGameStore.getState().currentProject;
    if (editId && current?.id === editId) return;

    const targetId = editId ?? remixId;
    if (!targetId) return;

    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) setLoadError(null);
    });

    getProjectById(targetId)
      .then((project) => {
        if (cancelled) return;
        if (!project) {
          setLoadError('This project could not be loaded.');
          return;
        }
        if (editId) {
          setCurrentProject(project);
        } else {
          remixProject(project);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError('This project could not be loaded. Check your connection.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isLoaded, setCurrentProject, remixProject]);

  const handleSave = async () => {
    const project = useGameStore.getState().currentProject;
    if (!project || !userId) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      const saved = await saveProjectToFirestore(project, userId);
      setCurrentProject(saved);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'The project could not be saved. Check your connection and try again.';
      console.error(message);
      setSaveError(message);
    } finally {
      setIsSaving(false);
    }
  };

  const handlePlaytest = () => {
    let project = useGameStore.getState().currentProject;
    if (!project) {
      createNewProject(createDefaultProject(null));
      project = useGameStore.getState().currentProject;
    } else if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        project.id,
      )
    ) {
      project = {
        ...project,
        id: crypto.randomUUID(),
        is_published: project.is_published ?? false,
        is_template: project.is_template ?? false,
        remixed_from_id: project.remixed_from_id ?? null,
        play_count: project.play_count ?? 0,
        like_count: project.like_count ?? 0,
        created_at: project.created_at ?? new Date().toISOString(),
        updated_at: project.updated_at ?? new Date().toISOString(),
      };
      useGameStore.setState({ currentProject: project });
    }
    if (project?.id) {
      router.push(`/play/${project.id}`);
    }
  };

  return (
    <>
      <header className="studio-header">
        <div className="studio-header-left">
          <button className="control-btn" onClick={() => navigateTo('/')}>
            ← Back to Hub
          </button>
          <span className="studio-project-name">
            Project: {currentProject?.title ?? 'Untitled Project'}
            {isDirty && (
              <span
                className="unsaved-flag"
                title="This project has unsaved changes"
              >
                *
              </span>
            )}
            {loadError && (
              <span className="studio-load-error" title={loadError}>
                ⚠ {loadError}
              </span>
            )}
            {saveError && (
              <span className="studio-load-error" title={saveError}>
                ⚠ {saveError}
              </span>
            )}
          </span>
        </div>
        <div className="studio-header-right">
          {isSignedIn ? (
            <button
              className="btn btn-small btn-primary"
              onClick={handleSave}
              disabled={isSaving || !isDirty}
            >
              {isSaving ? 'Saving…' : 'Save'}
            </button>
          ) : (
            <Link className="btn btn-small btn-primary" href="/sign-up">
              Sign Up to Save
            </Link>
          )}
          <button
            className="btn btn-small btn-ghost"
            onClick={handlePlaytest}
          >
            ▶ Playtest
          </button>
        </div>
      </header>
      <nav className="studio-tabs">
        {STUDIO_TABS.map((tab) =>
          tab.id === active ? (
            <span key={tab.id} className="studio-tab active">
              {tab.label}
            </span>
          ) : (
            <Link key={tab.id} className="studio-tab" href={tab.href}>
              {tab.label}
            </Link>
          ),
        )}
      </nav>
    </>
  );
}

'use client';

// ============================================================================
// Studio Chrome — shared header + tab row for the three studio views
// (Pixel & Hitbox Studio, Mechanics & AI Rules, Level & Wave Painter)
// ============================================================================

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useGameStore } from '@/store/useGameStore';
import { useGuardedNavigation } from '@/hooks/useUnsavedChangesGuard';
import { createDefaultProject } from '@/lib/defaultProject';
import { fetchWithAuth } from '@/lib/apiClient';
import type { Project } from '@/schemas/projectSchemas';

// ----------------------------------------------------------------------------
// Types
// ----------------------------------------------------------------------------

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

// ----------------------------------------------------------------------------
// Component
// ----------------------------------------------------------------------------

export default function StudioChrome({ active }: StudioChromeProps) {
  const router = useRouter();
  const currentProject = useGameStore((state) => state.currentProject);
  const isDirty = useGameStore((state) => state.isDirty);
  const isAuthenticated = useGameStore((state) => state.isAuthenticated);
  const setCurrentProject = useGameStore((state) => state.setCurrentProject);
  const remixProject = useGameStore((state) => state.remixProject);
  const createNewProject = useGameStore((state) => state.createNewProject);
  const { navigateTo } = useGuardedNavigation();
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Open the project named by ?edit= (load for editing) or ?remix= (write-on-
  // save clone) so My Projects / Explore links land on the right project
  // instead of reusing whatever the store happens to hold.
  const loadedParamRef = useRef<string | null>(null);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const editId = params.get('edit');
    const remixId = params.get('remix');
    const paramKey = editId ? `edit:${editId}` : remixId ? `remix:${remixId}` : null;
    if (!paramKey || loadedParamRef.current === paramKey) return;
    loadedParamRef.current = paramKey;

    const current = useGameStore.getState().currentProject;
    if (editId && current?.id === editId) return;

    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) setLoadError(null);
    });
    fetch(`/api/projects/${editId ?? remixId}`)
      .then(async (response) => {
        const result = await response.json().catch(() => null);
        if (cancelled) return;
        if (!response.ok || !result?.project) {
          setLoadError(result?.error ?? 'This project could not be loaded.');
          return;
        }
        const project = result.project as Project;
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
  }, [setCurrentProject, remixProject]);

  const handleSave = async () => {
    const project = useGameStore.getState().currentProject;
    if (!project) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      const response = await fetchWithAuth('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(project),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        const message = result?.error ?? 'The project could not be saved.';
        console.error(message);
        setSaveError(message);
        return;
      }
      setCurrentProject(result.project);
    } catch {
      const message =
        'The project could not be saved. Check your connection and try again.';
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
        project.id
      )
    ) {
      // Repair drafts already held in memory from before local UUIDs existed.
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
      // Playtesting must preserve an unsaved guest draft; it is not a discard.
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
          {isAuthenticated ? (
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
          )
        )}
      </nav>
    </>
  );
}

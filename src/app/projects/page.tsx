'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useFirebaseAuth } from '@/components/Auth/FirebaseAuthContext';
import { useGameStore } from '@/store/useGameStore';
import { useGuardedNavigation } from '@/hooks/useUnsavedChangesGuard';
import {
  getUserProjects,
  publishProjectInFirestore,
} from '@/lib/firebaseProjects';
import type { Project } from '@/schemas/projectSchemas';

export default function MyProjects() {
  const { navigateTo } = useGuardedNavigation();
  const { setActiveTab } = useGameStore();
  const { isLoaded, isSignedIn, userId } = useFirebaseAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loadedRequest, setLoadedRequest] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [publishingId, setPublishingId] = useState<string | null>(null);

  useEffect(() => {
    setActiveTab('hub');
  }, [setActiveTab]);

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !userId) return;

    let isCurrent = true;

    getUserProjects(userId)
      .then((items) => {
        if (isCurrent) {
          setProjects(items);
          setLoadError(null);
        }
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          setLoadError(
            error instanceof Error
              ? error.message
              : 'Could not load projects.',
          );
        }
      })
      .finally(() => {
        if (isCurrent) setLoadedRequest(`${userId}:${loadAttempt}`);
      });

    return () => {
      isCurrent = false;
    };
  }, [isLoaded, isSignedIn, userId, loadAttempt]);

  const handlePublish = async (projectId: string) => {
    setPublishingId(projectId);
    try {
      await publishProjectInFirestore(projectId, true);
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId ? { ...p, is_published: true } : p,
        ),
      );
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : 'Could not publish project.',
      );
    } finally {
      setPublishingId(null);
    }
  };

  const isLoadingProjects =
    !isLoaded ||
    (Boolean(isSignedIn) && loadedRequest !== `${userId}:${loadAttempt}`);

  return (
    <div className="view-container view-projects">
      <section className="projects-header">
        <div className="header-content">
          <h1>My Projects</h1>
          <p>Manage your game creations</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => navigateTo('/art')}
        >
          <span className="btn-icon">+</span>
          <span>Create New Project</span>
        </button>
      </section>

      {isLoadingProjects ? (
        <section className="empty-state" aria-live="polite">
          <p>Loading your projects…</p>
        </section>
      ) : !isSignedIn ? (
        <section className="empty-state">
          <span className="empty-icon">🔐</span>
          <h2>Sign in to view your projects</h2>
          <p>Your saved games will appear here after you sign in.</p>
          <Link className="btn btn-primary" href="/sign-in">
            Sign In
          </Link>
        </section>
      ) : loadError ? (
        <section className="empty-state" role="alert">
          <h2>Projects could not load</h2>
          <p>{loadError}</p>
          <button
            className="btn btn-secondary"
            onClick={() => setLoadAttempt((attempt) => attempt + 1)}
          >
            Try Again
          </button>
        </section>
      ) : projects.length > 0 ? (
        <section className="projects-list">
          {projects.map((project) => (
            <div key={project.id} className="project-item">
              <div className="project-thumbnail">
                <span className="thumbnail-placeholder">🎮</span>
              </div>
              <div className="project-details">
                <h3>{project.title}</h3>
                <div className="project-meta">
                  <span className="meta-genre">{project.genre}</span>
                  <span className="meta-date">
                    Updated{' '}
                    {project.updated_at
                      ? new Date(project.updated_at).toLocaleDateString()
                      : 'just now'}
                  </span>
                </div>
              </div>
              <div className="project-actions">
                <button
                  className="action-btn"
                  onClick={() => navigateTo(`/play/${project.id}`)}
                >
                  Play
                </button>
                <button
                  className="action-btn"
                  onClick={() => navigateTo(`/art?edit=${project.id}`)}
                >
                  Edit
                </button>
                <button
                  className="action-btn"
                  onClick={() => navigateTo(`/rules?edit=${project.id}`)}
                >
                  Configure
                </button>
                {project.is_published ? (
                  <span className="status-badge published">Published</span>
                ) : (
                  <button
                    className="action-btn publish"
                    disabled={publishingId === project.id}
                    onClick={() => handlePublish(project.id)}
                  >
                    {publishingId === project.id ? 'Publishing…' : 'Publish'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </section>
      ) : (
        <section className="empty-state">
          <span className="empty-icon">📂</span>
          <h2>No Projects Yet</h2>
          <p>Create your first game project to get started!</p>
          <button
            className="btn btn-primary"
            onClick={() => navigateTo('/art')}
          >
            <span className="btn-icon">+</span>
            <span>Create New Project</span>
          </button>
        </section>
      )}
    </div>
  );
}

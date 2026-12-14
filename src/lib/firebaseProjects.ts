'use client';

import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  ProjectDataSchema,
  type Profile,
  type Project,
  type ProjectData,
} from '@/schemas/projectSchemas';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreErrors';

const MAX_PROJECT_BYTES = 950_000;

type FirestoreTileRow = { cells: number[] };

type FirestoreLevelData = Omit<ProjectData['level_data'], 'tilemap'> & {
  tilemap?: number[][];
  tilemap_rows?: FirestoreTileRow[];
};

type FirestoreProjectData = Omit<ProjectData, 'level_data'> & {
  level_data: FirestoreLevelData;
};

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

function toIsoTimestamp(value: unknown, fallback: string): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string') {
    return value;
  }
  return fallback;
}

function toFirestoreProjectData(projectData: ProjectData): FirestoreProjectData {
  const { level_data, ...rest } = projectData;
  const { tilemap, ...levelRest } = level_data;
  const tilemap_rows: FirestoreTileRow[] = (tilemap ?? []).map((row) => ({
    cells: Array.isArray(row) ? row : [],
  }));

  return stripUndefined({
    ...rest,
    level_data: {
      ...levelRest,
      tilemap_rows,
    },
  });
}

function fromFirestoreProjectData(raw: unknown): ProjectData {
  const data = (raw ?? {}) as FirestoreProjectData;
  const rawLevel = (data.level_data ?? {}) as FirestoreLevelData;
  const tilemap: number[][] = Array.isArray(rawLevel.tilemap)
    ? rawLevel.tilemap
    : Array.isArray(rawLevel.tilemap_rows)
      ? rawLevel.tilemap_rows.map((r) => (Array.isArray(r?.cells) ? r.cells : []))
      : [];

  const { tilemap_rows: _ignored, ...levelRest } = rawLevel;
  void _ignored;

  return ProjectDataSchema.parse({
    ...data,
    level_data: {
      ...levelRest,
      tilemap,
    },
  });
}

function docToProject(id: string, raw: Record<string, unknown>): Project {
  const now = new Date().toISOString();
  return {
    id,
    title: String(raw.title ?? 'Untitled Project'),
    description: String(raw.description ?? ''),
    genre: raw.genre as Project['genre'],
    author_id: typeof raw.author_id === 'string' ? raw.author_id : null,
    is_published: Boolean(raw.is_published),
    is_template: Boolean(raw.is_template),
    remixed_from_id:
      typeof raw.remixed_from_id === 'string' ? raw.remixed_from_id : null,
    play_count: typeof raw.play_count === 'number' ? raw.play_count : 0,
    like_count: typeof raw.like_count === 'number' ? raw.like_count : 0,
    thumbnail_url:
      typeof raw.thumbnail_url === 'string' ? raw.thumbnail_url : undefined,
    project_data: fromFirestoreProjectData(raw.project_data),
    created_at: toIsoTimestamp(raw.created_at, now),
    updated_at: toIsoTimestamp(raw.updated_at, now),
  };
}

export function deriveUsername(user: User): string {
  const raw =
    user.displayName ||
    user.email?.split('@')[0] ||
    user.uid;
  return raw.trim().slice(0, 50) || 'Creator';
}

export async function syncUserProfile(user: User): Promise<Profile> {
  const path = `profiles/${user.uid}`;
  const ref = doc(db, 'profiles', user.uid);
  const username = deriveUsername(user);
  const avatar_url = user.photoURL ? user.photoURL.slice(0, 500) : null;

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        username,
        avatar_url,
        updated_at: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: user.uid,
        username,
        avatar_url,
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      });
    }

    return {
      id: user.uid,
      username,
      avatar_url: avatar_url ?? undefined,
      created_at: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function getUserProjects(uid: string): Promise<Project[]> {
  const path = 'projects';
  try {
    const q = query(
      collection(db, 'projects'),
      where('author_id', '==', uid),
      limit(50),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((d) => docToProject(d.id, d.data()))
      .sort(
        (a, b) =>
          new Date(b.updated_at ?? 0).getTime() -
          new Date(a.updated_at ?? 0).getTime(),
      );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getPublishedProjects(): Promise<Project[]> {
  const path = 'projects';
  try {
    const q = query(
      collection(db, 'projects'),
      where('is_published', '==', true),
      limit(30),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((d) => docToProject(d.id, d.data()))
      .sort(
        (a, b) =>
          new Date(b.updated_at ?? 0).getTime() -
          new Date(a.updated_at ?? 0).getTime(),
      );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getProjectById(projectId: string): Promise<Project | null> {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(projectId)) {
    return null;
  }
  const path = `projects/${projectId}`;
  try {
    const snap = await getDoc(doc(db, 'projects', projectId));
    if (!snap.exists()) return null;
    return docToProject(snap.id, snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveProjectToFirestore(
  project: Project,
  uid: string,
): Promise<Project> {
  const projectId = /^[a-zA-Z0-9_-]{1,128}$/.test(project.id)
    ? project.id
    : crypto.randomUUID();
  const path = `projects/${projectId}`;
  const ref = doc(db, 'projects', projectId);

  const validatedData = ProjectDataSchema.parse(project.project_data);
  const firestoreProjectData = toFirestoreProjectData(validatedData);

  const payloadSize = new TextEncoder().encode(
    JSON.stringify(firestoreProjectData),
  ).length;
  if (payloadSize > MAX_PROJECT_BYTES) {
    throw new Error(
      'Project data exceeds the 1 MB Firestore document limit. Try removing unused sprites.',
    );
  }

  const title = project.title.trim().slice(0, 100) || 'Untitled Project';
  const description = (project.description ?? '').slice(0, 500);
  const remixed_from_id = project.remixed_from_id ?? null;
  const thumbnail_url = project.thumbnail_url
    ? project.thumbnail_url.slice(0, 500)
    : null;

  let existsAndOwned = false;
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      const existingAuthor = existing.data().author_id;
      if (existingAuthor !== uid) {
        throw new Error('This project belongs to another creator.');
      }
      existsAndOwned = true;
    }
  } catch (error) {
    // If reading a non-existent doc triggers permission-denied due to rule
    // evaluation when resource is null, treat it as not yet created.
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes('another creator')) {
      throw error;
    }
    if (!message.toLowerCase().includes('permission')) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  }

  try {
    if (existsAndOwned) {
      await updateDoc(ref, {
        title,
        description,
        genre: project.genre,
        is_published: Boolean(project.is_published),
        remixed_from_id,
        thumbnail_url,
        project_data: firestoreProjectData,
        updated_at: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: projectId,
        title,
        description,
        genre: project.genre,
        author_id: uid,
        is_published: Boolean(project.is_published),
        is_template: false,
        remixed_from_id,
        play_count: 0,
        like_count: 0,
        thumbnail_url,
        project_data: firestoreProjectData,
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      });
    }

    const now = new Date().toISOString();
    return {
      ...project,
      id: projectId,
      title,
      description,
      author_id: uid,
      is_template: false,
      remixed_from_id,
      thumbnail_url: thumbnail_url ?? undefined,
      project_data: validatedData,
      created_at: project.created_at ?? now,
      updated_at: now,
    };
  } catch (error) {
    handleFirestoreError(
      error,
      existsAndOwned ? OperationType.UPDATE : OperationType.CREATE,
      path,
    );
  }
}

export async function publishProjectInFirestore(
  projectId: string,
  isPublished: boolean,
): Promise<void> {
  const path = `projects/${projectId}`;
  try {
    await updateDoc(doc(db, 'projects', projectId), {
      is_published: isPublished,
      updated_at: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProjectFromFirestore(
  projectId: string,
): Promise<void> {
  const path = `projects/${projectId}`;
  try {
    await deleteDoc(doc(db, 'projects', projectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

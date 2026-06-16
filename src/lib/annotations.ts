// Per-repository, per-module manual annotations (human notes), persisted in
// localStorage. Keyed by repo path so notes survive re-scans and restarts, and
// keyed by module id so they re-attach to the same module after a new scan.
export type AnnotationMap = Record<string, string>

const annotationsKey = (repoPath: string) => `pulse:annotations:${repoPath}`

export function loadAnnotations(repoPath: string): AnnotationMap {
  try {
    const raw = localStorage.getItem(annotationsKey(repoPath))
    return raw ? (JSON.parse(raw) as AnnotationMap) : {}
  } catch {
    return {}
  }
}

export function saveAnnotations(repoPath: string, annotations: AnnotationMap): void {
  try {
    localStorage.setItem(annotationsKey(repoPath), JSON.stringify(annotations))
  } catch {
    /* ignore quota errors */
  }
}

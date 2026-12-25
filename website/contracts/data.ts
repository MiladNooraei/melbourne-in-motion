/** Frozen evidence contracts consumed by the Phase 5 static application. */
export type Cell = number | string | boolean | null;
export type PrimitiveType = 'integer' | 'number' | 'string' | 'boolean';
export interface EvidenceTable {
  columns: string[];
  types: PrimitiveType[];
  units: string[];
  nullable: boolean[];
  rows: Cell[][];
}
export interface EvidenceAsset {
  schema_version: '1.0.0';
  id: string;
  meta: {
    title: string;
    cohort_ids: string[];
    period: Record<string, unknown>;
    aggregation: string;
    uncertainty: Record<string, unknown>;
    limitations: string[];
    source_refs: string[];
    time_zone: 'Australia/Melbourne';
    [key: string]: unknown;
  };
  tables: Record<string, EvidenceTable>;
  parameters: Record<string, unknown>;
}
export interface ManifestAsset {
  id: string;
  path: string; // Relative to the manifest URL, never a root-absolute path.
  bytes: number;
  gzip_estimate_bytes: number; // Diagnostic only; no .gz serving assumption.
  sha256: string;
  load: 'initial' | 'chapter' | 'on-demand';
  chapters: string[];
  row_counts: Record<string, number>;
}
export interface EvidenceManifest {
  schema_version: '1.0.0';
  assets: ManifestAsset[];
  budgets: {
    initial_bytes: number;
    total_bytes: number;
    initial_limit_bytes: 1000000;
    total_limit_bytes: 10000000;
  };
  charts: Record<string, { assets: string[]; optional_assets?: string[]; chapter: string; fallback: string }>;
  [key: string]: unknown;
}

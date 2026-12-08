export type NewCheckResult = {
  endpointId: string;
  checkedAt: Date;
  durationMs: number;
  expectedStatus: number;
  actualStatus: number | null;
  error: string | null;
};

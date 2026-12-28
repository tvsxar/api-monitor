// A null step means every item in an array.
export type FieldPath = (string | null)[];

export type AnalyzedField = {
  path: FieldPath;
  types: string[];
  hasEmptyArray?: boolean;
  sawTrue?: boolean;
};

export type ResponseAnalysis = AnalyzedField[];

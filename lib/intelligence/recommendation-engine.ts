import type { Insight, InsightAction } from './insight-types';

export interface RecommendationInput {
  insights: Insight[];
  maxActions?: number;
}

export interface RecommendationResult {
  actions: InsightAction[];
  summary: string;
}

const priorityRank = {
  high: 3,
  medium: 2,
  low: 1,
} as const;

export function rankRecommendations(input: RecommendationInput): RecommendationResult {
  const maxActions = input.maxActions ?? 10;

  const actions = input.insights
    .flatMap((insight) =>
      insight.recommendedActions.map((action) => ({
        ...action,
        payload: {
          ...action.payload,
          insightType: insight.type,
          subjectType: insight.subjectType,
          subjectId: insight.subjectId,
        },
      })),
    )
    .sort((a, b) => priorityRank[b.priority] - priorityRank[a.priority])
    .slice(0, maxActions);

  return {
    actions,
    summary:
      actions.length === 0
        ? 'No high-priority recommendations at this time.'
        : `${actions.length} recommended actions generated from ${input.insights.length} insights.`,
  };
}

/**
 * Weight is per-category: all items in the same category share the weight
 * from the first item. Supply consistent weights within each category.
 */
export type GradeItem = {
  score: number;
  pointsPossible: number;
  weight?: number | null;
  category?: string | null;
};

export type WeightedGradeResult = {
  percent: number;
  pointsEarned: number;
  pointsPossible: number;
  categoryBreakdown: Record<string, { percent: number; weight: number }>;
};

export function computeWeightedGrade(items: GradeItem[]): WeightedGradeResult {
  const valid = items.filter((item) => item.pointsPossible > 0);
  const pointsEarned = valid.reduce((sum, item) => sum + item.score, 0);
  const pointsPossible = valid.reduce((sum, item) => sum + item.pointsPossible, 0);

  const byCategory = new Map<string, GradeItem[]>();
  for (const item of valid) {
    const category = item.category ?? 'default';
    byCategory.set(category, [...(byCategory.get(category) ?? []), item]);
  }

  const categoryBreakdown: WeightedGradeResult['categoryBreakdown'] = {};
  let weightedPercent = 0;
  let totalWeight = 0;

  for (const [category, categoryItems] of byCategory) {
    const categoryPoints = categoryItems.reduce((sum, item) => sum + item.pointsPossible, 0);
    const categoryEarned = categoryItems.reduce((sum, item) => sum + item.score, 0);
    const weight = categoryItems[0]?.weight ?? 1;
    const percent = categoryPoints === 0 ? 0 : Math.round((categoryEarned / categoryPoints) * 10000) / 100;

    categoryBreakdown[category] = { percent, weight };
    weightedPercent += percent * weight;
    totalWeight += weight;
  }

  return {
    percent: totalWeight === 0 ? 0 : Math.round((weightedPercent / totalWeight) * 100) / 100,
    pointsEarned,
    pointsPossible,
    categoryBreakdown,
  };
}

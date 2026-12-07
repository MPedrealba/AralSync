import LearnerRecord from '../../models/LearnerRecord';

export interface ClassRecordCohortsResult {
  gradeSectionsMap: Record<string, string[]>;
  availableGrades: string[];
}

/**
 * Aggregates distinct grade levels and sections from LearnerRecord,
 * optionally scoped to a MongoDB match filter (e.g. assigned teacher filter).
 */
export async function buildClassRecordCohorts(
  matchFilter: Record<string, unknown> = {}
): Promise<ClassRecordCohortsResult> {
  const allCohorts = await LearnerRecord.aggregate([
    {
      $match: {
        section: { $exists: true, $ne: '' },
        ...matchFilter,
      },
    },
    {
      $group: {
        _id: { grade: '$gradeLevel', section: '$section' },
      },
    },
    {
      $sort: { '_id.grade': 1, '_id.section': 1 },
    },
  ]);

  const gradeSectionsMap: Record<string, string[]> = {};
  const gradesSet = new Set<string>();

  for (const c of allCohorts) {
    const g = c._id?.grade;
    const s = (c._id?.section || '').trim();
    if (g != null && s) {
      const gKey = String(g);
      gradesSet.add(gKey);
      if (!gradeSectionsMap[gKey]) {
        gradeSectionsMap[gKey] = [];
      }
      if (!gradeSectionsMap[gKey].includes(s)) {
        gradeSectionsMap[gKey].push(s);
      }
    }
  }

  for (const g of Object.keys(gradeSectionsMap)) {
    gradeSectionsMap[g].sort((a, b) => a.localeCompare(b));
  }

  const standardGrades = ['7', '8', '9', '10'];
  standardGrades.forEach((g) => {
    gradesSet.add(g);
    if (!gradeSectionsMap[g]) {
      gradeSectionsMap[g] = [];
    }
  });

  const availableGrades = Array.from(gradesSet).sort((a, b) => Number(a) - Number(b));

  return { gradeSectionsMap, availableGrades };
}

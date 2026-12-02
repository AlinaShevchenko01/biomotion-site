import type { ExerciseSourceRow } from '../schema';

/** Джерела вправ: лише рецензовані дослідження й огляди, з DOI і PubMed. position = номер [n] у тексті вправи. */
export const rows: ExerciseSourceRow[] = [
  // ---------- Присід ----------
  {
    id: 'back-squat-1',
    exercise_id: 'back-squat',
    position: 1,
    kind: 'review',
    citation:
      'Clark DR, Lambert MI, Hunter AM. Muscle activation in the loaded free barbell squat: a brief review. J Strength Cond Res. 2012;26(4):1169–1178.',
    url: 'https://doi.org/10.1519/JSC.0b013e31822d533d',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/22373894/',
  },
  {
    id: 'back-squat-2',
    exercise_id: 'back-squat',
    position: 2,
    kind: 'review',
    citation:
      'Schoenfeld BJ. Squatting kinematics and kinetics and their application to exercise performance. J Strength Cond Res. 2010;24(12):3497–3506.',
    url: 'https://doi.org/10.1519/JSC.0b013e3181bac2d7',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/20182386/',
  },
  {
    id: 'back-squat-3',
    exercise_id: 'back-squat',
    position: 3,
    kind: 'study',
    citation:
      'Kubo K, Ikebukuro T, Yata H. Effects of squat training with different depths on lower limb muscle volumes. Eur J Appl Physiol. 2019;119:1933–1942.',
    url: 'https://doi.org/10.1007/s00421-019-04181-y',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/31230110/',
  },
  {
    id: 'back-squat-4',
    exercise_id: 'back-squat',
    position: 4,
    kind: 'study',
    citation:
      'Fry AC, Smith JC, Schilling BK. Effect of knee position on hip and knee torques during the barbell squat. J Strength Cond Res. 2003;17(4):629–633.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/14636100/',
  },

  // ---------- Жим лежачи ----------
  {
    id: 'bench-press-1',
    exercise_id: 'bench-press',
    position: 1,
    kind: 'systematic-review',
    citation:
      'Stastny P, Gołaś A, Blazek D, et al. A systematic review of surface electromyography analyses of the bench press movement task. PLoS One. 2017;12(2):e0171632.',
    url: 'https://doi.org/10.1371/journal.pone.0171632',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/28170449/',
  },
  {
    id: 'bench-press-2',
    exercise_id: 'bench-press',
    position: 2,
    kind: 'study',
    citation:
      'Saeterbakken AH, Stien N, Pedersen H, et al. The effect of grip width on muscle strength and electromyographic activity in bench press among novice- and resistance-trained men. Int J Environ Res Public Health. 2021;18(12):6444.',
    url: 'https://doi.org/10.3390/ijerph18126444',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/34198674/',
  },

  // ---------- Станова тяга ----------
  {
    id: 'deadlift-1',
    exercise_id: 'deadlift',
    position: 1,
    kind: 'systematic-review',
    citation:
      'Martín-Fuentes I, Oliva-Lozano JM, Muyor JM. Electromyographic activity in deadlift exercise and its variants. A systematic review. PLoS One. 2020;15(2):e0229507.',
    url: 'https://doi.org/10.1371/journal.pone.0229507',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/32107499/',
  },
  {
    id: 'deadlift-2',
    exercise_id: 'deadlift',
    position: 2,
    kind: 'study',
    citation:
      'Escamilla RF, Francisco AC, Kayes AV, et al. An electromyographic analysis of sumo and conventional style deadlifts. Med Sci Sports Exerc. 2002;34(4):682–688.',
    url: 'https://doi.org/10.1097/00005768-200204000-00019',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/11932579/',
  },
];

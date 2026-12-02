import type { GuideSourceRow } from '../schema';

const OPENSTAX =
  'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022.';
const os = (chapter: string) =>
  `https://openstax.org/books/anatomy-and-physiology-2e/pages/${chapter}`;

/** Джерела тем довідника. Номер position = номер [1], [2]… у тексті й переліку структур. */
export const rows: GuideSourceRow[] = [
  {
    id: 'skeleton-1',
    guide_id: 'skeleton',
    position: 1,
    kind: 'textbook',
    citation: `${OPENSTAX} Розділ 7.1 «Divisions of the Skeletal System».`,
    url: os('7-1-divisions-of-the-skeletal-system'),
  },
  {
    id: 'skeleton-2',
    guide_id: 'skeleton',
    position: 2,
    kind: 'textbook',
    citation: `${OPENSTAX} Розділ 7.2 «The Skull».`,
    url: os('7-2-the-skull'),
  },
  {
    id: 'skeleton-3',
    guide_id: 'skeleton',
    position: 3,
    kind: 'textbook',
    citation: `${OPENSTAX} Розділ 7.3 «The Vertebral Column».`,
    url: os('7-3-the-vertebral-column'),
  },
  {
    id: 'skeleton-4',
    guide_id: 'skeleton',
    position: 4,
    kind: 'textbook',
    citation: `${OPENSTAX} Розділ 7.4 «The Thoracic Cage».`,
    url: os('7-4-the-thoracic-cage'),
  },
  {
    id: 'skeleton-5',
    guide_id: 'skeleton',
    position: 5,
    kind: 'textbook',
    citation: `${OPENSTAX} Розділ 8.1 «The Pectoral Girdle».`,
    url: os('8-1-the-pectoral-girdle'),
  },
  {
    id: 'skeleton-6',
    guide_id: 'skeleton',
    position: 6,
    kind: 'textbook',
    citation: `${OPENSTAX} Розділ 8.2 «Bones of the Upper Limb».`,
    url: os('8-2-bones-of-the-upper-limb'),
  },
  {
    id: 'skeleton-7',
    guide_id: 'skeleton',
    position: 7,
    kind: 'textbook',
    citation: `${OPENSTAX} Розділ 8.3 «The Pelvic Girdle and Pelvis».`,
    url: os('8-3-the-pelvic-girdle-and-pelvis'),
  },
  {
    id: 'skeleton-8',
    guide_id: 'skeleton',
    position: 8,
    kind: 'textbook',
    citation: `${OPENSTAX} Розділ 8.4 «Bones of the Lower Limb».`,
    url: os('8-4-bones-of-the-lower-limb'),
  },
  {
    id: 'skeleton-9',
    guide_id: 'skeleton',
    position: 9,
    kind: 'review',
    citation:
      'Clarke B. Normal bone anatomy and physiology. Clin J Am Soc Nephrol. 2008;3(Suppl 3):S131–S139.',
    url: 'https://doi.org/10.2215/CJN.04151206',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/18988698/',
  },
];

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
  // ── Розділ «Скелет»: навчальні теми (порядок як у підручнику, поле position) ──
  {
    id: 'anatomical-terms-1',
    guide_id: 'anatomical-terms',
    position: 1,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 1.6 «Anatomical Terminology».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/1-6-anatomical-terminology',
  },
  {
    id: 'anatomical-terms-2',
    guide_id: 'anatomical-terms',
    position: 2,
    kind: 'guideline',
    citation:
      'Federative International Programme for Anatomical Terminology (FIPAT). Terminologia Anatomica. 2nd ed. FIPAT.library.dal.ca; 2019.',
    url: 'https://fipat.library.dal.ca/ta2/',
  },
  {
    id: 'anatomical-terms-3',
    guide_id: 'anatomical-terms',
    position: 3,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 6.3 «Bone Structure».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/6-3-bone-structure',
  },
  {
    id: 'planes-axes-1',
    guide_id: 'planes-axes',
    position: 1,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 1.6 «Anatomical Terminology».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/1-6-anatomical-terminology',
  },
  {
    id: 'planes-axes-2',
    guide_id: 'planes-axes',
    position: 2,
    kind: 'guideline',
    citation:
      'Federative International Programme for Anatomical Terminology (FIPAT). Terminologia Anatomica. 2nd ed. FIPAT.library.dal.ca; 2019.',
    url: 'https://fipat.library.dal.ca/ta2/',
  },
  {
    id: 'planes-axes-3',
    guide_id: 'planes-axes',
    position: 3,
    kind: 'guideline',
    citation:
      'Wu G, Siegler S, Allard P, et al. ISB recommendation on definitions of joint coordinate system of various joints for the reporting of human joint motion — part I: ankle, hip, and spine. J Biomech. 2002;35(4):543–548.',
    url: 'https://doi.org/10.1016/s0021-9290(01)00222-6',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/11934426/',
  },
  {
    id: 'planes-axes-4',
    guide_id: 'planes-axes',
    position: 4,
    kind: 'guideline',
    citation:
      'Wu G, van der Helm FC, Veeger HE, et al. ISB recommendation on definitions of joint coordinate systems of various joints for the reporting of human joint motion — Part II: shoulder, elbow, wrist and hand. J Biomech. 2005;38(5):981–992.',
    url: 'https://doi.org/10.1016/j.jbiomech.2004.05.042',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/15844264/',
  },
  {
    id: 'bone-structure-1',
    guide_id: 'bone-structure',
    position: 1,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 6.3 «Bone Structure».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/6-3-bone-structure',
  },
  {
    id: 'bone-structure-2',
    guide_id: 'bone-structure',
    position: 2,
    kind: 'guideline',
    citation:
      'Federative International Programme for Anatomical Terminology (FIPAT). Terminologia Anatomica. 2nd ed. FIPAT.library.dal.ca; 2019.',
    url: 'https://fipat.library.dal.ca/ta2/',
  },
  {
    id: 'bone-structure-3',
    guide_id: 'bone-structure',
    position: 3,
    kind: 'review',
    citation:
      'Clarke B. Normal bone anatomy and physiology. Clin J Am Soc Nephrol. 2008;3(Suppl 3):S131–S139.',
    url: 'https://doi.org/10.2215/CJN.04151206',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/18988698/',
  },
  {
    id: 'bone-types-1',
    guide_id: 'bone-types',
    position: 1,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 6.1 «The Functions of the Skeletal System».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/6-1-the-functions-of-the-skeletal-system',
  },
  {
    id: 'bone-types-2',
    guide_id: 'bone-types',
    position: 2,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 6.2 «Bone Classification».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/6-2-bone-classification',
  },
  {
    id: 'bone-types-3',
    guide_id: 'bone-types',
    position: 3,
    kind: 'review',
    citation:
      'Clarke B. Normal bone anatomy and physiology. Clin J Am Soc Nephrol. 2008;3(Suppl 3):S131–S139.',
    url: 'https://doi.org/10.2215/CJN.04151206',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/18988698/',
  },
  {
    id: 'bone-types-4',
    guide_id: 'bone-types',
    position: 4,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 8.4 «Bones of the Lower Limb».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/8-4-bones-of-the-lower-limb',
  },
  {
    id: 'bone-types-5',
    guide_id: 'bone-types',
    position: 5,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 8.2 «Bones of the Upper Limb».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/8-2-bones-of-the-upper-limb',
  },
  {
    id: 'vertebral-column-1',
    guide_id: 'vertebral-column',
    position: 1,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 7.3 «The Vertebral Column».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/7-3-the-vertebral-column',
  },
  {
    id: 'vertebral-column-2',
    guide_id: 'vertebral-column',
    position: 2,
    kind: 'guideline',
    citation:
      'Federative International Programme for Anatomical Terminology (FIPAT). Terminologia Anatomica. 2nd ed. FIPAT.library.dal.ca; 2019.',
    url: 'https://fipat.library.dal.ca/ta2/',
  },
  {
    id: 'vertebrae-1',
    guide_id: 'vertebrae',
    position: 1,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 7.3 «The Vertebral Column».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/7-3-the-vertebral-column',
  },
  {
    id: 'vertebrae-2',
    guide_id: 'vertebrae',
    position: 2,
    kind: 'guideline',
    citation:
      'Federative International Programme for Anatomical Terminology (FIPAT). Terminologia Anatomica. 2nd ed. FIPAT.library.dal.ca; 2019.',
    url: 'https://fipat.library.dal.ca/ta2/',
  },
  {
    id: 'sternum-1',
    guide_id: 'sternum',
    position: 1,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 7.4 «The Thoracic Cage».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/7-4-the-thoracic-cage',
  },
  {
    id: 'sternum-2',
    guide_id: 'sternum',
    position: 2,
    kind: 'guideline',
    citation:
      'Federative International Programme for Anatomical Terminology (FIPAT). Terminologia Anatomica. 2nd ed. FIPAT.library.dal.ca; 2019.',
    url: 'https://fipat.library.dal.ca/ta2/',
  },
  {
    id: 'sternum-3',
    guide_id: 'sternum',
    position: 3,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 8.1 «The Pectoral Girdle».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/8-1-the-pectoral-girdle',
  },
  {
    id: 'pectoral-girdle-1',
    guide_id: 'pectoral-girdle',
    position: 1,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 8.1 «The Pectoral Girdle».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/8-1-the-pectoral-girdle',
  },
  {
    id: 'pectoral-girdle-2',
    guide_id: 'pectoral-girdle',
    position: 2,
    kind: 'guideline',
    citation:
      'Federative International Programme for Anatomical Terminology (FIPAT). Terminologia Anatomica. 2nd ed. FIPAT.library.dal.ca; 2019.',
    url: 'https://fipat.library.dal.ca/ta2/',
  },
  {
    id: 'pectoral-girdle-3',
    guide_id: 'pectoral-girdle',
    position: 3,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 9.5 «Types of Body Movements».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/9-5-types-of-body-movements',
  },
  {
    id: 'pectoral-girdle-4',
    guide_id: 'pectoral-girdle',
    position: 4,
    kind: 'study',
    citation:
      'Inman VT, Saunders JB, Abbott LC. Observations of the function of the shoulder joint (1944). Clin Orthop Relat Res. 1996;(330):3–12.',
    url: 'https://doi.org/10.1097/00003086-199609000-00002',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/8804269/',
  },
  {
    id: 'scapula-1',
    guide_id: 'scapula',
    position: 1,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 8.1 «The Pectoral Girdle».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/8-1-the-pectoral-girdle',
  },
  {
    id: 'scapula-2',
    guide_id: 'scapula',
    position: 2,
    kind: 'guideline',
    citation:
      'Federative International Programme for Anatomical Terminology (FIPAT). Terminologia Anatomica. 2nd ed. FIPAT.library.dal.ca; 2019.',
    url: 'https://fipat.library.dal.ca/ta2/',
  },
  {
    id: 'scapula-3',
    guide_id: 'scapula',
    position: 3,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 11.5 «Muscles of the Pectoral Girdle and Upper Limbs».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/11-5-muscles-of-the-pectoral-girdle-and-upper-limbs',
  },
  {
    id: 'scapula-4',
    guide_id: 'scapula',
    position: 4,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 9.6 «Anatomy of Selected Synovial Joints».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/9-6-anatomy-of-selected-synovial-joints',
  },
  {
    id: 'humerus-1',
    guide_id: 'humerus',
    position: 1,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 8.2 «Bones of the Upper Limb».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/8-2-bones-of-the-upper-limb',
  },
  {
    id: 'humerus-2',
    guide_id: 'humerus',
    position: 2,
    kind: 'guideline',
    citation:
      'Federative International Programme for Anatomical Terminology (FIPAT). Terminologia Anatomica. 2nd ed. FIPAT.library.dal.ca; 2019.',
    url: 'https://fipat.library.dal.ca/ta2/',
  },
  {
    id: 'humerus-3',
    guide_id: 'humerus',
    position: 3,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 11.5 «Muscles of the Pectoral Girdle and Upper Limbs».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/11-5-muscles-of-the-pectoral-girdle-and-upper-limbs',
  },
  {
    id: 'forearm-bones-1',
    guide_id: 'forearm-bones',
    position: 1,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 8.2 «Bones of the Upper Limb».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/8-2-bones-of-the-upper-limb',
  },
  {
    id: 'forearm-bones-2',
    guide_id: 'forearm-bones',
    position: 2,
    kind: 'guideline',
    citation:
      'Federative International Programme for Anatomical Terminology (FIPAT). Terminologia Anatomica. 2nd ed. FIPAT.library.dal.ca; 2019.',
    url: 'https://fipat.library.dal.ca/ta2/',
  },
  {
    id: 'forearm-bones-3',
    guide_id: 'forearm-bones',
    position: 3,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 11.5 «Muscles of the Pectoral Girdle and Upper Limbs».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/11-5-muscles-of-the-pectoral-girdle-and-upper-limbs',
  },
  {
    id: 'forearm-bones-4',
    guide_id: 'forearm-bones',
    position: 4,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 9.5 «Types of Body Movements».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/9-5-types-of-body-movements',
  },
  {
    id: 'pelvis-1',
    guide_id: 'pelvis',
    position: 1,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 8.3 «The Pelvic Girdle and Pelvis».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/8-3-the-pelvic-girdle-and-pelvis',
  },
  {
    id: 'pelvis-2',
    guide_id: 'pelvis',
    position: 2,
    kind: 'guideline',
    citation:
      'Federative International Programme for Anatomical Terminology (FIPAT). Terminologia Anatomica. 2nd ed. FIPAT.library.dal.ca; 2019.',
    url: 'https://fipat.library.dal.ca/ta2/',
  },
  {
    id: 'pelvis-3',
    guide_id: 'pelvis',
    position: 3,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 11.6 «Appendicular Muscles of the Pelvic Girdle and Lower Limbs».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/11-6-appendicular-muscles-of-the-pelvic-girdle-and-lower-limbs',
  },
  {
    id: 'femur-1',
    guide_id: 'femur',
    position: 1,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 8.4 «Bones of the Lower Limb».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/8-4-bones-of-the-lower-limb',
  },
  {
    id: 'femur-2',
    guide_id: 'femur',
    position: 2,
    kind: 'guideline',
    citation:
      'Federative International Programme for Anatomical Terminology (FIPAT). Terminologia Anatomica. 2nd ed. FIPAT.library.dal.ca; 2019.',
    url: 'https://fipat.library.dal.ca/ta2/',
  },
  {
    id: 'femur-3',
    guide_id: 'femur',
    position: 3,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 11.6 «Appendicular Muscles of the Pelvic Girdle and Lower Limbs».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/11-6-appendicular-muscles-of-the-pelvic-girdle-and-lower-limbs',
  },
  {
    id: 'femur-4',
    guide_id: 'femur',
    position: 4,
    kind: 'systematic-review',
    citation:
      'Boese CK, Dargel J, Oppermann J, et al. The femoral neck-shaft angle on plain radiographs: a systematic review. Skeletal Radiol. 2016;45(1):19–28.',
    url: 'https://doi.org/10.1007/s00256-015-2236-z',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/26305058/',
  },
  {
    id: 'leg-bones-1',
    guide_id: 'leg-bones',
    position: 1,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 8.4 «Bones of the Lower Limb».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/8-4-bones-of-the-lower-limb',
  },
  {
    id: 'leg-bones-2',
    guide_id: 'leg-bones',
    position: 2,
    kind: 'guideline',
    citation:
      'Federative International Programme for Anatomical Terminology (FIPAT). Terminologia Anatomica. 2nd ed. FIPAT.library.dal.ca; 2019.',
    url: 'https://fipat.library.dal.ca/ta2/',
  },
  {
    id: 'leg-bones-3',
    guide_id: 'leg-bones',
    position: 3,
    kind: 'study',
    citation:
      'Takebe K, Nakagawa A, Minami H, et al. Role of the fibula in weight-bearing. Clin Orthop Relat Res. 1984;(184):289–292.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/6705357/',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/6705357/',
  },
  {
    id: 'leg-bones-4',
    guide_id: 'leg-bones',
    position: 4,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 11.6 «Appendicular Muscles of the Pelvic Girdle and Lower Limbs».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/11-6-appendicular-muscles-of-the-pelvic-girdle-and-lower-limbs',
  },
  {
    id: 'leg-bones-5',
    guide_id: 'leg-bones',
    position: 5,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 9.6 «Anatomy of Selected Synovial Joints».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/9-6-anatomy-of-selected-synovial-joints',
  },
  {
    id: 'joints-1',
    guide_id: 'joints',
    position: 1,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 9.1 «Classification of Joints».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/9-1-classification-of-joints',
  },
  {
    id: 'joints-2',
    guide_id: 'joints',
    position: 2,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 9.2 «Fibrous Joints».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/9-2-fibrous-joints',
  },
  {
    id: 'joints-3',
    guide_id: 'joints',
    position: 3,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 9.3 «Cartilaginous Joints».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/9-3-cartilaginous-joints',
  },
  {
    id: 'joints-4',
    guide_id: 'joints',
    position: 4,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 9.4 «Synovial Joints».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/9-4-synovial-joints',
  },
  {
    id: 'joints-5',
    guide_id: 'joints',
    position: 5,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 9.6 «Anatomy of Selected Synovial Joints».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/9-6-anatomy-of-selected-synovial-joints',
  },
  {
    id: 'joints-6',
    guide_id: 'joints',
    position: 6,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 7.3 «The Vertebral Column».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/7-3-the-vertebral-column',
  },
  {
    id: 'joints-7',
    guide_id: 'joints',
    position: 7,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 7.4 «The Thoracic Cage».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/7-4-the-thoracic-cage',
  },
  {
    id: 'joints-8',
    guide_id: 'joints',
    position: 8,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 8.1 «The Pectoral Girdle».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/8-1-the-pectoral-girdle',
  },
  {
    id: 'joints-9',
    guide_id: 'joints',
    position: 9,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 8.3 «The Pelvic Girdle and Pelvis».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/8-3-the-pelvic-girdle-and-pelvis',
  },
  {
    id: 'joints-10',
    guide_id: 'joints',
    position: 10,
    kind: 'guideline',
    citation:
      'Federative International Programme for Anatomical Terminology (FIPAT). Terminologia Anatomica. 2nd ed. FIPAT.library.dal.ca; 2019.',
    url: 'https://fipat.library.dal.ca/ta2/',
  },
  {
    id: 'movements-1',
    guide_id: 'movements',
    position: 1,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 9.5 «Types of Body Movements».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/9-5-types-of-body-movements',
  },
  {
    id: 'movements-2',
    guide_id: 'movements',
    position: 2,
    kind: 'guideline',
    citation:
      'Wu G, van der Helm FC, Veeger HE, et al. ISB recommendation on definitions of joint coordinate systems of various joints for the reporting of human joint motion — Part II: shoulder, elbow, wrist and hand. J Biomech. 2005;38(5):981–992.',
    url: 'https://doi.org/10.1016/j.jbiomech.2004.05.042',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/15844264/',
  },
  {
    id: 'movements-3',
    guide_id: 'movements',
    position: 3,
    kind: 'guideline',
    citation:
      'Wu G, Siegler S, Allard P, et al. ISB recommendation on definitions of joint coordinate system of various joints for the reporting of human joint motion — part I: ankle, hip, and spine. J Biomech. 2002;35(4):543–548.',
    url: 'https://doi.org/10.1016/s0021-9290(01)00222-6',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/11934426/',
  },
  {
    id: 'movements-4',
    guide_id: 'movements',
    position: 4,
    kind: 'guideline',
    citation:
      'Federative International Programme for Anatomical Terminology (FIPAT). Terminologia Anatomica. 2nd ed. FIPAT.library.dal.ca; 2019.',
    url: 'https://fipat.library.dal.ca/ta2/',
  },
  {
    id: 'movements-5',
    guide_id: 'movements',
    position: 5,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 9.6 «Anatomy of Selected Synovial Joints».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/9-6-anatomy-of-selected-synovial-joints',
  },
  // ── М’язи нижньої кінцівки: навчальні теми (пробний розділ) ──
  {
    id: 'gluteal-muscles-1',
    guide_id: 'gluteal-muscles',
    position: 1,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 11.6 «Appendicular Muscles of the Pelvic Girdle and Lower Limbs».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/11-6-appendicular-muscles-of-the-pelvic-girdle-and-lower-limbs',
  },
  {
    id: 'gluteal-muscles-2',
    guide_id: 'gluteal-muscles',
    position: 2,
    kind: 'guideline',
    citation:
      'Federative International Programme for Anatomical Terminology (FIPAT). Terminologia Anatomica. 2nd ed. FIPAT.library.dal.ca; 2019.',
    url: 'https://fipat.library.dal.ca/ta2/',
  },
  {
    id: 'gluteal-muscles-3',
    guide_id: 'gluteal-muscles',
    position: 3,
    kind: 'textbook',
    citation:
      'Elzanie A, Borger J. Anatomy, Bony Pelvis and Lower Limb, Gluteus Maximus Muscle. In: StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing; 2023.',
    url: 'https://www.ncbi.nlm.nih.gov/books/NBK538193/',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/30855781/',
  },
  {
    id: 'gluteal-muscles-4',
    guide_id: 'gluteal-muscles',
    position: 4,
    kind: 'textbook',
    citation:
      'Shah A, Bordoni B. Anatomy, Bony Pelvis and Lower Limb, Gluteus Medius Muscle. In: StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing; 2023.',
    url: 'https://www.ncbi.nlm.nih.gov/books/NBK557509/',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/32491441/',
  },
  {
    id: 'gluteal-muscles-5',
    guide_id: 'gluteal-muscles',
    position: 5,
    kind: 'textbook',
    citation:
      'Greco AJ, Vilella RC. Anatomy, Bony Pelvis and Lower Limb, Gluteus Minimus Muscle. In: StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing; 2023.',
    url: 'https://www.ncbi.nlm.nih.gov/books/NBK556144/',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/32310604/',
  },
  {
    id: 'gluteal-muscles-6',
    guide_id: 'gluteal-muscles',
    position: 6,
    kind: 'textbook',
    citation:
      'Trammell AP, Nahian A, Pilson H. Anatomy, Bony Pelvis and Lower Limb: Tensor Fasciae Latae Muscle. In: StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing; 2023.',
    url: 'https://www.ncbi.nlm.nih.gov/books/NBK499870/',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/29763045/',
  },
  {
    id: 'gluteal-muscles-7',
    guide_id: 'gluteal-muscles',
    position: 7,
    kind: 'textbook',
    citation:
      'Jeno SH, Varacallo MA. Anatomy, Bony Pelvis and Lower Limb: Piriformis Muscle. In: StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing; 2026.',
    url: 'https://www.ncbi.nlm.nih.gov/books/NBK519497/',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/30137781/',
  },
  {
    id: 'gluteal-muscles-8',
    guide_id: 'gluteal-muscles',
    position: 8,
    kind: 'textbook',
    citation:
      'Larson MR, Ryan W. Anatomy, Abdomen and Pelvis, Obturator Muscles. In: StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing; 2023.',
    url: 'https://www.ncbi.nlm.nih.gov/books/NBK589636/',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/36943954/',
  },
  {
    id: 'thigh-anterior-muscles-1',
    guide_id: 'thigh-anterior-muscles',
    position: 1,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 11.6 «Appendicular Muscles of the Pelvic Girdle and Lower Limbs».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/11-6-appendicular-muscles-of-the-pelvic-girdle-and-lower-limbs',
  },
  {
    id: 'thigh-anterior-muscles-2',
    guide_id: 'thigh-anterior-muscles',
    position: 2,
    kind: 'guideline',
    citation:
      'Federative International Programme for Anatomical Terminology (FIPAT). Terminologia Anatomica. 2nd ed. FIPAT.library.dal.ca; 2019.',
    url: 'https://fipat.library.dal.ca/ta2/',
  },
  {
    id: 'thigh-anterior-muscles-3',
    guide_id: 'thigh-anterior-muscles',
    position: 3,
    kind: 'textbook',
    citation:
      'Khan A, Arain A. Anatomy, Bony Pelvis and Lower Limb: Anterior Thigh Muscles. In: StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing; 2023.',
    url: 'https://www.ncbi.nlm.nih.gov/books/NBK538425/',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/30860696/',
  },
  {
    id: 'thigh-anterior-muscles-4',
    guide_id: 'thigh-anterior-muscles',
    position: 4,
    kind: 'textbook',
    citation:
      'Bordoni B, Varacallo MA. Anatomy, Bony Pelvis and Lower Limb: Thigh Quadriceps Muscle. In: StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing; 2023.',
    url: 'https://www.ncbi.nlm.nih.gov/books/NBK513334/',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/30020706/',
  },
  {
    id: 'thigh-anterior-muscles-5',
    guide_id: 'thigh-anterior-muscles',
    position: 5,
    kind: 'textbook',
    citation:
      'Bordoni B, Varacallo MA. Anatomy, Bony Pelvis and Lower Limb: Iliopsoas Muscle. In: StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing; 2026.',
    url: 'https://www.ncbi.nlm.nih.gov/books/NBK531508/',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/30285403/',
  },
  {
    id: 'thigh-medial-muscles-1',
    guide_id: 'thigh-medial-muscles',
    position: 1,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 11.6 «Appendicular Muscles of the Pelvic Girdle and Lower Limbs».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/11-6-appendicular-muscles-of-the-pelvic-girdle-and-lower-limbs',
  },
  {
    id: 'thigh-medial-muscles-2',
    guide_id: 'thigh-medial-muscles',
    position: 2,
    kind: 'guideline',
    citation:
      'Federative International Programme for Anatomical Terminology (FIPAT). Terminologia Anatomica. 2nd ed. FIPAT.library.dal.ca; 2019.',
    url: 'https://fipat.library.dal.ca/ta2/',
  },
  {
    id: 'thigh-medial-muscles-3',
    guide_id: 'thigh-medial-muscles',
    position: 3,
    kind: 'textbook',
    citation:
      'Ramage JL, Varacallo MA. Anatomy, Bony Pelvis and Lower Limb: Medial Thigh Muscles. In: StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing; 2023.',
    url: 'https://www.ncbi.nlm.nih.gov/books/NBK534775/',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/30521196/',
  },
  {
    id: 'thigh-medial-muscles-4',
    guide_id: 'thigh-medial-muscles',
    position: 4,
    kind: 'textbook',
    citation:
      'Jeno SH, Launico MV, Schindler GS. Anatomy, Bony Pelvis and Lower Limb: Thigh Adductor Magnus Muscle. In: StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing; 2023.',
    url: 'https://www.ncbi.nlm.nih.gov/books/NBK534842/',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/30521263/',
  },
  {
    id: 'thigh-medial-muscles-5',
    guide_id: 'thigh-medial-muscles',
    position: 5,
    kind: 'textbook',
    citation:
      'Khan IA, Bordoni B, Varacallo MA. Anatomy, Bony Pelvis and Lower Limb: Thigh Gracilis Muscle. In: StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing; 2023.',
    url: 'https://www.ncbi.nlm.nih.gov/books/NBK538229/',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/30855817/',
  },
  {
    id: 'thigh-medial-muscles-6',
    guide_id: 'thigh-medial-muscles',
    position: 6,
    kind: 'textbook',
    citation:
      'Khan A, Arain A. Anatomy, Bony Pelvis and Lower Limb: Anterior Thigh Muscles. In: StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing; 2023.',
    url: 'https://www.ncbi.nlm.nih.gov/books/NBK538425/',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/30860696/',
  },
  {
    id: 'thigh-posterior-muscles-1',
    guide_id: 'thigh-posterior-muscles',
    position: 1,
    kind: 'textbook',
    citation:
      'Betts JG, Young KA, Wise JA, et al. Anatomy and Physiology 2e. Houston (TX): OpenStax; 2022. Розділ 11.6 «Appendicular Muscles of the Pelvic Girdle and Lower Limbs».',
    url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/11-6-appendicular-muscles-of-the-pelvic-girdle-and-lower-limbs',
  },
  {
    id: 'thigh-posterior-muscles-2',
    guide_id: 'thigh-posterior-muscles',
    position: 2,
    kind: 'guideline',
    citation:
      'Federative International Programme for Anatomical Terminology (FIPAT). Terminologia Anatomica. 2nd ed. FIPAT.library.dal.ca; 2019.',
    url: 'https://fipat.library.dal.ca/ta2/',
  },
  {
    id: 'thigh-posterior-muscles-3',
    guide_id: 'thigh-posterior-muscles',
    position: 3,
    kind: 'textbook',
    citation:
      'Hu Y, Raja A. Anatomy, Bony Pelvis and Lower Limb, Hamstring Muscle. In: StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing; 2026.',
    url: 'https://www.ncbi.nlm.nih.gov/books/NBK546688/',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/31536294/',
  },
  {
    id: 'thigh-posterior-muscles-4',
    guide_id: 'thigh-posterior-muscles',
    position: 4,
    kind: 'textbook',
    citation:
      'Vaughn JE, Cohen-Levy WB. Anatomy, Bony Pelvis and Lower Limb: Posterior Thigh Muscles. In: StatPearls [Internet]. Treasure Island (FL): StatPearls Publishing; 2023.',
    url: 'https://www.ncbi.nlm.nih.gov/books/NBK542215/',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/31194372/',
  },
];

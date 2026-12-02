import type { ArticleSourceRow } from '../schema';

/** Джерела статей. Лише рецензовані наукові публікації: огляди, метааналізи, дослідження. */
export const rows: ArticleSourceRow[] = [
  {
    id: 'atp-1',
    article_id: 'atp-resynthesis',
    position: 1,
    kind: 'review',
    citation:
      'Hargreaves M., Spriet L. L. Skeletal muscle energy metabolism during exercise. Nature Metabolism. 2020; 2: 817–828.',
    url: 'https://doi.org/10.1038/s42255-020-0251-4',
  },
  {
    id: 'atp-2',
    article_id: 'atp-resynthesis',
    position: 2,
    kind: 'systematic-review',
    citation:
      'Gastin P. B., Suppiah H. T. Anaerobic and Aerobic Energy System Contribution During Maximal Exercise: A Systematic Review. Sports Medicine. 2026; 56 (7): 1723–1747.',
    url: 'https://doi.org/10.1007/s40279-026-02414-7',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/41965479/',
  },
  {
    id: 'atp-3',
    article_id: 'atp-resynthesis',
    position: 3,
    kind: 'review',
    citation:
      'McMahon S., Jenkins D. Factors affecting the rate of phosphocreatine resynthesis following intense exercise. Sports Medicine. 2002; 32 (12): 761–784.',
    url: 'https://doi.org/10.2165/00007256-200232120-00002',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/12238940/',
  },
  {
    id: 'atp-4',
    article_id: 'atp-resynthesis',
    position: 4,
    kind: 'study',
    citation:
      'Bogdanis G. C., Nevill M. E., Boobis L. H., Lakomy H. K., Nevill A. M. Recovery of power output and muscle metabolites following 30 s of maximal sprint cycling in man. The Journal of Physiology. 1995; 482 (Pt 2): 467–480.',
    url: 'https://doi.org/10.1113/jphysiol.1995.sp020533',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/7714837/',
  },
  {
    id: 'atp-5',
    article_id: 'atp-resynthesis',
    position: 5,
    kind: 'meta-analysis',
    citation:
      'Singh M., Jhajharia A., Pruthi R., Carmichael O. T. 31P-MRS-Measured Phosphocreatine Recovery Kinetics in Human Muscles in Health and Disease — A Systematic Review and Meta-Analysis. NMR in Biomedicine. 2025; 38 (5): e70023.',
    url: 'https://doi.org/10.1002/nbm.70023',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/40189235/',
  },
  {
    id: 'train-1',
    article_id: 'training-goals',
    position: 1,
    kind: 'guideline',
    citation:
      'American College of Sports Medicine. American College of Sports Medicine position stand. Progression models in resistance training for healthy adults. Medicine & Science in Sports & Exercise. 2009; 41 (3): 687–708.',
    url: 'https://doi.org/10.1249/MSS.0b013e3181915670',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/19204579/',
  },
  {
    id: 'train-2',
    article_id: 'training-goals',
    position: 2,
    kind: 'meta-analysis',
    citation:
      'Schoenfeld B. J., Ogborn D., Krieger J. W. Dose-response relationship between weekly resistance training volume and increases in muscle mass: A systematic review and meta-analysis. Journal of Sports Sciences. 2017; 35 (11): 1073–1082.',
    url: 'https://doi.org/10.1080/02640414.2016.1210197',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/27433992/',
  },
  {
    id: 'train-3',
    article_id: 'training-goals',
    position: 3,
    kind: 'meta-analysis',
    citation:
      'Pelland J. C., Remmert J. F., Robinson Z. P., Hinson S. R., Zourdos M. C. The Resistance Training Dose Response: Meta-Regressions Exploring the Effects of Weekly Volume and Frequency on Muscle Hypertrophy and Strength Gains. Sports Medicine. 2026; 56 (2): 481–505.',
    url: 'https://doi.org/10.1007/s40279-025-02344-w',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/41343037/',
  },
  {
    id: 'train-4',
    article_id: 'training-goals',
    position: 4,
    kind: 'meta-analysis',
    citation:
      'Lopez P., Radaelli R., Taaffe D. R. et al. Resistance Training Load Effects on Muscle Hypertrophy and Strength Gain: Systematic Review and Network Meta-analysis. Medicine & Science in Sports & Exercise. 2021; 53 (6): 1206–1216.',
    url: 'https://doi.org/10.1249/MSS.0000000000002585',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/33433148/',
  },
  {
    id: 'train-5',
    article_id: 'training-goals',
    position: 5,
    kind: 'meta-analysis',
    citation:
      'Refalo M. C., Helms E. R., Trexler E. T., Hamilton D. L., Fyfe J. J. Influence of Resistance Training Proximity-to-Failure on Skeletal Muscle Hypertrophy: A Systematic Review with Meta-analysis. Sports Medicine. 2023; 53 (3): 649–665.',
    url: 'https://doi.org/10.1007/s40279-022-01784-y',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/36334240/',
  },
  {
    id: 'train-6',
    article_id: 'training-goals',
    position: 6,
    kind: 'meta-analysis',
    citation:
      'Singer A., Wolf M., Generoso L. et al. Give it a rest: a systematic review with Bayesian meta-analysis on the effect of inter-set rest interval duration on muscle hypertrophy. Frontiers in Sports and Active Living. 2024; 6: 1429789.',
    url: 'https://doi.org/10.3389/fspor.2024.1429789',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/39205815/',
  },
  {
    id: 'train-7',
    article_id: 'training-goals',
    position: 7,
    kind: 'meta-analysis',
    citation:
      'Schoenfeld B. J., Grgic J., Krieger J. How many times per week should a muscle be trained to maximize muscle hypertrophy? A systematic review and meta-analysis of studies examining the effects of resistance training frequency. Journal of Sports Sciences. 2019; 37 (11): 1286–1295.',
    url: 'https://doi.org/10.1080/02640414.2018.1555906',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/30558493/',
  },
  {
    id: 'train-8',
    article_id: 'training-goals',
    position: 8,
    kind: 'meta-analysis',
    citation:
      'Morton R. W., Murphy K. T., McKellar S. R. et al. A systematic review, meta-analysis and meta-regression of the effect of protein supplementation on resistance training-induced gains in muscle mass and strength in healthy adults. British Journal of Sports Medicine. 2018; 52 (6): 376–384.',
    url: 'https://doi.org/10.1136/bjsports-2017-097608',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/28698222/',
  },
  {
    id: 'train-9',
    article_id: 'training-goals',
    position: 9,
    kind: 'guideline',
    citation:
      'Donnelly J. E., Blair S. N., Jakicic J. M. et al. American College of Sports Medicine Position Stand. Appropriate physical activity intervention strategies for weight loss and prevention of weight regain for adults. Medicine & Science in Sports & Exercise. 2009; 41 (2): 459–471.',
    url: 'https://doi.org/10.1249/MSS.0b013e3181949333',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/19127177/',
  },
  {
    id: 'train-10',
    article_id: 'training-goals',
    position: 10,
    kind: 'meta-analysis',
    citation:
      'Wewege M., van den Berg R., Ward R. E., Keech A. The effects of high-intensity interval training vs. moderate-intensity continuous training on body composition in overweight and obese adults: a systematic review and meta-analysis. Obesity Reviews. 2017; 18 (6): 635–646.',
    url: 'https://doi.org/10.1111/obr.12532',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/28401638/',
  },
  {
    id: 'train-11',
    article_id: 'training-goals',
    position: 11,
    kind: 'meta-analysis',
    citation:
      'Wewege M. A., Desai I., Honey C. et al. The Effect of Resistance Training in Healthy Adults on Body Fat Percentage, Fat Mass and Visceral Fat: A Systematic Review and Meta-Analysis. Sports Medicine. 2022; 52 (2): 287–300.',
    url: 'https://doi.org/10.1007/s40279-021-01562-2',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/34536199/',
  },
  {
    id: 'train-12',
    article_id: 'training-goals',
    position: 12,
    kind: 'meta-analysis',
    citation:
      'Milanović Z., Sporiš G., Weston M. Effectiveness of High-Intensity Interval Training (HIT) and Continuous Endurance Training for VO2max Improvements: A Systematic Review and Meta-Analysis of Controlled Trials. Sports Medicine. 2015; 45 (10): 1469–1481.',
    url: 'https://doi.org/10.1007/s40279-015-0365-0',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/26243014/',
  },
  {
    id: 'train-13',
    article_id: 'training-goals',
    position: 13,
    kind: 'meta-analysis',
    citation:
      'Rosenblat M. A., Watt J. A., Arnold J. I. et al. Which Training Intensity Distribution Intervention will Produce the Greatest Improvements in Maximal Oxygen Uptake and Time-Trial Performance in Endurance Athletes? A Systematic Review and Network Meta-analysis of Individual Participant Data. Sports Medicine. 2025; 55 (3): 655–673.',
    url: 'https://doi.org/10.1007/s40279-024-02149-3',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/39888556/',
  },
  {
    id: 'train-14',
    article_id: 'training-goals',
    position: 14,
    kind: 'meta-analysis',
    citation:
      'Wilson J. M., Marin P. J., Rhea M. R. et al. Concurrent training: a meta-analysis examining interference of aerobic and resistance exercises. Journal of Strength and Conditioning Research. 2012; 26 (8): 2293–2307.',
    url: 'https://doi.org/10.1519/JSC.0b013e31823a3e2d',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/22002517/',
  },
  {
    id: 'at-1',
    article_id: 'anatomy-trains',
    position: 1,
    kind: 'systematic-review',
    citation:
      'Wilke J., Krause F., Vogt L., Banzer W. What Is Evidence-Based About Myofascial Chains: A Systematic Review. Archives of Physical Medicine and Rehabilitation. 2016; 97: 454–461.',
    url: 'https://doi.org/10.1016/j.apmr.2015.07.023',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/26281953/',
  },
  {
    id: 'at-2',
    article_id: 'anatomy-trains',
    position: 2,
    kind: 'systematic-review',
    citation:
      'Krause F., Wilke J., Vogt L., Banzer W. Intermuscular force transmission along myofascial chains: a systematic review. Journal of Anatomy. 2016; 228 (6): 910–918.',
    url: 'https://doi.org/10.1111/joa.12464',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/27001027/',
  },
  {
    id: 'at-3',
    article_id: 'anatomy-trains',
    position: 3,
    kind: 'systematic-review',
    citation:
      'Wilke J., Krause F. Myofascial chains of the upper limb: A systematic review of anatomical studies. Clinical Anatomy. 2019; 32 (7): 934–940.',
    url: 'https://doi.org/10.1002/ca.23424',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/31226229/',
  },
  {
    id: 'at-4',
    article_id: 'anatomy-trains',
    position: 4,
    kind: 'review',
    citation:
      'Wilke J., Schleip R., Yucesoy C. A., Banzer W. Not merely a protective packing organ? A review of fascia and its force transmission capacity. Journal of Applied Physiology. 2018.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/29122963/',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/29122963/',
  },
  {
    id: 'at-5',
    article_id: 'anatomy-trains',
    position: 5,
    kind: 'study',
    citation:
      'Wilke J., Debelle H., Tenberg S., Dilley A., Maganaris C. Ankle Motion Is Associated With Soft Tissue Displacement in the Dorsal Thigh: An in vivo Investigation Suggesting Myofascial Force Transmission Across the Knee Joint. Frontiers in Physiology. 2020; 11: 180.',
    url: 'https://doi.org/10.3389/fphys.2020.00180',
  },
  {
    id: 'at-6',
    article_id: 'anatomy-trains',
    position: 6,
    kind: 'study',
    citation:
      'Wilke J., Vogt L., Niederer D., Banzer W. Is remote stretching based on myofascial chains as effective as local exercise? A randomised-controlled trial. Journal of Sports Sciences. 2017; 35 (20): 2021–2027.',
    url: 'https://doi.org/10.1080/02640414.2016.1251606',
  },
  {
    id: 'at-7',
    article_id: 'anatomy-trains',
    position: 7,
    kind: 'meta-analysis',
    citation:
      'Behm D. G., Alizadeh S., Anvar S. H. et al. Non-local Acute Passive Stretching Effects on Range of Motion in Healthy Adults: A Systematic Review with Meta-analysis. Sports Medicine. 2021; 51: 945–959.',
    url: 'https://doi.org/10.1007/s40279-020-01422-5',
  },
  {
    id: 'at-8',
    article_id: 'anatomy-trains',
    position: 8,
    kind: 'study',
    citation:
      'Schleip R., Gabbiani G., Wilke J. et al. Fascia Is Able to Actively Contract and May Thereby Influence Musculoskeletal Dynamics: A Histochemical and Mechanographic Investigation. Frontiers in Physiology. 2019; 10: 336.',
    url: 'https://doi.org/10.3389/fphys.2019.00336',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/31001134/',
  },
  {
    id: 'at-9',
    article_id: 'anatomy-trains',
    position: 9,
    kind: 'review',
    citation:
      'Kalichman L. Myofascial continuity: Review of anatomical and functional evidence. Journal of Bodywork and Movement Therapies. 2025; 45: 569–575.',
    url: 'https://doi.org/10.1016/j.jbmt.2025.09.020',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/41316622/',
  },
  {
    id: 'at-10',
    article_id: 'anatomy-trains',
    position: 10,
    kind: 'meta-analysis',
    citation:
      'Wiewelhove T., Döweling A., Schneider C. et al. A Meta-Analysis of the Effects of Foam Rolling on Performance and Recovery. Frontiers in Physiology. 2019; 10: 376.',
    url: 'https://doi.org/10.3389/fphys.2019.00376',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/31024339/',
  },
  {
    id: 'at-11',
    article_id: 'anatomy-trains',
    position: 11,
    kind: 'meta-analysis',
    citation:
      'Konrad A., Nakamura M., Tilp M. et al. Foam Rolling Training Effects on Range of Motion: A Systematic Review and Meta-Analysis. Sports Medicine. 2022.',
    url: 'https://doi.org/10.1007/s40279-022-01699-8',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/35616852/',
  },
  {
    id: 'at-12',
    article_id: 'anatomy-trains',
    position: 12,
    kind: 'study',
    citation:
      'Chaudhry H., Schleip R., Ji Z. et al. Three-dimensional mathematical model for deformation of human fasciae in manual therapy. Journal of the American Osteopathic Association. 2008; 108 (8): 379–390.',
    url: 'https://doi.org/10.7556/jaoa.2008.108.8.379',
    pubmed: 'https://pubmed.ncbi.nlm.nih.gov/18723456/',
  },
];

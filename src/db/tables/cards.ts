import type { CardRow } from '../schema';

/**
 * Картки колод: термін на лицьовому боці, пояснення і приклад на звороті.
 * Картинки — у db/storage/card-images, лише з анатомічних атласів і посібників з відкритою ліцензією
 * (атлас Грея 1918 р. і похідні від нього, BodyParts3D). Автор і ліцензія — в image_credit, оригінал — в image_source.
 */
export const rows: CardRow[] = [
  {
    id: 'thigh-quadriceps',
    deck_id: 'thigh-muscles',
    position: 1,
    term: 'Квадрицепс',
    subtitle: "Чотириголовий м'яз стегна",
    definition:
      'Розгинає коліно. Складається з чотирьох голів на передній поверхні стегна.',
    example: 'підйом з присіду, випади, розгинання ніг у тренажері.',
    image: 'thigh-quadriceps.webp',
    image_alt: 'Передня поверхня стегна, квадрицепс виділено кольором',
    image_credit:
      "Michael Gasperl за Gray's Anatomy (1918), суспільне надбання",
    image_source: 'https://commons.wikimedia.org/wiki/File:Quadriceps.png',
  },
  {
    id: 'thigh-rectus-femoris',
    deck_id: 'thigh-muscles',
    position: 2,
    term: "Прямий м'яз стегна",
    subtitle: 'Rectus femoris',
    definition:
      'Єдина голова квадрицепса, що проходить через два суглоби: розгинає коліно і згинає стегно.',
    example: 'підйом ніг у висі, удар ногою по м’ячу.',
    image: 'thigh-rectus-femoris.webp',
    image_alt: "Передня поверхня стегна, прямий м'яз виділено кольором",
    image_credit: "Uwe Gille за Gray's Anatomy (1918), суспільне надбання",
    image_source: 'https://commons.wikimedia.org/wiki/File:Rectus_femoris.png',
  },
  {
    id: 'thigh-hamstrings',
    deck_id: 'thigh-muscles',
    position: 3,
    term: 'Задня група стегна',
    subtitle: 'Біцепс стегна, напівсухожилковий, напівперетинчастий',
    definition:
      'Згинають коліно і розгинають стегно. Часто травмуються під час спринту.',
    example: 'румунська тяга, згинання ніг лежачи.',
    image: 'thigh-hamstrings.webp',
    image_alt: 'Ноги ззаду, задню групу стегна виділено кольором',
    image_credit: 'BodyParts3D / Anatomography (DBCLS), CC BY-SA 2.1 JP',
    image_source: 'https://commons.wikimedia.org/wiki/File:Hamstrings.gif',
  },
  {
    id: 'thigh-biceps-femoris',
    deck_id: 'thigh-muscles',
    position: 4,
    term: 'Двоголовий м’яз стегна',
    subtitle: 'Biceps femoris',
    definition:
      'Найзовнішній м’яз задньої групи. Згинає коліно і розвертає гомілку назовні.',
    example: 'згинання ніг, гальмування під час бігу.',
    image: 'thigh-biceps-femoris.webp',
    image_alt: "Задня поверхня стегна, двоголовий м'яз виділено кольором",
    image_credit: "Fredrik x nilsson за Gray's Anatomy (1918), CC BY-SA 4.0",
    image_source:
      'https://commons.wikimedia.org/wiki/File:Grays_anatomy_1918_plate_434_-_biceps_femoris.png',
  },
  {
    id: 'thigh-adductors',
    deck_id: 'thigh-muscles',
    position: 5,
    term: "Привідні м'язи",
    subtitle: 'Аддуктори',
    definition: 'Приводять стегно до середньої лінії тіла і стабілізують таз.',
    example: 'присідання сумо, зведення ніг у тренажері.',
    image: 'thigh-adductors.webp',
    image_alt: "Стегнова кістка і привідні м'язи на внутрішній поверхні стегна",
    image_credit: "Henry Gray, Gray's Anatomy (1918), суспільне надбання",
    image_source:
      'https://commons.wikimedia.org/wiki/File:TheAdductorsOfThigh.jpg',
  },
  {
    id: 'thigh-gluteus-maximus',
    deck_id: 'thigh-muscles',
    position: 6,
    term: "Великий сідничний м'яз",
    subtitle: 'Gluteus maximus',
    definition:
      'Найпотужніший розгинач стегна. Також розвертає стегно назовні.',
    example: 'ягідичний міст, вихід з присіду, підйом на сходи.',
    image: 'thigh-gluteus-maximus.webp',
    image_alt:
      "Сіднична ділянка і стегно ззаду, великий сідничний м'яз виділено червоним",
    image_credit:
      "Mikael Häggström за Gray's Anatomy (1918), суспільне надбання",
    image_source:
      'https://commons.wikimedia.org/wiki/File:Gluteus_maximus_muscle.PNG',
  },
  {
    id: 'thigh-gluteus-medius',
    deck_id: 'thigh-muscles',
    position: 7,
    term: 'Середній сідничний м’яз',
    subtitle: 'Gluteus medius',
    definition:
      'Відводить стегно і тримає таз рівно, коли стоїте на одній нозі.',
    example: 'ходьба, біг, випади, відведення ноги з гумою.',
    image: 'thigh-gluteus-medius.webp',
    image_alt:
      "Сіднична ділянка і стегно ззаду, середній сідничний м'яз виділено червоним",
    image_credit:
      "Mikael Häggström за Gray's Anatomy (1918), суспільне надбання",
    image_source:
      'https://commons.wikimedia.org/wiki/File:Gluteus_medius_muscle.PNG',
  },
  {
    id: 'thigh-sartorius',
    deck_id: 'thigh-muscles',
    position: 8,
    term: "Кравецький м'яз",
    subtitle: "Найдовший м'яз тіла",
    definition:
      'Згинає стегно і коліно, розвертає стегно назовні. Тягнеться від таза до гомілки.',
    example: 'сидіння «по-турецьки» — саме цей рух.',
    image: 'thigh-sartorius.webp',
    image_alt: "Передня поверхня стегна, кравецький м'яз виділено кольором",
    image_credit: "Uwe Gille за Gray's Anatomy (1918), суспільне надбання",
    image_source:
      'https://commons.wikimedia.org/wiki/File:Sartorius_muscle.png',
  },
  {
    id: 'thigh-tfl',
    deck_id: 'thigh-muscles',
    position: 9,
    term: 'Напружувач широкої фасції',
    subtitle: 'Tensor fasciae latae',
    definition:
      'Невеликий м’яз збоку стегна. Натягує клубово-великогомілковий тракт і допомагає відводити стегно.',
    example: 'стабілізація коліна під час бігу.',
    image: 'thigh-tfl.webp',
    image_alt: 'Стегно збоку, напружувач широкої фасції виділено кольором',
    image_credit:
      "Michael Gasperl за Gray's Anatomy (1918), суспільне надбання",
    image_source:
      'https://commons.wikimedia.org/wiki/File:Tensor-fasciae-latae.png',
  },
  {
    id: 'thigh-iliopsoas',
    deck_id: 'thigh-muscles',
    position: 10,
    term: 'Клубово-поперековий м’яз',
    subtitle: 'Iliopsoas',
    definition:
      'Головний згинач стегна. Йде від поперекового відділу хребта і таза до стегнової кістки.',
    example: 'підйом коліна до грудей, біг, «скелелаз».',
    image: 'thigh-iliopsoas.webp',
    image_alt:
      "Поперековий відділ хребта і таз спереду, великий поперековий м'яз виділено кольором",
    image_credit:
      "Michael Gasperl за Gray's Anatomy (1918), суспільне надбання",
    image_source: 'https://commons.wikimedia.org/wiki/File:Psoas-major.png',
  },
];

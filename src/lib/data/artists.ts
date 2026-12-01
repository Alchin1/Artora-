import type { Artist } from "../types";

/** Demo content — all artists below are fictional. */
export const artists: Artist[] = [
  {
    id: "elena-marchetti",
    name: "Elena Marchetti",
    portrait: "/portraits/elena-marchetti.svg",
    shortBio:
      "Milan-based painter whose layered color fields study the slow change of light across a single afternoon.",
    fullBio: [
      "Elena Marchetti trained as a fresco restorer before turning to painting full-time. Years spent beneath the ceilings of Lombard churches taught her to read pigment as a record of time — each layer a decision, each glaze a breath.",
      "Her canvases are built from as many as forty translucent layers of oil, applied over months. The resulting fields of color seem to hover just in front of the surface, shifting as the viewer moves. Marchetti describes them as 'weather reports for the interior.'",
      "Her work has been shown across Europe and is held in several private collections. She lives and works in Milan.",
    ],
    specialty: "Layered color fields in oil",
    discipline: "Painting",
    based: "Milan, Italy",
    born: 1979,
    quote: "Color is not something I place on the canvas. It is something I wait for.",
    palette: ["#c9a98a", "#8c5a44", "#efe6da"],
  },
  {
    id: "kenji-arakawa",
    name: "Kenji Arakawa",
    portrait: "/portraits/kenji-arakawa.svg",
    shortBio:
      "Kyoto ink artist reducing landscape to a single gesture, guided by the discipline of shodō calligraphy.",
    fullBio: [
      "Kenji Arakawa began studying calligraphy at the age of six under his grandfather. He later left Japan to study architecture in Copenhagen — an experience he credits with teaching him 'how emptiness carries weight.'",
      "Returning to Kyoto in 2010, he developed a practice that merges the single-breath brushwork of shodō with the spatial clarity of Scandinavian modernism. His works on handmade kozo paper are often completed in seconds, after weeks of preparation.",
      "Arakawa's pieces are characterised by vast areas of untouched paper, where a single stroke can suggest a mountain, a river, or simply the memory of movement.",
    ],
    specialty: "Sumi ink on handmade paper",
    discipline: "Works on paper",
    based: "Kyoto, Japan",
    born: 1984,
    quote: "The empty paper is not waiting to be filled. It is already speaking.",
    palette: ["#2b2a28", "#d9d2c5", "#8a8378"],
  },
  {
    id: "amara-okafor",
    name: "Amara Okafor",
    portrait: "/portraits/amara-okafor.svg",
    shortBio:
      "Lagos-born painter building bold geometric compositions from the architecture and textiles of West Africa.",
    fullBio: [
      "Amara Okafor grew up between Lagos and London, surrounded by the patterned adire cloth her mother dyed and sold. The rhythm of those indigo repeats is the foundation of her visual language.",
      "Her acrylic paintings arrange arcs, circles and blocks into tightly balanced compositions that recall modernist architecture as much as textile design. Okafor works in series, each one exploring a single proportion or color relationship.",
      "She is a founding member of the Lagos Form Collective and teaches regularly at workshops across the continent.",
    ],
    specialty: "Geometric abstraction",
    discipline: "Painting",
    based: "Lagos, Nigeria",
    born: 1988,
    quote: "Every circle I paint is a conversation with the one my mother dyed.",
    palette: ["#c0643f", "#2f4858", "#e8c37e"],
  },
  {
    id: "lucas-bergstrom",
    name: "Lucas Bergström",
    portrait: "/portraits/lucas-bergstrom.svg",
    shortBio:
      "Swedish photographer tracing the geometry of shadow in modernist interiors and northern light.",
    fullBio: [
      "Lucas Bergström spent a decade as an architectural photographer before turning his lens towards what buildings leave behind: the shapes light makes as it passes through them.",
      "Working only with natural light, often at the low angles of a Scandinavian winter, he photographs empty rooms for hours until a single fleeting composition appears. The resulting prints are quiet, almost monochrome studies of planes and edges.",
      "His series 'Northern Rooms' has been exhibited in Stockholm, Oslo and Berlin.",
    ],
    specialty: "Architectural light studies",
    discipline: "Photography",
    based: "Stockholm, Sweden",
    born: 1975,
    quote: "A room is just an instrument. Light is the one who plays it.",
    palette: ["#a8a49c", "#5c5a56", "#e4e1da"],
  },
  {
    id: "sofia-reyes",
    name: "Sofía Reyes",
    portrait: "/portraits/sofia-reyes.svg",
    shortBio:
      "Mexico City painter whose layered horizons transform desert memory into luminous, dreamlike landscapes.",
    fullBio: [
      "Sofía Reyes was raised in Sonora, at the edge of the desert, and her paintings return again and again to the horizon line — the place where land dissolves into heat and sky.",
      "Her compositions stack bands of warm, sunbaked color, punctuated by a single sun or moon. Though rooted in real places, the works feel suspended between memory and invention.",
      "Reyes has received numerous residencies and her work has been included in group exhibitions throughout the Americas.",
    ],
    specialty: "Abstract landscape",
    discipline: "Painting",
    based: "Mexico City, Mexico",
    born: 1986,
    quote: "The horizon is the only line I trust — it never stays where you put it.",
    palette: ["#d98f5a", "#7a4b3a", "#f1dcc0"],
  },
  {
    id: "noah-whitfield",
    name: "Noah Whitfield",
    portrait: "/portraits/noah-whitfield.svg",
    shortBio:
      "London-based sculptor casting rounded bronze forms that balance weight, stillness and the human hand.",
    fullBio: [
      "Noah Whitfield trained as a stonemason before studying sculpture at the Royal College of Art. His early carving gave way to bronze casting, but the patience of stonework remains at the core of his practice.",
      "His sculptures are soft, rounded forms that seem to have been shaped by water rather than tools. Each is patinated by hand, producing surfaces that range from warm umber to the pale green of old copper.",
      "Whitfield's works are often installed outdoors, where they change with weather and touch.",
    ],
    specialty: "Cast bronze sculpture",
    discipline: "Sculpture",
    based: "London, United Kingdom",
    born: 1971,
    quote: "I want the work to look as if it has always been there, waiting to be found.",
    palette: ["#6e5a45", "#b9a88f", "#ece6dc"],
  },
  {
    id: "ines-laurent",
    name: "Inès Laurent",
    portrait: "/portraits/ines-laurent.svg",
    shortBio:
      "Parisian artist whose meditative line drawings and grids record time, breath and repetition.",
    fullBio: [
      "Inès Laurent studied mathematics before becoming an artist, and her work retains the rigor of proof. Each piece begins with a rule — a grid, an interval, a count — which she then follows by hand until the rule begins to break.",
      "The small irregularities that emerge in her vast fields of lines and dots are the true subject of her work: traces of a hand that tires, a breath that catches, a day that passes.",
      "Laurent's works on paper and linen have been shown in Paris, Brussels and New York.",
    ],
    specialty: "Systematic drawing",
    discipline: "Works on paper",
    based: "Paris, France",
    born: 1982,
    quote: "I draw the same line ten thousand times so that you can see the one that is different.",
    palette: ["#3d3a36", "#cfc6b8", "#f3efe8"],
  },
  {
    id: "mateo-alvarez",
    name: "Mateo Álvarez",
    portrait: "/portraits/mateo-alvarez.svg",
    shortBio:
      "Buenos Aires painter of quiet, block-like compositions inspired by facades, tiles and urban walls.",
    fullBio: [
      "Mateo Álvarez walks the streets of Buenos Aires every morning with a small notebook, recording the colors of peeling facades, tiled entrances and painted doors.",
      "Back in the studio, these notes become carefully balanced abstract compositions of interlocking rectangles in muted, chalky hues. Though the paintings are abstract, they are, in his words, 'portraits of the city.'",
      "His work belongs to a lineage of South American constructivism, reinterpreted with a softer, more personal touch.",
    ],
    specialty: "Constructivist abstraction",
    discipline: "Painting",
    based: "Buenos Aires, Argentina",
    born: 1977,
    quote: "A wall remembers every color it has ever been.",
    palette: ["#9a6b52", "#536b78", "#ddd2c0"],
  },
];

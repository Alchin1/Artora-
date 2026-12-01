import type { Artist } from "../types";
import museum from "./museum.generated.json";
import { artistSlugByAicId } from "./artworks";

type Profile = Omit<Artist, "born" | "died" | "aicId" | "name"> & { name?: string };

/** Biographical notes written by Artora; dates come from the museum record. */
const profiles: Profile[] = [
  {
    id: "claude-monet",
    nationality: "French",
    movement: "Impressionism",
    discipline: "Painting",
    featuredWorkId: "water-lilies",
    shortBio: "A founder of Impressionism who spent his life chasing the changing effects of light on water, fields and stone.",
    fullBio: [
      "Claude Monet was a founding figure of Impressionism — the movement's name was taken from his painting Impression, Sunrise. He worked outdoors whenever he could, painting quickly to capture a passing effect of light and weather.",
      "From the 1890s he worked in series, returning to the same motif — stacks of wheat, poplars, Rouen Cathedral — at different times of day and in different seasons. In his later decades the water-lily pond he created in his garden at Giverny became his principal subject.",
    ],
  },
  {
    id: "georges-seurat",
    nationality: "French",
    movement: "Neo-Impressionism",
    discipline: "Painting",
    featuredWorkId: "a-sunday-on-la-grande-jatte",
    shortBio: "Pioneer of pointillism, who built luminous scenes from countless small touches of pure color.",
    fullBio: [
      "Georges Seurat studied the science of color and optics and developed a method — later called pointillism — of placing small dots of unmixed color side by side, so that they would blend in the viewer's eye.",
      "A Sunday on La Grande Jatte — 1884, which he worked on for two years, became the manifesto of Neo-Impressionism. Seurat died in 1891 at the age of thirty-one, leaving a small but enormously influential body of work.",
    ],
  },
  {
    id: "vincent-van-gogh",
    nationality: "Dutch",
    movement: "Post-Impressionism",
    discipline: "Painting",
    featuredWorkId: "self-portrait-1887",
    shortBio: "Dutch painter whose vivid color and urgent brushwork transformed the art of the twentieth century.",
    fullBio: [
      "Vincent van Gogh began painting in earnest only in his late twenties. In Paris, between 1886 and 1888, he encountered Impressionism and Neo-Impressionism, and his dark early palette gave way to bright, broken color — as in the self-portrait in this collection.",
      "In 1888 he moved to Arles in the south of France, where he painted his bedroom in the Yellow House; he made three versions of the subject. Largely unrecognised during his lifetime, he died in 1890 at the age of thirty-seven.",
    ],
  },
  {
    id: "vasily-kandinsky",
    nationality: "Russian-born",
    movement: "Expressionism · Abstraction",
    discipline: "Painting",
    featuredWorkId: "improvisation-no-30-cannons",
    shortBio: "A pioneer of abstract painting who believed color and form could move the viewer like music.",
    fullBio: [
      "Vasily Kandinsky trained in law and economics before turning to art in Munich. Summers in the Bavarian town of Murnau, from 1908, pushed his landscapes towards intense, simplified color, and in 1911 he co-founded the Blue Rider (Der Blaue Reiter) group.",
      "His treatise Concerning the Spiritual in Art set out his belief that color and form could act directly on the soul. He later taught at the Bauhaus and spent his final years in France.",
    ],
  },
  {
    id: "paul-cezanne",
    nationality: "French",
    movement: "Post-Impressionism",
    discipline: "Painting",
    featuredWorkId: "the-basket-of-apples",
    shortBio: "Post-Impressionist whose patient reconstruction of form laid the foundations for Cubism.",
    fullBio: [
      "Paul Cézanne exhibited with the Impressionists but grew dissatisfied with painting fleeting effects. Working mostly in and around Aix-en-Provence, he sought to give nature the solidity of 'the art in museums'.",
      "His still lifes, his views of the Bay of Marseille from L'Estaque and his many paintings of Mont Sainte-Victoire build space from planes of color, often bending the rules of perspective — an approach that deeply influenced Picasso, Braque and the Cubists.",
    ],
  },
  {
    id: "gustave-caillebotte",
    nationality: "French",
    movement: "Impressionism",
    discipline: "Painting",
    featuredWorkId: "paris-street-rainy-day",
    shortBio: "Painter of modern Paris and generous patron of his Impressionist friends.",
    fullBio: [
      "Gustave Caillebotte trained as a lawyer and engineer before studying painting. His precise, boldly composed views of the newly rebuilt Paris of Baron Haussmann set him apart within the Impressionist circle.",
      "Paris Street; Rainy Day was shown at the third Impressionist exhibition in 1877. Caillebotte also supported his colleagues financially, and his bequest of Impressionist paintings to the French state is now part of the national collections.",
    ],
  },
  {
    id: "juan-sanchez-cotan",
    nationality: "Spanish",
    movement: "Spanish Golden Age",
    discipline: "Painting",
    featuredWorkId: "still-life-with-game-fowl",
    shortBio: "Toledo painter whose austere, geometric still lifes helped define the Spanish bodegón.",
    fullBio: [
      "Juan Sánchez Cotán worked in Toledo, where he became one of the first Spanish painters to specialise in still life. His compositions set fruit, vegetables and game against a dark stone window frame with startling clarity.",
      "In 1603 he gave up his career to join the Carthusian order as a lay brother, and thereafter painted religious works for the monasteries of the order.",
    ],
  },
  {
    id: "j-m-w-turner",
    name: "J. M. W. Turner",
    nationality: "British",
    movement: "Romanticism",
    discipline: "Painting",
    featuredWorkId: "valley-of-aosta",
    shortBio: "Romantic painter of light, weather and sublime landscape.",
    fullBio: [
      "Joseph Mallord William Turner entered the Royal Academy Schools as a teenager and became one of the most celebrated painters in Britain. He travelled widely in Europe, filling sketchbooks with studies of mountains, rivers and skies.",
      "In his later work, forms dissolve into light, mist and storm. He bequeathed a vast body of paintings and drawings to the British nation.",
    ],
  },
  {
    id: "winslow-homer",
    nationality: "American",
    movement: "Realism",
    discipline: "Painting",
    featuredWorkId: "the-herring-net",
    shortBio: "American realist celebrated for his paintings of the sea and those who work on it.",
    fullBio: [
      "Winslow Homer began as a commercial illustrator, covering the American Civil War for Harper's Weekly. A stay in the English fishing village of Cullercoats in 1881–82 turned his attention to the sea.",
      "From 1883 he lived at Prouts Neck on the coast of Maine, painting fishermen, storms and the Atlantic with great force. He was also one of the finest watercolourists of his age.",
    ],
  },
  {
    id: "james-mcneill-whistler",
    nationality: "American",
    movement: "Aestheticism",
    discipline: "Painting",
    featuredWorkId: "nocturne-blue-and-gold",
    shortBio: "American-born painter in London who championed 'art for art's sake'.",
    fullBio: [
      "James McNeill Whistler lived mainly in London and Paris. He titled his paintings like musical compositions — arrangements, harmonies, nocturnes — to emphasise color and mood over subject or story.",
      "His Nocturnes of the Thames and the English coast at night were controversial; one led to his famous libel case against the critic John Ruskin in 1878.",
    ],
  },
  {
    id: "katsushika-hokusai",
    nationality: "Japanese",
    movement: "Ukiyo-e",
    discipline: "Printmaking",
    featuredWorkId: "the-great-wave",
    shortBio: "Edo-period master whose views of Mount Fuji made him the best-known Japanese artist in the world.",
    fullBio: [
      "Katsushika Hokusai worked for some seventy years, producing paintings, book illustrations and woodblock prints, and changing his artistic name many times along the way.",
      "His series Thirty-Six Views of Mount Fuji, published in the early 1830s and including Under the Wave off Kanagawa, transformed the landscape print. His work was eagerly collected in Europe and influenced many Impressionist and Post-Impressionist painters.",
    ],
  },
  {
    id: "utagawa-hiroshige",
    nationality: "Japanese",
    movement: "Ukiyo-e",
    discipline: "Printmaking",
    featuredWorkId: "mishima-morning-mist",
    shortBio: "Poet of weather and travel in the Japanese landscape print.",
    fullBio: [
      "Utagawa Hiroshige made his name with The Fifty-three Stations of the Tōkaidō, a series depicting the stages of the great highway between Edo and Kyoto, published by Hōeidō in the 1830s.",
      "His prints capture rain, snow, mist and moonlight with exceptional sensitivity. They were widely collected in the West; Van Gogh painted copies of two of them.",
    ],
  },
  {
    id: "mary-cassatt",
    nationality: "American",
    movement: "Impressionism",
    discipline: "Painting",
    featuredWorkId: "the-childs-bath",
    shortBio: "American Impressionist in Paris, known for intimate images of women and children.",
    fullBio: [
      "Mary Cassatt settled in Paris and, at Edgar Degas's invitation, exhibited with the Impressionists. Her paintings and pastels often show the everyday lives of women and the bond between mothers and children.",
      "After seeing an exhibition of Japanese woodblock prints in Paris in 1890, she produced a celebrated series of color prints, including Woman Bathing, combining aquatint and drypoint.",
    ],
  },
  {
    id: "rembrandt-van-rijn",
    name: "Rembrandt van Rijn",
    nationality: "Dutch",
    movement: "Dutch Golden Age",
    discipline: "Painting",
    featuredWorkId: "old-man-with-a-gold-chain",
    shortBio: "Master of light, shadow and human character in the Dutch Golden Age.",
    fullBio: [
      "Rembrandt Harmenszoon van Rijn trained in his native Leiden before moving to Amsterdam, where he became the city's most sought-after portraitist.",
      "His dramatic handling of light and shadow, his searching portraits and self-portraits, and his etchings make him one of the most important artists in European history.",
    ],
  },
  {
    id: "vilhelm-hammershoi",
    name: "Vilhelm Hammershøi",
    nationality: "Danish",
    movement: "Symbolism",
    discipline: "Painting",
    featuredWorkId: "interior-the-music-room",
    shortBio: "Danish painter of silent, grey-lit interiors.",
    fullBio: [
      "Vilhelm Hammershøi is best known for his hushed paintings of the rooms of his Copenhagen apartment at Strandgade 30, where he lived from 1898 to 1909.",
      "Painted in a restrained palette of greys, whites and muted browns, often with a single figure seen from behind, these interiors turn light, doors and empty space into the true subject.",
    ],
  },
  {
    id: "el-greco",
    name: "El Greco",
    nationality: "Greek-born, active in Spain",
    movement: "Mannerism",
    discipline: "Painting",
    featuredWorkId: "saint-francis-kneeling-in-meditation",
    shortBio: "Cretan-born painter whose elongated, spiritual figures are unlike any other.",
    fullBio: [
      "Domenikos Theotokopoulos, known as El Greco ('the Greek'), trained as an icon painter in Crete before working in Venice and Rome. In 1577 he settled in Toledo, Spain, where he remained for the rest of his life.",
      "His elongated figures, flickering light and intense colour made him an outsider in his own time and an inspiration to modern artists centuries later.",
    ],
  },
];

const agents = new Map(museum.agents.map((a) => [artistSlugByAicId[a.aicId], a]));

export const artists: Artist[] = profiles.map((p) => {
  const agent = agents.get(p.id);
  if (!agent) throw new Error(`No museum record for artist ${p.id}`);
  return {
    ...p,
    name: p.name ?? agent.name,
    born: agent.birth,
    died: agent.death,
    aicId: agent.aicId,
  };
});

export type Category = "OUTERWEAR" | "EVENING" | "TAILORING" | "CASUAL";
export type Filter = "ALL" | Category;

export interface Product {
  id: string;
  name: string;
  kind: string;
  description: string;
  price: number;
  sizes: string[];
  thumbnail: string;
}

export interface TurntableLook {
  id: string;
  index: number;
  title: string;
  category: Category;
  note: string;
  /** Four normalized transparent 720×960 views: FRONT → SIDE → BACK → other SIDE. */
  views: { id: string; label: string; src: string; width: number }[];
  posterUrl: string;
  pieces: Product[];
}

export const FILTERS: Filter[] = ["ALL", "OUTERWEAR", "EVENING", "TAILORING", "CASUAL"];
export const CATEGORY_LABEL: Record<Filter, string> = {
  ALL: "THE COMPLETE COLLECTION",
  OUTERWEAR: "OUTERWEAR",
  EVENING: "EVENING",
  TAILORING: "TAILORING",
  CASUAL: "CASUAL",
};

const look = (
  id: string,
  index: number,
  title: string,
  category: Category,
  note: string,
  widths: [number, number, number],
  pieces: Omit<Product, "id" | "thumbnail">[],
): TurntableLook => ({
  id,
  index,
  title,
  category,
  note,
  views: [
    { id: "front", label: "FRONT", src: `./jacky/looks/${id}/front.webp`, width: widths[0] },
    { id: "side", label: "SIDE", src: `./jacky/looks/${id}/side.webp`, width: widths[1] },
    { id: "back", label: "BACK", src: `./jacky/looks/${id}/back.webp`, width: widths[2] },
    { id: "side-alt", label: "SIDE", src: `./jacky/looks/${id}/side-alt.webp`, width: widths[1] },
  ],
  posterUrl: `./jacky/looks/${id}/poster.webp`,
  pieces: pieces.map((piece, pieceIndex) => ({
    ...piece,
    id: `${id}-piece-${String(pieceIndex + 1).padStart(2, "0")}`,
    thumbnail: `./jacky/products/${id}/piece-${String(pieceIndex + 1).padStart(2, "0")}.webp`,
  })),
});

export const LOOKS: TurntableLook[] = [
  look("look-01", 1, "Gilded in Bloom", "EVENING", "A gold-threaded ceremony, carried by a painted fan.", [434, 377, 340], [
    {
      name: "Gilded Peony Gown",
      kind: "THE GARMENT",
      description: "Hand-loomed gold brocade with cranes and peonies, cut with a sculpted waist and a crimson-lined pleated train.",
      price: 6880,
      sizes: ["XS", "S", "M", "L"],
    },
    {
      name: "Peony Phoenix Fan",
      kind: "THE ACCESSORY",
      description: "A round silk fan painted with crane and peony, finished with a carved black handle and vermilion tassel.",
      price: 980,
      sizes: ["ONE SIZE"],
    },
    {
      name: "Vermilion Bead Strand",
      kind: "THE JEWEL",
      description: "Tiered cinnabar beads, a carved red bangle and a polished jade pendant — layered as one ornamental gesture.",
      price: 660,
      sizes: ["ONE SIZE"],
    },
    {
      name: "Crimson Embroidered Slipper",
      kind: "THE SHOE",
      description: "Gold-threaded silk slippers peeking from beneath the train, lined in soft vermilion leather.",
      price: 440,
      sizes: ["36", "37", "38", "39"],
    },
  ]),
  look("look-02", 2, "Emerald in the Air", "OUTERWEAR", "Liquid green silk, a string of amber, and a quiet Hong Kong cool.", [361, 401, 335], [
    {
      name: "Emerald Silk Robe",
      kind: "THE GARMENT",
      description: "Marbled emerald silk falling from the shoulder into a sweeping layered hem, closed with traditional frog knots.",
      price: 1880,
      sizes: ["S", "M", "L", "XL"],
    },
    {
      name: "Amber Prayer Beads",
      kind: "THE ACCESSORY",
      description: "Warm amber beads with a single jade orb, ending in a hand-knotted golden silk tassel.",
      price: 388,
      sizes: ["ONE SIZE"],
    },
    {
      name: "Onyx Shutter Sunglasses",
      kind: "THE EYEWEAR",
      description: "Sculpted black frames with smoke lenses — a quiet wink of contemporary attitude against the classical robe.",
      price: 168,
      sizes: ["ONE SIZE"],
    },
    {
      name: "Obsidian Leather Boot",
      kind: "THE SHOE",
      description: "Polished black leather with a softly squared toe and a modest stacked heel for an unhurried stride.",
      price: 124,
      sizes: ["39", "40", "41", "42", "43"],
    },
  ]),
  look("look-03", 3, "Crimson Nocturne", "EVENING", "Patent lacquer cut like lacquered sculpture, lit by one lantern.", [398, 354, 405], [
    {
      name: "Scarlet Lacquer Gown",
      kind: "THE GARMENT",
      description: "A molten patent finish with sculpted shoulders, a gathered waist and a train that pools like red ink.",
      price: 5980,
      sizes: ["XS", "S", "M", "L"],
    },
    {
      name: "Palace Lantern Bag",
      kind: "THE ACCESSORY",
      description: "A miniature vermilion lantern with a warm inner glow, brass handle and long hand-knotted tassel.",
      price: 880,
      sizes: ["ONE SIZE"],
    },
    {
      name: "Opera Gloves in Noir",
      kind: "THE GLOVE",
      description: "Elongated black satin gloves, ruched from the wrist to the elbow for a sharp note of theatre.",
      price: 460,
      sizes: ["S", "M", "L"],
    },
    {
      name: "Cinnabar Hairpin Set",
      kind: "THE JEWEL",
      description: "Red lacquer hairpins and swinging beaded tassels, arranged as a ceremonial crown.",
      price: 520,
      sizes: ["ONE SIZE"],
    },
  ]),
  look("look-04", 4, "A Study in Ink", "TAILORING", "Black jacquard at midnight, with one stroke of peacock teal.", [309, 281, 294], [
    {
      name: "Obsidian Jacquard Suit",
      kind: "THE GARMENT",
      description: "Dark tonal blossoms woven into an oversized jacket and wide pleated trousers, fully lined in silk.",
      price: 4880,
      sizes: ["S", "M", "L", "XL"],
    },
    {
      name: "Peacock Silk Cravat",
      kind: "THE ACCESSORY",
      description: "A fluid peacock-teal silk tied high beneath the collar — the only jewel of colour in an ink-dark look.",
      price: 520,
      sizes: ["ONE SIZE"],
    },
    {
      name: "Jade Cloud Brooch",
      kind: "THE JEWEL",
      description: "A pale green cloud carved in jade, pinned to the left lapel with an aged silver setting.",
      price: 780,
      sizes: ["ONE SIZE"],
    },
    {
      name: "Cognac Leather Satchel",
      kind: "THE ACCESSORY",
      description: "Vegetable-tanned cognac leather with a rolled top, aged brass clasp and hand-stitched edges.",
      price: 1280,
      sizes: ["ONE SIZE"],
    },
  ]),
];

export const formatPrice = (value: number): string => `¥${value.toLocaleString("en-US")}`;
export const lookTotal = (look: TurntableLook): number => look.pieces.reduce((sum, piece) => sum + piece.price, 0);
export const looksForFilter = (looks: TurntableLook[], filter: Filter): TurntableLook[] =>
  filter === "ALL" ? looks : looks.filter((look) => look.category === filter);
export const countForFilter = (looks: TurntableLook[], filter: Filter): number =>
  filter === "ALL" ? looks.length : looks.filter((look) => look.category === filter).length;

export function findProduct(lookId: string, pieceId: string): { look: TurntableLook; piece: Product } | null {
  const look = LOOKS.find((entry) => entry.id === lookId);
  const piece = look?.pieces.find((entry) => entry.id === pieceId);
  return look && piece ? { look, piece } : null;
}

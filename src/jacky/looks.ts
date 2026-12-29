export type Category = "OUTERWEAR" | "EVENING" | "TAILORING" | "CASUAL";
export type Filter = "ALL" | Category;

export interface Product {
  id: string;
  name: string;
  /** Unit category shown as the small kicker in THE EDIT (OUTERWEAR / EYEWEAR / …). */
  kind: string;
  /** Short, dot-separated editorial line, e.g. "Emerald styling · Mandarin collar". */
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
  /** AI walk film, white studio / alpha WebM. Falls back to the turntable when missing. */
  videoUrl: string;
  /** Still drawn while the walk film buffers, so the stage is never blank on first paint. */
  videoPosterUrl: string;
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
export const DRAWER_NOTE = "4 considered pieces. One complete expression.";
export const FOOTER_NOTE = "Considered design. Enduring materials.";

const look = (
  id: string,
  index: number,
  title: string,
  category: Category,
  videoUrl: string,
  widths: [number, number, number],
  pieces: Omit<Product, "id" | "thumbnail">[],
): TurntableLook => ({
  id,
  index,
  title,
  category,
  note: DRAWER_NOTE,
  videoUrl,
  videoPosterUrl: `./videos/${id}-poster.webp`,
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
  look("look-01", 1, "A gilded gesture", "EVENING", "./videos/look-01.webm", [434, 377, 340], [
    {
      name: "The gold floral ensemble",
      kind: "EVENING",
      description: "Gold floral finish · Red inset",
      price: 7000,
      sizes: ["XS", "S", "M", "L"],
    },
    {
      name: "The floral statement fan",
      kind: "ACCESSORIES",
      description: "Floral and crane motif · Red tassel",
      price: 980,
      sizes: ["ONE SIZE"],
    },
    {
      name: "The red beaded jewellery set",
      kind: "JEWELLERY",
      description: "Layered necklace · Earrings · Bracelet",
      price: 1200,
      sizes: ["ONE SIZE"],
    },
    {
      name: "The crimson embroidered slipper",
      kind: "FOOTWEAR",
      description: "Embroidered silk · Low heel",
      price: 1800,
      sizes: ["36", "37", "38", "39"],
    },
  ]),
  look("look-02", 2, "Emerald in the air", "OUTERWEAR", "./videos/look-02.webm", [361, 401, 335], [
    {
      name: "The emerald draped ensemble",
      kind: "OUTERWEAR",
      description: "Emerald styling · Mandarin collar",
      price: 4800,
      sizes: ["S", "M", "L", "XL"],
    },
    {
      name: "The narrow-frame sunglasses",
      kind: "EYEWEAR",
      description: "Black frame · Dark lens styling",
      price: 980,
      sizes: ["ONE SIZE"],
    },
    {
      name: "The amber tassel charm",
      kind: "ACCESSORIES",
      description: "Amber-tone beads · Jade-tone detail",
      price: 980,
      sizes: ["ONE SIZE"],
    },
    {
      name: "The black leather slip-on",
      kind: "FOOTWEAR",
      description: "Black finish · Minimal silhouette",
      price: 1800,
      sizes: ["39", "40", "41", "42", "43"],
    },
  ]),
  look("look-03", 3, "The scarlet hour", "EVENING", "./videos/look-03.webm", [398, 354, 405], [
    {
      name: "The scarlet lacquer gown",
      kind: "EVENING",
      description: "High lacquer finish · Sculpted shoulder",
      price: 6980,
      sizes: ["XS", "S", "M", "L"],
    },
    {
      name: "The opera gloves",
      kind: "ACCESSORIES",
      description: "Elongated satin · Noir",
      price: 790,
      sizes: ["S", "M", "L"],
    },
    {
      name: "The lacquer lantern",
      kind: "ACCESSORIES",
      description: "Vermilion lacquer · Brass handle",
      price: 980,
      sizes: ["ONE SIZE"],
    },
    {
      name: "The lacquer hairpin set",
      kind: "JEWELLERY",
      description: "Red lacquer · Beaded tassel",
      price: 920,
      sizes: ["ONE SIZE"],
    },
  ]),
  look("look-04", 4, "A study in ink", "TAILORING", "./videos/look-04.webm", [309, 281, 294], [
    {
      name: "The ink jacquard suit",
      kind: "TAILORING",
      description: "Tonal blossom weave · Silk lining",
      price: 5880,
      sizes: ["S", "M", "L", "XL"],
    },
    {
      name: "The smoke-lens sunglasses",
      kind: "EYEWEAR",
      description: "Dark acetate · Smoke lens",
      price: 680,
      sizes: ["ONE SIZE"],
    },
    {
      name: "The jade cloud brooch",
      kind: "JEWELLERY",
      description: "Pale jade · Aged silver setting",
      price: 820,
      sizes: ["ONE SIZE"],
    },
    {
      name: "The cognac leather satchel",
      kind: "ACCESSORIES",
      description: "Tanned leather · Brass clasp",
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

import type { LookMedia } from "../lib/types";
import { TURNTABLE_CYCLE_MS } from "../lib/turntable";

/**
 * Local placeholder runway footage for the seven slots.
 *
 * All clips were downloaded from Pexels (free Pexels License), stripped of any
 * relation to the GitHub repository content and stored inside the repository.
 * They are deliberately SWAPPABLE placeholders: replace files in
 * public/media/look-XX/ with your own runway footage while keeping the same
 * filenames, and the stage, gallery and drawer pick them up automatically.
 *
 * The people in these clips are stock models — they are not the repo authors.
 */
export const MEDIA_SLOTS: LookMedia[] = [
  {
    key: "look-01",
    galleryUrl: "./media/look-01/gallery.jpg",
    pieceImages: [
      "./media/look-01/piece-01.jpg",
      "./media/look-01/piece-02.jpg",
      "./media/look-01/piece-03.jpg",
      "./media/look-01/piece-04.jpg",
    ],
    turntable: {
      cycleMs: TURNTABLE_CYCLE_MS,
      views: [
        { id: "front", label: "FRONT · 正面", src: "./media/look-01/turntable/front.webp", width: 377 },
        { id: "side", label: "SIDE · 侧面", src: "./media/look-01/turntable/side.webp", width: 204 },
        { id: "back", label: "BACK · 背面", src: "./media/look-01/turntable/back.webp", width: 311 },
        { id: "side-right", label: "SIDE · 另一侧", src: "./media/look-01/turntable/side-right.webp", width: 204 },
      ],
    },
    credit: {
      source: "用户上传",
      url: "",
    },
  },
  {
    key: "look-02",
    videoUrl: "./media/look-02/video.mp4",
    galleryUrl: "./media/look-02/gallery.jpg",
    pieceImages: [
      "./media/look-02/piece-01.jpg",
      "./media/look-02/piece-02.jpg",
      "./media/look-02/piece-03.jpg",
      "./media/look-02/piece-04.jpg",
    ],
    clipStartMs: 1_800,
    credit: {
      source: "Pexels",
      url: "https://www.pexels.com/video/woman-running-and-posing-at-the-camera-7872847/",
    },
  },
  {
    key: "look-03",
    videoUrl: "./media/look-03/video.mp4",
    galleryUrl: "./media/look-03/gallery.jpg",
    pieceImages: [
      "./media/look-03/piece-01.jpg",
      "./media/look-03/piece-02.jpg",
      "./media/look-03/piece-03.jpg",
      "./media/look-03/piece-04.jpg",
    ],
    clipStartMs: 0,
    credit: {
      source: "Pexels",
      url: "https://www.pexels.com/video/women-wearing-black-outfit-7871229/",
    },
  },
  {
    key: "look-04",
    videoUrl: "./media/look-04/video.mp4",
    galleryUrl: "./media/look-04/gallery.jpg",
    pieceImages: [
      "./media/look-04/piece-01.jpg",
      "./media/look-04/piece-02.jpg",
      "./media/look-04/piece-03.jpg",
      "./media/look-04/piece-04.jpg",
    ],
    clipStartMs: 0,
    credit: {
      source: "Pexels",
      url: "https://www.pexels.com/video/two-models-wearing-black-and-white-8441646/",
    },
  },
  {
    key: "look-05",
    videoUrl: "./media/look-05/video.mp4",
    galleryUrl: "./media/look-05/gallery.jpg",
    pieceImages: [
      "./media/look-05/piece-01.jpg",
      "./media/look-05/piece-02.jpg",
      "./media/look-05/piece-03.jpg",
      "./media/look-05/piece-04.jpg",
    ],
    clipStartMs: 0,
    credit: {
      source: "Pexels",
      url: "https://www.pexels.com/video/women-walking-while-modeling-7305170/",
    },
  },
  {
    key: "look-06",
    videoUrl: "./media/look-06/video.mp4",
    galleryUrl: "./media/look-06/gallery.jpg",
    pieceImages: [
      "./media/look-06/piece-01.jpg",
      "./media/look-06/piece-02.jpg",
      "./media/look-06/piece-03.jpg",
      "./media/look-06/piece-04.jpg",
    ],
    clipStartMs: 0,
    credit: {
      source: "Pexels",
      url: "https://www.pexels.com/video/a-woman-walking-in-the-studio-8496493/",
    },
  },
  {
    key: "look-07",
    videoUrl: "./media/look-07/video.mp4",
    galleryUrl: "./media/look-07/gallery.jpg",
    pieceImages: [
      "./media/look-07/piece-01.jpg",
      "./media/look-07/piece-02.jpg",
      "./media/look-07/piece-03.jpg",
      "./media/look-07/piece-04.jpg",
    ],
    clipStartMs: 0,
    credit: {
      source: "Pexels",
      url: "https://www.pexels.com/video/a-woman-walking-while-looking-at-the-camera-7870841/",
    },
  },
];

export function mediaForIndex(index: number): LookMedia {
  const slot = MEDIA_SLOTS[((index % MEDIA_SLOTS.length) + MEDIA_SLOTS.length) % MEDIA_SLOTS.length];
  return {
    ...slot,
    pieceImages: [...slot.pieceImages] as LookMedia["pieceImages"],
    turntable: slot.turntable
      ? { ...slot.turntable, views: slot.turntable.views.map((view) => ({ ...view })) }
      : undefined,
    credit: { ...slot.credit },
  };
}

export const GALLERY_CREDITS = MEDIA_SLOTS.map((slot) => ({
  key: slot.key,
  credit: slot.credit,
}));

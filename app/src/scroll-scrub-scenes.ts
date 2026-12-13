/**
 * Scene data for the scroll-scrub journey. One continuous 15 s film (1920x1080, rendered in code from the real cuts), split at
 * exact frame boundaries into four chapters, so every seam is frame-adjacent.
 * Every poster is the first frame of the encoded clip beside it.
 * Keep this array a module constant.
 */
import type {
  ScrollScrubScene,
  ScrollScrubTheme,
} from "@/components/scroll-scrub/scroll-scrub";

export const scrollScrubTheme: ScrollScrubTheme = {
  accent: "#ff4f5e",
  background: "#09090b",
  ink: "#f4f4f6",
  muted: "#a1a1aa",
};

export const scrollScrubScenes: ScrollScrubScene[] = [
  {
    id: "scene-01",
    label: "Hook",
    kicker: "Every release",
    title: "Every song hides fourteen seconds that can travel.",
    body: "HOOKLOOP maps the beats, bars and sections, then scores every bar window for loudness, repetition and punch.",
    tags: ["INNA, Nirvana: hook at 0:57"],
    clip: "/assets/world/scene-01.mp4",
    mobileClip: "/assets/world/scene-01-mobile.mp4",
    poster: "/assets/world/scene-01-poster.jpg",
    mobilePoster: "/assets/world/scene-01-mobile-poster.jpg",
    align: "left",
  },
  {
    id: "scene-02",
    label: "Cuts",
    kicker: "One hook, twenty cuts",
    title: "Twenty trend formats, every cut on the beat.",
    body: "Dance, POV, night drive, crowd, festival: each cut on the part of the song that suits it, labelled as AI and scored for virality.",
    tags: ["20 AI cuts", "9 factors per score"],
    clip: "/assets/world/scene-02.mp4",
    mobileClip: "/assets/world/scene-02-mobile.mp4",
    poster: "/assets/world/scene-02-poster.jpg",
    mobilePoster: "/assets/world/scene-02-mobile-poster.jpg",
    align: "right",
  },
  {
    id: "scene-03",
    label: "Vote",
    kicker: "The room decides",
    title: "Swipe the keepers. The room votes live.",
    body: "The team swipes right on the cuts worth posting; finalists go to the room by QR, and every vote moves the score.",
    tags: ["Live phone vote"],
    clip: "/assets/world/scene-03.mp4",
    mobileClip: "/assets/world/scene-03-mobile.mp4",
    poster: "/assets/world/scene-03-poster.jpg",
    mobilePoster: "/assets/world/scene-03-mobile-poster.jpg",
    align: "left",
  },
  {
    id: "scene-04",
    label: "Post",
    kicker: "Built for the release machine",
    title: "One tap to eight networks. Every result teaches the engine.",
    body: "The winner is adapted for each network; views, shares and sound uses train the next batch. Posting is a preview until the accounts connect.",
    tags: ["8 networks", "600 releases a year"],
    clip: "/assets/world/scene-04.mp4",
    mobileClip: "/assets/world/scene-04-mobile.mp4",
    poster: "/assets/world/scene-04-poster.jpg",
    mobilePoster: "/assets/world/scene-04-mobile-poster.jpg",
    align: "right",
  },
];

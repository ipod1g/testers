import {
  Accessibility,
  Activity,
  ArrowDownUp,
  Box,
  Clapperboard,
  Clock,
  DoorOpen,
  Eye,
  Gauge,
  Layers,
  LayoutGrid,
  ListOrdered,
  type LucideIcon,
  MousePointer2,
  Move,
  Package,
  PenTool,
  Play,
  Pointer,
  ScrollText,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Timer,
  Wind,
} from "lucide-react";

export interface DayGift {
  title: string;
  icon: LucideIcon;
  href: string;
}

const docs = (slug: string) => `https://motion.dev/docs/${slug}`;

/** What is behind each door, day 1 first. Swap these for your own gifts. */
export const GIFTS: DayGift[] = [
  { title: "Components", icon: Box, href: docs("react-motion-component") },
  { title: "Your first animation", icon: Play, href: docs("react-animation") },
  { title: "useSpring", icon: Activity, href: docs("react-use-spring") },
  { title: "Gestures", icon: Pointer, href: docs("react-gestures") },
  { title: "Drag", icon: Move, href: docs("react-drag") },
  { title: "Hover", icon: MousePointer2, href: docs("react-hover-animation") },
  { title: "Transitions", icon: Timer, href: docs("react-transitions") },
  { title: "Scroll", icon: ScrollText, href: docs("react-scroll-animations") },
  { title: "useScroll", icon: ArrowDownUp, href: docs("react-use-scroll") },
  { title: "useInView", icon: Eye, href: docs("react-use-in-view") },
  { title: "useTransform", icon: Shuffle, href: docs("react-use-transform") },
  { title: "useVelocity", icon: Gauge, href: docs("react-use-velocity") },
  { title: "useTime", icon: Clock, href: docs("react-use-time") },
  { title: "Layout animations", icon: LayoutGrid, href: docs("react-layout-animations") },
  { title: "LayoutGroup", icon: Layers, href: docs("react-layout-group") },
  { title: "Reorder", icon: ListOrdered, href: docs("react-reorder") },
  { title: "Exit animations", icon: DoorOpen, href: docs("react-animate-presence") },
  { title: "Motion values", icon: SlidersHorizontal, href: docs("react-motion-value") },
  { title: "SVG", icon: PenTool, href: docs("react-svg-animation") },
  { title: "useAnimate", icon: Clapperboard, href: docs("react-use-animate") },
  { title: "With Tailwind", icon: Wind, href: docs("react-tailwind") },
  { title: "Accessibility", icon: Accessibility, href: docs("react-accessibility") },
  { title: "Bundle size", icon: Package, href: docs("react-reduce-bundle-size") },
  { title: "View animations", icon: Sparkles, href: docs("react-animate-view") },
];

export const LAST_DAY = GIFTS.length;
/** The big Christmas Eve door. */
export const HERO_DAY = LAST_DAY;

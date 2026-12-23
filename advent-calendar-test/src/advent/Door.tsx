import { ArrowUpRight, Lock } from "lucide-react";
import { motion, useAnimate, useReducedMotion } from "motion/react";
import { memo, useId, useRef, useState } from "react";
import { type DayGift, HERO_DAY } from "./days";
import { doorSkin, type DoorStatus } from "./doorSkin";
import { Flurry, HeroDust } from "./Dust";
import { MeltFilter } from "./MeltFilter";
import { rand } from "./random";

interface DoorProps {
  day: number;
  /** Shown under the number: a weekday, or "Christmas Eve". */
  caption: string;
  gift: DayGift;
  status: DoorStatus;
  opened: boolean;
  /** False while the shards are still flying in; the slot stays empty. */
  visible: boolean;
  /** Seconds to wait before the number fades in. */
  delay: number;
  onOpen: (day: number) => void;
  onLocked: () => void;
}

type Leaf = "closed" | "melting" | "gone";

export const Door = memo(function Door(props: DoorProps) {
  const { day, caption, gift, status, opened, visible, delay, onOpen, onLocked } = props;
  const hero = day === HERO_DAY;
  const reducedMotion = useReducedMotion();
  const filterId = useId();
  const link = useRef<HTMLAnchorElement>(null);
  const [leaf, animateLeaf] = useAnimate<HTMLButtonElement>();
  const [melt, setMelt] = useState<{ width: number; height: number } | null>(null);

  const leafState: Leaf = melt ? "melting" : opened ? "gone" : "closed";

  function handleClick() {
    if (status === "locked") {
      if (!reducedMotion) {
        animateLeaf(
          leaf.current,
          { x: [0, -4, 4, -3, 2, 0], rotate: [0, -1.2, 1.2, -0.6, 0.3, 0] },
          { duration: 0.42 },
        );
      }
      onLocked();
      return;
    }
    if (!reducedMotion) {
      const { offsetWidth: width, offsetHeight: height } = leaf.current;
      setMelt({ width, height });
    }
    onOpen(day);
    // The button is about to go away, so hand focus to what is behind it.
    requestAnimationFrame(() => link.current?.focus({ preventScroll: true }));
  }

  return (
    <div
      data-day={day}
      className={`@container relative rounded-door ${visible ? "" : "invisible"}`}
      style={{ gridArea: `d${day}` }}
    >
      {leafState !== "closed" && (
        <Inside
          ref={link}
          day={day}
          gift={gift}
          hero={hero}
          fresh={leafState === "melting"}
          visible={visible}
          delay={delay}
        />
      )}

      {leafState !== "gone" && (
        <motion.button
          ref={leaf}
          type="button"
          aria-label={
            status === "locked"
              ? `Day ${day}, ${caption}, not open yet`
              : `Open day ${day}, ${caption}`
          }
          onClick={handleClick}
          disabled={leafState === "melting"}
          whileTap={{ scale: 0.97 }}
          className={`group absolute inset-0 rounded-door text-left ${doorSkin(status)} ${
            status === "locked" ? "cursor-default" : "transition-[filter] duration-200"
          } ${
            status === "today"
              ? "hover:brightness-94"
              : status === "past"
                ? "hover:brightness-120"
                : ""
          }`}
          style={melt ? { filter: `url(#${filterId})` } : undefined}
        >
          {hero && visible && <HeroDust />}
          <motion.span
            className={`absolute inset-0 flex flex-col p-2 pt-[9px] md:p-3 md:pt-[11px] ${
              hero ? "items-center justify-center gap-3" : "justify-between"
            }`}
            initial={{ opacity: 0, y: 5 }}
            animate={visible ? { opacity: 1, y: 0 } : undefined}
            transition={{ delay, duration: 0.35, ease: "easeOut" }}
          >
            <span
              className={`leading-none font-medium ${
                hero
                  ? "text-[46px] tracking-[-0.055em] md:text-[88px]"
                  : "text-[19px] tracking-[-0.035em] md:text-[22px]"
              } ${status === "locked" ? "text-zinc-400" : ""}`}
            >
              {day}
            </span>
            <span
              className={`text-[11px] leading-none font-medium md:text-xs ${status === "today" ? "" : "text-muted"}`}
            >
              {status === "today" ? "Today" : caption}
            </span>
          </motion.span>

          {status === "locked" ? (
            <Lock
              size={14}
              className="absolute right-2 bottom-2 text-muted max-md:size-3 md:right-2.5 md:bottom-2.5 opacity-50 transition-opacity group-hover:opacity-100"
            />
          ) : (
            <ArrowUpRight
              size={16}
              className="absolute top-3 right-3 translate-y-1 -translate-x-1 opacity-0 transition duration-200 group-hover:translate-0 group-hover:opacity-100 group-focus-visible:translate-0 group-focus-visible:opacity-100"
            />
          )}
        </motion.button>
      )}

      {melt && (
        <MeltFilter
          id={filterId}
          width={melt.width}
          height={melt.height}
          seed={day}
          onMelted={() => setMelt(null)}
        />
      )}
    </div>
  );
});

interface InsideProps {
  ref: React.Ref<HTMLAnchorElement>;
  day: number;
  gift: DayGift;
  hero: boolean;
  /** Just opened, as opposed to opened on an earlier visit. */
  fresh: boolean;
  visible: boolean;
  delay: number;
}

function Inside({ ref, day, gift, hero, fresh, visible, delay }: InsideProps) {
  // Decided once: the flurry should outlive the melt.
  const [celebrate] = useState(fresh);
  const Icon = gift.icon;
  const slide = "col-start-1 row-start-1 transition duration-300 ease-pop";
  // The icon pops in as the door melts, or in the same ripple as the closed doors.
  const popDelay = celebrate ? 0.3 : delay + 0.1;

  return (
    <motion.a
      ref={ref}
      href={gift.href}
      target="_blank"
      rel="noreferrer"
      aria-label={`Day ${day}: ${gift.title}`}
      whileTap={{ scale: 0.95 }}
      transition={{ type: "spring", stiffness: 600, damping: 22 }}
      className="group absolute inset-0 overflow-hidden rounded-door bg-well shadow-[inset_0_0_0_1px_var(--color-line)]"
    >
      <span className="absolute inset-0 bg-radial-[at_100%_0%] from-ribbon-light/35 to-transparent to-75% opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100 group-active:opacity-100" />
      <motion.span
        className="absolute inset-0 flex flex-col justify-between p-2 pt-[9px] md:p-3 md:pt-[11px]"
        initial={celebrate ? false : { opacity: 0, y: 5 }}
        animate={visible ? { opacity: 1, y: 0 } : undefined}
        transition={{ delay, duration: 0.35, ease: "easeOut" }}
      >
        <span className="flex items-start justify-between">
          <span
            className={`leading-none font-medium tracking-[-0.035em] text-muted transition-colors duration-300 group-hover:text-paper ${hero ? "text-[30px] md:text-[40px]" : "text-[19px] md:text-[22px]"}`}
          >
            {day}
          </span>
          <motion.span
            className={
              hero
                ? "-mt-[3px] -mr-1"
                : "-mt-[3px] -mr-1 @max-[5.25rem]:absolute @max-[5.25rem]:right-2.5 @max-[5.25rem]:bottom-1.5"
            }
            initial={{ scale: 0, rotate: -40 }}
            animate={visible ? { scale: 1, rotate: 0 } : undefined}
            transition={{ type: "spring", stiffness: 420, damping: 15, delay: popDelay }}
          >
            <span
              className={`grid place-items-center overflow-hidden bg-raised shadow-raised transition duration-300 ease-pop group-hover:scale-112 group-hover:-rotate-6 group-hover:bg-ribbon group-active:bg-ribbon ${
                hero ? "size-9 rounded-xl md:size-11" : "size-7 rounded-lg @max-[5.25rem]:size-6"
              }`}
            >
              <span
                className={`${slide} group-hover:translate-x-3 group-hover:-translate-y-3 group-hover:opacity-0`}
              >
                <Icon
                  size={hero ? 22 : 15}
                  className="motion-safe:animate-hop"
                  // Scattered, so the doors take turns.
                  style={{ animationDelay: `${rand(day) * -9}s` }}
                />
              </span>
              <ArrowUpRight
                size={hero ? 24 : 16}
                className={`${slide} -translate-x-3 translate-y-3 opacity-0 group-hover:translate-0 group-hover:opacity-100`}
              />
            </span>
          </motion.span>
        </span>
        <span
          // Too narrow for words: the number and the icon have to do.
          className={`leading-tight font-medium tracking-tight transition-transform duration-300 ease-pop group-hover:translate-x-0.5 @max-[5.25rem]:hidden ${hero ? "text-sm md:text-base" : "text-[11.5px] max-md:truncate md:text-[12.5px]"}`}
        >
          {gift.title}
        </span>
      </motion.span>
      {celebrate && <Flurry seed={day} />}
    </motion.a>
  );
}

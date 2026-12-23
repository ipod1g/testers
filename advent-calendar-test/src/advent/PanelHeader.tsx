import { CalendarDays, Settings, Share2, X } from "lucide-react";
import { type ComponentProps, useState } from "react";

interface PanelHeaderProps {
  title: string;
  year: number;
  skipIntro: boolean;
  onSkipIntroChange: (skip: boolean) => void;
  onReset: () => void;
  onClose: () => void;
}

export function PanelHeader(props: PanelHeaderProps) {
  const { title, year, skipIntro, onSkipIntroChange, onReset, onClose } = props;
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      }
    } catch {
      // The visitor dismissed the share sheet, or denied clipboard access.
    }
  }

  return (
    <header className="grid grid-cols-[1fr_auto] items-start px-1.5 pt-1.5 pb-3.5 pl-2.5 md:gap-5 md:pt-2.5 md:pr-2.5 md:pb-5 md:pl-4">
      {/* On phones the title drops below the buttons, to use the full width. */}
      <div className="max-md:contents">
        <p className="flex items-center self-center md:mb-2.5 gap-1.5 text-[13px] leading-tight font-medium text-muted">
          <CalendarDays size={15} strokeWidth={1.7} />
          December 1–24, {year}
        </p>
        <h2
          id="advent-title"
          className="col-span-2 row-start-2 mt-1.5 text-[21px] leading-[1.15] md:mt-0 font-medium tracking-[-0.04em] md:text-[28px]"
        >
          {title}
        </h2>
        <p className="col-span-2 row-start-3 mt-1 text-[13px] md:mt-1.5 text-muted md:text-sm">
          A new door opens every day until Christmas Eve.
        </p>
      </div>

      <div className="col-start-2 row-start-1 flex gap-1 md:gap-1.5">
        <HeaderButton onClick={share} aria-label="Share calendar">
          <Share2 size={15} />
          <span className="max-md:hidden" aria-live="polite">
            {copied ? "Copied" : "Share"}
          </span>
        </HeaderButton>
        <div
          className="relative"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setSettingsOpen(false);
          }}
        >
          <HeaderButton
            aria-label="Calendar settings"
            aria-expanded={settingsOpen}
            onClick={() => setSettingsOpen(!settingsOpen)}
          >
            <Settings size={17} />
          </HeaderButton>
          {settingsOpen && (
            <div className="absolute top-[calc(100%+6px)] right-0 z-20 w-60 rounded-xl bg-lift p-1 text-[13px] font-medium shadow-[inset_0_1px_0_var(--color-line),0_16px_40px_rgb(0_0_0/0.5)]">
              <button
                type="button"
                role="switch"
                aria-checked={skipIntro}
                aria-label="Skip opening animation"
                onClick={() => onSkipIntroChange(!skipIntro)}
                className="group flex w-full items-center justify-between rounded-lg px-2.5 py-2 hover:bg-white/6"
              >
                Skip opening animation
                <span className="flex h-[18px] w-[30px] rounded-full bg-white/15 p-0.5 transition-colors group-aria-checked:bg-ribbon-light">
                  <span className="size-3.5 rounded-full bg-white transition-transform group-aria-checked:translate-x-3" />
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onReset();
                  setSettingsOpen(false);
                }}
                className="w-full rounded-lg px-2.5 py-2 text-left hover:bg-white/6"
              >
                Close every door
              </button>
            </div>
          )}
        </div>
        <HeaderButton onClick={onClose} aria-label="Close the advent calendar">
          <X size={16} />
        </HeaderButton>
      </div>
    </header>
  );
}

function HeaderButton(props: ComponentProps<"button">) {
  return (
    <button
      type="button"
      className="flex h-9 min-w-9 items-center justify-center gap-[7px] rounded-[10px] bg-raised px-2.5 text-[13px] font-medium shadow-raised transition hover:bg-lift active:scale-96 aria-expanded:bg-lift"
      {...props}
    />
  );
}

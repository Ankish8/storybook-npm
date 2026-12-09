import * as React from "react";
import { Loader2 } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../tooltip";

interface AudioDownloadButtonProps {
  onDownload: () => void | Promise<void>;
  /** Externally forced busy state. */
  isDownloading?: boolean;
}

const AudioDownloadButton = ({ onDownload, isDownloading }: AudioDownloadButtonProps) => {
  const [pending, setPending] = React.useState(false);
  const mounted = React.useRef(true);
  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const busy = pending || Boolean(isDownloading);

  const handleClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (busy) return;
    setPending(true);
    try {
      await onDownload();
    } finally {
      if (mounted.current) setPending(false);
    }
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={handleClick}
            disabled={busy}
            aria-label={busy ? "Downloading" : "Download"}
            aria-busy={busy || undefined}
            className="shrink-0 size-[22px] flex items-center justify-center rounded-full bg-black/40 text-white hover:opacity-80 transition-opacity disabled:opacity-60"
          >
            {busy ? (
              <Loader2 className="size-3 animate-spin" aria-hidden="true" />
            ) : (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 3v12m0 0l-5-5m5 5l5-5M5 21h14" />
              </svg>
            )}
          </button>
        </TooltipTrigger>
        <TooltipContent>Download</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

export { AudioDownloadButton };

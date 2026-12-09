import { cn } from "../../../lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "../dropdown-menu";

interface AudioSpeedControlProps {
  rate: number;
  options: number[];
  /** Merged onto the portalled menu (not the trigger). */
  menuClassName?: string;
  onChange: (rate: number) => void;
}

const AudioSpeedControl = ({ rate, options, menuClassName, onChange }: AudioSpeedControlProps) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <button
        type="button"
        onClick={(e) => e.stopPropagation()}
        className="shrink-0 min-w-[34px] h-[22px] px-2 flex items-center justify-center rounded-full bg-black/40 hover:opacity-80 transition-opacity"
      >
        <span className="text-[11px] font-semibold text-white leading-none">
          {rate}x
        </span>
      </button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" className={cn("w-[160px]", menuClassName)}>
      <DropdownMenuLabel>Playback Speed</DropdownMenuLabel>
      <DropdownMenuRadioGroup
        value={String(rate)}
        onValueChange={(v) => onChange(Number(v))}
      >
        {options.map((s) => (
          <DropdownMenuRadioItem key={s} value={String(s)}>
            {s === 1 ? "1x (Normal)" : `${s}x`}
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </DropdownMenuContent>
  </DropdownMenu>
);

export { AudioSpeedControl };

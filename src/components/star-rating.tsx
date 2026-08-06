import { Star } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function StarRating({
  value,
  onChange,
  size = 20,
  label,
  readOnly = false,
}: {
  value: number;
  onChange?: (v: number) => void;
  size?: number;
  label?: string;
  readOnly?: boolean;
}) {
  const [hover, setHover] = useState(0);
  const display = hover || value;

  return (
    <div className="flex items-center gap-2">
      {label && <span className="w-36 text-[13px] text-muted-foreground">{label}</span>}
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            disabled={readOnly}
            onMouseEnter={() => !readOnly && setHover(n)}
            onMouseLeave={() => setHover(0)}
            onClick={() => onChange?.(n)}
            className={cn("transition-transform", !readOnly && "hover:scale-110")}
          >
            <Star
              style={{ width: size, height: size }}
              className={cn(
                "transition-colors",
                n <= display ? "fill-amber-400 text-amber-400" : "text-border",
              )}
            />
          </button>
        ))}
      </div>
      {value > 0 && (
        <span className="text-xs font-semibold tabular-nums text-muted-foreground">
          {value.toFixed(1)}
        </span>
      )}
    </div>
  );
}

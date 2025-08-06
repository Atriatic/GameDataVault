import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface StarRatingProps {
  rating: number;
  onRatingChange?: (rating: number) => void;
  size?: "sm" | "md" | "lg";
  readonly?: boolean;
  className?: string;
  "data-testid"?: string;
}

export default function StarRating({
  rating,
  onRatingChange,
  size = "md",
  readonly = false,
  className,
  "data-testid": dataTestId,
}: StarRatingProps) {
  const sizeClasses = {
    sm: "w-4 h-4",
    md: "w-5 h-5",
    lg: "w-8 h-8",
  };

  const handleClick = (starIndex: number) => {
    if (!readonly && onRatingChange) {
      onRatingChange(starIndex + 1);
    }
  };

  return (
    <div className={cn("flex items-center space-x-1", className)} data-testid={dataTestId}>
      {[0, 1, 2, 3, 4].map((starIndex) => {
        const filled = starIndex < rating;
        return (
          <button
            key={starIndex}
            type="button"
            onClick={() => handleClick(starIndex)}
            disabled={readonly}
            className={cn(
              "transition-colors",
              !readonly && "hover:text-yellow-400 cursor-pointer",
              readonly && "cursor-default"
            )}
            data-testid={`star-${starIndex + 1}`}
          >
            <Star
              className={cn(
                sizeClasses[size],
                filled
                  ? "text-yellow-400 fill-yellow-400"
                  : "text-gray-500"
              )}
            />
          </button>
        );
      })}
      {rating > 0 && (
        <span className="ml-2 text-sm text-[var(--steam-light)]">
          ({rating}/5)
        </span>
      )}
    </div>
  );
}
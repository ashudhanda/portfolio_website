
import { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface StarRatingProps {
  maxStars?: number;
  initialRating?: number;
  onChange?: (rating: number) => void;
  className?: string;
  onSave?: (rating: number) => Promise<void>;
}

/**
 * One-shot feedback widget: once a visitor rates, further clicks are
 * disabled and hover feedback is suppressed for that page load (the lock
 * lives in component state, so reloading the page re-arms the widget).
 * The rating is also persisted to localStorage under 'portfolioRating'
 * as a durable record of the visitor's vote; if `onSave` is provided the
 * value is also posted to the backend and a failed save clears the lock
 * so the visitor can retry. A widget mounted with an existing rating
 * (initialRating > 0, e.g. the already-rated view) starts locked so the
 * saved vote cannot be re-cast from the read-only display.
 */
const StarRating = ({
  maxStars = 5,
  initialRating = 0,
  onChange,
  className,
  onSave,
}: StarRatingProps) => {
  // Clamp caller-supplied values into range: a maxStars below 1 would
  // render an empty widget, and an initialRating above maxStars would
  // leave no star aria-checked (and persist an impossible vote).
  // Non-finite values need their own guard: Math.floor(NaN) is NaN and
  // Math.max(1, NaN) is NaN, so a NaN maxStars would render zero stars
  // and a NaN initialRating would leave rating stuck at NaN.
  const starCount = Number.isFinite(maxStars) ? Math.max(1, Math.floor(maxStars)) : 5;
  const clampedInitial = Number.isFinite(initialRating)
    ? Math.min(starCount, Math.max(0, Math.floor(initialRating)))
    : 0;
  const [rating, setRating] = useState(clampedInitial);
  const [hoverRating, setHoverRating] = useState(0);
  // Locked from the start when mounted with an existing rating, so the
  // already-rated display cannot cast a second vote.
  const [isRated, setIsRated] = useState(clampedInitial > 0);
  const [isSaving, setIsSaving] = useState(false);

  // A rating can arrive after mount (e.g. the parent loads the saved vote
  // from localStorage asynchronously): adopt it and lock the widget instead
  // of staying at the mount-time initialRating of 0. The isRated guard
  // keeps a vote the visitor just cast from being overwritten by a stale
  // prop.
  useEffect(() => {
    if (clampedInitial > 0 && !isRated) {
      setRating(clampedInitial);
      setIsRated(true);
    }
  }, [clampedInitial, isRated]);

  // Store a rating in local storage. Guarded: setItem throws in private
  // browsing mode and when storage is full, and a failed write must not
  // break the rating flow that already succeeded.
  const persistRating = (value: number) => {
    try {
      localStorage.setItem('portfolioRating', value.toString());
    } catch (error) {
      console.error('Could not persist rating to localStorage:', error);
    }
  };

  const handleRating = async (selectedRating: number) => {
    if (isRated || isSaving) return;

    setRating(selectedRating);
    setIsRated(true);
    onChange?.(selectedRating);

    if (onSave) {
      try {
        setIsSaving(true);
        await onSave(selectedRating);
        // Show thank you toast after successful save
        toast.success(`Thank you for rating ${selectedRating} stars!`, {
          description: "Your feedback has been recorded!",
          duration: 3000,
        });
        // Persist only after the save succeeded: on failure the lock is
        // released so the visitor can retry, and a vote that was never
        // saved must not sit in localStorage as if it had been.
        persistRating(selectedRating);
      } catch (error) {
        console.error("Error saving rating:", error);
        toast.error("Could not save your rating", {
          description: "Please try again later",
          duration: 3000,
        });
        // Allow retrying if saving failed, and clear the unsaved
        // selection so no star stays aria-checked for a vote that
        // was never recorded.
        setRating(0);
        setIsRated(false);
      } finally {
        setIsSaving(false);
      }
    } else {
      // Original behavior if no save function provided
      toast.success(`Thank you for rating ${selectedRating} stars!`, {
        description: "I appreciate your feedback!",
        duration: 3000,
      });
      persistRating(selectedRating);
    }
  };

  return (
    <div
      role="radiogroup"
      aria-label="Rate this portfolio"
      className={cn("flex items-center justify-center gap-1", className)}
    >
      {Array.from({ length: starCount }).map((_, index) => {
        const starValue = index + 1;
        const isActive = starValue <= (hoverRating || rating);

        return (
          <button
            key={`star-${index}`}
            type="button"
            className={cn(
              "transition-all transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background p-1 rounded-full",
              (isRated || isSaving) ? "cursor-default" : "cursor-pointer"
            )}
            onMouseEnter={() => !isRated && !isSaving && setHoverRating(starValue)}
            onMouseLeave={() => !isRated && !isSaving && setHoverRating(0)}
            onClick={() => handleRating(starValue)}
            disabled={isRated || isSaving}
            role="radio"
            aria-checked={starValue === rating}
            aria-label={`Rate ${starValue} star${starValue !== 1 ? 's' : ''}`}
          >
            <Star
              aria-hidden="true"
              className={cn(
                "transition-colors",
                isActive
                  ? "fill-primary text-primary"
                  : "fill-none text-muted-foreground hover:text-primary",
                isSaving && "opacity-50"
              )}
              size={24}
            />
          </button>
        );
      })}
      {isSaving && (
        <span className="ml-2 text-xs text-muted-foreground animate-pulse">
          Saving...
        </span>
      )}
    </div>
  );
};

export default StarRating;

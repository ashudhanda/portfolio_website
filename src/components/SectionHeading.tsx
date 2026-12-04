
import { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

interface SectionHeadingProps extends HTMLAttributes<HTMLDivElement> {
  title: string;
  subtitle?: string;
  centered?: boolean;
}

/**
 * Standard heading block used at the top of every portfolio section.
 * Renders a gradient-styled title with an optional centered subtitle;
 * pass `centered={false}` for left-aligned section headers and merge
 * extra Tailwind classes via `className` (all other div props spread through).
 */
const SectionHeading = ({ 
  title, 
  subtitle, 
  centered = true, 
  className, 
  ...props 
}: SectionHeadingProps) => {
  return (
    <div 
      className={cn(
        "mb-12", 
        centered && "text-center", 
        className
      )} 
      {...props}
    >
      <h2 className="text-3xl md:text-4xl font-bold">
        <span className="text-gradient">{title}</span>
      </h2>
      {subtitle && (
        // mx-auto only when centered: with centered={false} the title is
        // left-aligned, so a centred subtitle block would sit oddly
        // beside it.
        <p className={cn("mt-3 text-muted-foreground max-w-2xl", centered && "mx-auto")}>
          {subtitle}
        </p>
      )}
    </div>
  );
};

export default SectionHeading;

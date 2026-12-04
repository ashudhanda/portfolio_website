
import { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

interface SkillCardProps extends HTMLAttributes<HTMLDivElement> {
  name: string;
  icon: React.ReactNode;
}

/**
 * Compact skill card: centered icon above the skill name, with a subtle
 * lift + glow hover effect. Renders a plain div (not a button or link),
 * so it is presentational on its own; extra div props (including event
 * handlers and data attributes) spread through via `...props`.
 */
const SkillCard = ({ name, icon, className, ...props }: SkillCardProps) => {
  return (
    <div 
      className={cn(
        "flex flex-col items-center justify-center gap-3 p-4 rounded-xl transition-all duration-300",
        "hover:scale-105 hover:shadow-lg hover:shadow-primary/30",
        // No cursor-pointer: this card is presentational, not a button or
        // link, so it must not advertise clickability.
        "group bg-background/50 border border-primary/20",
        className
      )} 
      {...props}
    >
      <div className="text-3xl text-primary relative p-3 rounded-full bg-background">
        {/* Icon */}
        <div className="relative z-10 group-hover:scale-110 transform transition-transform duration-300">
          {icon}
        </div>
      </div>
      <h3 className="font-medium text-center text-sm sm:text-base group-hover:text-primary transition-colors">
        {name}
      </h3>
    </div>
  );
};

export default SkillCard;

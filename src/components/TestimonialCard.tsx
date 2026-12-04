
import { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';
import { Quote } from 'lucide-react';

interface TestimonialCardProps extends HTMLAttributes<HTMLDivElement> {
  content: string;
  author: string;
  role: string;
  avatarSrc?: string;
}

/**
 * Testimonial quote card: a large decorative quote mark, the testimonial
 * text, and an author row with a photo avatar or a colored initial fallback
 * plus name and role. Extra classes and div props merge/spread through.
 */
const TestimonialCard = ({ 
  content, 
  author, 
  role, 
  avatarSrc, 
  className, 
  ...props 
}: TestimonialCardProps) => {
  return (
    <div 
      className={cn(
        "p-6 rounded-xl glass flex flex-col h-full",
        className
      )} 
      {...props}
    >
      <div className="mb-4 text-primary">
        <Quote className="h-8 w-8 opacity-70" aria-hidden="true" />
      </div>
      
      <p className="flex-1 text-foreground/90 mb-6 text-lg">{content}</p>
      
      <div className="flex items-center gap-3">
        {avatarSrc ? (
          <img 
            src={avatarSrc} 
            alt={author} 
            loading="lazy"
            decoding="async"
            className="h-12 w-12 rounded-full object-cover"
          />
        ) : (
          // Decorative initial: the author name is announced right next to
          // it, so hide this letter from assistive tech.
          <div aria-hidden="true" className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
            {author.charAt(0).toUpperCase()}
          </div>
        )}
        
        <div>
          <p className="font-medium">{author}</p>
          <p className="text-sm text-muted-foreground">{role}</p>
        </div>
      </div>
    </div>
  );
};

export default TestimonialCard;

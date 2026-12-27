import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ExternalLink, Github } from 'lucide-react';

interface ProjectCardProps {
  title: string;
  description: string;
  imageSrc: string;
  tags: string[];
  liveDemoUrl?: string;
  githubUrl?: string;
  reversed?: boolean;
}

/**
 * Project card: two-column layout with text on one side and a screenshot on
 * the other. `reversed` flips the columns on md+ screens so adjacent cards
 * zig-zag; on mobile the image always renders first (order-1) above the text
 * regardless of `reversed`. Optional `liveDemoUrl`/`githubUrl` control
 * whether the demo and source buttons appear.
 */
const ProjectCard = ({
  title,
  description,
  imageSrc,
  tags,
  liveDemoUrl,
  githubUrl,
  reversed = false,
}: ProjectCardProps) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-12 items-center">
      <div className={cn(
        "order-2",
        reversed ? "md:order-1" : "md:order-2"
      )}>
        <h3 className="text-xl sm:text-2xl font-bold mb-3">{title}</h3>
        <p className="text-sm sm:text-base text-muted-foreground mb-4">{description}</p>
        
        {tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-6">
          {tags.map((tag, index) => (
            <span
              // Index suffix: the same tag can legitimately appear twice
              // (e.g. two "React" entries from API topics), and duplicate
              // keys make React reuse the wrong pill on re-render.
              key={`${tag}-${index}`}
              className="px-2 py-1 text-xs sm:text-sm bg-secondary rounded-full"
            >
              {tag}
            </span>
          ))}
        </div>
        )}

        {(liveDemoUrl || githubUrl) && (
        <div className="flex flex-wrap gap-4">
          {liveDemoUrl && (
            <Button asChild>
              <a href={liveDemoUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="mr-2 h-4 w-4" aria-hidden="true" />
                Live Demo
              </a>
            </Button>
          )}
          {githubUrl && (
            <Button variant="outline" asChild>
              <a href={githubUrl} target="_blank" rel="noopener noreferrer">
                <Github className="mr-2 h-4 w-4" aria-hidden="true" />
                Source Code
              </a>
            </Button>
          )}
        </div>
        )}
      </div>
      
      <div className={cn(
        "order-1 rounded-lg overflow-hidden border",
        reversed ? "md:order-2" : "md:order-1"
      )}>
        <img 
          src={imageSrc} 
          alt={`${title} project screenshot`} 
          loading="lazy"
          decoding="async"
          className="w-full h-auto object-cover aspect-[16/10] hover:scale-105 transition-transform duration-500"
        />
      </div>
    </div>
  );
};

export default ProjectCard;

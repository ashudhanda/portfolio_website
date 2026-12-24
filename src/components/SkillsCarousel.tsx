
import { useRef, useState, useEffect } from "react";
import SkillCard from "@/components/SkillCard";
import { useInView } from "react-intersection-observer";
import { useIsMobile } from "@/hooks/use-mobile";

interface SkillsCarouselProps {
  skillsData: {
    name: string;
    icon: React.ReactNode;
  }[];
}

/**
 * Horizontally auto-scrolling strip of skill cards.
 *
 * How it works: a requestAnimationFrame loop advances `scrollLeft` at a
 * device-dependent pace (faster on mobile) and snaps back to 0 when the end
 * is reached, creating a seamless infinite loop (the list is padded with a
 * few duplicated items so the wrap is invisible). Scrolling only runs while
 * the strip is in view, pauses on hover/touch, and resumes 1.5s after a
 * touch ends.
 *
 * @param props.skillsData - Ordered list of { name, icon } entries to display.
 */
const SkillsCarousel = ({ skillsData }: SkillsCarouselProps) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [autoScrollEnabled, setAutoScrollEnabled] = useState(true);
  const animationRef = useRef<number | null>(null);
  // Pending "resume after touch" timer, tracked so a fresh touch (or
  // unmount) can cancel it: an untracked timer fired 1.5s after the
  // previous touchend even if the visitor was touching again, and
  // restarted auto-scroll under their finger.
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearResumeTimer = () => {
    if (resumeTimerRef.current !== null) {
      clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
  };
  const { ref, inView } = useInView({ threshold: 0.1 });
  const isMobile = useIsMobile();
  // Auto-scrolling content must honour prefers-reduced-motion: visitors
  // who ask their OS for less motion get a still strip they can scroll
  // themselves. Tracked live so flipping the OS setting applies at once.
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(
    () => typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  useEffect(() => {
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setPrefersReducedMotion(mql.matches);
    onChange();
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);
  // Timestamp of the previous animation frame, for frame-rate
  // independent speed below.
  const lastFrameRef = useRef<number | null>(null);

  // Auto-scroll function with dynamic speed based on device. Speed is
  // in px/second scaled by the real frame gap: a fixed px/frame step
  // ran twice as fast on 120Hz screens as on 60Hz ones.
  const autoScroll = (timestamp: number) => {
    if (!containerRef.current || !autoScrollEnabled) return;

    const elapsed = lastFrameRef.current === null
      ? 0
      // Cap the gap so returning from a background tab (rAF paused)
      // does not lurch the strip forward in one frame.
      : Math.min(timestamp - lastFrameRef.current, 50);
    lastFrameRef.current = timestamp;
    // Scroll faster on mobile devices (60px/s vs 48px/s — the old
    // 1.0/0.8px-per-frame pace at 60fps).
    const speedPxPerSecond = isMobile ? 60 : 48;
    containerRef.current.scrollLeft += (speedPxPerSecond * elapsed) / 1000;
    
    // Reset scroll position when reaching the end for infinite scroll feel
    if (containerRef.current.scrollLeft >= containerRef.current.scrollWidth - containerRef.current.clientWidth - 5) {
      containerRef.current.scrollLeft = 0;
    }
    
    animationRef.current = requestAnimationFrame(autoScroll);
  };

  // Handle autoscroll
  const startAutoScroll = () => {
    if (inView && autoScrollEnabled && !prefersReducedMotion && !animationRef.current) {
      lastFrameRef.current = null;
      animationRef.current = requestAnimationFrame(autoScroll);
    }
  };

  const stopAutoScroll = () => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
    lastFrameRef.current = null;
  };

  // Pause scrolling on hover/touch
  const pauseAutoScroll = () => {
    clearResumeTimer();
    setAutoScrollEnabled(false);
  };
  const resumeAutoScroll = () => {
    setAutoScrollEnabled(true);
    startAutoScroll();
  };

  // Handle manual scrolling with touch
  const handleTouchStart = () => {
    pauseAutoScroll();
  };

  const handleTouchEnd = () => {
    // Add slight delay before resuming autoscroll; replace any timer
    // still pending from an earlier touchend.
    clearResumeTimer();
    resumeTimerRef.current = setTimeout(() => {
      resumeTimerRef.current = null;
      resumeAutoScroll();
    }, 1500);
  };

  // Start scrolling when in view
  useEffect(() => {
    if (inView && autoScrollEnabled && !prefersReducedMotion && !animationRef.current) {
      startAutoScroll();
    }

    return () => {
      stopAutoScroll();
    };
  }, [inView, autoScrollEnabled, isMobile, prefersReducedMotion]);

  // Ensure proper cleanup on component unmount
  useEffect(() => {
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      clearResumeTimer();
    };
  }, []);

  return (
    <div ref={ref} className="relative w-full overflow-hidden">
      {/* Fade gradients at the edges */}
      <div aria-hidden="true" className="absolute left-0 top-0 bottom-0 w-8 z-10 bg-gradient-to-r from-secondary/50 to-transparent pointer-events-none"></div>
      <div aria-hidden="true" className="absolute right-0 top-0 bottom-0 w-8 z-10 bg-gradient-to-l from-secondary/50 to-transparent pointer-events-none"></div>
      
      {/* Skills container with improved touch handling */}
      <div 
        ref={containerRef}
        className="flex overflow-x-auto scrollbar-none py-4 px-2 gap-4 snap-x"
        style={{ 
          WebkitOverflowScrolling: 'touch',
          scrollSnapType: 'x mandatory',
          // 'auto', not 'smooth': the rAF loop below sets scrollLeft every
          // frame, and with smooth scrolling each assignment starts a new
          // animation that never catches up — the strip crawls, and the
          // wrap-around reset to 0 visibly rewinds through every card
          // instead of snapping. Snapping still comes from scrollSnapType.
          scrollBehavior: 'auto'
        }}
        onMouseEnter={pauseAutoScroll}
        onMouseLeave={resumeAutoScroll}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        // A cancelled touch (incoming call, browser gesture taking over)
        // fires touchcancel instead of touchend; without this the strip
        // stayed paused for good.
        onTouchCancel={handleTouchEnd}
      >
        {/* Skills followed by duplicate skills for seamless loop */}
        {[...skillsData, ...skillsData.slice(0, 4)].map((skill, index) => (
          <div 
            key={`${skill.name}-${index}`} 
            className="flex-shrink-0 px-1 snap-start"
          >
            <SkillCard 
              name={skill.name}
              icon={skill.icon}
              className="w-[105px] min-w-[105px] sm:w-[150px] sm:min-w-[150px]"
            />
          </div>
        ))}
      </div>
    </div>
  );
};

export default SkillsCarousel;

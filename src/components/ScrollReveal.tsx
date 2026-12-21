
import { useEffect, useRef, useState, type ReactNode } from 'react';

interface ScrollRevealProps {
  /** Content to wrap and animate on scroll. */
  children: ReactNode;
  /** Extra classes appended to the wrapper div. */
  className?: string;
  /** IntersectionObserver visibility threshold before revealing (default 0.1). */
  threshold?: number;
  /** Delay in ms before the reveal starts once visible (default 0). */
  delay?: number;
  /** Direction the element slides in from (default 'up'). */
  direction?: 'up' | 'down' | 'left' | 'right';
  /** CSS transition duration in ms (default 800). */
  duration?: number;
  /** Reveal only the first time it enters the viewport (default true). */
  once?: boolean;
  /** IntersectionObserver root margin (default '0px 0px -100px 0px'). */
  rootMargin?: string;
  /** Skip the animation entirely (e.g. on low-end devices); renders a plain div. */
  disabled?: boolean;
}

/**
 * ScrollReveal wraps its children and plays a one-shot (by default) reveal
 * animation the first time the element scrolls into view, using
 * IntersectionObserver so nothing animates until it is actually visible.
 * It renders a plain div with no animation when `disabled` is true or the
 * user prefers reduced motion, keeping content accessible either way.
 */

const ScrollReveal = ({ 
  children, 
  className = '',
  threshold = 0.1,
  delay = 0,
  direction = 'up',
  duration = 800,
  once = true,
  rootMargin = '0px 0px -100px 0px',
  disabled = false
}: ScrollRevealProps) => {
  // Clamp numeric props to values the browser accepts: an
  // IntersectionObserver threshold outside [0, 1] (or NaN) makes the
  // constructor throw a RangeError and takes the whole section down,
  // and a NaN duration renders as the invalid "NaNms" transition.
  const safeThreshold = Number.isFinite(threshold) ? Math.min(1, Math.max(0, threshold)) : 0.1;
  const safeDelay = Number.isFinite(delay) ? Math.max(0, delay) : 0;
  const safeDuration = Number.isFinite(duration) ? Math.max(0, duration) : 800;
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isReducedMotion, setIsReducedMotion] = useState(false);
  // Timer id for the delayed reveal; kept so the timeout can be cleared if
  // the component unmounts (or the effect re-runs) before the delay fires.
  const revealTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  // Check for reduced motion preference
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setIsReducedMotion(mediaQuery.matches);
    
    const handleChange = () => setIsReducedMotion(mediaQuery.matches);
    mediaQuery.addEventListener('change', handleChange);
    
    return () => {
      mediaQuery.removeEventListener('change', handleChange);
    };
  }, []);
  
  useEffect(() => {
    // If animations are disabled or reduced motion preference, skip animation
    if (disabled || isReducedMotion) {
      setIsVisible(true);
      return;
    }
    
    const currentRef = ref.current;
    if (!currentRef) return;
    
    // Use the Intersection Observer API for better performance
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Only trigger animation when element enters viewport
        if (entry.isIntersecting && !isVisible) {
          // Schedule the delayed reveal only if none is already pending:
          // the observer can fire repeatedly while the element stays in
          // view, and each call would overwrite the stored timer id,
          // leaking the earlier timeout (it could no longer be cleared).
          // Only set once to avoid unnecessary rerenders. Keep the timer id
          // so unmounting before the delay fires never calls setState on an
          // unmounted component.
          if (!revealTimeoutRef.current) {
            revealTimeoutRef.current = setTimeout(() => {
              revealTimeoutRef.current = null;
              setIsVisible(true);
            }, safeDelay);
          }
        } else if (!entry.isIntersecting && !once) {
          // Element left before the delayed reveal fired: cancel the
          // pending reveal too, or it would pop in while off-screen
          // and the re-entry animation would never play.
          if (revealTimeoutRef.current) {
            clearTimeout(revealTimeoutRef.current);
            revealTimeoutRef.current = null;
          }
          if (isVisible) setIsVisible(false);
        }
      },
      {
        threshold: safeThreshold,
        rootMargin
      }
    );
    
    observer.observe(currentRef);
    
    return () => {
      if (revealTimeoutRef.current) {
        clearTimeout(revealTimeoutRef.current);
        revealTimeoutRef.current = null;
      }
      if (currentRef) {
        observer.unobserve(currentRef);
      }
    };
  }, [safeThreshold, safeDelay, isVisible, once, rootMargin, disabled, isReducedMotion]);
  
  // Define animation classes based on direction
  let animationClass = 'reveal-up';
  if (direction === 'down') animationClass = 'reveal-down';
  if (direction === 'left') animationClass = 'reveal-left';
  if (direction === 'right') animationClass = 'reveal-right';
  
  // If disabled or reduced motion preference, don't apply animation classes
  if (disabled || isReducedMotion) {
    return <div className={className}>{children}</div>;
  }
  
  return (
    <div
      ref={ref}
      className={`reveal ${animationClass} ${isVisible ? 'reveal-visible' : ''} ${className}`}
      style={{ 
        // willChange only while the reveal is still pending: keeping it
        // after the animation pins a compositing layer on every revealed
        // element for the rest of the page's life.
        willChange: isVisible ? undefined : 'opacity, transform',
        transitionDuration: `${safeDuration}ms`,
        // Use hardware acceleration for smoother animations
        transform: isVisible ? 'translate3d(0, 0, 0)' : undefined
      }}
    >
      {children}
    </div>
  );
};

export default ScrollReveal;

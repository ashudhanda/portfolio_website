import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import { ChevronUp } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useIsMobile } from '@/hooks/use-mobile';

// Import main sections directly
import HeroSection from '@/components/sections/HeroSection';

// Lazy load other sections for better performance
const AboutSection = lazy(() => import('@/components/sections/AboutSection'));
const CareerSection = lazy(() => import('@/components/sections/CareerSection'));
const SkillsSection = lazy(() => import('@/components/sections/SkillsSection'));
const EducationSection = lazy(() => import('@/components/sections/EducationSection'));
const ProjectsSection = lazy(() => import('@/components/sections/ProjectsSection'));
const BlogSection = lazy(() => import('@/components/sections/BlogSection'));
const TestimonialsSection = lazy(() => import('@/components/sections/TestimonialsSection'));
const TetrisSection = lazy(() => import('@/components/sections/TetrisSection'));
const ContactSection = lazy(() => import('@/components/sections/ContactSection'));
const RatingSection = lazy(() => import('@/components/sections/RatingSection'));
const NewsletterSection = lazy(() => import('@/components/sections/NewsletterSection'));

// Max retries/delay for scrolling to a hash target. Sections below the
// hero are lazy-loaded, so on a fresh load with a hash (e.g. /#projects)
// the target element does not exist yet when the first scroll attempt
// runs — retry until it mounts instead of silently staying at the top.
const HASH_SCROLL_MAX_ATTEMPTS = 8;
const HASH_SCROLL_RETRY_MS = 250;

/**
 * Scrolls to the element named by the current location hash, retrying
 * while lazy-loaded sections are still mounting. Uses getElementById
 * instead of querySelector: a bare "#" or a hash with selector-special
 * characters would make querySelector throw a SyntaxError; an id lookup
 * treats the text literally.
 */
function scrollToHash(): () => void {
  // Every timer this call schedules, so the caller can cancel the whole
  // retry chain: without cancellation a pending retry would still fire
  // after the visitor navigates away (or a newer hash supersedes this
  // one) and scroll a page that no longer shows the target section.
  const timers: number[] = [];
  const attempt = (n: number): void => {
    const hash = window.location.hash;
    if (hash.length <= 1) return;
    // The hash arrives percent-encoded, so an id with a space or other
    // reserved character would never match literally. A malformed
    // escape makes decodeURIComponent throw — fall back to the raw text.
    let id = hash.slice(1);
    try {
      id = decodeURIComponent(id);
    } catch {
      // keep the raw hash text
    }
    const element = document.getElementById(id);
    if (element) {
      // Small delay so the section's own mount/layout settles first.
      timers.push(window.setTimeout(() => {
        element.scrollIntoView({
          // Jump straight there for visitors who asked their OS for
          // reduced motion instead of animating the whole page past.
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
            ? 'auto'
            : 'smooth',
          block: 'start',
        });
      }, 100));
      return;
    }
    if (n < HASH_SCROLL_MAX_ATTEMPTS) {
      timers.push(window.setTimeout(() => attempt(n + 1), HASH_SCROLL_RETRY_MS));
    }
  };
  attempt(0);
  return () => timers.forEach((t) => window.clearTimeout(t));
}

// Loading component for suspense fallback
const SectionSkeleton = () => (
  <div className="w-full py-8 sm:py-16">
    <Skeleton className="w-[80%] h-8 mx-auto mb-4" />
    <Skeleton className="w-[60%] h-6 mx-auto mb-8" />
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 max-w-4xl mx-auto px-4">
      <Skeleton className="h-[150px] sm:h-[200px] w-full rounded-xl" />
      <Skeleton className="h-[150px] sm:h-[200px] w-full rounded-xl" />
    </div>
  </div>
);

const Index = () => {
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const isMobile = useIsMobile();
  // Guards the scroll handler so at most one rAF is pending at a time.
  const ticking = useRef(false);

  useEffect(() => {
    // Mark as loaded after a short delay to ensure smooth transitions
    const timer = setTimeout(() => {
      setIsLoaded(true);
    }, 100);
    
    const handleScroll = () => {
      // One rAF per scroll burst: without the guard every scroll event
      // queues its own frame, so a fast scroll schedules dozens of
      // redundant setShowScrollTop calls for the same paint.
      if (ticking.current) return;
      ticking.current = true;
      requestAnimationFrame(() => {
        setShowScrollTop(window.scrollY > 300);
        ticking.current = false;
      });
    };
    
    // Hash navigation: scroll to the section named by the hash, on load
    // and whenever the hash changes (scrollToHash retries while the
    // lazy-loaded sections are still mounting). A new hash cancels the
    // previous retry chain instead of letting two chains race.
    let cancelHashScroll = scrollToHash();
    const handleHashChange = () => {
      cancelHashScroll();
      cancelHashScroll = scrollToHash();
    };

    window.addEventListener('hashchange', handleHashChange);
    
    // Passive true improves scroll performance
    window.addEventListener('scroll', handleScroll, { passive: true });
    // Evaluate once on mount: a restored scroll position (back button,
    // reload mid-page) fires no scroll event, so the scroll-to-top
    // button stayed hidden until the visitor scrolled again.
    handleScroll();
    
    // Smooth-scroll in-page anchor jumps while the home page is mounted.
    // Restore the previous value on unmount: leaving 'smooth' behind
    // would make every later programmatic scroll (route changes, blog
    // pagination) animate instead of jumping straight to the top.
    const previousScrollBehavior = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = 'smooth';

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('hashchange', handleHashChange);
      cancelHashScroll();
      document.documentElement.style.scrollBehavior = previousScrollBehavior;
      clearTimeout(timer);
    };
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // The page scrolls on the window (not inside a ScrollArea viewport):
  // Navbar's scroll-spy/shrink, the scroll-to-top button and the
  // WhatsApp button's hide-on-scroll all read window.scrollY, and a
  // Radix ScrollArea viewport would trap the scroll inside itself and
  // leave window.scrollY at 0, silently disabling all of them. The
  // Blog pages already scroll on the window; the home page now matches.
  return (
    <div className={`flex flex-col min-h-screen w-full overflow-hidden transition-opacity duration-500 ${isLoaded ? 'opacity-100' : 'opacity-0'}`}>
      <Navbar />
        
      <main className="flex-1 w-full">
        {/* Hero section is not lazy loaded for immediate display */}
        <HeroSection />
        
        {/* Lazy-loaded sections with suspense fallbacks */}
        <Suspense fallback={<SectionSkeleton />}>
          <AboutSection />
        </Suspense>
        
        <Suspense fallback={<SectionSkeleton />}>
          <CareerSection />
        </Suspense>
        
        <Suspense fallback={<SectionSkeleton />}>
          <SkillsSection />
        </Suspense>
        
        <Suspense fallback={<SectionSkeleton />}>
          <EducationSection />
        </Suspense>

        <Suspense fallback={<SectionSkeleton />}>
          <TetrisSection />
        </Suspense>

        <Suspense fallback={<SectionSkeleton />}>
          <ProjectsSection />
        </Suspense>
        
        <Suspense fallback={<SectionSkeleton />}>
          <BlogSection />
        </Suspense>
        
        <Suspense fallback={<SectionSkeleton />}>
          <TestimonialsSection />
        </Suspense>

        <Suspense fallback={<SectionSkeleton />}>
          <ContactSection />
        </Suspense>
        
        <Suspense fallback={<SectionSkeleton />}>
          <NewsletterSection />
        </Suspense>
        
        <Suspense fallback={<SectionSkeleton />}>
          <RatingSection />
        </Suspense>
      </main>
      
      <Footer />
      
      {/* Scroll to top button - improved animation and mobile touch target */}
      <button
        onClick={scrollToTop}
        // When hidden the button is opacity-0 + pointer-events-none, but
        // that alone leaves it in the tab order — drop it out until it
        // is actually shown.
        tabIndex={showScrollTop ? 0 : -1}
        className={`fixed right-4 sm:right-6 bottom-20 sm:bottom-24 p-2 sm:p-3 rounded-full bg-primary text-white shadow-lg transition-all duration-300 z-40 ${
          showScrollTop ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-90 translate-y-4 pointer-events-none'
        }`}
        aria-label="Scroll to top"
        style={{ touchAction: 'manipulation' }}
      >
        <ChevronUp size={isMobile ? 22 : 18} aria-hidden="true" />
      </button>
      
      {/* WhatsApp Button */}
      <WhatsAppButton 
        phoneNumber="254798750585" 
        message="Hi Mwaki Denis👋! I saw your amazing✨ portfolio and I'm interested in working together🤝 on a project. When would be a good time to chat?"
      />
    </div>
  );
};

export default Index;

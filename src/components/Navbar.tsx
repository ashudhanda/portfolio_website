
import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu, X, Code, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import ThemeSwitcher from "./ThemeSwitcher";

/**
 * Fixed top navigation bar with scroll-spy section tracking.
 *
 * - Highlights the nav link whose section straddles a fixed line 150px from
 *   the top of the viewport (rechecked passively on scroll, plus once on
 *   mount).
 * - Shrinks and gains a blurred background once the page scrolls past 20px.
 * - On mobile, a hamburger toggle (with ThemeSwitcher beside it) expands a
 *   dropdown panel; the panel closes when a link is clicked or the window
 *   is resized back to desktop width.
 * - The "Blog" link routes to /blog via react-router; the rest are plain
 *   in-page anchors.
 */
interface NavLink {
  name: string;
  href: string;
}

/**
 * Returns true when the given nav link matches the currently active section.
 * In-page anchors compare against scroll-spy state; the Blog link is a real
 * route rather than an anchor, so it compares against the current pathname
 * (read via useLocation, so navigating Home <-> Blog updates the highlight
 * even when no scroll event fires).
 */
const isLinkActive = (link: NavLink, activeSection: string, pathname: string): boolean =>
  link.href === "/blog"
    // A blog post page (/blog/:id) is still the Blog section.
    ? pathname === "/blog" || pathname.startsWith("/blog/")
    : link.href.replace("/#", "") === activeSection;

// aria-current token for an active link: "page" for the Blog route, which
// is a real document, and "location" for in-page anchors, which point at
// a spot inside the current page.
const ariaCurrentFor = (link: NavLink, active: boolean): "page" | "location" | undefined =>
  !active ? undefined : link.href === "/blog" ? "page" : "location";

const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState("");
  // Reactive pathname for the Blog link's active state (see isLinkActive).
  const { pathname } = useLocation();
  const navigate = useNavigate();

  // Section links are plain <a href="/#..."> anchors so the browser fires
  // a hashchange that Index's scrollToHash listens for — but from any other
  // page (/blog, /blog/:id) that anchor is a full document navigation: the
  // app reloads and the 5s splash screen plays before the section is
  // reached. From off-home pages, navigate client-side instead; Index
  // mounts fresh and its hash effect scrolls to the section. On the home
  // page itself the default anchor behaviour is kept: a client-side
  // navigate to the same path would not fire hashchange, so nothing
  // would scroll.
  const handleSectionClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    // Ctrl/cmd/shift/middle-click means "open in a new tab/window": let
    // the browser do that instead of hijacking it into a same-tab route
    // change.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    if (pathname !== "/") {
      e.preventDefault();
      navigate(href);
    }
  };

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
      
      // Identify which section is currently in view
      const sections = [
        "home", "about", "career", "skills", 
        "education", "projects", "blog", 
        "testimonials", "contact"
      ];
      
      const currentSection = sections.find(section => {
        const element = document.getElementById(section);
        if (!element) return false;
        
        const rect = element.getBoundingClientRect();
        return rect.top <= 150 && rect.bottom >= 150;
      });
      
      // Clear the highlight when no section straddles the line (footer,
      // gaps between sections, or another route where these ids do not
      // exist) instead of leaving the last section lit up — on /blog
      // that meant two links carried aria-current at once.
      setActiveSection(currentSection ?? "");
    };
    
    window.addEventListener("scroll", handleScroll, { passive: true });
    // Call once to set initial active section
    handleScroll();
    
    return () => window.removeEventListener("scroll", handleScroll);
    // Re-run on route change: navigating to /blog fires no scroll event,
    // so without this the home scroll-spy state survived onto that page.
  }, [pathname]);

  // Close menu when clicking a link on mobile
  // Functional update: the toggle can fire twice in quick succession
  // (double-tap), and reading isMenuOpen directly would use a stale value.
  const toggleMenu = () => setIsMenuOpen((prev) => !prev);
  const closeMenu = () => setIsMenuOpen(false);

  // Close menu when window is resized to desktop size
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768 && isMenuOpen) {
        setIsMenuOpen(false);
      }
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isMenuOpen]);

  // Close the mobile menu with Escape: keyboard users otherwise have no
  // way to dismiss the panel without tabbing back to the toggle button.
  // Only listening while the menu is open keeps the handler out of the
  // way on desktop and when the panel is already closed.
  useEffect(() => {
    if (!isMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMenuOpen]);

  const navLinks: NavLink[] = [
    { name: "Home", href: "/#home" },
    { name: "About", href: "/#about" },
    { name: "Career", href: "/#career" },
    { name: "Skills", href: "/#skills" },
    { name: "Education", href: "/#education" },
    { name: "Projects", href: "/#projects" },
    { name: "Blog", href: "/blog" },
    { name: "Testimonials", href: "/#testimonials" },
    { name: "Contact", href: "/#contact" },
  ];

  return (
    <header 
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled 
          ? "py-2 bg-background/80 backdrop-blur-lg shadow-sm" 
          : "py-3 bg-transparent"
      }`}
    >
      <div className="container flex items-center justify-between px-4 mx-auto max-w-[1400px]">
        <Link 
          to="/" 
          // `group` powers the logo halo's group-hover:opacity-100 /
          // group-hover:duration-200 below; without it those classes
          // never fire and the hover effect is dead.
          className="group font-heading text-lg sm:text-xl font-bold flex items-center gap-2"
          onClick={closeMenu}
        >
          {/* Logo mark: gradient halo + icon, readable in light and dark modes */}
          <div className="relative flex items-center">
            <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-purple-400 rounded-lg blur opacity-75 group-hover:opacity-100 transition duration-1000 group-hover:duration-200 animate-gradient-shift"></div>
            <div className="relative flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 bg-background rounded-lg ring-1 ring-gray-400/50 dark:ring-white/50 overflow-hidden">
              <Code className="text-primary w-5 h-5 sm:w-6 sm:h-6 z-10" aria-hidden="true" />
              <Sparkles className="absolute text-primary/90 w-6 h-6 sm:w-8 sm:h-8 animate-pulse-slow" aria-hidden="true" />
              <div className="absolute inset-0 bg-gradient-to-br from-indigo-600/40 to-purple-500/40 animate-pulse"></div>
            </div>
            <span className="ml-2 font-extrabold tracking-tight text-sm sm:text-base">
              <span className="text-foreground bg-clip-text">Mwaki</span>
              <span className="text-foreground bg-clip-text">Denis</span>
            </span>
          </div>
        </Link>
        
        {/* Desktop Nav */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-4 lg:gap-8">
          <ul className="flex items-center gap-3 lg:gap-6">
            {navLinks.map((link) => {
              const isActive = isLinkActive(link, activeSection, pathname);
                
              return (
                <li key={link.name}>
                  {link.href.startsWith('/') && !link.href.includes('#') ? (
                    <Link 
                      to={link.href} 
                      aria-current={ariaCurrentFor(link, isActive)}
                      className={`text-sm font-medium transition-colors relative after:absolute after:bottom-0 after:left-0 after:h-[2px] after:bg-primary after:transition-all ${
                        isActive 
                          ? "text-foreground after:w-full" 
                          : "text-foreground/80 hover:text-foreground after:w-0 hover:after:w-full"
                      }`}
                    >
                      {link.name}
                    </Link>
                  ) : (
                    <a 
                      href={link.href}
                      onClick={(e) => handleSectionClick(e, link.href)}
                      aria-current={ariaCurrentFor(link, isActive)}
                      className={`text-sm font-medium transition-colors relative after:absolute after:bottom-0 after:left-0 after:h-[2px] after:bg-primary after:transition-all ${
                        isActive 
                          ? "text-foreground after:w-full" 
                          : "text-foreground/80 hover:text-foreground after:w-0 hover:after:w-full"
                      }`}
                    >
                      {link.name}
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
          <ThemeSwitcher />
        </nav>
        
        {/* Mobile Menu Button */}
        <div className="flex items-center gap-2 md:hidden">
          <ThemeSwitcher />
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={toggleMenu}
            className="md:hidden h-9 w-9"
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-nav"
          >
            {isMenuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </Button>
        </div>
      </div>
      
      {/* Mobile dropdown menu panel */}
      <div
        id="mobile-nav"
        className={`md:hidden fixed top-[52px] left-0 right-0 bg-background/95 backdrop-blur-lg shadow-md transition-all duration-300 z-50 ${
          isMenuOpen ? "max-h-[80vh] opacity-100 visible" : "max-h-0 opacity-0 invisible"
        }`}
      >
        <nav aria-label="Mobile" className="container py-4 px-4">
          <ul className="flex flex-col gap-1">
            {navLinks.map((link) => {
              const isActive = isLinkActive(link, activeSection, pathname);
              
              return (
                <li key={link.name}>
                  {link.href.startsWith('/') && !link.href.includes('#') ? (
                    <Link 
                      to={link.href} 
                      aria-current={ariaCurrentFor(link, isActive)}
                      className={`block py-3 px-4 rounded-lg transition-all ${
                        isActive ? "bg-primary/10 text-foreground font-medium" : "text-foreground/80 hover:bg-background hover:text-foreground"
                      }`}
                      onClick={closeMenu}
                    >
                      {link.name}
                    </Link>
                  ) : (
                    <a
                      href={link.href}
                      // One handler for both jobs: this anchor previously
                      // declared onClick twice, so only closeMenu ran and
                      // the cross-page section navigation never fired
                      // from the mobile menu.
                      onClick={(e) => { handleSectionClick(e, link.href); closeMenu(); }}
                      aria-current={ariaCurrentFor(link, isActive)}
                      className={`block py-3 px-4 rounded-lg transition-all ${
                        isActive ? "bg-primary/10 text-foreground font-medium" : "text-foreground/80 hover:bg-background hover:text-foreground"
                      }`}
                    >
                      {link.name}
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
};

export default Navbar;

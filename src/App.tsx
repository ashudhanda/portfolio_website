import { useState, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import Index from "./pages/Index";
import Blog from "./pages/Blog";
import BlogPost from "./pages/BlogPost";
import NotFound from "./pages/NotFound";
import { ChatProvider } from "./components/chat/ChatProvider";
import LoadingScreen from "./components/LoadingScreen";

// Module-level client: created once for the app lifetime, not inside App,
// so re-renders never discard the cache and refetch every query.
const queryClient = new QueryClient();

/**
 * Scrolls to the top whenever the route changes: react-router keeps the
 * scroll position across navigations, so opening a blog post from a
 * scrolled-down list would otherwise land mid-page. Skipped when the new
 * URL carries a hash — /#section deep-links are handled by Index's
 * scrollToHash instead, and scrolling to top first would fight it.
 */
function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) {
      // 'instant', not the default: the home page sets
      // scroll-behavior: smooth on <html> while mounted, and a plain
      // scrollTo(0, 0) would inherit it and visibly animate the jump
      // to the top of the new page instead of landing there.
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, [pathname, hash]);

  return null;
}

const App = () => {
  // Skip the splash entirely for reduced-motion visitors: it is five
  // seconds of animation they explicitly asked their OS to avoid, and
  // it delays the actual content for no functional reason.
  const [isLoading, setIsLoading] = useState(
    () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  // Branded splash screen: shows LoadingScreen for a fixed 5s so the
  // intro animation always completes before the site renders, regardless
  // of how fast assets load. Not a real data-loading gate.
  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 5000);
    return () => clearTimeout(timer);
  }, []);

  if (isLoading) return <LoadingScreen />;

  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          {/* Outer wrapper preventing overflow */}
          <div className="w-full max-w-full overflow-x-hidden relative">
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <ScrollToTop />
              <ChatProvider>
                {/* Responsive container: prevents any child element from exceeding viewport */}
                <div className="w-full max-w-[100vw] mx-auto px-4 sm:px-6 lg:px-8">
                  <Routes>
                    <Route path="/" element={<Index />} />
                    <Route path="/blog" element={<Blog />} />
                    <Route path="/blog/:id" element={<BlogPost />} />
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </div>
              </ChatProvider>
            </BrowserRouter>
          </div>
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
};

export default App;

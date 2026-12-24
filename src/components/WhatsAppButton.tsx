
import { MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState, useEffect, useRef } from "react";

interface WhatsAppButtonProps {
  phoneNumber: string;
  message?: string;
}

/**
 * Floating WhatsApp button fixed at the bottom-left of the page.
 *
 * Hides while the visitor scrolls down and reappears on scroll up (or near
 * the top of the page). A small "Chat directly with me on WhatsApp!" bubble
 * fades in two seconds after mount; both bubble and button open a
 * pre-filled wa.me chat link in a new tab when clicked.
 *
 * @param props.phoneNumber - Phone number used to build the wa.me link.
 * @param props.message - Pre-filled greeting message, URL-encoded into the link.
 */
const WhatsAppButton = ({ 
  phoneNumber, 
  message = "Hi Mwaki Denis! I love your portfolio and would like to discuss a potential project. Are you available?",
}: WhatsAppButtonProps) => {
  const [isVisible, setIsVisible] = useState(true);
  // Ref, not state: the last scroll position is only read inside the scroll
  // handler, so keeping it in state re-subscribed the scroll listener (and
  // re-created the bubble timer) on every scroll event.
  const lastScrollYRef = useRef(0);
  const [showBubble, setShowBubble] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      // Hide the button when scrolling down, show when scrolling up
      const currentScrollY = window.scrollY;
      setIsVisible(currentScrollY <= 300 || currentScrollY < lastScrollYRef.current);
      lastScrollYRef.current = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    // Start from the real position: on a scroll-restored reload the
    // button showed (and the first scroll-up comparison used 0) until
    // the visitor scrolled.
    lastScrollYRef.current = window.scrollY;
    setIsVisible(window.scrollY <= 300);

    // Show the bubble after 2 seconds
    const bubbleTimer = setTimeout(() => {
      setShowBubble(true);
    }, 2000);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      clearTimeout(bubbleTimer);
    };
  }, []);

  const handleClick = () => {
    // wa.me only accepts digits in international format (no "+", spaces,
    // or dashes), so strip anything else from the phoneNumber prop —
    // "+254 798-750-585" would otherwise produce a broken link.
    // Also drop a leading "00" international prefix: wa.me wants the
    // country code bare ("2547..."), and "002547..." does not resolve.
    const digitsOnly = phoneNumber.replace(/\D/g, '').replace(/^00/, '');
    if (!digitsOnly) return;
    const whatsappUrl = `https://wa.me/${digitsOnly}?text=${encodeURIComponent(message)}`;
    // "noopener,noreferrer" so the opened wa.me tab cannot reach back to
    // this page through window.opener (reverse tabnabbing).
    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="fixed left-6 bottom-6 z-50 flex items-end gap-3">
      {/* Text bubble - clickable like the round button (opens the same WhatsApp chat).
          role="button" + tabIndex + key handler make it keyboard-operable
          (Enter/Space). Its accessible name differs from the round button's so
          screen readers announce two distinct controls. */}
      <div 
        role="button"
        // When the bubble is hidden it is opacity-0 + pointer-events-none,
        // but that alone leaves it in the tab order — keyboard users could
        // tab to an invisible control, so drop it out until it shows.
        tabIndex={showBubble && isVisible ? 0 : -1}
        aria-hidden={!(showBubble && isVisible)}
        onClick={handleClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleClick();
          }
        }}
        aria-label="Open a WhatsApp chat"
        className={cn(
          "max-w-[200px] bg-white dark:bg-gray-800 p-3 rounded-xl shadow-md text-sm transition-all duration-300 relative cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700",
          // The bubble hides with the button on scroll-down; before, it
          // stayed floating (and tabbable) after the button vanished.
          showBubble && isVisible ? "opacity-100 translate-x-0" : "opacity-0 translate-x-[-20px] pointer-events-none"
        )}
      >
        <p className="dark:text-white">Chat directly with me on WhatsApp! <span className="text-[blue] dark:text-[lightblue]">✓</span></p>
        <div className="absolute bottom-3 right-[-8px] w-4 h-4 bg-white dark:bg-gray-800 transform rotate-45"></div>
      </div>
      
      <div className="relative">
        <button
          onClick={handleClick}
          // Same as the bubble above: a hidden (opacity-0) button must not
          // stay tabbable while scrolled down.
          tabIndex={isVisible ? 0 : -1}
          className={cn(
            "p-3.5 rounded-full bg-[#25D366] text-black shadow-lg transition-all duration-300 flex items-center justify-center",
            "hover:scale-110 animate-bounce-slow",
            isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 pointer-events-none"
          )}
          aria-label="Chat on WhatsApp"
        >
          <MessageCircle size={24} className="fill-white" aria-hidden="true" />
          <span className="absolute top-0 right-0 flex h-3 w-3" aria-hidden="true">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-white"></span>
          </span>
        </button>
      </div>
    </div>
  );
};

export default WhatsAppButton;

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, ArrowRight } from "lucide-react";
import { Drawer, DrawerContent, DrawerTitle, DrawerDescription } from "@/components/ui/drawer";
import ChatMessage, { ChatMessageProps } from "./ChatMessage";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface ChatWidgetProps {
  isOpen: boolean;
  onClose: () => void;
}

// Conversation flow and persona structure
type ConversationStep = {
  id: string;
  messages?: ChatMessageProps[];
  options?: {
    text: string;
    nextId: string;
  }[];
  inputRequired?: boolean;
  onInput?: (input: string) => string | null;
  gif?: string;
};

const CONVERSATION_STEPS: Record<string, ConversationStep> = {
  "start": {
    id: "start",
    messages: [
      {
        content: "Hello there! 👋",
        timestamp: new Date(),
        sender: "admin",
        status: "read",
      },
      {
        content: "I'm DenisBot, Denis Mwaki's personal AI assistant. Good to see you... uhmm",
        timestamp: new Date(),
        sender: "admin",
        status: "read",
      },
      {
        content: "What's your name? 😅",
        timestamp: new Date(),
        sender: "admin",
        status: "read",
      }
    ],
    inputRequired: true,
    onInput: (name) => {
      if (name.trim()) {
        return "profile-created";
      }
      return null;
    }
  },
  "profile-created": {
    id: "profile-created",
    messages: [
      {
        content: "Great to meet you! I hope you feel right at home. 🤗",
        timestamp: new Date(),
        sender: "admin",
        status: "read",
      },
      {
        content: "So which mode shall we explore?",
        timestamp: new Date(),
        sender: "admin",
        status: "read",
      }
    ],
    options: [
      { text: "Story Mode", nextId: "story-mode" },
      { text: "Sandbox Mode", nextId: "sandbox-mode" },
      { text: "Action Mode", nextId: "action-mode" },
      { text: "Website Pricing", nextId: "pricing-mode" },
      { text: "End Conversation", nextId: "end-conversation" },
    ]
  },
  "story-mode": {
    id: "story-mode",
    messages: [
      {
        content: "What side of Denis Mwaki's life would you like us to discuss?",
        timestamp: new Date(),
        sender: "admin",
        status: "read",
      }
    ],
    options: [
      { text: "General Life ♻", nextId: "general-life" },
      { text: "Professional Life ⬆", nextId: "professional-life" },
      { text: "Romantic Life ❤", nextId: "romantic-life" },
      { text: "Go Back ↩", nextId: "profile-created" },
    ]
  },
  "romantic-life": {
    id: "romantic-life",
    messages: [],
    gif: "/RomanticLaugh.gif",
    options: [
      { text: "Nice Try! 😄", nextId: "try-again" },
    ]
  },
  "try-again": {
    id: "try-again",
    messages: [
      {
        content: "Okay you've had your fun, be serious now. 🧍🏿‍♀️",
        timestamp: new Date(),
        sender: "admin",
        status: "read",
      },
      {
        content: "What side of Denis Mwaki's life would you like us to discuss?",
        timestamp: new Date(),
        sender: "admin",
        status: "read",
      }
    ],
    options: [
      { text: "General Life ♻", nextId: "general-life" },
      { text: "Professional Life ⬆", nextId: "professional-life" },
      { text: "Romantic Life ❤", nextId: "romantic-life" },
      { text: "Go Back ↩", nextId: "profile-created" },
    ]
  },
  "general-life": {
    id: "general-life",
    messages: [
      {
        content: "Denis Mwaki is passionate about technology and innovation. Outside of work, he enjoys exploring new tech trends, contributing to open source projects, and sharing knowledge with the tech community.",
        timestamp: new Date(),
        sender: "admin",
        status: "read",
      },
      {
        content: "Would you like to know more?",
        timestamp: new Date(),
        sender: "admin",
        status: "read",
      }
    ],
    options: [
      { text: "Yes absolutely!", nextId: "general-life-more" },
      { text: "No, That's enough", nextId: "story-mode" },
    ]
  },
  // The steps above are the full flow; an option pointing at a step
  // not defined here gets the not-built-yet fallback in goToNextStep().
};

// CONVERSATION_STEPS is built once at module load, so its messages'
// timestamps are the page-load time. Clone them with a fresh timestamp
// when they are actually shown, or a chat opened an hour later greets
// the visitor with an hour-old clock time.
const withFreshTimestamps = (messages: ChatMessageProps[]): ChatMessageProps[] =>
  messages.map((message) => ({ ...message, timestamp: new Date() }));

const ChatWidget = ({ isOpen, onClose }: ChatWidgetProps) => {
  const [messages, setMessages] = useState<ChatMessageProps[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [currentStep, setCurrentStep] = useState("start");
  const [showOptions, setShowOptions] = useState(false);
  const [userName, setUserName] = useState("");
  const [showGif, setShowGif] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();
  // Pending step-transition timers, tracked so they can be cancelled when
  // the chat closes: without this, a 500ms "not built yet" / next-step
  // timer fired after close would append messages to a closed chat, which
  // the visitor then finds waiting on reopen.
  const pendingTimersRef = useRef<number[]>([]);
  // True while a step transition is waiting on its 500ms timer. The
  // option buttons stay visible during that window, so without this
  // guard a double-click (or a second name submit) ran goToNextStep
  // twice and appended the same bot messages twice.
  const transitioningRef = useRef(false);
  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      pendingTimersRef.current = pendingTimersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    pendingTimersRef.current.push(id);
  };

  // Drop any pending step-transition timers when the chat closes: a
  // closed chat must not keep talking.
  useEffect(() => {
    if (!isOpen) {
      pendingTimersRef.current.forEach((id) => window.clearTimeout(id));
      pendingTimersRef.current = [];
      // The pending transition was just cancelled, so release its lock
      // too — otherwise the reopened chat would ignore every click.
      transitioningRef.current = false;
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      const initialStep = CONVERSATION_STEPS[currentStep];
      if (initialStep.messages) {
        setMessages(withFreshTimestamps(initialStep.messages));
      }
      setShowOptions(!!initialStep.options && !initialStep.inputRequired);
      if (initialStep.gif) {
        setShowGif(initialStep.gif);
      }
    }
  }, [isOpen, messages.length]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    }
  }, [messages, isOpen, showOptions, showGif]);

  const goToNextStep = (nextStepId: string) => {
    if (transitioningRef.current) return;
    transitioningRef.current = true;
    const step = CONVERSATION_STEPS[nextStepId];
    if (!step) {
      // Some options point at steps that were never defined (e.g.
      // "general-life-more", "sandbox-mode"): without a fallback the click
      // silently does nothing. Echo the visitor's choice, then say so.
      const option = CONVERSATION_STEPS[currentStep]?.options?.find(opt => opt.nextId === nextStepId);
      if (option) {
        const userMessage: ChatMessageProps = {
          content: option.text,
          timestamp: new Date(),
          sender: "user",
          status: "delivered"
        };
        setMessages(prev => [...prev, userMessage]);
      }
      later(() => {
        transitioningRef.current = false;
        setMessages(prev => [...prev, {
          content: "That part of the tour isn't built yet — pick another option and I'll keep going!",
          timestamp: new Date(),
          sender: "admin",
          status: "read",
        }]);
      }, 500);
      return;
    }

    setCurrentStep(nextStepId);

    const option = CONVERSATION_STEPS[currentStep]?.options?.find(opt => opt.nextId === nextStepId);
    if (option) {
      const userMessage: ChatMessageProps = {
        content: option.text,
        timestamp: new Date(),
        sender: "user",
        status: "delivered"
      };
      setMessages(prev => [...prev, userMessage]);
    }

    if (step.messages && step.messages.length > 0) {
      later(() => {
        transitioningRef.current = false;
        setMessages(prev => [...prev, ...withFreshTimestamps(step.messages!)]);
        setShowOptions(!!step.options && !step.inputRequired);
      }, 500);
    } else {
      // No delayed messages (e.g. the gif step): options are usable
      // right away, so the transition lock ends here.
      transitioningRef.current = false;
      setShowOptions(!!step.options && !step.inputRequired);
    }

    if (step.gif) {
      setShowGif(step.gif);
    } else {
      setShowGif(null);
    }

    // NOTE: no section-navigation branches here — the "goto-*" step ids
    // are not defined in CONVERSATION_STEPS, so goToNextStep() returns
    // early for them above and any such branch would be unreachable.
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    // Blank or whitespace-only input advances nothing: the "start" step's
    // onInput() returns null for it, so without this guard a blank message
    // would be posted and a "Welcome,   !" toast shown for no reason.
    // Trim once and use the trimmed value everywhere below: the raw
    // input put "  Ashu  " in the bubble and "Welcome,   Ashu  !" in
    // the toast.
    const trimmedMessage = newMessage.trim();
    if (!trimmedMessage) return;
    // A name submit already in flight (its goToNextStep is queued):
    // a second submit in that window would post the name twice.
    if (transitioningRef.current) return;

    const userMessage: ChatMessageProps = {
      content: trimmedMessage,
      timestamp: new Date(),
      sender: "user",
      status: "sending"
    };

    setMessages(prev => [...prev, userMessage]);
    setNewMessage("");
    setIsSending(true);

    try {
      const currentStepData = CONVERSATION_STEPS[currentStep];

      if (currentStep === "start") {
        setUserName(trimmedMessage);
        toast.success(`Welcome, ${trimmedMessage}!`);
      }

      let nextStepId = null;
      if (currentStepData.onInput) {
        nextStepId = currentStepData.onInput(trimmedMessage);
      }

      setMessages(prev =>
        prev.map(msg =>
          msg === userMessage ? { ...msg, status: "delivered" } : msg
        )
      );

      if (nextStepId) {
        transitioningRef.current = true;
        later(() => {
          transitioningRef.current = false;
          goToNextStep(nextStepId!);
        }, 500);
      }

    } catch (error) {
      setMessages(prev =>
        prev.map(msg =>
          msg === userMessage ? { ...msg, status: "error" } : msg
        )
      );
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Drawer open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DrawerContent className={cn(
        "h-[70vh] sm:h-[600px] max-w-md mx-auto rounded-t-xl",
        isMobile ? "w-full" : "w-[400px] fixed bottom-0 left-4 sm:left-6"
      )}>
        <div className="flex flex-col h-full">
          {/* Radix dialogs need a title (and description) for screen
              readers; the visible header below is not wired up as one. */}
          <DrawerTitle className="sr-only">Chat with DenisBot</DrawerTitle>
          <DrawerDescription className="sr-only">
            Guided chat about Denis Mwaki and his work.
          </DrawerDescription>
          <div className="p-4 border-b flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="relative">
                <div className="h-10 w-10 rounded-full overflow-hidden">
                  <img src="/20240814_132224.jpg" alt="Denis Mwaki" className="h-full w-full object-cover" />
                </div>
                <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-green-500 border-2 border-background"></span>
              </div>
              <div>
                <h3 className="font-medium">DenisBot</h3>
                <p className="text-xs text-muted-foreground">Denis Mwaki's personal assistant</p>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4" role="log" aria-live="polite" aria-label="Chat messages">
            {messages.map((message, index) => (
              <ChatMessage key={index} {...message} />
            ))}

            {showGif && (
              <div className="flex justify-center my-4 animate-fade-in">
                <img 
                  src={showGif} 
                  alt="Chat Animation" 
                  className="rounded-lg max-w-full max-h-48 object-contain" 
                />
              </div>
            )}

            {showOptions && CONVERSATION_STEPS[currentStep].options && (
              <div className="flex flex-col gap-2 mt-4 animate-fade-in">
                {CONVERSATION_STEPS[currentStep].options!.map((option, index) => (
                  <Button
                    key={index}
                    onClick={() => goToNextStep(option.nextId)}
                    variant="outline"
                    className="justify-start hover:bg-primary/10 transition-all"
                  >
                    {option.text} 
                    {!option.text.includes("Go Back") && <ArrowRight className="ml-auto" aria-hidden="true" />}
                  </Button>
                ))}
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {CONVERSATION_STEPS[currentStep].inputRequired && (
            <form onSubmit={handleSendMessage} className="p-4 border-t">
              <div className="flex gap-2">
                <Input
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type your message..."
                  aria-label="Your name"
                  autoComplete="name"
                  enterKeyHint="send"
                  maxLength={80}
                  disabled={isSending}
                  className="flex-1"
                />
                <Button
                  type="submit"
                  size="icon"
                  aria-label="Send message"
                  disabled={isSending || !newMessage.trim()}
                >
                  <Send className="h-5 w-5" aria-hidden="true" />
                </Button>
              </div>
            </form>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
};

export default ChatWidget;

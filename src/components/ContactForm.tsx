
import { FormEvent, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Send } from 'lucide-react';

// Formspree endpoint that receives contact submissions (submissions arrive
// as email to the site owner; no backend of our own is involved).
const FORMSPREE_ENDPOINT = "https://formspree.io/f/mrbpogeb";

// How long a submission may take before it is aborted (see handleSubmit).
const SUBMIT_TIMEOUT_MS = 15000;

/**
 * Contact form that posts submissions to Formspree via fetch.
 *
 * On success it shows a confirmation toast and resets the fields; on failure
 * it shows an error toast. The submit button is disabled while a request is
 * in flight to prevent double submissions. The request aborts after
 * SUBMIT_TIMEOUT_MS so a hung connection cannot leave the button disabled
 * forever — the visitor gets a timeout toast instead.
 */
const ContactForm = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    // HTML `required` still accepts whitespace-only input, so trim first
    // and reject the submission before any network request is made.
    const trimmed = {
      name: formData.name.trim(),
      email: formData.email.trim(),
      subject: formData.subject.trim(),
      message: formData.message.trim(),
    };
    if (!trimmed.name || !trimmed.email || !trimmed.subject || !trimmed.message) {
      toast.error('Please fill in all fields', {
        description: 'Fields cannot contain only spaces.',
      });
      return;
    }
    setFormData(trimmed);

    setIsSubmitting(true);
    
    // AbortSignal.timeout is missing in older Safari (< 16) and some
    // in-app webviews, where calling it would throw before the request
    // is even sent. Fall back to an AbortController + timer there.
    const timeoutController = new AbortController();
    const timeoutId = typeof AbortSignal.timeout === 'function'
      ? null
      : setTimeout(() => timeoutController.abort(), SUBMIT_TIMEOUT_MS);
    const signal = typeof AbortSignal.timeout === 'function'
      ? AbortSignal.timeout(SUBMIT_TIMEOUT_MS)
      : timeoutController.signal;

    try {
      const response = await fetch(FORMSPREE_ENDPOINT, {
        method: 'POST',
        body: JSON.stringify(trimmed),
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        },
        // Abort a hung submission instead of leaving the button disabled
        // forever; the TimeoutError branch below explains it to the visitor.
        signal,
      });
      
      if (response.ok) {
        toast.success('Message sent successfully!', {
          description: 'Thanks for reaching out. I\'ll get back to you shortly.'
        });
        setFormData({
          name: '',
          email: '',
          subject: '',
          message: ''
        });
      } else {
        toast.error('Failed to send message', {
          description: 'Please try again or contact me directly via email.'
        });
      }
    } catch (err) {
      // A timeout is the visitor's connection, not a broken form — say so
      // instead of the generic error.
      // The AbortController fallback aborts with AbortError, while
      // AbortSignal.timeout rejects with TimeoutError — treat both as
      // the same "took too long" case for the visitor.
      if (err instanceof DOMException && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
        toast.error('Message took too long to send', {
          description: 'Please check your connection and try again.'
        });
      } else {
        toast.error('Something went wrong', {
          description: 'Please try again or contact me directly via email.'
        });
      }
    } finally {
      if (timeoutId !== null) clearTimeout(timeoutId);
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} aria-busy={isSubmitting} className="glass p-4 sm:p-6 rounded-xl">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <div className="space-y-2">
          <label htmlFor="name" className="text-sm font-medium">
            Name
          </label>
          <Input
            id="name"
            name="name"
            autoComplete="name"
            value={formData.name}
            onChange={handleChange}
            // Fields lock while a submission is in flight: edits made
            // during the request would otherwise be wiped by the
            // success reset (or silently differ from what was sent).
            disabled={isSubmitting}
            required
            placeholder="Your name"
            // Length caps keep oversized submissions from ever reaching
            // Formspree, whose payload limits would reject them with a
            // generic error; email uses the 254-char RFC maximum.
            maxLength={100}
          />
        </div>
        
        <div className="space-y-2">
          <label htmlFor="email" className="text-sm font-medium">
            Email
          </label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={formData.email}
            onChange={handleChange}
            disabled={isSubmitting}
            required
            placeholder="Your email"
            maxLength={254}
          />
        </div>
      </div>
      
      <div className="space-y-2 mb-4">
        <label htmlFor="subject" className="text-sm font-medium">
          Subject
        </label>
        <Input
          id="subject"
          name="subject"
          value={formData.subject}
          onChange={handleChange}
          disabled={isSubmitting}
          required
          placeholder="Subject"
          maxLength={200}
        />
      </div>
      
      <div className="space-y-2 mb-6">
        <label htmlFor="message" className="text-sm font-medium">
          Message
        </label>
        <Textarea
          id="message"
          name="message"
          value={formData.message}
          onChange={handleChange}
          disabled={isSubmitting}
          required
          placeholder="Your message"
          rows={4}
          className="resize-none"
          maxLength={5000}
        />
      </div>
      
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? (
          "Sending message..."
        ) : (
          <>
            Send Message
            <Send className="ml-2 h-4 w-4" aria-hidden="true" />
          </>
        )}
      </Button>
    </form>
  );
};

export default ContactForm;

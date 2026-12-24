
import { useState, useEffect, useRef } from "react";
import ScrollReveal from "@/components/ScrollReveal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useToast } from "@/hooks/use-toast";
import { Mail } from "lucide-react";

const formSchema = z.object({
  // Trim first: "  a@b.com " pasted from somewhere is a valid address,
  // and a name of two spaces is not a name.
  email: z.string().trim().email({
    message: "Please enter a valid email address.",
  }),
  name: z.string().trim().min(2, {
    message: "Name must be at least 2 characters.",
  }),
});

const NewsletterSection = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  // Holds the simulated-submit timer so it can be cancelled if the visitor
  // navigates away mid-submit; otherwise the delayed toast + form.reset()
  // would fire after unmount.
  const submitTimerRef = useRef<number | null>(null);
  // Synchronous in-flight flag: the disabled button stops clicks, but
  // pressing Enter inside an input resubmits the form while a submit is
  // pending, which queued a second timer (and a second toast).
  const submittingRef = useRef(false);

  useEffect(() => {
    return () => {
      if (submitTimerRef.current !== null) {
        window.clearTimeout(submitTimerRef.current);
      }
    };
  }, []);
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: "",
      name: "",
    },
  });

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setIsSubmitting(true);

    // Simulate API request delay
    submitTimerRef.current = window.setTimeout(() => {
      submitTimerRef.current = null;
      submittingRef.current = false;
      toast({
        title: "Subscription successful!",
        description: `Thanks, ${values.name}! You've been added to the newsletter list.`,
        duration: 5000,
      });
      
      form.reset();
      setIsSubmitting(false);
    }, 1500);
  };

  return (
    <section id="newsletter" className="py-16 bg-primary/5">
      <div className="container px-4 mx-auto">
        <ScrollReveal>
          <div className="max-w-3xl mx-auto text-center">
            <div className="flex justify-center mb-6">
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Mail className="h-6 w-6 text-primary" aria-hidden="true" />
              </div>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">Stay Updated</h2>
            <p className="text-muted-foreground mb-8">
              Subscribe to my newsletter to receive updates on my latest projects, blog posts, and industry insights.
            </p>
            
            <div className="max-w-md mx-auto">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input 
                            placeholder="Your name"
                            aria-label="Your name"
                            autoComplete="name"
                            disabled={isSubmitting}
                            {...field}
                            className="h-12"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input 
                            placeholder="Your email address"
                            aria-label="Your email address"
                            autoComplete="email"
                            type="email"
                            disabled={isSubmitting}
                            {...field}
                            className="h-12"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <Button 
                    type="submit" 
                    className="w-full h-12"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "Subscribing..." : "Subscribe"}
                  </Button>
                </form>
              </Form>
              <p className="text-xs text-muted-foreground mt-4">
                I respect your privacy. Unsubscribe at any time.
              </p>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
};

export default NewsletterSection;

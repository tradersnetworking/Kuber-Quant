import { Link } from "wouter";
import { ArrowLeft, Mail, MessageCircle } from "lucide-react";
import { BrandMark } from "@/components/brand/BrandMark";
import { LanguageSelector } from "@/components/layout/LanguageSelector";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Card, CardContent } from "@/components/ui/card";
import { useSiteBranding } from "@/hooks/use-site-branding";

export default function ContactPage() {
  const branding = useSiteBranding();

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      <nav className="sticky top-0 z-50 border-b border-border dark:border-white/10 bg-background/95 backdrop-blur-md pt-[env(safe-area-inset-top,0px)]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-3 min-w-0">
          <BrandMark href="/" titleSize="md" className="shrink-0 min-w-0" branding={branding} />
          <div className="flex items-center gap-2 shrink-0">
            <LanguageSelector compact />
            <ThemeToggle />
            <Link
              href="/"
              className="flex items-center gap-1.5 text-xs sm:text-sm text-muted-foreground hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" />
              <span>Back to Home</span>
            </Link>
          </div>
        </div>
      </nav>

      <div className="border-b border-border dark:border-white/10 bg-gradient-to-b from-amber-500/5 to-transparent">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 min-w-0">
          <p className="text-xs sm:text-sm text-amber-600 dark:text-amber-400 font-medium uppercase tracking-wider mb-3">
            Contact
          </p>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-4 break-words">Contact Kuber Quant</h1>
          <p className="text-muted-foreground text-sm sm:text-base leading-relaxed max-w-3xl">
            Reach support for account questions, platform access, and general enquiries. Trading involves risk of loss.
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 min-w-0 pb-[max(2rem,env(safe-area-inset-bottom))] space-y-4">
        <Card className="border-border">
          <CardContent className="p-5 sm:p-6 flex items-start gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0">
              <Mail className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2 className="font-semibold text-sm sm:text-base">Email</h2>
              <a href="mailto:support@kuberquant.com" className="text-sm text-amber-700 dark:text-amber-400 hover:underline break-all">
                support@kuberquant.com
              </a>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardContent className="p-5 sm:p-6 flex items-start gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
              <MessageCircle className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2 className="font-semibold text-sm sm:text-base">Telegram</h2>
              <a
                href="https://t.me/KuberQuantSupport"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-amber-700 dark:text-amber-400 hover:underline break-all"
              >
                https://t.me/KuberQuantSupport
              </a>
            </div>
          </CardContent>
        </Card>

        <p className="text-sm text-muted-foreground leading-relaxed pt-2">
          Signed-in clients can also open support from the dashboard. Public policies are linked from the homepage, including the{" "}
          <Link href="/risk-disclosure" className="text-amber-700 dark:text-amber-400 hover:underline">
            risk disclosure
          </Link>
          ,{" "}
          <Link href="/privacy-policy" className="text-amber-700 dark:text-amber-400 hover:underline">
            privacy policy
          </Link>
          , and{" "}
          <Link href="/about" className="text-amber-700 dark:text-amber-400 hover:underline">
            about page
          </Link>
          .
        </p>
      </div>
    </div>
  );
}

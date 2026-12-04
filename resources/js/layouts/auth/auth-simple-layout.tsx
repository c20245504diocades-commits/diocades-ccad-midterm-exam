import AppLogoIcon from '@/components/app-logo-icon';
import { Card, CardContent } from '@/components/ui/card';
import { Coffee, Sparkles } from 'lucide-react';

interface AuthLayoutProps {
    children: React.ReactNode;
    name?: string;
    title?: string;
    description?: string;
}

export default function AuthSimpleLayout({ children, title, description }: AuthLayoutProps) {
    const heading = title?.toLowerCase() ?? '';
    const eyebrow = heading.includes('create')
        ? 'Join the team'
        : heading.includes('forgot') || heading.includes('reset')
          ? 'Account recovery'
          : heading.includes('verify')
            ? 'One last step'
            : 'GoodCoffee account';

    return (
        <main className="bg-background flex min-h-svh min-w-[1056px] items-center justify-center p-4 sm:p-8">
            <Card className="grid min-h-[620px] w-[1024px] shrink-0 grid-cols-[0.9fr_1.1fr] overflow-hidden rounded-3xl border-[#e7e0d5] shadow-xl shadow-[#5b4835]/[0.08]">
                <section className="relative flex flex-col justify-between overflow-hidden bg-[#493627] p-10 text-[#fbf6ed]">
                    <div className="absolute -top-20 -right-20 size-80 rounded-full border border-white/10" />
                    <div className="absolute top-12 -right-8 size-56 rounded-full border border-white/10" />
                    <div className="absolute right-8 bottom-16 size-64 rounded-full bg-[#9a6f42]/20 blur-2xl" />

                    <div className="relative z-10 flex items-center gap-3">
                        <span className="grid size-11 place-items-center rounded-xl bg-[#f4d9ae] text-[#493627]">
                            <AppLogoIcon className="size-6" />
                        </span>
                        <span>
                            <span className="block font-serif text-lg font-bold">GoodCoffee</span>
                            <span className="text-[10px] font-medium tracking-[0.18em] text-[#d3c4b1] uppercase">Coffee house</span>
                        </span>
                    </div>

                    <div className="relative z-10 max-w-sm">
                        <span className="mb-5 grid size-14 place-items-center rounded-2xl border border-white/15 bg-white/10 text-[#f4d9ae]">
                            <Coffee className="size-7" />
                        </span>
                        <p className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-[0.18em] text-[#e2bd8c] uppercase">
                            <Sparkles className="size-3.5" /> Good coffee, thoughtfully served
                        </p>
                        <h2 className="font-serif text-4xl leading-tight font-semibold">Your daily ritual, made simple.</h2>
                        <p className="mt-4 text-sm leading-6 text-[#ded3c5]">
                            Sign in to manage your shop, serve your regulars, and keep every cup moving.
                        </p>
                    </div>

                    <p className="relative z-10 text-xs text-[#b8a895]">Made with care, every time.</p>
                </section>

                <section className="flex items-center justify-center p-12">
                    <CardContent className="w-full max-w-sm p-0">
                        <div className="mb-7 space-y-2">
                            <p className="text-xs font-semibold tracking-[0.16em] text-[#9a6f42] uppercase">{eyebrow}</p>
                            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
                            <p className="text-muted-foreground text-sm leading-6">{description}</p>
                        </div>
                        {children}
                    </CardContent>
                </section>
            </Card>
        </main>
    );
}

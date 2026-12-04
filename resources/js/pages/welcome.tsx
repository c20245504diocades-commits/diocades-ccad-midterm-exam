import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, Coffee, CupSoda, Heart, Leaf, LogOut, Sparkles } from 'lucide-react';

const highlights = [
    { title: 'Thoughtfully sourced', detail: 'Quality ingredients, chosen with care.', icon: Leaf },
    { title: 'Made just for you', detail: 'A drink for every mood and moment.', icon: CupSoda },
    { title: 'Your neighborhood cup', detail: 'Good coffee, warm company, always.', icon: Heart },
];

export default function Welcome() {
    const { auth } = usePage<SharedData>().props;

    return (
        <>
            <Head title="Welcome to GoodCoffee" />
            <main className="bg-background min-h-screen overflow-hidden">
                <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
                    <Link href="/" className="flex items-center gap-3">
                        <span className="bg-primary text-primary-foreground grid size-10 place-items-center rounded-xl">
                            <Coffee className="size-5" />
                        </span>
                        <span>
                            <span className="block font-serif text-lg leading-tight font-bold">GoodCoffee</span>
                            <span className="text-muted-foreground text-[10px] font-medium tracking-[0.16em] uppercase">Coffee house</span>
                        </span>
                    </Link>
                    <nav className="flex items-center gap-2">
                        {auth.user ? (
                            <>
                                <Button variant="ghost" asChild>
                                    <Link href={route('dashboard')}>Dashboard</Link>
                                </Button>
                                <Button asChild>
                                    <Link href="/">
                                        Open POS <ArrowRight />
                                    </Link>
                                </Button>
                                <Button variant="outline" asChild>
                                    <Link href={route('logout')} method="post" as="button">
                                        <LogOut /> Log out
                                    </Link>
                                </Button>
                            </>
                        ) : (
                            <>
                                <Button variant="ghost" asChild>
                                    <Link href={route('login')}>Log in</Link>
                                </Button>
                                <Button asChild>
                                    <Link href={route('register')}>
                                        Create account <ArrowRight />
                                    </Link>
                                </Button>
                            </>
                        )}
                    </nav>
                </header>

                <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-12 sm:px-8 md:py-20 lg:grid-cols-[1.05fr_0.95fr]">
                    <div className="max-w-2xl">
                        <Badge variant="secondary" className="mb-6 gap-1.5 rounded-full px-3 py-1 text-[#76583a]">
                            <Sparkles className="size-3.5" /> A little ritual, a lot of care
                        </Badge>
                        <h1 className="font-serif text-5xl leading-[1.05] font-semibold tracking-tight sm:text-6xl lg:text-7xl">
                            Make room for <span className="text-[#9a6f42] italic">something good.</span>
                        </h1>
                        <p className="text-muted-foreground mt-6 max-w-lg text-base leading-7 sm:text-lg">
                            Your neighborhood coffee house for slow mornings, familiar faces, and cups made exactly the way you like them.
                        </p>
                        <div className="mt-8 flex flex-wrap gap-3">
                            <Button size="lg" asChild>
                                <Link href="/">
                                    Explore the menu <ArrowRight />
                                </Link>
                            </Button>
                            {!auth.user && (
                                <Button size="lg" variant="outline" asChild>
                                    <Link href={route('login')}>Staff sign in</Link>
                                </Button>
                            )}
                        </div>
                        <div className="text-muted-foreground mt-9 flex items-center gap-2 text-sm">
                            <span className="flex -space-x-2">
                                {['bg-[#c79a6e]', 'bg-[#8c7358]', 'bg-[#d5b894]'].map((color, index) => (
                                    <span key={index} className={`border-background grid size-7 place-items-center rounded-full border-2 ${color}`}>
                                        <Coffee className="size-3 text-white" />
                                    </span>
                                ))}
                            </span>
                            <span>Small batch. Big comfort.</span>
                        </div>
                    </div>

                    <Card className="relative mx-auto w-full max-w-xl overflow-hidden rounded-[2rem] border-[#e7e0d5] bg-[#eee6da] shadow-lg shadow-[#5b4835]/10">
                        <CardContent className="relative flex min-h-[390px] items-center justify-center p-8 sm:min-h-[480px]">
                            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_55%_45%,rgba(255,255,255,0.65),transparent_58%)]" />
                            <div className="absolute top-8 left-8 size-16 rounded-full border border-[#6b4c32]/10" />
                            <div className="absolute right-10 bottom-10 size-28 rounded-full border border-[#6b4c32]/10" />
                            <div className="relative grid size-64 place-items-center rounded-full bg-[#d9c2a6] shadow-inner sm:size-80">
                                <div className="grid size-48 place-items-center rounded-full border border-white/60 bg-[#f7f1e8] shadow-xl sm:size-60">
                                    <div className="relative grid size-32 place-items-center rounded-full bg-[#6b4c32] text-[#f4d9ae] shadow-inner sm:size-40">
                                        <Coffee className="size-16 stroke-[1.2] sm:size-20" />
                                        <span className="absolute -top-2 -right-2 grid size-10 place-items-center rounded-full bg-white text-[#9a6f42] shadow-md">
                                            <Sparkles className="size-5" />
                                        </span>
                                    </div>
                                </div>
                            </div>
                            <div className="absolute right-4 bottom-8 rounded-2xl border border-white/70 bg-white/85 px-4 py-3 shadow-lg backdrop-blur sm:right-8">
                                <p className="font-serif text-sm font-semibold">Your daily favorite</p>
                                <p className="text-muted-foreground mt-0.5 text-xs">Poured fresh, every time</p>
                            </div>
                        </CardContent>
                    </Card>
                </section>

                <section className="border-border/70 border-t bg-white/60">
                    <div className="mx-auto grid max-w-7xl gap-4 px-5 py-8 sm:grid-cols-3 sm:px-8 sm:py-10">
                        {highlights.map(({ title, detail, icon: Icon }) => (
                            <div key={title} className="flex items-start gap-4 rounded-2xl p-4">
                                <span className="bg-primary/10 text-primary grid size-10 shrink-0 place-items-center rounded-xl">
                                    <Icon className="size-5" />
                                </span>
                                <div>
                                    <h2 className="text-sm font-semibold">{title}</h2>
                                    <p className="text-muted-foreground mt-1 text-sm">{detail}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
                <footer className="text-muted-foreground px-5 py-6 text-center text-xs">
                    GoodCoffee · Made with care, every time.
                </footer>
            </main>
        </>
    );
}

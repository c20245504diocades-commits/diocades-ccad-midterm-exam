import { Coffee } from 'lucide-react';

export default function AppLogo() {
    return (
        <div className="flex min-w-0 items-center gap-2.5">
            <div className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-9 items-center justify-center rounded-xl">
                <Coffee className="size-5" />
            </div>
            <div className="grid min-w-0 flex-1 text-left text-sm">
                <span className="truncate leading-none font-semibold">GoodCoffee</span>
                <span className="text-sidebar-foreground/65 mt-1 truncate text-[10px] font-medium tracking-[0.14em] uppercase">Coffee house</span>
            </div>
        </div>
    );
}

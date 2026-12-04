import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { Link, usePage } from '@inertiajs/react';
import { KeyRound, Sun, UserRound } from 'lucide-react';

const settingsItems = [
    { title: 'Profile', description: 'Name and email', url: '/settings/profile', icon: UserRound },
    { title: 'Password', description: 'Login security', url: '/settings/password', icon: KeyRound },
    { title: 'Appearance', description: 'Theme preferences', url: '/settings/appearance', icon: Sun },
];

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
    const currentPath = usePage().url.split('?')[0];

    return (
        <main className="flex flex-1 flex-col gap-6 p-4 md:gap-8 md:p-8">
            <header className="space-y-1">
                <p className="text-muted-foreground text-xs font-semibold tracking-[0.16em] uppercase">Your workspace</p>
                <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
                <p className="text-muted-foreground text-sm">Manage your profile, security, and preferences.</p>
            </header>

            <div className="grid items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
                <Card className="overflow-hidden">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-base">Account</CardTitle>
                        <CardDescription>Personalize your workspace</CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-1 p-3 pt-0">
                        {settingsItems.map((item) => {
                            const active = currentPath === item.url;
                            const Icon = item.icon;

                            return (
                                <Link
                                    key={item.url}
                                    href={item.url}
                                    prefetch
                                    aria-current={active ? 'page' : undefined}
                                    className={cn(
                                        'flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors',
                                        active ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-muted',
                                    )}
                                >
                                    <Icon className="size-4 shrink-0" />
                                    <span className="min-w-0">
                                        <span className="block text-sm font-medium">{item.title}</span>
                                        <span className={cn('block text-xs', active ? 'text-primary-foreground/70' : 'text-muted-foreground')}>
                                            {item.description}
                                        </span>
                                    </span>
                                </Link>
                            );
                        })}
                    </CardContent>
                </Card>

                <Card className="min-w-0">
                    <CardContent className="space-y-8 p-5 sm:p-7">{children}</CardContent>
                </Card>
            </div>
        </main>
    );
}

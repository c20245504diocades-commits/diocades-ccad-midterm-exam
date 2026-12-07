import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { Coffee, ExternalLink, Receipt, ShoppingBag, Wallet } from 'lucide-react';

type Summary = {
    todaySales: number;
    todayOrders: number;
    menuItems: number;
};

type WeeklySale = { label: string; date: string; sales: number };
type TopItem = { name: string; quantity: number; revenue: number };
type RecentTransaction = {
    id: number;
    receipt_code: string;
    customer_type: string;
    payment_channel: string;
    total_paid: string;
    created_at: string;
    cashier: { id: number; name: string } | null;
    items: { quantity: number; beverage: { name: string } | null }[];
};

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Dashboard', href: '/dashboard' }];
const currency = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });
const dateTime = new Intl.DateTimeFormat('en-PH', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

function formatCurrency(value: number | string) {
    return currency.format(Number(value));
}

export default function Dashboard({
    today,
    summary,
    weeklySales,
    topItems,
    recentTransactions,
}: {
    today: string;
    summary: Summary;
    weeklySales: WeeklySale[];
    topItems: TopItem[];
    recentTransactions: RecentTransaction[];
}) {
    const maxSales = Math.max(...weeklySales.map((day) => day.sales), 1);
    const todayLabel = new Intl.DateTimeFormat('en-PH', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date());
    const metrics = [
        { label: "Today's sales", value: formatCurrency(summary.todaySales), detail: 'Revenue collected today', icon: Wallet },
        { label: 'Orders today', value: summary.todayOrders.toLocaleString(), detail: 'Completed transactions', icon: ShoppingBag },
        { label: 'Menu items', value: summary.menuItems.toLocaleString(), detail: 'Drinks in your menu', icon: Coffee },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Dashboard" />
            <main className="bg-background flex flex-1 flex-col gap-6 p-4 md:gap-8 md:p-8">
                <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div className="space-y-1">
                        <p className="text-muted-foreground text-sm font-medium">GOODCOFFEE · OVERVIEW</p>
                        <h1 className="text-3xl font-semibold tracking-tight">Good day, team.</h1>
                        <p className="text-muted-foreground">Here&apos;s what&apos;s happening at your coffee house.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        <span className="text-muted-foreground text-sm">{todayLabel}</span>
                        <Button asChild>
                            <Link href="/">
                                <ShoppingBag />
                                Open point of sale
                            </Link>
                        </Button>
                    </div>
                </header>

                <section aria-label="Today's business summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {metrics.map(({ label, value, detail, icon: Icon }) => (
                        <Card key={label}>
                            <CardContent className="flex items-start justify-between gap-4 p-5">
                                <div className="space-y-1">
                                    <p className="text-muted-foreground text-sm font-medium">{label}</p>
                                    <p className="text-2xl font-semibold tracking-tight">{value}</p>
                                    <p className="text-muted-foreground text-xs">{detail}</p>
                                </div>
                                <span className="bg-primary/10 text-primary grid size-10 shrink-0 place-items-center rounded-lg">
                                    <Icon className="size-5" />
                                </span>
                            </CardContent>
                        </Card>
                    ))}
                </section>

                <section className="grid gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(280px,1fr)]">
                    <Card>
                        <CardHeader className="flex-row items-start justify-between space-y-0">
                            <div className="space-y-1.5">
                                <CardTitle className="text-lg">Sales overview</CardTitle>
                                <CardDescription>Your revenue over the last seven days</CardDescription>
                            </div>
                            <Badge variant="secondary">Last 7 days</Badge>
                        </CardHeader>
                        <CardContent>
                            <div className="grid h-56 grid-cols-7 items-end gap-3 border-b pb-2 sm:gap-5">
                                {weeklySales.map((day) => {
                                    const height = day.sales > 0 ? Math.max((day.sales / maxSales) * 100, 8) : 3;
                                    const isToday = day.date === today;

                                    return (
                                        <div key={day.date} className="flex h-full flex-col items-center justify-end gap-2">
                                            <div className="text-muted-foreground min-h-4 text-center text-[10px]">
                                                {day.sales > 0 ? formatCurrency(day.sales) : ''}
                                            </div>
                                            <div
                                                aria-label={`${day.label}: ${formatCurrency(day.sales)}`}
                                                title={`${day.label}: ${formatCurrency(day.sales)}`}
                                                className={`w-full max-w-12 rounded-t-md transition-colors ${isToday ? 'bg-primary' : 'bg-primary/20 hover:bg-primary/40'}`}
                                                style={{ height: `${height}%` }}
                                            />
                                            <span className={`text-xs ${isToday ? 'text-foreground font-semibold' : 'text-muted-foreground'}`}>
                                                {day.label}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                            <p className="text-muted-foreground mt-3 text-xs">Daily totals are based on completed transactions.</p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex-row items-start justify-between space-y-0">
                            <div className="space-y-1.5">
                                <CardTitle className="text-lg">Best sellers</CardTitle>
                                <CardDescription>Most popular drinks, all time</CardDescription>
                            </div>
                            <span className="bg-primary/10 text-primary grid size-9 place-items-center rounded-lg">
                                <Coffee className="size-4" />
                            </span>
                        </CardHeader>
                        <CardContent>
                            {topItems.length > 0 ? (
                                <div className="space-y-5">
                                    {topItems.map((item, index) => {
                                        const maxQuantity = Math.max(...topItems.map((entry) => Number(entry.quantity)), 1);

                                        return (
                                            <div key={item.name} className="space-y-2">
                                                <div className="flex items-center justify-between gap-3 text-sm">
                                                    <span className="flex min-w-0 items-center gap-2 font-medium">
                                                        <span className="text-muted-foreground w-4 text-xs">
                                                            {String(index + 1).padStart(2, '0')}
                                                        </span>
                                                        <span className="truncate">{item.name}</span>
                                                    </span>
                                                    <span className="text-muted-foreground shrink-0 text-xs">{item.quantity} sold</span>
                                                </div>
                                                <div className="bg-muted h-1.5 overflow-hidden rounded-full">
                                                    <div
                                                        className="bg-primary h-full rounded-full"
                                                        style={{ width: `${(Number(item.quantity) / maxQuantity) * 100}%` }}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="text-muted-foreground flex min-h-44 flex-col items-center justify-center text-center">
                                    <Coffee className="mb-3 size-8 opacity-40" />
                                    <p className="text-sm font-medium">No sales yet</p>
                                    <p className="mt-1 text-xs">Popular drinks will appear here after your first sale.</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </section>

                <Card>
                    <CardHeader className="flex-row items-center justify-between space-y-0">
                        <div className="space-y-1.5">
                            <CardTitle className="text-lg">Recent transactions</CardTitle>
                            <CardDescription>Your latest completed orders</CardDescription>
                        </div>
                    </CardHeader>
                    <CardContent>
                        {recentTransactions.length > 0 ? (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[760px] text-sm">
                                    <thead>
                                        <tr className="text-muted-foreground border-b text-left text-xs">
                                            <th className="pb-3 font-medium">Order</th>
                                            <th className="pb-3 font-medium">Receipt</th>
                                            <th className="pb-3 font-medium">Cashier</th>
                                            <th className="pb-3 font-medium">Customer</th>
                                            <th className="pb-3 font-medium">Payment</th>
                                            <th className="pb-3 text-right font-medium">Total</th>
                                            <th className="pb-3 text-right font-medium">Time</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {recentTransactions.map((transaction) => (
                                            <tr key={transaction.id} className="border-b last:border-0">
                                                <td className="py-3.5 font-medium">
                                                    {transaction.items
                                                        .map((item) => `${item.quantity} × ${item.beverage?.name ?? 'Beverage'}`)
                                                        .join(', ')}
                                                </td>
                                                <td className="py-3.5 font-medium">{transaction.receipt_code}</td>
                                                <td className="text-muted-foreground py-3.5">{transaction.cashier?.name ?? '—'}</td>
                                                <td className="py-3.5">
                                                    <Badge variant="secondary">{transaction.customer_type}</Badge>
                                                </td>
                                                <td className="text-muted-foreground py-3.5">{transaction.payment_channel}</td>
                                                <td className="py-3.5 text-right font-medium">{formatCurrency(transaction.total_paid)}</td>
                                                <td className="text-muted-foreground py-3.5 text-right">
                                                    {dateTime.format(new Date(transaction.created_at))}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="text-muted-foreground flex min-h-40 flex-col items-center justify-center text-center">
                                <Receipt className="mb-3 size-8 opacity-40" />
                                <p className="text-sm font-medium">No transactions yet</p>
                                <p className="mt-1 text-xs">Your completed orders will show up here.</p>
                                <Button variant="outline" size="sm" className="mt-4" asChild>
                                    <Link href="/">
                                        Start a sale
                                        <ExternalLink />
                                    </Link>
                                </Button>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </main>
        </AppLayout>
    );
}

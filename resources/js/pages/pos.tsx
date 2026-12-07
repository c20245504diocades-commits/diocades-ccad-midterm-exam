import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Coffee, Minus, Pencil, Plus, Search, ShoppingBag, Sparkles, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';

type Beverage = {
    id: number;
    name: string;
    category: string;
    description: string | null;
    unit_price: string;
};

type AddOn = { id: number; name: string; price: string };
type CustomerType = { id: number; name: string };
type RecentTransaction = {
    id: number;
    receipt_code: string;
    cashier_id: number;
    customer_type: string;
    payment_channel: string;
    total_paid: string;
    created_at: string;
    items: {
        id: number;
        beverage_id: number;
        add_on_id: number | null;
        size: string;
        quantity: number;
        beverage: { name: string } | null;
        add_on: { name: string } | null;
    }[];
};
type CartLine = { key: number; beverage: Beverage; size: string; addOnId: string; quantity: number };
type Receipt = { receiptCode: string; subtotal: string; taxAmount: string; totalPaid: string; updated?: boolean } | null;

const money = (amount: number | string) => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(Number(amount));
const sizePrice = (basePrice: number | string, size: string) =>
    Math.max(0, Math.round(Number(basePrice) * 100) + (size === 'Small' ? -1000 : size === 'Large' ? 1000 : 0)) / 100;
const productColors = [
    'bg-[#eadbc9] dark:bg-[#40342a]',
    'bg-[#e4e8dd] dark:bg-[#343b32]',
    'bg-[#eee2d5] dark:bg-[#40352c]',
    'bg-[#dfe8e8] dark:bg-[#303a3b]',
];
const breadcrumbs: BreadcrumbItem[] = [{ title: 'Point of sale', href: '/' }];

export default function Pos({
    beverages,
    addOns,
    customerTypes,
    cashiers,
    cashier,
    recentTransactions,
}: {
    beverages: Beverage[];
    addOns: AddOn[];
    customerTypes: CustomerType[];
    cashiers: { id: number; name: string }[];
    cashier: { id: number; name: string };
    recentTransactions: RecentTransaction[];
}) {
    const [category, setCategory] = useState('All items');
    const [search, setSearch] = useState('');
    const [cart, setCart] = useState<CartLine[]>([]);
    const [editingTransaction, setEditingTransaction] = useState<RecentTransaction | null>(null);
    const [deletingTransaction, setDeletingTransaction] = useState<RecentTransaction | null>(null);
    const { flash } = usePage<{ flash: { receipt?: Receipt; success?: string } }>().props;
    const { data, setData, transform, post, processing, errors } = useForm({
        cashier_id: cashier.id,
        customer_type: customerTypes.find((type) => type.name === 'Regular')?.name ?? customerTypes[0]?.name ?? 'Regular',
        payment_channel: 'Cash',
        items: [] as { beverage_id: number; size: string; add_on_id?: number; quantity: number }[],
    });
    const editForm = useForm({
        cashier_id: cashier.id,
        customer_type: '',
        payment_channel: 'Cash',
        items: [] as { beverage_id: number; size: string; add_on_id?: number; quantity: number }[],
    });
    const deleteForm = useForm({});

    const categories = ['All items', ...new Set(beverages.map((item) => item.category))];
    const filteredBeverages = beverages.filter((item) => {
        const query = search.trim().toLowerCase();
        const matchesCategory = category === 'All items' || item.category === category;
        const matchesSearch = `${item.name} ${item.category} ${item.description ?? ''}`.toLowerCase().includes(query);

        return matchesCategory && matchesSearch;
    });
    const itemCount = cart.reduce((sum, line) => sum + line.quantity, 0);
    const subtotal = useMemo(
        () =>
            cart.reduce((sum, line) => {
                const addOn = addOns.find((item) => String(item.id) === line.addOnId);
                return sum + (sizePrice(line.beverage.unit_price, line.size) + Number(addOn?.price ?? 0)) * line.quantity;
            }, 0),
        [cart, addOns],
    );
    const tax = Math.floor((Math.round(subtotal * 100) * 12 + 56) / 112) / 100;
    const total = Math.round(subtotal * 100) / 100;

    function addToCart(beverage: Beverage) {
        setCart((current) => [...current, { key: Date.now() + Math.random(), beverage, size: 'Medium', addOnId: '', quantity: 1 }]);
    }

    function updateLine(key: number, patch: Partial<CartLine>) {
        setCart((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)));
    }

    function removeLine(key: number) {
        setCart((current) => current.filter((line) => line.key !== key));
    }

    function changeCashier(value: string) {
        const cashierId = Number(value);
        setData('cashier_id', cashierId);
        router.post(
            route('cashier-on-shift.update'),
            { cashier_id: cashierId },
            { preserveScroll: true, preserveState: true },
        );
    }

    function checkout() {
        transform((form) => ({
            ...form,
            items: cart.map((line) => ({
                beverage_id: line.beverage.id,
                size: line.size,
                ...(line.addOnId ? { add_on_id: Number(line.addOnId) } : {}),
                quantity: line.quantity,
            })),
        }));
        post(route('transactions.store'), { onSuccess: () => setCart([]) });
    }

    function openOrderEditor(transaction: RecentTransaction) {
        setEditingTransaction(transaction);
        editForm.setData({
            cashier_id: transaction.cashier_id,
            customer_type: transaction.customer_type,
            payment_channel: transaction.payment_channel,
            items: transaction.items.map((item) => ({
                beverage_id: item.beverage_id,
                size: item.size,
                ...(item.add_on_id ? { add_on_id: item.add_on_id } : {}),
                quantity: item.quantity,
            })),
        });
        editForm.clearErrors();
    }

    function updateEditedItem(
        index: number,
        patch: Partial<{ beverage_id: number; size: string; add_on_id: number | undefined; quantity: number }>,
    ) {
        editForm.setData(
            'items',
            editForm.data.items.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)),
        );
    }

    function saveOrderChanges() {
        if (!editingTransaction) return;

        editForm.put(route('sales-transactions.update', editingTransaction.id), {
            onSuccess: () => setEditingTransaction(null),
        });
    }

    function deleteOrder() {
        if (!deletingTransaction) return;

        deleteForm.delete(route('sales-transactions.destroy', deletingTransaction.id), {
            onSuccess: () => setDeletingTransaction(null),
        });
    }

    function editedOrderTotal() {
        const subtotal = editForm.data.items.reduce((sum, item) => {
            const beverage = beverages.find((entry) => entry.id === item.beverage_id);
            const addOn = addOns.find((entry) => entry.id === item.add_on_id);
            return sum + (sizePrice(beverage?.unit_price ?? 0, item.size) + Number(addOn?.price ?? 0)) * item.quantity;
        }, 0);

        return Math.round(subtotal * 100) / 100;
    }

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Point of Sale" />
            <main className="pos-theme min-h-screen bg-background text-foreground">
                <header className="border-b border-border bg-background/95">
                    <div className="mx-auto flex max-w-[1600px] justify-end px-4 py-3.5 sm:px-6 lg:px-10">
                        <div className="flex items-center gap-3 rounded-full border border-border bg-card px-4 py-2 text-sm">
                            <span className="size-2 rounded-full bg-[#66845e]" />
                            <span className="text-muted-foreground">On shift</span>
                            <Select value={String(data.cashier_id)} onValueChange={changeCashier}>
                                <SelectTrigger
                                    aria-label="Select cashier on shift"
                                    className="h-auto w-auto gap-1 border-0 bg-transparent px-0 py-0 font-semibold shadow-none focus:ring-0 focus:ring-offset-0"
                                >
                                    <SelectValue placeholder={cashier.name} />
                                </SelectTrigger>
                                <SelectContent align="end">
                                    {cashiers.map((availableCashier) => (
                                        <SelectItem key={availableCashier.id} value={String(availableCashier.id)}>
                                            {availableCashier.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </header>

                <div className="mx-auto grid max-w-[1600px] items-start gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-7 lg:p-8">
                    <section className="min-w-0">
                        <div className="mb-7 flex flex-col justify-between gap-5 md:flex-row md:items-end">
                            <div>
                                <p className="mb-2 flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-primary uppercase">
                                    <Sparkles size={14} /> Freshly made, just for you
                                </p>
                                <h1 className="font-serif text-4xl font-semibold tracking-tight sm:text-5xl">Make it a good one.</h1>
                                <p className="text-muted-foreground mt-2 text-sm">Choose a favorite and make it yours. Menu prices include 12% VAT.</p>
                            </div>
                            <div className="relative w-full md:max-w-64">
                                <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                                <Input
                                    aria-label="Search drinks"
                                    placeholder="Find a drink..."
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                    className="h-11 border-input bg-card pl-9"
                                />
                                {search && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        aria-label="Clear search"
                                        onClick={() => setSearch('')}
                                        className="text-muted-foreground absolute top-1/2 right-1 size-8 -translate-y-1/2"
                                    >
                                        <X />
                                    </Button>
                                )}
                            </div>
                        </div>

                        <ToggleGroup
                            type="single"
                            value={category}
                            onValueChange={(value) => value && setCategory(value)}
                            aria-label="Filter by drink category"
                            className="mb-5 w-fit max-w-full justify-start gap-2 overflow-x-auto pb-1"
                        >
                            {categories.map((item) => (
                                <ToggleGroupItem
                                    key={item}
                                    value={item}
                                    aria-label={item}
                                    className="bg-card text-muted-foreground h-9 shrink-0 rounded-full border border-transparent px-5 text-sm shadow-none data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:hover:bg-primary/90"
                                >
                                    {item}
                                </ToggleGroupItem>
                            ))}
                        </ToggleGroup>

                        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                            {filteredBeverages.map((beverage, index) => (
                                <Card
                                    key={beverage.id}
                                    className="group overflow-hidden rounded-2xl border-border bg-card shadow-none transition duration-200 hover:-translate-y-0.5 hover:shadow-lg"
                                >
                                    <div className={`relative flex h-36 items-center justify-center ${productColors[index % productColors.length]}`}>
                                        <Badge
                                            variant="secondary"
                                            className="bg-card/85 text-secondary-foreground hover:bg-card/85 absolute top-4 left-4 text-[10px] font-bold tracking-[0.14em] uppercase"
                                        >
                                            {beverage.category}
                                        </Badge>
                                        <div className="text-primary border-border/60 bg-background/35 grid size-[76px] place-items-center rounded-full border">
                                            <Coffee size={35} strokeWidth={1.3} />
                                        </div>
                                        <span className="text-foreground absolute right-4 bottom-3 font-serif text-xl font-semibold">
                                            {money(beverage.unit_price)}
                                        </span>
                                    </div>
                                    <CardContent className="p-4">
                                        <h2 className="font-serif text-xl font-semibold">{beverage.name}</h2>
                                        <p className="text-muted-foreground mt-1 min-h-10 text-sm leading-5">
                                            {beverage.description || 'Freshly prepared with care.'}
                                        </p>
                                        <Button
                                            type="button"
                                            variant="secondary"
                                            onClick={() => addToCart(beverage)}
                                            className="bg-secondary text-secondary-foreground mt-4 w-full hover:bg-primary hover:text-primary-foreground"
                                        >
                                            <Plus /> Add to order
                                        </Button>
                                    </CardContent>
                                </Card>
                            ))}
                            {filteredBeverages.length === 0 && (
                                <Card className="border-border bg-card/60 col-span-full border-dashed shadow-none">
                                    <CardContent className="flex min-h-48 flex-col items-center justify-center text-center">
                                        <Coffee className="text-muted-foreground size-8" />
                                        <p className="mt-3 font-medium">No drinks found</p>
                                        <p className="text-muted-foreground mt-1 text-sm">Try another search or choose a different category.</p>
                                        {(search || category !== 'All items') && (
                                            <Button
                                                variant="link"
                                                className="text-primary mt-1"
                                                onClick={() => {
                                                    setSearch('');
                                                    setCategory('All items');
                                                }}
                                            >
                                                Clear filters
                                            </Button>
                                        )}
                                    </CardContent>
                                </Card>
                            )}
                        </div>

                        <Card className="bg-muted mt-6 overflow-hidden border-0 shadow-none">
                            <CardContent className="flex flex-col justify-between gap-2 p-5 sm:flex-row sm:items-center sm:px-7">
                                <div>
                                    <p className="font-serif text-lg font-semibold">A little extra goes a long way.</p>
                                    <p className="text-muted-foreground mt-1 text-sm">Try an extra shot, oat milk, or vanilla.</p>
                                </div>
                                <p className="text-primary text-xs font-semibold tracking-[0.14em] uppercase">Made with care, every time</p>
                            </CardContent>
                        </Card>
                    </section>

                    <aside className="lg:sticky lg:top-24">
                        <Card className="border-border bg-card rounded-2xl shadow-sm">
                            <CardHeader className="border-border flex-row items-center justify-between border-b px-5 py-4">
                                <div className="flex items-center gap-3">
                                    <span className="bg-secondary text-secondary-foreground grid size-10 place-items-center rounded-xl">
                                        <ShoppingBag size={19} />
                                    </span>
                                    <div>
                                        <CardTitle className="font-serif text-xl">Your order</CardTitle>
                                        <p className="text-muted-foreground text-xs">
                                            {itemCount} {itemCount === 1 ? 'item' : 'items'}
                                        </p>
                                    </div>
                                </div>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setCart([])}
                                    disabled={!cart.length}
                                    className="text-destructive h-8 px-2 text-xs hover:text-destructive/80"
                                >
                                    <Trash2 /> Clear all
                                </Button>
                            </CardHeader>

                            <CardContent className="p-5">
                                {flash?.success && (
                                    <div role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200">
                                        {flash.success}
                                    </div>
                                )}
                                {flash?.receipt && (
                                    <div role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm dark:border-emerald-900 dark:bg-emerald-950/60">
                                        <div className="font-semibold text-emerald-900 dark:text-emerald-200">
                                            {flash.receipt.updated ? 'Order updated' : 'Sale complete'}
                                        </div>
                                        <p className="text-emerald-800 dark:text-emerald-300 mt-1">
                                            {flash.receipt.receiptCode} · {money(flash.receipt.totalPaid)}
                                        </p>
                                    </div>
                                )}

                                <div className="max-h-[min(42vh,420px)] min-h-32 space-y-3 overflow-y-auto py-1">
                                    {cart.map((line) => {
                                        const addOnPrice = Number(addOns.find((item) => String(item.id) === line.addOnId)?.price ?? 0);
                                        const unitPrice = sizePrice(line.beverage.unit_price, line.size);
                                        const lineTotal = (unitPrice + addOnPrice) * line.quantity;

                                        return (
                                            <div key={line.key} className="bg-muted rounded-xl p-3">
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="min-w-0">
                                                        <p className="truncate text-sm font-semibold">{line.beverage.name}</p>
                                                        <p className="text-muted-foreground mt-0.5 text-xs">{money(unitPrice)} each · VAT included</p>
                                                    </div>
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        aria-label={`Remove ${line.beverage.name}`}
                                                        onClick={() => removeLine(line.key)}
                                                        className="text-muted-foreground hover:text-destructive size-7 shrink-0"
                                                    >
                                                        <X />
                                                    </Button>
                                                </div>
                                                <div className="mt-2 grid grid-cols-2 gap-2">
                                                    <Select value={line.size} onValueChange={(value) => updateLine(line.key, { size: value })}>
                                                        <SelectTrigger aria-label={`${line.beverage.name} size`} className="bg-card h-9 text-xs">
                                                            <SelectValue />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {['Small', 'Medium', 'Large'].map((size) => (
                                                                <SelectItem key={size} value={size}>
                                                                    {size}{size === 'Small' ? ' (-₱10)' : size === 'Large' ? ' (+₱10)' : ''}
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                    <Select
                                                        value={line.addOnId || 'none'}
                                                        onValueChange={(value) => updateLine(line.key, { addOnId: value === 'none' ? '' : value })}
                                                    >
                                                        <SelectTrigger aria-label={`${line.beverage.name} add-on`} className="bg-card h-9 text-xs">
                                                            <SelectValue />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="none">No add-on</SelectItem>
                                                            {addOns.map((addOn) => (
                                                                <SelectItem key={addOn.id} value={String(addOn.id)}>
                                                                    {addOn.name} (+{money(addOn.price)})
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                </div>
                                                <div className="mt-3 flex items-center justify-between">
                                                    <div className="flex items-center gap-2">
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            size="icon"
                                                            aria-label={`Decrease ${line.beverage.name} quantity`}
                                                            onClick={() =>
                                                                line.quantity === 1
                                                                    ? removeLine(line.key)
                                                                    : updateLine(line.key, { quantity: line.quantity - 1 })
                                                            }
                                                            className="bg-card size-7 rounded-full"
                                                        >
                                                            <Minus />
                                                        </Button>
                                                        <span className="w-5 text-center text-sm font-semibold">{line.quantity}</span>
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            size="icon"
                                                            aria-label={`Increase ${line.beverage.name} quantity`}
                                                            onClick={() => updateLine(line.key, { quantity: line.quantity + 1 })}
                                                            className="bg-card size-7 rounded-full"
                                                        >
                                                            <Plus />
                                                        </Button>
                                                    </div>
                                                    <span className="text-sm font-semibold">{money(lineTotal)}</span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                    {cart.length === 0 && (
                                        <div className="flex min-h-36 flex-col items-center justify-center text-center">
                                            <ShoppingBag size={24} className="text-muted-foreground" />
                                            <p className="text-muted-foreground mt-2 text-sm">Your next favorite starts here.</p>
                                        </div>
                                    )}
                                </div>

                                <div className="border-border mt-3 space-y-2 border-t py-4 text-sm">
                                    <div className="text-muted-foreground flex justify-between">
                                        <span>Subtotal (VAT included)</span>
                                        <span>{money(subtotal)}</span>
                                    </div>
                                    <div className="text-muted-foreground flex justify-between">
                                        <span>
                                            VAT included <span className="text-xs">(12%)</span>
                                        </span>
                                        <span>{money(tax)}</span>
                                    </div>
                                    <div className="flex justify-between pt-1 text-base font-bold">
                                        <span>Total</span>
                                        <span>{money(total)}</span>
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <div className="grid grid-cols-2 gap-2">
                                        <div className="space-y-1.5">
                                            <Label htmlFor="customer-type" className="text-muted-foreground text-xs">
                                                Customer
                                            </Label>
                                            <Select value={data.customer_type} onValueChange={(value) => setData('customer_type', value)}>
                                                <SelectTrigger id="customer-type" className="h-10">
                                                    <SelectValue placeholder="Choose customer" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {customerTypes.map((customerType) => (
                                                        <SelectItem key={customerType.id} value={customerType.name}>
                                                            {customerType.name}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label htmlFor="payment-channel" className="text-muted-foreground text-xs">
                                                Payment
                                            </Label>
                                            <Select value={data.payment_channel} onValueChange={(value) => setData('payment_channel', value)}>
                                                <SelectTrigger id="payment-channel" className="h-10">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {['Cash', 'Card', 'E-Wallet'].map((payment) => (
                                                        <SelectItem key={payment} value={payment}>
                                                            {payment}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>
                                    {errors.items && (
                                        <p role="alert" className="text-xs text-red-600">
                                            {errors.items}
                                        </p>
                                    )}
                                    <Button
                                        type="button"
                                        onClick={checkout}
                                        disabled={!cart.length || processing}
                                        className="bg-primary text-primary-foreground h-12 w-full text-sm font-semibold hover:bg-primary/90"
                                    >
                                        {processing ? (
                                            'Processing...'
                                        ) : (
                                            <>
                                                Complete order <span>·</span> {money(total)}
                                            </>
                                        )}
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </aside>
                </div>

                <section className="mx-auto max-w-[1600px] px-4 pb-8 sm:px-6 lg:px-8">
                    <div className="border-border border-t pt-5">
                        <div className="mb-4 flex items-end justify-between gap-3">
                            <div>
                                <h2 className="font-serif text-xl font-semibold">Recent orders</h2>
                                <p className="text-muted-foreground mt-1 text-sm">Edit order details or remove an order.</p>
                            </div>
                            <span className="text-muted-foreground text-xs">Latest {recentTransactions.length}</span>
                        </div>
                        {recentTransactions.length > 0 ? (
                            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                                {recentTransactions.map((transaction) => (
                                    <Card key={transaction.id} className="border-border bg-card shadow-none">
                                        <CardContent className="flex h-full flex-col justify-between gap-4 p-4">
                                            <div>
                                                <div className="flex flex-wrap items-start justify-between gap-2">
                                                    <p className="font-semibold">
                                                        {transaction.items
                                                            .map(
                                                                (item) =>
                                                                    `${item.quantity} × ${item.beverage?.name ?? 'Beverage'} (${item.size})${item.add_on ? ` + ${item.add_on.name}` : ''}`,
                                                            )
                                                            .join(' · ')}
                                                    </p>
                                                    <p className="text-sm font-bold">{money(transaction.total_paid)}</p>
                                                </div>
                                                <p className="text-muted-foreground mt-1 text-xs">
                                                    {transaction.items.reduce((count, item) => count + item.quantity, 0)} drinks
                                                    {' · '}
                                                    {new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(transaction.created_at))}
                                                </p>
                                            </div>
                                            <div className="border-border flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                                                <p className="text-muted-foreground text-xs">{transaction.receipt_code}</p>
                                                <div className="flex justify-end gap-2">
                                                    <Button type="button" variant="outline" size="sm" onClick={() => openOrderEditor(transaction)}>
                                                        <Pencil /> Edit
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        className="border-red-200 text-red-700 hover:bg-red-50 hover:text-red-800 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950"
                                                        onClick={() => setDeletingTransaction(transaction)}
                                                    >
                                                        <Trash2 /> Remove
                                                    </Button>
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        ) : (
                            <Card className="border-border border-dashed bg-transparent shadow-none">
                                <CardContent className="text-muted-foreground py-8 text-center text-sm">
                                    Completed orders will appear here.
                                </CardContent>
                            </Card>
                        )}
                    </div>
                </section>

                <Dialog open={editingTransaction !== null} onOpenChange={(open) => !open && setEditingTransaction(null)}>
                    <DialogContent className="pos-theme-dialog max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                        <DialogHeader>
                            <DialogTitle>Edit recent order</DialogTitle>
                            <DialogDescription>
                                {editingTransaction?.receipt_code} · Prices include 12% VAT. Size changes adjust the VAT-inclusive price.
                            </DialogDescription>
                        </DialogHeader>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="edit-customer">Customer type</Label>
                                <Select value={editForm.data.customer_type} onValueChange={(value) => editForm.setData('customer_type', value)}>
                                    <SelectTrigger id="edit-customer"><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        {customerTypes.map((customerType) => (
                                            <SelectItem key={customerType.id} value={customerType.name}>{customerType.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="edit-payment">Payment channel</Label>
                                <Select value={editForm.data.payment_channel} onValueChange={(value) => editForm.setData('payment_channel', value)}>
                                    <SelectTrigger id="edit-payment"><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        {['Cash', 'Card', 'E-Wallet'].map((payment) => (
                                            <SelectItem key={payment} value={payment}>{payment}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="space-y-3">
                            {editForm.data.items.map((item, index) => (
                                <div
                                    key={`${editingTransaction?.id}-${index}`}
                                    className="border-border grid gap-2 rounded-xl border p-3 sm:grid-cols-[minmax(0,1.3fr)_0.8fr_1fr_0.7fr_auto] sm:items-end"
                                >
                                    <div className="space-y-1">
                                        <Label htmlFor={`edit-beverage-${index}`}>Beverage</Label>
                                        <Select value={String(item.beverage_id)} onValueChange={(value) => updateEditedItem(index, { beverage_id: Number(value) })}>
                                            <SelectTrigger id={`edit-beverage-${index}`}><SelectValue /></SelectTrigger>
                                            <SelectContent>
                                                {beverages.map((beverage) => (
                                                    <SelectItem key={beverage.id} value={String(beverage.id)}>{beverage.name} · {money(sizePrice(beverage.unit_price, item.size))}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-1">
                                        <Label htmlFor={`edit-size-${index}`}>Size</Label>
                                        <Select value={item.size} onValueChange={(value) => updateEditedItem(index, { size: value })}>
                                            <SelectTrigger id={`edit-size-${index}`}><SelectValue /></SelectTrigger>
                                            <SelectContent>
                                                {['Small', 'Medium', 'Large'].map((size) => (
                                                    <SelectItem key={size} value={size}>
                                                        {size}{size === 'Small' ? ' (-₱10)' : size === 'Large' ? ' (+₱10)' : ''}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-1">
                                        <Label htmlFor={`edit-addon-${index}`}>Add-on</Label>
                                        <Select
                                            value={item.add_on_id ? String(item.add_on_id) : 'none'}
                                            onValueChange={(value) => updateEditedItem(index, { add_on_id: value === 'none' ? undefined : Number(value) })}
                                        >
                                            <SelectTrigger id={`edit-addon-${index}`}><SelectValue /></SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="none">No add-on</SelectItem>
                                                {addOns.map((addOn) => <SelectItem key={addOn.id} value={String(addOn.id)}>{addOn.name}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-1">
                                        <Label htmlFor={`edit-quantity-${index}`}>Quantity</Label>
                                        <Input
                                            id={`edit-quantity-${index}`}
                                            type="number"
                                            min={1}
                                            max={99}
                                            value={item.quantity}
                                            onChange={(event) => updateEditedItem(index, { quantity: Number(event.target.value) })}
                                        />
                                    </div>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        aria-label="Remove item"
                                        disabled={editForm.data.items.length < 2}
                                        onClick={() => editForm.setData('items', editForm.data.items.filter((_, itemIndex) => itemIndex !== index))}
                                    >
                                        <Trash2 className="text-red-600" />
                                    </Button>
                                </div>
                            ))}
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                    const beverage = beverages[0];
                                    if (beverage) {
                                        editForm.setData('items', [
                                            ...editForm.data.items,
                                            { beverage_id: beverage.id, size: 'Medium', quantity: 1 },
                                        ]);
                                    }
                                }}
                            >
                                <Plus /> Add item
                            </Button>
                            {editForm.errors.items && <p role="alert" className="text-sm text-red-600">{editForm.errors.items}</p>}
                        </div>

                        <div className="border-border flex justify-end border-t pt-3 text-sm font-semibold">
                            Updated total (VAT included): {money(editedOrderTotal())}
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setEditingTransaction(null)}>Cancel</Button>
                            <Button type="button" onClick={saveOrderChanges} disabled={editForm.processing || editForm.data.items.length === 0}>
                                {editForm.processing ? 'Saving...' : 'Save order'}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                <Dialog open={deletingTransaction !== null} onOpenChange={(open) => !open && setDeletingTransaction(null)}>
                    <DialogContent className="pos-theme-dialog">
                        <DialogHeader>
                            <DialogTitle>Remove this order?</DialogTitle>
                            <DialogDescription>
                                {deletingTransaction?.receipt_code} and its items will be permanently deleted. This cannot be undone.
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setDeletingTransaction(null)}>Cancel</Button>
                            <Button type="button" variant="destructive" onClick={deleteOrder} disabled={deleteForm.processing}>
                                {deleteForm.processing ? 'Removing...' : 'Remove order'}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

            </main>
        </AppLayout>
    );
}

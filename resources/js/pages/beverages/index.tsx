import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { Coffee, Pencil, Plus, Search, Tags, Trash2, UsersRound } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';

type Category = { id: number; name: string; beverages_count?: number };
type CustomerType = { id: number; name: string; sales_transactions_count?: number };
type RemovalTarget = {
    kind: 'category' | 'customer type';
    id: number;
    name: string;
    usageCount: number;
};
type Beverage = {
    id: number;
    name: string;
    category: string;
    description: string | null;
    unit_price: string;
    is_available: boolean;
};
type BeverageFormData = Record<string, string | boolean> & {
    name: string;
    category: string;
    description: string;
    unit_price: string;
    is_available: boolean;
};
type PaginationLink = { url: string | null; label: string; active: boolean };
type Paginated<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    total: number;
    links: PaginationLink[];
};

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Menu management', href: '/beverages' }];

const currency = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });

export default function BeverageIndex({
    beverages,
    categories,
    customerTypes,
    openCreateDialog = false,
}: {
    beverages: Paginated<Beverage>;
    categories: Category[];
    customerTypes: CustomerType[];
    openCreateDialog?: boolean;
}) {
    const [search, setSearch] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('all');
    const [beverageDialogOpen, setBeverageDialogOpen] = useState(openCreateDialog);
    const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
    const [customerTypeDialogOpen, setCustomerTypeDialogOpen] = useState(false);
    const [editingBeverage, setEditingBeverage] = useState<Beverage | null>(null);
    const [editingCategory, setEditingCategory] = useState<Category | null>(null);
    const [editingCustomerType, setEditingCustomerType] = useState<CustomerType | null>(null);
    const [removalTarget, setRemovalTarget] = useState<RemovalTarget | null>(null);
    const { flash } = usePage<{ flash: { success?: string } }>().props;

    const beverageForm = useForm<BeverageFormData>({
        name: '',
        category: '',
        description: '',
        unit_price: '',
        is_available: true,
    });
    const categoryForm = useForm({ name: '' });
    const customerTypeForm = useForm({ name: '' });
    const removalForm = useForm({});

    useEffect(() => {
        if (openCreateDialog) setBeverageDialogOpen(true);
    }, [openCreateDialog]);

    const filteredBeverages = useMemo(() => {
        const query = search.trim().toLowerCase();

        return beverages.data.filter((beverage) => {
            const matchesSearch =
                beverage.name.toLowerCase().includes(query) ||
                beverage.category.toLowerCase().includes(query) ||
                (beverage.description ?? '').toLowerCase().includes(query);

            return matchesSearch && (categoryFilter === 'all' || beverage.category === categoryFilter);
        });
    }, [beverages.data, categoryFilter, search]);

    function openCreateBeverage() {
        setEditingBeverage(null);
        beverageForm.reset();
        beverageForm.setData({
            name: '',
            category: categories[0]?.name ?? '',
            description: '',
            unit_price: '',
            is_available: true,
        });
        beverageForm.clearErrors();
        setBeverageDialogOpen(true);
    }

    function openEditBeverage(beverage: Beverage) {
        setEditingBeverage(beverage);
        beverageForm.setData({
            name: beverage.name,
            category: beverage.category,
            description: beverage.description ?? '',
            unit_price: beverage.unit_price,
            is_available: beverage.is_available,
        });
        beverageForm.clearErrors();
        setBeverageDialogOpen(true);
    }

    function submitBeverage(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (editingBeverage) {
            beverageForm.put(route('beverages.update', editingBeverage.id), {
                onSuccess: () => setBeverageDialogOpen(false),
            });
        } else {
            beverageForm.post(route('beverages.store'), {
                onSuccess: () => setBeverageDialogOpen(false),
            });
        }
    }

    function openCategoryDialog(category?: Category) {
        setEditingCategory(category ?? null);
        categoryForm.setData('name', category?.name ?? '');
        categoryForm.clearErrors();
        setCategoryDialogOpen(true);
    }

    function openCustomerTypeDialog(customerType?: CustomerType) {
        setEditingCustomerType(customerType ?? null);
        customerTypeForm.setData('name', customerType?.name ?? '');
        customerTypeForm.clearErrors();
        setCustomerTypeDialogOpen(true);
    }

    function submitCategory(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const options = { onSuccess: () => setCategoryDialogOpen(false) };

        if (editingCategory) {
            categoryForm.put(route('beverage-categories.update', editingCategory.id), options);
        } else {
            categoryForm.post(route('beverage-categories.store'), options);
        }
    }

    function submitCustomerType(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const options = { onSuccess: () => setCustomerTypeDialogOpen(false) };

        if (editingCustomerType) {
            customerTypeForm.put(route('customer-types.update', editingCustomerType.id), options);
        } else {
            customerTypeForm.post(route('customer-types.store'), options);
        }
    }

    function removeManagedItem() {
        if (!removalTarget) return;

        const options = { onSuccess: () => setRemovalTarget(null) };
        if (removalTarget.kind === 'category') {
            removalForm.delete(route('beverage-categories.destroy', removalTarget.id), options);
        } else {
            removalForm.delete(route('customer-types.destroy', removalTarget.id), options);
        }
    }

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Menu management" />
            <main className="flex flex-1 flex-col gap-6 p-4 md:gap-8 md:p-8">
                <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div className="space-y-1">
                        <p className="text-muted-foreground text-sm font-medium">GOODCOFFEE · ADMIN</p>
                        <h1 className="text-3xl font-semibold tracking-tight">Menu management</h1>
                        <p className="text-muted-foreground">Manage your drinks, categories, and customer groups.</p>
                    </div>
                    <Button onClick={openCreateBeverage}>
                        <Plus /> Add beverage
                    </Button>
                </header>

                {flash?.success && (
                    <div
                        role="status"
                        className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-200"
                    >
                        {flash.success}
                    </div>
                )}

                <section className="grid gap-4 sm:grid-cols-3">
                    <Card>
                        <CardContent className="flex items-center justify-between p-5">
                            <div>
                                <p className="text-muted-foreground text-sm">Menu items</p>
                                <p className="mt-1 text-2xl font-semibold">{beverages.total}</p>
                            </div>
                            <span className="bg-primary/10 text-primary grid size-11 place-items-center rounded-xl">
                                <Coffee className="size-5" />
                            </span>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="flex items-center justify-between p-5">
                            <div>
                                <p className="text-muted-foreground text-sm">Categories</p>
                                <p className="mt-1 text-2xl font-semibold">{categories.length}</p>
                            </div>
                            <span className="bg-primary/10 text-primary grid size-11 place-items-center rounded-xl">
                                <Tags className="size-5" />
                            </span>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="flex items-center justify-between p-5">
                            <div>
                                <p className="text-muted-foreground text-sm">Customer types</p>
                                <p className="mt-1 text-2xl font-semibold">{customerTypes.length}</p>
                            </div>
                            <span className="bg-primary/10 text-primary grid size-11 place-items-center rounded-xl">
                                <UsersRound className="size-5" />
                            </span>
                        </CardContent>
                    </Card>
                </section>

                <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
                    <Card className="min-w-0">
                        <CardHeader className="gap-4 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <CardTitle className="text-lg">Beverages</CardTitle>
                                <CardDescription>Products shown in the point-of-sale menu.</CardDescription>
                            </div>
                            <div className="flex flex-col gap-2 sm:flex-row">
                                <div className="relative">
                                    <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                                    <Input
                                        aria-label="Search beverages"
                                        className="pl-9 sm:w-52"
                                        placeholder="Search menu..."
                                        value={search}
                                        onChange={(event) => setSearch(event.target.value)}
                                    />
                                </div>
                                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                                    <SelectTrigger aria-label="Filter by category" className="sm:w-44">
                                        <SelectValue placeholder="All categories" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All categories</SelectItem>
                                        {categories.map((category) => (
                                            <SelectItem key={category.id} value={category.name}>
                                                {category.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead>
                                        <tr className="text-muted-foreground border-b text-xs tracking-wide uppercase">
                                            <th className="px-3 py-3 font-medium">Beverage</th>
                                            <th className="px-3 py-3 font-medium">Category</th>
                                            <th className="px-3 py-3 font-medium">Price</th>
                                            <th className="px-3 py-3 font-medium">Availability</th>
                                            <th className="px-3 py-3 text-right font-medium">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredBeverages.map((beverage) => (
                                            <tr key={beverage.id} className="border-b last:border-0">
                                                <td className="px-3 py-4">
                                                    <p className="font-medium">{beverage.name}</p>
                                                    <p className="text-muted-foreground mt-1 max-w-xs truncate text-xs">
                                                        {beverage.description || 'No description'}
                                                    </p>
                                                </td>
                                                <td className="px-3 py-4">
                                                    <Badge variant="secondary">{beverage.category}</Badge>
                                                </td>
                                                <td className="px-3 py-4 font-medium">{currency.format(Number(beverage.unit_price))}</td>
                                                <td className="px-3 py-4">
                                                    <Badge variant={beverage.is_available ? 'default' : 'outline'}>
                                                        {beverage.is_available ? 'Available' : 'Not available'}
                                                    </Badge>
                                                </td>
                                                <td className="px-3 py-4 text-right">
                                                    <Button variant="outline" size="sm" onClick={() => openEditBeverage(beverage)}>
                                                        Edit
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))}
                                        {filteredBeverages.length === 0 && (
                                            <tr>
                                                <td colSpan={5} className="text-muted-foreground px-3 py-12 text-center">
                                                    No beverages match your search.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                            {beverages.last_page > 1 && (
                                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                                    <p className="text-muted-foreground text-sm">
                                        Page {beverages.current_page} of {beverages.last_page} · {beverages.total} items
                                    </p>
                                    <nav aria-label="Beverage pages" className="flex gap-2">
                                        {[beverages.links[0], beverages.links[beverages.links.length - 1]].map((link, index) => {
                                            if (!link) return null;

                                            return link.url ? (
                                                <Button key={link.label} variant="outline" size="sm" asChild>
                                                    <Link href={link.url}>{index === 0 ? 'Previous' : 'Next'}</Link>
                                                </Button>
                                            ) : (
                                                <Button key={link.label} variant="outline" size="sm" disabled>
                                                    {index === 0 ? 'Previous' : 'Next'}
                                                </Button>
                                            );
                                        })}
                                    </nav>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <div className="space-y-6">
                        <Card>
                            <CardHeader className="flex-row items-center justify-between space-y-0">
                                <div>
                                    <CardTitle className="text-lg">Categories</CardTitle>
                                    <CardDescription>Group beverages for the POS.</CardDescription>
                                </div>
                                <Button
                                    variant="outline"
                                    size="icon"
                                    aria-label="Add category"
                                    onClick={() => openCategoryDialog()}
                                >
                                    <Plus />
                                </Button>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                {categories.map((category) => (
                                    <div key={category.id} className="flex items-center justify-between rounded-lg border px-3 py-2.5">
                                        <span className="text-sm font-medium">{category.name}</span>
                                        <div className="flex items-center gap-2">
                                            <Badge variant="secondary">{category.beverages_count ?? 0}</Badge>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                aria-label={`Edit ${category.name}`}
                                                onClick={() => openCategoryDialog(category)}
                                            >
                                                <Pencil />
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                aria-label={`Remove ${category.name}`}
                                                title={category.beverages_count ? 'Move beverages to another category before removing this category.' : 'Remove category'}
                                                disabled={(category.beverages_count ?? 0) > 0}
                                                onClick={() =>
                                                    setRemovalTarget({
                                                        kind: 'category',
                                                        id: category.id,
                                                        name: category.name,
                                                        usageCount: category.beverages_count ?? 0,
                                                    })
                                                }
                                            >
                                                <Trash2 className="text-destructive" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                                {categories.length === 0 && <p className="text-muted-foreground text-sm">Add a category to organize the menu.</p>}
                                <p className="text-muted-foreground pt-1 text-xs">Move beverages to another category before removing a category in use.</p>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="flex-row items-center justify-between space-y-0">
                                <div>
                                    <CardTitle className="text-lg">Customer types</CardTitle>
                                    <CardDescription>Available at checkout.</CardDescription>
                                </div>
                                <Button
                                    variant="outline"
                                    size="icon"
                                    aria-label="Add customer type"
                                    onClick={() => openCustomerTypeDialog()}
                                >
                                    <Plus />
                                </Button>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                {customerTypes.map((customerType) => (
                                    <div key={customerType.id} className="flex items-center justify-between rounded-lg border px-3 py-2.5">
                                        <span className="text-sm font-medium">{customerType.name}</span>
                                        <div className="flex items-center gap-2">
                                            <Badge variant="secondary">{customerType.sales_transactions_count ?? 0} sales</Badge>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                aria-label={`Edit ${customerType.name}`}
                                                onClick={() => openCustomerTypeDialog(customerType)}
                                            >
                                                <Pencil />
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                aria-label={`Remove ${customerType.name}`}
                                                title={customerType.sales_transactions_count ? 'Customer types used by existing sales cannot be removed.' : 'Remove customer type'}
                                                disabled={(customerType.sales_transactions_count ?? 0) > 0}
                                                onClick={() =>
                                                    setRemovalTarget({
                                                        kind: 'customer type',
                                                        id: customerType.id,
                                                        name: customerType.name,
                                                        usageCount: customerType.sales_transactions_count ?? 0,
                                                    })
                                                }
                                            >
                                                <Trash2 className="text-destructive" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                                {customerTypes.length === 0 && <p className="text-muted-foreground text-sm">No customer types yet.</p>}
                                <p className="text-muted-foreground pt-1 text-xs">Customer types used by past sales cannot be removed.</p>
                            </CardContent>
                        </Card>
                    </div>
                </section>
            </main>

            <Dialog open={beverageDialogOpen} onOpenChange={setBeverageDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{editingBeverage ? 'Edit beverage' : 'Add a beverage'}</DialogTitle>
                        <DialogDescription>Update the menu details and POS availability.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={submitBeverage} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="beverage-name">Name</Label>
                            <Input
                                id="beverage-name"
                                value={beverageForm.data.name}
                                onChange={(event) => beverageForm.setData('name', event.target.value)}
                            />
                            {beverageForm.errors.name && <p className="text-destructive text-sm">{beverageForm.errors.name}</p>}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="beverage-category">Category</Label>
                            <Input
                                id="beverage-category"
                                list="beverage-category-options"
                                value={beverageForm.data.category}
                                onChange={(event) => beverageForm.setData('category', event.target.value)}
                                placeholder="e.g. Coffee"
                            />
                            <datalist id="beverage-category-options">
                                {categories.map((category) => (
                                    <option key={category.id} value={category.name} />
                                ))}
                            </datalist>
                            {beverageForm.errors.category && <p className="text-destructive text-sm">{beverageForm.errors.category}</p>}
                            <p className="text-muted-foreground text-xs">Choose an existing category or enter a new one.</p>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                                <Label htmlFor="beverage-price">Price (PHP)</Label>
                                <Input
                                    id="beverage-price"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={beverageForm.data.unit_price}
                                    onChange={(event) => beverageForm.setData('unit_price', event.target.value)}
                                />
                                {beverageForm.errors.unit_price && <p className="text-destructive text-sm">{beverageForm.errors.unit_price}</p>}
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="beverage-availability">Availability</Label>
                                <Select
                                    value={beverageForm.data.is_available ? 'available' : 'hidden'}
                                    onValueChange={(value) => beverageForm.setData('is_available', value === 'available')}
                                >
                                    <SelectTrigger id="beverage-availability">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="available">Available on POS</SelectItem>
                                        <SelectItem value="hidden">Hidden from POS</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="beverage-description">Description</Label>
                            <Textarea
                                id="beverage-description"
                                rows={3}
                                value={beverageForm.data.description}
                                onChange={(event) => beverageForm.setData('description', event.target.value)}
                            />
                            {beverageForm.errors.description && <p className="text-destructive text-sm">{beverageForm.errors.description}</p>}
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setBeverageDialogOpen(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={beverageForm.processing}>
                                {beverageForm.processing ? 'Saving...' : editingBeverage ? 'Save changes' : 'Add beverage'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <Dialog
                open={categoryDialogOpen}
                onOpenChange={(open) => {
                    setCategoryDialogOpen(open);
                    if (!open) setEditingCategory(null);
                }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{editingCategory ? 'Edit category' : 'Add category'}</DialogTitle>
                        <DialogDescription>
                            {editingCategory
                                ? 'Renaming this category also updates the category shown on its beverages.'
                                : 'New categories will be available when adding a beverage.'}
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={submitCategory} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="category-name">Category name</Label>
                            <Input
                                id="category-name"
                                value={categoryForm.data.name}
                                onChange={(event) => categoryForm.setData('name', event.target.value)}
                            />
                            {categoryForm.errors.name && <p className="text-destructive text-sm">{categoryForm.errors.name}</p>}
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setCategoryDialogOpen(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={categoryForm.processing}>
                                {categoryForm.processing ? 'Saving...' : editingCategory ? 'Save changes' : 'Create category'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <Dialog
                open={customerTypeDialogOpen}
                onOpenChange={(open) => {
                    setCustomerTypeDialogOpen(open);
                    if (!open) setEditingCustomerType(null);
                }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{editingCustomerType ? 'Edit customer type' : 'Add customer type'}</DialogTitle>
                        <DialogDescription>
                            {editingCustomerType
                                ? 'The updated name will be used for future checkouts and shown on existing sales.'
                                : 'New types will be available when recording a sale.'}
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={submitCustomerType} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="customer-type-name">Customer type name</Label>
                            <Input
                                id="customer-type-name"
                                value={customerTypeForm.data.name}
                                onChange={(event) => customerTypeForm.setData('name', event.target.value)}
                            />
                            {customerTypeForm.errors.name && <p className="text-destructive text-sm">{customerTypeForm.errors.name}</p>}
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setCustomerTypeDialogOpen(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={customerTypeForm.processing}>
                                {customerTypeForm.processing ? 'Saving...' : editingCustomerType ? 'Save changes' : 'Create type'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <Dialog
                open={removalTarget !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setRemovalTarget(null);
                        removalForm.clearErrors();
                    }
                }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Remove {removalTarget?.kind}?</DialogTitle>
                        <DialogDescription>
                            {removalTarget?.usageCount
                                ? `${removalTarget.name} is currently in use and cannot be removed.`
                                : `${removalTarget?.name} will be permanently removed.`}
                        </DialogDescription>
                    </DialogHeader>
                    {removalForm.errors.name && <p role="alert" className="text-destructive text-sm">{removalForm.errors.name}</p>}
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setRemovalTarget(null)}>
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            disabled={removalForm.processing || (removalTarget?.usageCount ?? 0) > 0}
                            onClick={removeManagedItem}
                        >
                            {removalForm.processing ? 'Removing...' : 'Remove'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}

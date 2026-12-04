# Coffee shop dataset normalization

## Flat-table issues

A flat sales export would repeat beverage, add-on, cashier, and transaction
details on every purchased line. Multiple beverages in a single transaction
form a repeating group. Beverage names/categories/prices and add-on names/prices
would be duplicated across sales, while cashier names would repeat across
transactions. This invites update, insertion, and deletion anomalies.

The relevant dependencies are:

- `cashier_id -> cashier name`
- `beverage_id -> beverage name, category_id, description, current price, availability`
- `category_id -> category name`
- `add_on_id -> add-on name, current price, availability`
- `sales_transaction_id -> receipt, cashier, customer_type_id, payment channel`
- `customer_type_id -> customer type name`
- `transaction_item_id -> transaction, beverage, add-on, size, sale-time prices, quantity`

## 3NF decomposition

The coffee-shop schema creates six domain tables:

1. `beverage_categories` stores each beverage category once.
2. `beverages` stores each menu item and references its category.
3. `add_ons` stores each optional add-on and its current catalog attributes once.
4. `customer_types` stores each customer type once.
5. `sales_transactions` stores one receipt header and references its cashier
   through the existing `users` table and its customer type.
6. `transaction_items` stores the atomic purchased lines and references the
   transaction, beverage, and optional add-on.

The shared `users` table is application infrastructure, not an additional
coffee-shop table. Legacy cashier records are migrated to users and existing
sales retain their cashier relationship.

Every non-key catalog attribute depends on that table's key, the whole key, and
nothing but the key. Item prices are snapshots at the time of sale, not copies
of current catalog prices, so historical receipts remain correct after a menu
price change. Transaction subtotal, tax, and total are also stored as receipt
snapshots; the service calculates them from item snapshots in integer cents
within the transaction. This preserves existing POS receipts while avoiding
storing derived values in the line table.

Payment channel remains a transaction attribute because the current dataset
does not define additional payment-channel data or behavior.

import { pgTable, serial, varchar, text, integer, timestamp, index } from 'drizzle-orm/pg-core';

// Categories table
export const categories = pgTable(
  'categories',
  {
    id: serial('id').primaryKey(),
    userId: varchar('user_id', { length: 255 }).notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    icon: varchar('icon', { length: 100 }), // Lucide icon name (PascalCase)
    color: varchar('color', { length: 50 }).notNull(), // CSS color (e.g., #ef4444)
    createdAt: timestamp('created_at').defaultNow().notNull()
  },
  (table) => [index('categories_user_id_idx').on(table.userId)]
);

// Transactions table
export const transactions = pgTable(
  'transactions',
  {
    id: serial('id').primaryKey(),
    userId: varchar('user_id', { length: 255 }).notNull(),
    categoryId: integer('category_id')
      .references(() => categories.id, { onDelete: 'restrict' })
      .notNull(),
    amount: integer('amount').notNull(), // Stored in kopecks (minimum units)
    description: text('description'),
    createdAt: timestamp('created_at').defaultNow().notNull()
  },
  (table) => [
    index('transactions_user_id_idx').on(table.userId),
    index('transactions_category_id_idx').on(table.categoryId),
    index('transactions_created_at_idx').on(table.createdAt)
  ]
);

// Better Auth schema will be exported here after running: npm run auth:schema
// export * from './auth.schema';

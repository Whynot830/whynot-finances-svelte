import { pgTable, serial, varchar, text, integer, timestamp, index } from 'drizzle-orm/pg-core';
import { user } from './auth.schema';

export * from './auth.schema';

export const categories = pgTable(
  'categories',
  {
    id: serial('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 255 }).notNull(),
    icon: varchar('icon', { length: 50 }),
    color: varchar('color', { length: 50 }).notNull(), // CSS color (e.g., #ef4444)
    createdAt: timestamp('created_at').defaultNow().notNull()
  },
  (table) => [index('categories_user_id_idx').on(table.userId)]
);

export const transactions = pgTable(
  'transactions',
  {
    id: serial('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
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

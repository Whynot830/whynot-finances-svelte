import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { transactions, categories } from '$lib/server/db/schema';
import { eq, and } from 'drizzle-orm';

// GET /api/transactions/:id - Get a single transaction
export const GET: RequestHandler = async ({ params }) => {
  try {
    const transactionId = parseInt(params.id);
    if (isNaN(transactionId)) {
      return error(400, { message: 'Invalid transaction ID' });
    }

    // TODO: Get userId from Better Auth session
    const userId = 'temp-user-id'; // locals.session?.user?.id;

    const [transaction] = await db
      .select({
        id: transactions.id,
        userId: transactions.userId,
        categoryId: transactions.categoryId,
        amount: transactions.amount,
        description: transactions.description,
        createdAt: transactions.createdAt,
        category: {
          id: categories.id,
          name: categories.name,
          icon: categories.icon,
          color: categories.color
        }
      })
      .from(transactions)
      .leftJoin(categories, eq(transactions.categoryId, categories.id))
      .where(and(eq(transactions.id, transactionId), eq(transactions.userId, userId)))
      .limit(1);

    if (!transaction) {
      return error(404, { message: 'Transaction not found' });
    }

    return json({
      success: true,
      data: transaction
    });
  } catch (err) {
    console.error('Error fetching transaction:', err);
    return error(500, {
      message: 'Failed to fetch transaction'
    });
  }
};

// PUT /api/transactions/:id - Update a transaction
export const PUT: RequestHandler = async ({ params, request }) => {
  try {
    const transactionId = parseInt(params.id);
    if (isNaN(transactionId)) {
      return error(400, { message: 'Invalid transaction ID' });
    }

    // TODO: Get userId from Better Auth session
    const userId = 'temp-user-id'; // locals.session?.user?.id;

    const body = await request.json();
    const { categoryId, amount, description, createdAt } = body;

    // Check if transaction exists and belongs to user
    const [existingTransaction] = await db
      .select()
      .from(transactions)
      .where(and(eq(transactions.id, transactionId), eq(transactions.userId, userId)))
      .limit(1);

    if (!existingTransaction) {
      return error(404, { message: 'Transaction not found' });
    }

    // Validation and build update data
    const updateData: Partial<typeof transactions.$inferInsert> = {};

    if (categoryId !== undefined) {
      if (typeof categoryId !== 'number') {
        return error(400, { message: 'Category ID must be a number' });
      }
      // Verify category exists and belongs to user
      const [category] = await db
        .select()
        .from(categories)
        .where(and(eq(categories.id, categoryId), eq(categories.userId, userId)))
        .limit(1);

      if (!category) {
        return error(404, { message: 'Category not found' });
      }
      updateData.categoryId = categoryId;
    }

    if (amount !== undefined) {
      if (typeof amount !== 'number' || amount <= 0) {
        return error(400, { message: 'Amount must be a positive number' });
      }
      updateData.amount = Math.round(amount);
    }

    if (description !== undefined) {
      updateData.description = description?.trim() || null;
    }

    if (createdAt !== undefined) {
      updateData.createdAt = new Date(createdAt);
    }

    // Update transaction
    const [updatedTransaction] = await db
      .update(transactions)
      .set(updateData)
      .where(and(eq(transactions.id, transactionId), eq(transactions.userId, userId)))
      .returning();

    return json({
      success: true,
      data: updatedTransaction,
      message: 'Transaction updated successfully'
    });
  } catch (err) {
    console.error('Error updating transaction:', err);
    return error(500, {
      message: 'Failed to update transaction'
    });
  }
};

// DELETE /api/transactions/:id - Delete a transaction
export const DELETE: RequestHandler = async ({ params }) => {
  try {
    const transactionId = parseInt(params.id);
    if (isNaN(transactionId)) {
      return error(400, { message: 'Invalid transaction ID' });
    }

    // TODO: Get userId from Better Auth session
    const userId = 'temp-user-id'; // locals.session?.user?.id;

    // Check if transaction exists and belongs to user
    const [existingTransaction] = await db
      .select()
      .from(transactions)
      .where(and(eq(transactions.id, transactionId), eq(transactions.userId, userId)))
      .limit(1);

    if (!existingTransaction) {
      return error(404, { message: 'Transaction not found' });
    }

    // Delete transaction
    await db
      .delete(transactions)
      .where(and(eq(transactions.id, transactionId), eq(transactions.userId, userId)));

    return json({
      success: true,
      message: 'Transaction deleted successfully'
    });
  } catch (err) {
    console.error('Error deleting transaction:', err);
    return error(500, {
      message: 'Failed to delete transaction'
    });
  }
};

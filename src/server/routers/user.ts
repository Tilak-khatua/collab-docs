import { ne } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { protectedProcedure, router } from "../trpc";

export const userRouter = router({
  me: protectedProcedure.query(({ ctx }) => ctx.user),

  /** Other users, to suggest in the share dialog (small demo app). */
  others: protectedProcedure.query(async ({ ctx }) => {
    return db
      .select({ id: users.id, name: users.name, email: users.email })
      .from(users)
      .where(ne(users.id, ctx.user.id))
      .orderBy(users.name);
  }),
});

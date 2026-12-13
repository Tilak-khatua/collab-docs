import { router } from "../trpc";
import { documentRouter } from "./document";
import { userRouter } from "./user";

export const appRouter = router({
  document: documentRouter,
  user: userRouter,
});

export type AppRouter = typeof appRouter;

import { clerkMiddleware } from "@clerk/nextjs/server";

export default clerkMiddleware({
  publishableKey: process.env.CLERK_PUBLISHABLE_KEY,
  ...(process.env.NODE_ENV === "production"
    ? {
        frontendApiProxy: {
          enabled: true,
          path: "/api/__clerk",
        },
      }
    : {}),
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};

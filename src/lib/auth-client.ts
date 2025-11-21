import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  plugins: [],
});

export const useSession = () => {
  const { data: session, isPending } = authClient.useSession();
  return { session, isPending };
};

export const signIn = authClient.signIn;
export const signOut = authClient.signOut;

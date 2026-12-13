import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      pseudo: string;
      role: "user" | "admin";
      isNewUser?: boolean;
      googleId?: string;
      credits: number;
    } & DefaultSession["user"];
    accessToken?: string;
  }

  interface User {
    id: string;
    pseudo?: string;
    role?: "user" | "admin";
    isNewUser?: boolean;
    googleId?: string;
    credits?: number;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    pseudo?: string;
    role?: "user" | "admin";
    isNewUser?: boolean;
    googleId?: string;
    credits?: number;
    accessToken?: string;
  }
}

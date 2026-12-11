import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Prijava — Admin", robots: { index: false, follow: false } };

export default async function LoginPage() {
  if (await getCurrentAdmin()) redirect("/admin");
  const s = await getSettings();
  return (
    <div className="flex min-h-screen items-center justify-center bg-ivory-200 px-4">
      <div className="w-full max-w-sm">
        <p className="text-center font-serif text-3xl text-cocoa-600">{s.brand.name}</p>
        <p className="mt-1 text-center text-sm text-stone-500">Administracija prodavnice</p>
        <div className="a-card mt-8 p-6">
          <LoginForm />
        </div>
      </div>
    </div>
  );
}

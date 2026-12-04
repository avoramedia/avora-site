import { LoginForm } from "./LoginForm";
import { AdminLogin } from "./AdminLogin";
import { demoMode } from "@/lib/config";

export const metadata = { title: "Client login | Avora Media" };

export default async function Login({ searchParams }: { searchParams: Promise<{ expired?: string }> }) {
  const { expired } = await searchParams;
  return (
    <main className="flex min-h-[100svh] items-center justify-center px-5 pt-20">
      <div className="w-full max-w-md">
        <p className="eyebrow">Client portal</p>
        <h1 className="display mt-4 text-5xl md:text-6xl">Welcome back.</h1>
        <p className="mt-4 text-mist">Enter the email you booked with. We&apos;ll send a secure link, no password needed.</p>
        {demoMode && <p className="mt-4 rounded-lg border border-line px-3 py-2 text-sm text-mist">Sample mode: the portal isn&apos;t connected to its database yet, so you&apos;ll see example projects.</p>}
        {expired && <p role="alert" className="mt-4 text-red-300">That link didn&apos;t work or has expired. Send yourself a new one below.</p>}
        <LoginForm />
        <AdminLogin />
      </div>
    </main>
  );
}

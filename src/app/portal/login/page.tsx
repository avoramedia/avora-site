import { LoginForm } from "./LoginForm";
import { demoMode } from "@/lib/config";

export const metadata = { title: "Client login | Avora Media" };

export default async function Login({ searchParams }: { searchParams: Promise<{ expired?: string }> }) {
  const { expired } = await searchParams;
  return (
    <main className="flex min-h-[100svh] items-center justify-center px-5 pb-16 pt-28">
      <div className="w-full max-w-md">
        <LoginForm demo={demoMode} expired={!!expired} />
      </div>
    </main>
  );
}

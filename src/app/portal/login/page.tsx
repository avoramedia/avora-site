import { LoginForm } from "./LoginForm";

export const metadata = { title: "Client login | Avora Media" };

export default function Login() {
  return (
    <main className="flex min-h-[100svh] items-center justify-center px-5 pt-20">
      <div className="w-full max-w-md">
        <p className="eyebrow">Client portal</p>
        <h1 className="display mt-4 text-5xl md:text-6xl">Welcome back.</h1>
        <p className="mt-4 text-mist">Enter the email you booked with. We&apos;ll send a secure link, no password needed.</p>
        <LoginForm />
      </div>
    </main>
  );
}

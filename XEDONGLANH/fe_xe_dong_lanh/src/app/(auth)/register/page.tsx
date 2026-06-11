import { RegisterForm } from "@/components/auth/RegisterForm";

export default function RegisterPage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-ocean-950 p-6">
      <div className="absolute left-1/4 top-1/4 h-80 w-80 animate-drift rounded-full bg-cyan-400/10 blur-[110px]" />
      <div className="absolute bottom-1/4 right-1/4 h-96 w-96 animate-drift rounded-full bg-blue-700/10 blur-[120px] [animation-delay:-6s]" />
      <div className="pointer-events-none absolute inset-x-0 h-px animate-scan bg-gradient-to-r from-transparent via-cyan-400/25 to-transparent" />
      <RegisterForm />
    </main>
  );
}

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-h-[100dvh] w-full bg-[var(--canvas)] text-[var(--ink)] transition-colors">
      {children}
    </div>
  );
}

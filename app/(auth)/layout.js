// Next.js Route Group layout for (auth): wraps /login with its own clean shell and no navbar.
export default function AuthLayout({ children }) {
  return (
    <div className="auth-shell">
      <div className="container auth-brand">
        <div className="brand">
          <span className="brand-mark">♪</span>
          <span>Melodia</span>
        </div>
      </div>
      {children}
    </div>
  );
}

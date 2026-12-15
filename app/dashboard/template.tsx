// Re-mounts on every page change inside the dashboard so each page eases in.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}

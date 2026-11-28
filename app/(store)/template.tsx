/** Re-mounts on every storefront navigation so each page enters with the soft `.page-in` rise (globals.css). */
export default function StoreTemplate({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}

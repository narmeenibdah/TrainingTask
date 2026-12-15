import "./style.css";
export const metadata = {
  title: { default: "TenantDesk", template: "%s | TenantDesk" },
};
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

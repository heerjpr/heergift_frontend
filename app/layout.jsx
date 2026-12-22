import "./globals.css";
import { StoreProvider } from "@/context/StoreContext";

export const metadata = {
  title: "Heergift Collection | Thoughtful Gifts, Beautifully Wrapped",
  description: "Discover thoughtfully curated gift hampers and personalized gifts for every occasion."
};

export default function RootLayout({ children }) {
  return <html lang="en"><body><StoreProvider>{children}</StoreProvider></body></html>;
}

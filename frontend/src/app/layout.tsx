import type { Metadata } from "next";
import { WalletProvider } from "@/contexts/WalletContext";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import "./globals.css";
export const metadata: Metadata = {
    title: "RAIATA Studio | Digital Licenses",
    description: "Blockchain-based digital software licenses. Alyra certification proof of concept."
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return <html lang="en"><body><WalletProvider><Header/><main className="main-shell">{children}</main><Footer/></WalletProvider></body></html>;
}

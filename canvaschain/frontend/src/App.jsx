import { useState } from "react";
import Header from "./components/Header";
import RegisterArtwork from "./pages/RegisterArtwork";
import VerifyAuthenticity from "./pages/VerifyAuthenticity";
import PublicRegistry from "./pages/PublicRegistry";

export default function App() {
  const [tab, setTab] = useState("register");

  return (
    <div className="min-h-screen bg-canvas text-ivory">
      <div className="pointer-events-none fixed inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_at_top,rgb(212_175_55/0.10),transparent_70%)]" />
      <div className="relative flex min-h-screen flex-col">
        <Header activeTab={tab} onNavigate={setTab} />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
          {tab === "register" && <RegisterArtwork onNavigate={setTab} />}
          {tab === "verify" && <VerifyAuthenticity onNavigate={setTab} />}
          {tab === "registry" && <PublicRegistry onNavigate={setTab} />}
        </main>
        <footer className="border-t border-line px-4 py-6">
          <div className="mx-auto max-w-6xl text-center text-[11px] leading-relaxed text-muted">
            KanvasChain · Bukti keberadaan file dan verifikasi keaslian exact-byte. Status “Registered”
            bukan bukti hukum kepemilikan hak cipta.
          </div>
        </footer>
      </div>
    </div>
  );
}
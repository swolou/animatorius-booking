import { Link, useLocation } from "wouter";
import { useLongPress } from "@/hooks/use-long-press";
import { PartyPopper } from "lucide-react";

export function Header() {
  const [, setLocation] = useLocation();
  
  const longPressProps = useLongPress(() => {
    setLocation("/admin");
  }, 800);

  return (
    <header className="w-full bg-gradient-to-r from-primary via-pink-400 to-secondary text-white pt-12 pb-8 px-6 rounded-b-[2.5rem] shadow-lg shadow-primary/20 sticky top-0 z-50">
      <div className="max-w-3xl mx-auto flex flex-col items-center text-center">
        <Link href="/">
          <div 
            className="flex items-center gap-3 cursor-pointer group"
            {...longPressProps}
          >
            <PartyPopper className="w-8 h-8 text-yellow-300 group-hover:scale-110 transition-transform origin-bottom-left" />
            <h1 className="text-3xl md:text-4xl font-display font-bold tracking-tight text-white drop-shadow-sm">
              Registracija
            </h1>
            <span className="text-2xl animate-bounce" style={{ animationDuration: '2s' }}>✨</span>
          </div>
        </Link>
        <p className="mt-3 text-white/90 font-medium text-lg md:text-xl">
          Pasirinkite personažą, dieną ir laiką 🎈
        </p>
      </div>
    </header>
  );
}

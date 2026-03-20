import { useEffect } from "react";
import { useLocation } from "wouter";
import { PartyPopper, CalendarCheck, Home } from "lucide-react";
import { motion } from "framer-motion";
import { Button, Card, FadeIn } from "@/components/ui";
import { useBookingStore } from "@/store/use-booking-store";

export default function Confirmation() {
  const [, setLocation] = useLocation();
  const { characterName, date, time, reset } = useBookingStore();

  useEffect(() => {
    // Scroll to top
    window.scrollTo(0, 0);
    // Cleanup store on unmount so next time they go home it's fresh
    return () => reset();
  }, [reset]);

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center p-6 text-center">
      <motion.div
        initial={{ scale: 0, rotate: -45 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", bounce: 0.6, duration: 0.8 }}
        className="w-32 h-32 bg-gradient-to-tr from-primary to-secondary rounded-full flex items-center justify-center shadow-2xl shadow-primary/40 mb-8 relative"
      >
        <PartyPopper className="w-16 h-16 text-white" />
        {/* Floating emojis */}
        <motion.span animate={{ y: [0, -20, 0] }} transition={{ repeat: Infinity, duration: 2 }} className="absolute -top-4 -right-4 text-3xl">🎈</motion.span>
        <motion.span animate={{ y: [0, 20, 0] }} transition={{ repeat: Infinity, duration: 2.5 }} className="absolute bottom-0 -left-4 text-3xl">✨</motion.span>
      </motion.div>

      <FadeIn delay={0.2} className="w-full max-w-md">
        <h1 className="text-4xl md:text-5xl font-display font-bold text-foreground mb-4">
          Valio! 🎉
        </h1>
        <p className="text-xl text-muted-foreground mb-8">
          Jūsų registracija sėkmingai gauta! Susisieksime su jumis artimiausiu metu.
        </p>

        {(characterName || date) && (
          <Card className="p-6 text-left mb-8 bg-white glass-panel border-2 border-primary/20">
            <h3 className="font-bold text-lg border-b border-border pb-3 mb-4 flex items-center gap-2">
              <CalendarCheck className="text-primary w-5 h-5" /> 
              Užsakymo detalės
            </h3>
            <ul className="space-y-3 text-lg">
              <li className="flex justify-between">
                <span className="text-muted-foreground">Personažas:</span>
                <span className="font-bold">{characterName}</span>
              </li>
              <li className="flex justify-between">
                <span className="text-muted-foreground">Data:</span>
                <span className="font-bold">{date}</span>
              </li>
              <li className="flex justify-between">
                <span className="text-muted-foreground">Laikas:</span>
                <span className="font-bold">{time}</span>
              </li>
            </ul>
          </Card>
        )}

        <Button 
          variant="secondary" 
          size="lg" 
          onClick={() => setLocation("/")}
          className="w-full text-lg"
        >
          <Home className="mr-2 w-5 h-5" /> Grįžti į pradžią
        </Button>
      </FadeIn>
    </div>
  );
}

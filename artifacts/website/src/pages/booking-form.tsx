import { useEffect } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { ChevronLeft, Info } from "lucide-react";
import { useBookingStore } from "@/store/use-booking-store";
import { Card, Input, Button, FadeIn } from "@/components/ui";
import { useCreateBooking } from "@workspace/api-client-react";

const bookingSchema = z.object({
  clientName: z.string().min(2, "Vardas privalomas (min. 2 simboliai)"),
  clientPhone: z.string().min(8, "Neteisingas telefono numeris"),
  clientEmail: z.string().email("Neteisingas el. pašto adresas"),
  clientAddress: z.string().min(5, "Adresas per trumpas (min. 5 simboliai)"),
});

type BookingFormValues = z.infer<typeof bookingSchema>;

export default function BookingForm() {
  const [, setLocation] = useLocation();
  const { characterId, characterName, date, time } = useBookingStore();
  const createBookingMutation = useCreateBooking();

  const { register, handleSubmit, formState: { errors } } = useForm<BookingFormValues>({
    resolver: zodResolver(bookingSchema),
  });

  useEffect(() => {
    if (!characterId || !date || !time) {
      setLocation("/");
    }
  }, [characterId, date, time, setLocation]);

  const onSubmit = async (data: BookingFormValues) => {
    if (!characterId || !date || !time) return;

    try {
      await createBookingMutation.mutateAsync({
        data: {
          characterId,
          date,
          time,
          ...data,
        }
      });
      setLocation("/confirmation");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Įvyko klaida registruojant. Bandykite dar kartą.";
      alert(message);
    }
  };

  if (!characterId || !date || !time) return null;

  return (
    <div className="px-4 py-8 max-w-xl mx-auto pb-24">
      <button 
        onClick={() => setLocation("/")}
        className="flex items-center text-muted-foreground hover:text-foreground font-bold mb-6 transition-colors"
      >
        <ChevronLeft className="w-5 h-5 mr-1" />
        Atgal
      </button>

      <FadeIn>
        <Card className="p-6 mb-8 bg-gradient-to-br from-primary/10 to-secondary/10 border-none shadow-md">
          <h2 className="text-xl font-display font-bold mb-4 flex items-center gap-2">
            <Info className="w-5 h-5 text-primary" /> Jūsų pasirinkimas
          </h2>
          <div className="space-y-2 text-lg">
            <p className="flex justify-between border-b border-white/40 pb-2">
              <span className="text-muted-foreground">Personažas:</span>
              <span className="font-bold text-foreground">{characterName}</span>
            </p>
            <p className="flex justify-between border-b border-white/40 pb-2">
              <span className="text-muted-foreground">Data:</span>
              <span className="font-bold text-foreground">{date}</span>
            </p>
            <p className="flex justify-between">
              <span className="text-muted-foreground">Laikas:</span>
              <span className="font-bold text-foreground">{time}</span>
            </p>
          </div>
        </Card>
      </FadeIn>

      <FadeIn delay={0.1}>
        <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
          <span className="text-3xl">📝</span> Kontaktinė informacija
        </h2>
        
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <Input 
            label="Jūsų vardas" 
            placeholder="Vardenis Pavardenis"
            {...register("clientName")}
            error={errors.clientName?.message}
          />
          
          <Input 
            label="Telefono numeris" 
            placeholder="+370 600 00000"
            type="tel"
            {...register("clientPhone")}
            error={errors.clientPhone?.message}
          />
          
          <Input 
            label="El. paštas" 
            placeholder="vardas@pavyzdys.lt"
            type="email"
            {...register("clientEmail")}
            error={errors.clientEmail?.message}
          />
          
          <Input 
            label="Šventės adresas" 
            placeholder="Gatvės g. 1, Miestas"
            {...register("clientAddress")}
            error={errors.clientAddress?.message}
          />

          <Button 
            type="submit" 
            size="lg" 
            className="w-full mt-8 text-xl"
            isLoading={createBookingMutation.isPending}
          >
            Patvirtinti registraciją ✨
          </Button>
        </form>
      </FadeIn>
    </div>
  );
}

import { useState, useMemo } from "react";
import { useLocation } from "wouter";
import { 
  format, 
  addMonths, 
  subMonths, 
  startOfMonth, 
  endOfMonth, 
  eachDayOfInterval, 
  isSameDay, 
  isPast, 
  isToday,
  startOfDay
} from "date-fns";
import { lt } from "date-fns/locale";
import { ChevronLeft, ChevronRight, Check, Image as ImageIcon } from "lucide-react";
import { cn, Card, FadeIn, Button } from "@/components/ui";
import { useBookingStore } from "@/store/use-booking-store";
import { useListCharacters, useGetBookedDates, useGetAvailableSlots } from "@workspace/api-client-react";

const DAYS_LT = ["Pr", "An", "Tr", "Kt", "Pn", "Št", "Sk"];

export default function Home() {
  const [, setLocation] = useLocation();
  const { characterId, setCharacter, date: selectedDate, setDate, time: selectedTime, setTime } = useBookingStore();
  const [currentMonth, setCurrentMonth] = useState(startOfMonth(new Date()));

  const { data: characters, isLoading: charsLoading } = useListCharacters();
  
  const { data: bookedDates } = useGetBookedDates({
    year: currentMonth.getFullYear(),
    month: currentMonth.getMonth() + 1
  });

  const { data: timeSlots, isLoading: slotsLoading } = useGetAvailableSlots(
    { date: selectedDate || "", characterId: characterId || undefined },
    { query: { enabled: !!selectedDate && !!characterId } }
  );

  const bookedDateMap = useMemo(() => {
    const map: Record<string, any> = {};
    if (bookedDates) {
      bookedDates.forEach(bd => {
        map[bd.date] = bd;
      });
    }
    return map;
  }, [bookedDates]);

  const daysInMonth = useMemo(() => {
    const start = startOfMonth(currentMonth);
    const end = endOfMonth(currentMonth);
    const days = eachDayOfInterval({ start, end });
    
    // Adjust so Monday is 0
    let startDayOfWeek = start.getDay() - 1;
    if (startDayOfWeek === -1) startDayOfWeek = 6;

    const paddedDays = Array(startDayOfWeek).fill(null).concat(days);
    return paddedDays;
  }, [currentMonth]);

  const handleNextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const handlePrevMonth = () => {
    const prev = subMonths(currentMonth, 1);
    if (!isPast(endOfMonth(prev))) {
      setCurrentMonth(prev);
    }
  };

  const handleDateClick = (day: Date) => {
    const dateStr = format(day, "yyyy-MM-dd");
    const dayData = bookedDateMap[dateStr];
    
    if (dayData?.blocked) {
      window.alert("Atsiprašome, šią dieną nedirbame 🎭");
      return;
    }
    
    const fullyBooked = !dayData?.blocked && dayData?.totalSlots > 0 && dayData?.bookedSlots >= dayData?.totalSlots;
    if (fullyBooked || isPast(startOfDay(day))) return;

    setDate(dateStr);
  };

  return (
    <div className="pb-32">
      {/* CHARACTERS SECTION */}
      <section className="mt-8 px-4 md:px-6 max-w-5xl mx-auto">
        <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
          <span className="text-3xl">🎭</span> Personažai
        </h2>
        
        {charsLoading ? (
          <div className="flex gap-4 overflow-x-auto hide-scrollbar pb-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="min-w-[140px] h-[180px] bg-muted animate-pulse rounded-3xl" />
            ))}
          </div>
        ) : (
          <div className="flex gap-4 overflow-x-auto hide-scrollbar pb-6 pt-2 px-2 -mx-2">
            {characters?.map((char, i) => {
              const isSelected = characterId === char.id;
              return (
                <FadeIn key={char.id} delay={i * 0.1}>
                  <Card 
                    className={cn(
                      "min-w-[140px] w-[140px] flex flex-col items-center p-4 cursor-pointer transition-all duration-300",
                      isSelected 
                        ? "border-primary ring-4 ring-primary/20 scale-105 shadow-xl shadow-primary/20" 
                        : "hover:scale-105 hover:shadow-lg hover:border-primary/50"
                    )}
                    onClick={() => setCharacter(char.id, char.name)}
                  >
                    <div className="w-24 h-24 rounded-full overflow-hidden bg-primary/10 mb-3 border-4 border-white shadow-inner flex items-center justify-center relative">
                      {char.photoUrls?.[0] ? (
                        <img src={char.photoUrls[0]} alt={char.name} className="w-full h-full object-cover" />
                      ) : (
                        <ImageIcon className="w-8 h-8 text-primary/40" />
                      )}
                      {isSelected && (
                        <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                          <div className="bg-white rounded-full p-1 shadow-md">
                            <Check className="w-6 h-6 text-primary" />
                          </div>
                        </div>
                      )}
                    </div>
                    <h3 className="font-bold text-center text-sm leading-tight text-foreground">{char.name}</h3>
                  </Card>
                </FadeIn>
              );
            })}
          </div>
        )}
      </section>

      {/* CALENDAR SECTION */}
      <section className="mt-8 px-4 md:px-6 max-w-xl mx-auto">
        <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
          <span className="text-3xl">📅</span> Kalendorius
        </h2>
        
        <FadeIn delay={0.2}>
          <Card className="p-6 glass-panel">
            <div className="flex justify-between items-center mb-6">
              <button 
                onClick={handlePrevMonth}
                disabled={isPast(endOfMonth(subMonths(currentMonth, 1)))}
                className="w-10 h-10 rounded-full bg-muted flex items-center justify-center hover:bg-primary/20 hover:text-primary transition-colors disabled:opacity-30 disabled:pointer-events-none"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <h3 className="text-xl font-display font-bold capitalize">
                {format(currentMonth, 'LLLL yyyy', { locale: lt })}
              </h3>
              <button 
                onClick={handleNextMonth}
                className="w-10 h-10 rounded-full bg-muted flex items-center justify-center hover:bg-primary/20 hover:text-primary transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-2 mb-2">
              {DAYS_LT.map(d => (
                <div key={d} className="text-center font-bold text-muted-foreground text-sm py-2">
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-2">
              {daysInMonth.map((day, idx) => {
                if (!day) return <div key={`empty-${idx}`} />;
                
                const dateStr = format(day, "yyyy-MM-dd");
                const dayData = bookedDateMap[dateStr];
                const isSelected = selectedDate === dateStr;
                const isPastDay = isPast(startOfDay(day)) && !isToday(day);
                
                const isBlocked = dayData?.blocked === true;
                const fullyBooked = !isBlocked && dayData?.totalSlots > 0 && dayData?.bookedSlots >= dayData?.totalSlots;
                const partiallyBooked = !isBlocked && !fullyBooked && dayData?.bookedSlots > 0;
                
                const isDisabled = isPastDay || fullyBooked;

                return (
                  <button
                    key={dateStr}
                    onClick={() => handleDateClick(day)}
                    disabled={isDisabled && !isBlocked} // Blocked is clickable for the alert
                    className={cn(
                      "aspect-square rounded-2xl flex flex-col items-center justify-center relative transition-all duration-200 text-base font-semibold",
                      isSelected 
                        ? "bg-secondary text-white shadow-md shadow-secondary/40 scale-105" 
                        : isToday(day) && !isDisabled && !isBlocked
                          ? "bg-primary/10 text-primary border-2 border-primary/20"
                          : "bg-transparent text-foreground hover:bg-muted",
                      (isDisabled || isBlocked) && !isSelected && "opacity-30",
                      isBlocked && "cursor-pointer" // Make sure it shows pointer even if it looks disabled
                    )}
                  >
                    <span>{format(day, "d")}</span>
                    {partiallyBooked && !isSelected && !isPastDay && (
                      <span className="w-1.5 h-1.5 rounded-full bg-primary absolute bottom-1.5" />
                    )}
                  </button>
                );
              })}
            </div>
          </Card>
        </FadeIn>
      </section>

      {/* TIME SLOTS SECTION */}
      {selectedDate && characterId && (
        <section className="mt-10 px-4 md:px-6 max-w-xl mx-auto">
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
            <span className="text-3xl">⏰</span> Pasirinkite laiką
          </h2>
          
          <FadeIn delay={0.1}>
            {slotsLoading ? (
              <div className="grid grid-cols-3 gap-3">
                {[1,2,3,4,5,6].map(i => (
                  <div key={i} className="h-12 bg-muted animate-pulse rounded-xl" />
                ))}
              </div>
            ) : timeSlots?.length === 0 ? (
              <Card className="p-8 text-center bg-primary/5 border-primary/20">
                <p className="text-lg font-bold text-primary">Šią dieną laisvų laikų nėra 😔</p>
                <p className="text-muted-foreground mt-2">Prašome pasirinkti kitą datą.</p>
              </Card>
            ) : (
              <div className="grid grid-cols-3 gap-3">
                {timeSlots?.map((slot) => {
                  const isSelected = selectedTime === slot.time;
                  return (
                    <button
                      key={slot.time}
                      disabled={!slot.available}
                      onClick={() => setTime(slot.time)}
                      className={cn(
                        "h-12 rounded-xl font-bold text-lg transition-all duration-200",
                        !slot.available && "opacity-40 bg-muted text-muted-foreground line-through cursor-not-allowed",
                        slot.available && !isSelected && "bg-white border-2 border-border hover:border-accent hover:text-accent shadow-sm",
                        isSelected && "bg-accent text-white shadow-md shadow-accent/30 border-2 border-accent scale-105"
                      )}
                    >
                      {slot.time}
                    </button>
                  );
                })}
              </div>
            )}
          </FadeIn>
        </section>
      )}

      {/* BOTTOM BAR */}
      <div className={cn(
        "fixed bottom-0 left-0 right-0 p-4 bg-white/90 backdrop-blur-lg border-t border-border shadow-[0_-10px_30px_rgba(0,0,0,0.05)] transition-transform duration-500 z-40",
        characterId && selectedDate && selectedTime ? "translate-y-0" : "translate-y-full"
      )}>
        <div className="max-w-xl mx-auto flex items-center justify-between">
          <div>
            <p className="font-bold text-foreground">{selectedDate} • {selectedTime}</p>
            <p className="text-sm text-muted-foreground">Pasirinkta</p>
          </div>
          <Button size="lg" onClick={() => setLocation("/booking")} className="px-10 text-lg">
            Toliau <ChevronRight className="ml-2 w-5 h-5" />
          </Button>
        </div>
      </div>
    </div>
  );
}

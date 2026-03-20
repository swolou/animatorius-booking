import { useState, useMemo } from "react";
import { useLocation } from "wouter";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isPast, addMonths, subMonths, isToday, addDays, endOfWeek, startOfWeek } from "date-fns";
import { lt } from "date-fns/locale";
import { LogOut, CheckCircle2, XCircle, Trash2, Calendar as CalendarIcon, List, ChevronLeft, ChevronRight } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useListBookings, 
  useConfirmBooking, 
  useRejectBooking, 
  useDeleteBooking,
  useListBlockedDates,
  useCreateBlockedDate,
  useDeleteBlockedDate,
  ListBookingsStatus,
  getListBookingsQueryKey,
  getListBlockedDatesQueryKey,
  getGetBookedDatesQueryKey,
  getGetAvailableSlotsQueryKey,
  Booking
} from "@workspace/api-client-react";
import { cn, Button, Card, FadeIn } from "@/components/ui";

type TabType = "bookings" | "calendar";
type DateFilter = "all" | "today" | "tomorrow" | "this_week";

const STATUS_MAP: Record<string, { label: string; color: string }> = {
  pending: { label: "Laukianti", color: "bg-yellow-100 text-yellow-800 border-yellow-300" },
  confirmed: { label: "Patvirtinta", color: "bg-green-100 text-green-800 border-green-300" },
  rejected: { label: "Atmesta", color: "bg-red-100 text-red-800 border-red-300" },
};

const DAYS_LT = ["Pr", "An", "Tr", "Kt", "Pn", "Št", "Sk"];

function matchesDateFilter(booking: Booking, filter: DateFilter): boolean {
  if (filter === "all") return true;
  const today = new Date();
  const bookingDate = new Date(booking.date + "T00:00:00");
  
  if (filter === "today") {
    return isToday(bookingDate);
  }
  if (filter === "tomorrow") {
    const tomorrow = addDays(today, 1);
    return format(bookingDate, "yyyy-MM-dd") === format(tomorrow, "yyyy-MM-dd");
  }
  if (filter === "this_week") {
    const weekStart = startOfWeek(today, { weekStartsOn: 1 });
    const weekEnd = endOfWeek(today, { weekStartsOn: 1 });
    return bookingDate >= weekStart && bookingDate <= weekEnd;
  }
  return true;
}

export default function Admin() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<TabType>("bookings");
  const [statusFilter, setStatusFilter] = useState<ListBookingsStatus | "all">("all");
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  
  const { data: bookings, isLoading: bookingsLoading } = useListBookings({
    status: statusFilter === "all" ? undefined : statusFilter
  });
  
  const filteredBookings = useMemo(() => {
    if (!bookings) return [];
    return bookings.filter(b => matchesDateFilter(b, dateFilter));
  }, [bookings, dateFilter]);

  const confirmMutation = useConfirmBooking({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListBookingsQueryKey() }) }
  });
  const rejectMutation = useRejectBooking({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListBookingsQueryKey() }) }
  });
  const deleteMutation = useDeleteBooking({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListBookingsQueryKey() }) }
  });

  const handleDelete = (id: number) => {
    if (window.confirm("Ar tikrai norite ištrinti šią registraciją?")) {
      deleteMutation.mutate({ id });
    }
  };

  const [currentMonth, setCurrentMonth] = useState(startOfMonth(new Date()));
  const { data: blockedDates } = useListBlockedDates({
    year: currentMonth.getFullYear(),
    month: currentMonth.getMonth() + 1
  });

  const createBlockedDateMutation = useCreateBlockedDate({
    mutation: { 
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListBlockedDatesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetBookedDatesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetAvailableSlotsQueryKey() });
      }
    }
  });
  
  const deleteBlockedDateMutation = useDeleteBlockedDate({
    mutation: { 
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListBlockedDatesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetBookedDatesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetAvailableSlotsQueryKey() });
      }
    }
  });

  const blockedDateSet = new Set(blockedDates?.map(bd => bd.date) || []);

  const handleDateToggle = (dateStr: string) => {
    if (blockedDateSet.has(dateStr)) {
      deleteBlockedDateMutation.mutate({ date: dateStr });
    } else {
      createBlockedDateMutation.mutate({ data: { date: dateStr } });
    }
  };

  const start = startOfMonth(currentMonth);
  const end = endOfMonth(currentMonth);
  const days = eachDayOfInterval({ start, end });
  let startDayOfWeek = start.getDay() - 1;
  if (startDayOfWeek === -1) startDayOfWeek = 6;
  const paddedDays = Array(startDayOfWeek).fill(null).concat(days);

  return (
    <div className="min-h-screen bg-muted/30 pb-20">
      <header className="bg-foreground text-background py-6 px-6 sticky top-0 z-50 shadow-md">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold font-display">Administratorius</h1>
            <p className="text-muted opacity-80 text-sm">Valdykite rezervacijas ir laisvas dienas</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => setLocation("/")} className="border-white/20 text-white hover:bg-white/10">
            <LogOut className="w-4 h-4 mr-2" /> Išeiti
          </Button>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 mt-8">
        <div className="flex bg-white rounded-xl shadow-sm p-1 mb-8">
          <button 
            onClick={() => setActiveTab("bookings")}
            className={cn(
              "flex-1 py-3 px-4 rounded-lg font-bold flex items-center justify-center gap-2 transition-all",
              activeTab === "bookings" ? "bg-primary text-white shadow-sm" : "text-muted-foreground hover:bg-muted"
            )}
          >
            <List className="w-5 h-5" /> Registracijos
          </button>
          <button 
            onClick={() => setActiveTab("calendar")}
            className={cn(
              "flex-1 py-3 px-4 rounded-lg font-bold flex items-center justify-center gap-2 transition-all",
              activeTab === "calendar" ? "bg-primary text-white shadow-sm" : "text-muted-foreground hover:bg-muted"
            )}
          >
            <CalendarIcon className="w-5 h-5" /> Laisvos dienos
          </button>
        </div>

        {activeTab === "bookings" && (
          <FadeIn>
            <div className="flex gap-2 overflow-x-auto hide-scrollbar mb-4 pb-2">
              <Button 
                size="sm" 
                variant={statusFilter === "all" ? "primary" : "outline"} 
                onClick={() => setStatusFilter("all")}
              >Visos</Button>
              <Button 
                size="sm" 
                variant={statusFilter === "pending" ? "primary" : "outline"} 
                onClick={() => setStatusFilter("pending")}
              >Laukiančios</Button>
              <Button 
                size="sm" 
                variant={statusFilter === "confirmed" ? "primary" : "outline"} 
                onClick={() => setStatusFilter("confirmed")}
              >Patvirtintos</Button>
              <Button 
                size="sm" 
                variant={statusFilter === "rejected" ? "primary" : "outline"} 
                onClick={() => setStatusFilter("rejected")}
              >Atmestos</Button>
            </div>

            <div className="flex gap-2 overflow-x-auto hide-scrollbar mb-6 pb-2">
              <Button 
                size="sm" 
                variant={dateFilter === "all" ? "secondary" : "outline"} 
                onClick={() => setDateFilter("all")}
              >Visos datos</Button>
              <Button 
                size="sm" 
                variant={dateFilter === "today" ? "secondary" : "outline"} 
                onClick={() => setDateFilter("today")}
              >Šiandien</Button>
              <Button 
                size="sm" 
                variant={dateFilter === "tomorrow" ? "secondary" : "outline"} 
                onClick={() => setDateFilter("tomorrow")}
              >Rytoj</Button>
              <Button 
                size="sm" 
                variant={dateFilter === "this_week" ? "secondary" : "outline"} 
                onClick={() => setDateFilter("this_week")}
              >Šią savaitę</Button>
            </div>

            {bookingsLoading ? (
              <div className="space-y-4">
                {[1,2,3].map(i => <div key={i} className="h-40 bg-white rounded-2xl animate-pulse" />)}
              </div>
            ) : filteredBookings.length === 0 ? (
              <Card className="p-12 text-center text-muted-foreground">
                <List className="w-12 h-12 mx-auto mb-4 opacity-20" />
                <p className="text-lg font-bold">Registracijų nerasta</p>
              </Card>
            ) : (
              <div className="space-y-4">
                {filteredBookings.map(booking => (
                  <Card key={booking.id} className="p-5">
                    <div className="flex flex-col md:flex-row justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-bold text-lg">{booking.characterName}</h3>
                          <span className={cn("px-3 py-1 text-xs font-bold rounded-full border", STATUS_MAP[booking.status]?.color)}>
                            {STATUS_MAP[booking.status]?.label}
                          </span>
                        </div>
                        <p className="text-muted-foreground flex items-center gap-2 mb-1">
                          <CalendarIcon className="w-4 h-4" /> {booking.date} • {booking.time}
                        </p>
                        <div className="bg-muted/50 p-3 rounded-xl mt-3 space-y-1 text-sm">
                          <p><span className="font-bold">Klientas:</span> {booking.clientName}</p>
                          <p><span className="font-bold">Tel:</span> {booking.clientPhone}</p>
                          <p><span className="font-bold">El.p:</span> {booking.clientEmail}</p>
                          <p><span className="font-bold">Adresas:</span> {booking.clientAddress}</p>
                        </div>
                      </div>

                      <div className="flex flex-row md:flex-col gap-2 shrink-0 md:w-40">
                        {booking.status === "pending" && (
                          <>
                            <Button 
                              size="sm" 
                              variant="success" 
                              onClick={() => confirmMutation.mutate({ id: booking.id })}
                            ><CheckCircle2 className="w-4 h-4 mr-1" /> Tvirtinti</Button>
                            <Button 
                              size="sm" 
                              variant="danger"
                              className="bg-red-500 hover:bg-red-600" 
                              onClick={() => rejectMutation.mutate({ id: booking.id })}
                            ><XCircle className="w-4 h-4 mr-1" /> Atmesti</Button>
                          </>
                        )}
                        <Button 
                          size="sm" 
                          variant="ghost" 
                          className="text-destructive hover:bg-destructive/10 mt-auto"
                          onClick={() => handleDelete(booking.id)}
                        ><Trash2 className="w-4 h-4 mr-1" /> Ištrinti</Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </FadeIn>
        )}

        {activeTab === "calendar" && (
          <FadeIn>
            <Card className="p-6">
              <div className="text-center mb-6">
                <h2 className="text-xl font-bold mb-2">Blokuoti dienas</h2>
                <p className="text-muted-foreground text-sm">Paspauskite ant dienos, kad ją užblokuotumėte arba atblokuotumėte. Užblokuotomis dienomis klientai negalės registruotis.</p>
              </div>

              <div className="max-w-md mx-auto">
                <div className="flex justify-between items-center mb-6">
                  <Button variant="outline" size="icon" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}>
                    <ChevronLeft className="w-5 h-5" />
                  </Button>
                  <h3 className="text-xl font-display font-bold capitalize">
                    {format(currentMonth, 'LLLL yyyy', { locale: lt })}
                  </h3>
                  <Button variant="outline" size="icon" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}>
                    <ChevronRight className="w-5 h-5" />
                  </Button>
                </div>

                <div className="grid grid-cols-7 gap-2 mb-2">
                  {DAYS_LT.map(d => (
                    <div key={d} className="text-center font-bold text-muted-foreground text-sm py-2">
                      {d}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-2">
                  {paddedDays.map((day, idx) => {
                    if (!day) return <div key={`empty-${idx}`} />;
                    
                    const dateStr = format(day, "yyyy-MM-dd");
                    const isBlocked = blockedDateSet.has(dateStr);
                    const past = isPast(day) && format(day, 'yyyy-MM-dd') !== format(new Date(), 'yyyy-MM-dd');

                    return (
                      <button
                        key={dateStr}
                        disabled={past}
                        onClick={() => handleDateToggle(dateStr)}
                        className={cn(
                          "aspect-square rounded-xl flex items-center justify-center font-bold transition-all duration-200",
                          past ? "opacity-30 bg-muted cursor-not-allowed" 
                               : isBlocked 
                                  ? "bg-destructive text-white shadow-md scale-105" 
                                  : "bg-muted/50 hover:bg-primary/20 text-foreground"
                        )}
                      >
                        {format(day, "d")}
                      </button>
                    );
                  })}
                </div>
              </div>
            </Card>
          </FadeIn>
        )}
      </div>
    </div>
  );
}

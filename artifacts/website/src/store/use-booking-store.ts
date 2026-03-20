import { create } from "zustand";

interface BookingState {
  characterId: number | null;
  characterName: string | null;
  date: string | null;
  time: string | null;
  setCharacter: (id: number | null, name: string | null) => void;
  setDate: (date: string | null) => void;
  setTime: (time: string | null) => void;
  reset: () => void;
}

export const useBookingStore = create<BookingState>((set) => ({
  characterId: null,
  characterName: null,
  date: null,
  time: null,
  setCharacter: (id, name) => set({ characterId: id, characterName: name, time: null }),
  setDate: (date) => set({ date, time: null }),
  setTime: (time) => set({ time }),
  reset: () => set({ characterId: null, characterName: null, date: null, time: null }),
}));

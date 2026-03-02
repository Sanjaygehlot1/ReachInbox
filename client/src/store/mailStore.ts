import { create } from 'zustand';
import { EmailJob } from '@/src/types';

interface MailState {
  selectedMail: EmailJob | null;
  setSelectedMail: (mail: EmailJob) => void;
  clearSelectedMail: () => void;
}

export const useMailStore = create<MailState>((set) => ({
  selectedMail: null,
  setSelectedMail: (mail) => set({ selectedMail: mail }),
  clearSelectedMail: () => set({ selectedMail: null }),
}));
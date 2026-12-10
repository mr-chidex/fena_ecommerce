import { create } from "zustand";

type CartState = {
  quantities: Record<string, number>;
  setQuantity: (productId: string, quantity: number) => void;
  clear: () => void;
};

export const useCart = create<CartState>((set) => ({
  quantities: {},
  setQuantity(productId, quantity) {
    set((state) => {
      const next = { ...state.quantities };
      if (quantity <= 0) {
        delete next[productId];
      } else {
        next[productId] = quantity;
      }
      return { quantities: next };
    });
  },
  clear() {
    set({ quantities: {} });
  },
}));

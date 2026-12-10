import { create } from "zustand";

type SessionState = {
  selectedCustomerId: string | null;
  selectedCouponCode: string | null;
  selectedOrderId: string | null;
  emailForceFail: boolean;
  emailFailureRate: number;
  selectCustomer: (customerId: string | null) => void;
  selectCoupon: (code: string | null) => void;
  selectOrder: (orderId: string | null) => void;
  setEmailForceFail: (value: boolean) => void;
  setEmailFailureRate: (value: number) => void;
};

export const useSession = create<SessionState>((set) => ({
  selectedCustomerId: null,
  selectedCouponCode: null,
  selectedOrderId: null,
  emailForceFail: false,
  emailFailureRate: 0,
  selectCustomer(customerId) {
    set({
      selectedCustomerId: customerId,
      selectedCouponCode: null,
      selectedOrderId: null,
    });
  },
  selectCoupon(code) {
    set({ selectedCouponCode: code });
  },
  selectOrder(orderId) {
    set({ selectedOrderId: orderId });
  },
  setEmailForceFail(value) {
    set({ emailForceFail: value });
  },
  setEmailFailureRate(value) {
    set({ emailFailureRate: value });
  },
}));

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import AuthPage from "@/pages/AuthPage";
import { LanguageProvider } from "@/i18n";
import { confirmedPhone, smsAvailable, tmPhone } from "@/lib/phoneAuth";

const session = vi.hoisted(() => ({ user: null as null | { id: string }, isLoading: false }));
const auth = vi.hoisted(() => ({ signInWithOtp: vi.fn(), verifyOtp: vi.fn(), signUp: vi.fn() }));
vi.mock("@/context/AuthContext", () => ({ useAuth: () => session }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth } }));
vi.mock("@/components/SocialSignInButtons", () => ({ default: () => null }));

const fetchMock = vi.fn();
const page = (mode: "register" | "login" | "forgot" = "register") => (
  <LanguageProvider>
    <MemoryRouter initialEntries={[{ pathname: "/" + mode, state: { from: "/cart" } }]}>
      <Routes>
        <Route path={"/" + mode} element={<AuthPage mode={mode} />} />
        <Route path="/cart" element={<h1>Test cart</h1>} />
      </Routes>
    </MemoryRouter>
  </LanguageProvider>
);
const enter = (id: string, value: string) => fireEvent.change(document.getElementById(id)!, { target: { value } });
async function openPhone(mode: "register" | "login" = "register") {
  const view = render(page(mode));
  fireEvent.click(await screen.findByText("По SMS"));
  if (mode === "register") enter("phoneName", " Aýlar ");
  enter("phone", "65 00 00 00");
  return view;
}
beforeEach(() => {
  localStorage.setItem("lumiere-language", "ru");
  session.user = null;
  auth.signInWithOtp.mockResolvedValue({ error: null });
  fetchMock.mockImplementation(async (url: string) => Response.json(url.endsWith("/status")
    ? { available: true } : { external: { phone: true }, phone_autoconfirm: false }));
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("ResizeObserver", class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("phone OTP", () => {
  it("normalizes local numbers and only suggests a confirmed phone for an order", () => {
    for (const n of ["+993 (65) 00-00-00", "99365000000", "8 65 000000", "65000000"]) {
      expect(tmPhone(n)).toBe("+99365000000");
    }
    for (const n of ["", "abc65000000", "+99865000000", "6500000", "+65000000"]) expect(tmPhone(n)).toBeNull();
    expect(confirmedPhone({ phone: "99365000000" })).toBe("");
    expect(confirmedPhone({ phone: "99365000000", phone_confirmed_at: "today" })).toBe("+99365000000");
  });

  it("fails closed if automatic confirmation is on, phone auth is off, or a service fails", async () => {
    const signal = new AbortController().signal;
    for (const settings of [{ external: { phone: true }, phone_autoconfirm: true }, { external: { phone: false } }, {}]) {
      fetchMock.mockResolvedValueOnce(Response.json({ available: true })).mockResolvedValueOnce(Response.json(settings));
      expect(await smsAvailable(signal)).toBe(false);
    }
    fetchMock.mockRejectedValueOnce(new Error("offline"));
    expect(await smsAvailable(signal)).toBe(false);
  });

  it("keeps email registration usable before the sender is configured", async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ available: false }));
    auth.signUp.mockResolvedValueOnce({ data: { session: null }, error: null });
    render(page());
    enter("fullName", "Aýlar");
    enter("email", "example@example.com");
    enter("password", "test-account");
    enter("confirmPassword", "test-account");
    await act(async () => { fireEvent.submit(document.querySelector("form")!); });
    expect(auth.signUp).toHaveBeenCalledOnce();
    expect(screen.queryByText("По SMS")).toBeNull();
    expect(auth.signInWithOtp).not.toHaveBeenCalled();
  });

  it("requests one code, keeps the original number and redirects only with a session", async () => {
    const view = await openPhone();
    const form = document.querySelector("form")!;
    fireEvent.submit(form);
    fireEvent.submit(form);
    await screen.findByLabelText("Код из SMS");
    expect(auth.signInWithOtp).toHaveBeenCalledOnce();
    expect(auth.signInWithOtp).toHaveBeenCalledWith({
      phone: "+99365000000",
      options: { channel: "sms", shouldCreateUser: true, data: { full_name: "Aýlar", email_notifications: false } },
    });
    expect(screen.getByText(/Повтор через/)).toBeDisabled();
    auth.verifyOtp.mockResolvedValueOnce({ data: {}, error: { status: 403 } });
    enter("otp", "001 234");
    fireEvent.click(screen.getByText("Подтвердить"));
    expect(await screen.findByRole("alert")).toHaveTextContent("Код неверный");
    expect(auth.verifyOtp).toHaveBeenCalledWith({ phone: "+99365000000", token: "001234", type: "sms" });
    expect(screen.getByLabelText("Код из SMS")).toHaveValue("");
    expect(screen.queryByText("Test cart")).toBeNull();
    auth.verifyOtp.mockResolvedValueOnce({ data: { session: {} }, error: null });
    enter("otp", "012345");
    await act(async () => { fireEvent.click(screen.getByText("Подтвердить")); });
    session.user = { id: "customer" };
    view.rerender(page());
    expect(await screen.findByText("Test cart")).toBeInTheDocument();
  });

  it("does not create a user on login and blocks retries across edits", async () => {
    await openPhone("login");
    vi.useFakeTimers();
    await act(async () => { fireEvent.click(screen.getByText("Получить код")); });
    expect(auth.signInWithOtp.mock.calls[0][0].options).toEqual({ channel: "sms", shouldCreateUser: false });
    fireEvent.click(screen.getByText("Изменить номер"));
    enter("phone", "65 00 00 01");
    fireEvent.submit(document.querySelector("form")!);
    expect(auth.signInWithOtp).toHaveBeenCalledOnce();
    act(() => { vi.advanceTimersByTime(60_000); });
    await act(async () => { fireEvent.click(screen.getByText("Получить код")); });
    expect(auth.signInWithOtp).toHaveBeenCalledTimes(2);
    expect(auth.signInWithOtp.mock.calls[1][0].phone).toBe("+99365000001");
  });

  it("never displays a sent confirmation on a 429 or invalid input", async () => {
    await openPhone();
    enter("phone", "+99865000000");
    fireEvent.click(screen.getByText("Получить код"));
    expect(auth.signInWithOtp).not.toHaveBeenCalled();
    enter("phone", "+99365000000");
    auth.signInWithOtp.mockResolvedValueOnce({ error: { status: 429 } });
    fireEvent.click(screen.getByText("Получить код"));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Слишком много запросов"));
    expect(screen.queryByLabelText("Код из SMS")).toBeNull();
    expect(screen.getByText(/Повтор через/)).toBeDisabled();
  });

  it("does not change password recovery", () => {
    render(page("forgot"));
    expect(fetchMock).not.toHaveBeenCalled();
    expect(document.getElementById("email")).toBeInTheDocument();
  });
});

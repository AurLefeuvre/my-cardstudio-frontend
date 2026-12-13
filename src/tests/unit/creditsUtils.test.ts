import { describe, it, expect, vi } from "vitest";
import { triggerCreditsRefresh } from "@/lib/creditsUtils";

describe("triggerCreditsRefresh", () => {
  it("dispatches a credits-updated event with the new credits in the detail", () => {
    const handler = vi.fn();
    window.addEventListener("credits-updated", handler);

    triggerCreditsRefresh(42);

    expect(handler).toHaveBeenCalledTimes(1);
    const event = handler.mock.calls[0][0] as CustomEvent;
    expect(event.detail).toEqual({ credits: 42 });

    window.removeEventListener("credits-updated", handler);
  });

  it("dispatches an empty detail when no credits value is given", () => {
    const handler = vi.fn();
    window.addEventListener("credits-updated", handler);

    triggerCreditsRefresh();

    const event = handler.mock.calls[0][0] as CustomEvent;
    expect(event.detail).toEqual({});

    window.removeEventListener("credits-updated", handler);
  });

  it('treats 0 as a real value, not "no value given"', () => {
    const handler = vi.fn();
    window.addEventListener("credits-updated", handler);

    triggerCreditsRefresh(0);

    const event = handler.mock.calls[0][0] as CustomEvent;
    expect(event.detail).toEqual({ credits: 0 });

    window.removeEventListener("credits-updated", handler);
  });
});

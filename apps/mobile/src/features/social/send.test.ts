import { afterEach, expect, it, vi } from "vitest";
import * as api from "./api";
import { send, wasStopped } from "./send";

vi.mock("./api", () => ({ deletePost: vi.fn(async () => {}), publish: vi.fn(), shareAchievement: vi.fn(), shareSeason: vi.fn(), shareWorkout: vi.fn() }));
afterEach(() => vi.clearAllMocks());

const words = { what: null, body: "Day one.", visibility: "squad" } as const;
/** An answer of the server that comes when the test says so. */
function answer() {
  let out!: (id: string) => void, failed!: (e: Error) => void;
  const promise = new Promise<string>((a, b) => ((out = a), (failed = b)));
  vi.mocked(api.publish).mockReturnValue(promise);
  return { out, failed };
}

it("gives the post's id once it is out", async () => {
  const server = answer();
  const { id } = send("me", words);
  server.out("post");
  await expect(id).resolves.toBe("post");
  expect(api.publish).toHaveBeenCalledWith("me", { body: "Day one.", visibility: "squad", media: null }, expect.anything());
  expect(api.deletePost).not.toHaveBeenCalled();
});

it("says why it failed", async () => {
  const server = answer();
  const { id } = send("me", words);
  server.failed(new Error("slow_down"));
  await expect(id).rejects.toThrow("slow_down");
});

it("is stopped at once, without waiting for the server", async () => {
  answer();
  const { id, stop } = send("me", words);
  stop();
  await expect(id).rejects.toSatisfy(wasStopped);
  expect(vi.mocked(api.publish).mock.calls[0][2]?.aborted).toBe(true);
});

it("deletes a post again that got there after it was stopped", async () => {
  const server = answer();
  const { id, stop } = send("me", words);
  stop();
  await expect(id).rejects.toSatisfy(wasStopped);
  server.out("post");
  await vi.waitFor(() => expect(api.deletePost).toHaveBeenCalledWith("post"));
});

it("sends a workout by its id, never the card the phone made of it", () => {
  vi.mocked(api.shareWorkout).mockResolvedValue("post");
  const card = { activity: "run", local_date: "2026-12-27", active_minutes: 30, outcome: "ranked", points: 50 } as never;
  send("me", { what: { kind: "workout", id: "w1", card }, body: "", visibility: "everyone" });
  expect(api.shareWorkout).toHaveBeenCalledWith("w1", "", "everyone");
});

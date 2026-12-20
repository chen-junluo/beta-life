import { beforeEach, describe, expect, it, vi } from "vitest";

const store = vi.hoisted(() => ({ days: [] as { id: string; body: string }[], saves: [] as Record<string, unknown>[] }));

vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(async (command: string, args: Record<string, unknown> = {}) => {
    if (command === "load_diary_month") return { month: args.month, days: store.days };
    if (command === "save_diary_day") {
      store.saves.push(args.request as Record<string, unknown>);
      return { status: "saved", id: (args.request as { id: string }).id };
    }
    throw new Error(`unexpected ${command}`);
  }),
}));

import { appendDiarySummary } from "./diaryStorage";
import { AI_DIVIDER } from "./diaryLogic";

describe("appendDiarySummary", () => {
  beforeEach(() => {
    store.days = [];
    store.saves = [];
  });

  it("does not create a diary day for a day that was not written", async () => {
    expect(await appendDiarySummary("261221", "- 习惯：完成 3/4", "- 习惯：")).toBe(false);
    expect(store.saves).toEqual([]);
  });

  it("adds the statistics under 【AI总结】 of a day that exists", async () => {
    store.days = [{ id: "261221", body: "- 工作：\n\t- 论文" }];
    expect(await appendDiarySummary("261221", "- 习惯：完成 3/4", "- 习惯：")).toBe(true);
    expect(store.saves).toEqual([{ month: "2612", id: "261221", date: "261221", base: "- 工作：\n\t- 论文", body: `- 工作：\n\t- 论文\n\n${AI_DIVIDER}\n\n- 习惯：完成 3/4` }]);
  });

  it("skips a day whose statistics are already there", async () => {
    store.days = [{ id: "261221", body: `- 工作：\n\n${AI_DIVIDER}\n\n- 习惯：完成 3/4` }];
    expect(await appendDiarySummary("261221", "- 习惯：完成 2/4", "- 习惯：")).toBe(false);
    expect(store.saves).toEqual([]);
  });
});

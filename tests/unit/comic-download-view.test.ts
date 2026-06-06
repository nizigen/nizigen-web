import { describe, expect, it } from "vitest";
import { downloadRowVm } from "@/modules/comic/download/download-view";

describe("downloadRowVm", () => {
  it("running shows sky progress with page numbers and pause/cancel", () => {
    const vm = downloadRowVm({ status: "running", pagesDone: 3, pagesTotal: 12 });
    expect(vm.label).toBe("下载中");
    expect(vm.accent).toBe("sky");
    expect(vm.showProgress).toBe(true);
    expect(vm.progressRatio).toBeCloseTo(0.25);
    expect(vm.progressText).toBe("3 / 12 页");
    expect(vm.actions).toEqual(["pause", "cancel"]);
  });

  it("queued is muted slate with pause/moveToFront/cancel and no progress text", () => {
    const vm = downloadRowVm({ status: "queued", pagesDone: 0, pagesTotal: 0 });
    expect(vm.accent).toBe("slate");
    expect(vm.showProgress).toBe(false);
    expect(vm.progressText).toBe("");
    expect(vm.actions).toEqual(["pause", "moveToFront", "cancel"]);
  });

  it("paused is lemon, keeps progress, offers resume/moveToFront/cancel", () => {
    const vm = downloadRowVm({ status: "paused", pagesDone: 5, pagesTotal: 10 });
    expect(vm.accent).toBe("lemon");
    expect(vm.showProgress).toBe(true);
    expect(vm.progressRatio).toBeCloseTo(0.5);
    expect(vm.actions).toEqual(["resume", "moveToFront", "cancel"]);
  });

  it("completed is mint with no actions and no progress bar", () => {
    const vm = downloadRowVm({ status: "completed", pagesDone: 10, pagesTotal: 10 });
    expect(vm.label).toBe("已下载");
    expect(vm.accent).toBe("mint");
    expect(vm.showProgress).toBe(false);
    expect(vm.actions).toEqual([]);
  });

  it("failed is danger and offers retry/cancel", () => {
    const vm = downloadRowVm({ status: "failed", pagesDone: 4, pagesTotal: 12 });
    expect(vm.accent).toBe("danger");
    expect(vm.label).toBe("失败");
    expect(vm.actions).toEqual(["retry", "cancel"]);
  });

  it("canceled is muted slate and offers retry only", () => {
    const vm = downloadRowVm({ status: "canceled", pagesDone: 2, pagesTotal: 12 });
    expect(vm.accent).toBe("slate");
    expect(vm.actions).toEqual(["retry"]);
  });

  it("guards divide-by-zero when pagesTotal is 0", () => {
    const vm = downloadRowVm({ status: "running", pagesDone: 0, pagesTotal: 0 });
    expect(vm.progressRatio).toBe(0);
    expect(vm.progressText).toBe("0 / 0 页");
  });
});

import { fileURLToPath } from "node:url";
import { expect, it, vi } from "vitest";
import { seasonDataPlugin } from "../season-data-plugin";

it.each(["update", "create", "delete"] as const)(
  "reloads the virtual module on a result file %s",
  async (type) => {
    const hotUpdate = seasonDataPlugin().hotUpdate;
    if (typeof hotUpdate !== "function")
      throw new Error("Expected season data hook");
    const module = {};
    const invalidateModule = vi.fn();
    const send = vi.fn();
    const read = vi.fn(() => "");
    await hotUpdate.call(
      {
        environment: {
          name: "client",
          moduleGraph: {
            getModuleById: () => module,
            invalidateModule,
          },
          hot: { send },
        },
      } as unknown as ThisParameterType<typeof hotUpdate>,
      {
        type,
        file: fileURLToPath(
          new URL("../../../data/results/afca.yaml", import.meta.url),
        ),
        timestamp: 1,
        modules: [],
        read,
        server: {} as Parameters<typeof hotUpdate>[0]["server"],
      },
    );
    expect(read).toHaveBeenCalledTimes(type === "update" ? 1 : 0);
    expect(invalidateModule).toHaveBeenCalledWith(
      module,
      expect.any(Set),
      1,
      true,
    );
    expect(send).toHaveBeenCalledWith({ type: "full-reload" });
  },
);

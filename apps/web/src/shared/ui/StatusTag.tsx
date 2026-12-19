import { Intent, Tag } from "@blueprintjs/core";
import type { Status } from "@grouch/core";

export function StatusTag({ status }: { status: Status }) {
  return status === "announced" ? (
    <Tag minimal intent={Intent.SUCCESS}>
      Winners in
    </Tag>
  ) : status === "noms" ? (
    <Tag minimal intent={Intent.WARNING}>
      Nominations in
    </Tag>
  ) : (
    <Tag minimal>Upcoming</Tag>
  );
}

import { Intent, Navbar, Tag } from "@blueprintjs/core";
import { useScenario } from "./di/use-scenario";
import { MobileNavigation } from "./MobileNavigation";
import { GrouchWordmark } from "./shared/brand";
import { fmtDate } from "./shared/format";
import { useTabNavigation } from "./state/tab-navigation";

const DATA_THROUGH = "2026-12-19";

export function AppNavbar() {
  const { go } = useTabNavigation();
  const count = useScenario().length;
  return (
    <Navbar className="nav">
      <Navbar.Group>
        <Navbar.Heading className="brand">
          <GrouchWordmark height={26} />
        </Navbar.Heading>
        <span className="brand-sub">
          Awards season 2026–27
          <span className="hide-sm">
            {" "}
            · data through {fmtDate(DATA_THROUGH)}
          </span>
        </span>
      </Navbar.Group>
      <Navbar.Group align="right">
        {count > 0 && (
          <Tag
            intent={Intent.WARNING}
            icon="lab-test"
            interactive
            onClick={() => go("whatif")}
          >
            {count} simulated
          </Tag>
        )}
        <MobileNavigation />
      </Navbar.Group>
    </Navbar>
  );
}

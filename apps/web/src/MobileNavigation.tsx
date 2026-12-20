import { Button } from "@blueprintjs/core";
import { useEffect, useId, useRef, useState } from "react";
import { useTabNavigation } from "./state/tab-navigation";
import { tabs } from "./tabs";

export function MobileNavigation() {
  const { tab, go } = useTabNavigation();
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const wrapper = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  useEffect(() => {
    if (!open) return;

    function handleClick(event: MouseEvent) {
      if (
        event.target instanceof Node &&
        !wrapper.current?.contains(event.target)
      ) {
        close();
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented) close();
    }

    document.addEventListener("click", handleClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("click", handleClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div className="mobile-nav" ref={wrapper}>
      <Button
        className="mobile-nav-toggle"
        variant="minimal"
        icon="menu"
        aria-label="Open navigation"
        aria-expanded={open}
        aria-controls={menuId}
        ref={trigger}
        onClick={() => {
          if (open) close();
          else setOpen(true);
        }}
      />
      <nav
        id={menuId}
        className="mobile-nav-panel"
        aria-label="Main navigation"
        hidden={!open}
      >
        {tabs.map(({ id, title, icon }) => (
          <Button
            key={id}
            variant="minimal"
            alignText="left"
            fill
            icon={icon}
            endIcon={id === tab ? "tick" : undefined}
            text={title}
            aria-current={id === tab ? "page" : undefined}
            onClick={() => {
              go(id);
              close();
            }}
          />
        ))}
      </nav>
    </div>
  );
}

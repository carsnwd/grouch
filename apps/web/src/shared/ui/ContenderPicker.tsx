import { MenuItem } from "@blueprintjs/core";
import { Suggest } from "@blueprintjs/select";
import { CatalogService, type ContenderPoolEntry } from "@grouch/core";
import { useService } from "../../di/ServicesProvider";
import { matchesContender } from "./contender-matcher";
import "./contender-picker.css";

export function ContenderPicker({
  items,
  selected,
  onSelect,
  placeholder,
  inputId,
  lockStatus,
}: {
  items: readonly ContenderPoolEntry[];
  selected: ContenderPoolEntry | null;
  onSelect: (item: ContenderPoolEntry) => void;
  placeholder: string;
  inputId?: string;
  lockStatus?: (
    item: ContenderPoolEntry,
  ) => "Locked nominee" | "Locked winner" | undefined;
}) {
  const catalog = useService(CatalogService);
  const title = (item: ContenderPoolEntry) =>
    catalog.getFilm(item.film)?.title ?? item.film;
  const label = (item: ContenderPoolEntry) =>
    item.person ? `${item.person} — ${title(item)}` : item.label;
  return (
    <Suggest<ContenderPoolEntry>
      fill
      resetOnSelect
      items={items.slice()}
      selectedItem={selected}
      onItemSelect={onSelect}
      itemsEqual="key"
      inputValueRenderer={label}
      inputProps={{
        id: inputId,
        "aria-label": inputId ? undefined : placeholder,
        placeholder,
        leftIcon: "search",
        // Suggest selects all input text in a rAF after focus; collapsing the
        // selection in a later rAF keeps keystrokes that land between the two.
        onFocus: (event) => {
          const el = event.currentTarget;
          requestAnimationFrame(() =>
            el.setSelectionRange(el.value.length, el.value.length),
          );
        },
      }}
      popoverProps={{
        matchTargetWidth: true,
        popoverClassName: "contender-picker-popover",
      }}
      itemPredicate={(query, item) =>
        matchesContender(query, title(item), item.person)
      }
      noResults={<MenuItem disabled text="No matching contenders" />}
      itemRenderer={(item, { handleClick, handleFocus, id, modifiers, ref }) =>
        modifiers.matchesPredicate ? (
          <MenuItem
            key={item.key}
            ref={ref}
            id={id}
            roleStructure="listoption"
            active={modifiers.active}
            disabled={modifiers.disabled}
            multiline
            text={label(item)}
            label={lockStatus?.(item)}
            onClick={handleClick}
            onFocus={handleFocus}
          />
        ) : null
      }
    />
  );
}

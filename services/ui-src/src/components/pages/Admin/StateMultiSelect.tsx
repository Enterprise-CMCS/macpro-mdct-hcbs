import { useId, useRef, useState } from "react";
import {
  Box,
  Button,
  FormControl,
  FormLabel,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@chakra-ui/react";
import { InlineError } from "@cmsgov/design-system";
import { HiChevronDown } from "react-icons/hi";
import { Checkbox } from "components/checkbox/Checkbox";
import { StateNames } from "../../../constants";
import { isStateAbbr, StateAbbr } from "types/other";

type Props = {
  values: StateAbbr[];
  onChange: (values: StateAbbr[]) => void;
  selectAll?: boolean;
  error?: string;
  disabled?: boolean;
};

const states = Object.keys(StateNames).filter(isStateAbbr);

export const StateMultiSelect = ({
  values,
  onChange,
  selectAll = false,
  error,
  disabled,
}: Props) => {
  const id = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const returnFocus = useRef(false);

  const close = () => {
    setIsOpen(false);
    setSearch("");
  };
  const matchesSearch = (label: string) =>
    label.toLowerCase().startsWith(search.toLowerCase());
  const validationProps = {
    "aria-invalid": !!error,
    "aria-describedby": error ? `${id}-error` : undefined,
  };

  return (
    <FormControl isInvalid={!!error} isRequired={selectAll}>
      <FormLabel
        id={`${id}-label`}
        fontWeight={selectAll ? "bold" : undefined}
        requiredIndicator={null}
      >
        States
      </FormLabel>
      {error && <InlineError id={`${id}-error`}>{error}</InlineError>}
      <Popover
        isLazy
        matchWidth
        placement="bottom-start"
        flip={false}
        offset={[0, 0]}
        isOpen={isOpen}
        onOpen={() => setIsOpen(true)}
        onClose={close}
        autoFocus={false}
      >
        <PopoverTrigger>
          {isOpen ? (
            <Input
              autoFocus
              type="search"
              variant="unstyled"
              className="ds-c-field"
              sx={sx.search}
              isDisabled={disabled}
              placeholder="Search states"
              aria-label="Search states by name"
              {...validationProps}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onClick={(event) => event.preventDefault()}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                } else if (event.key === "Escape") {
                  event.preventDefault();
                  event.stopPropagation();
                  returnFocus.current = true;
                  close();
                }
              }}
            />
          ) : (
            <Button
              ref={(button) => {
                if (button && returnFocus.current) {
                  button.focus();
                  returnFocus.current = false;
                }
              }}
              variant="unstyled"
              className="ds-c-dropdown__button ds-c-field"
              rightIcon={<HiChevronDown />}
              sx={sx.trigger}
              isDisabled={disabled}
              aria-label={`States, ${values.length} selected`}
              {...validationProps}
            >
              States ({values.length})
            </Button>
          )}
        </PopoverTrigger>
        <PopoverContent
          as="div"
          aria-label="States options"
          rootProps={{ style: { zIndex: 1500 } }}
          sx={sx.menu}
        >
          <Box
            as="fieldset"
            disabled={disabled}
            aria-labelledby={`${id}-label`}
            sx={sx.options}
          >
            {selectAll && matchesSearch("All") && (
              <Checkbox
                id={`${id}-all`}
                name={`${id}-all`}
                label="All"
                checked={states.every((value) => values.includes(value))}
                onCheckedChange={(checked) =>
                  onChange(checked ? [...states] : [])
                }
              />
            )}
            {states
              .filter((value) => matchesSearch(StateNames[value]))
              .map((value) => (
                <Checkbox
                  key={value}
                  id={`${id}-${value}`}
                  name={`${id}-states`}
                  value={value}
                  label={StateNames[value]}
                  checked={values.includes(value)}
                  onCheckedChange={(checked) =>
                    onChange(
                      checked
                        ? [...values, value]
                        : values.filter((state) => state !== value)
                    )
                  }
                />
              ))}
          </Box>
        </PopoverContent>
      </Popover>
    </FormControl>
  );
};

const sx = {
  trigger: {
    width: "100%",
    padding: "spacer1",
  },
  search: {
    height: "2.5rem",
    padding: "spacer1",
    _placeholder: { color: "inherit", opacity: 1 },
  },
  menu: {
    width: "100%",
    maxHeight: "320px",
    overflowY: "auto",
    marginTop: "-2px",
    padding: "0 1rem",
    border: "2px solid var(--text-input__border-color)",
    borderTop: 0,
    borderRadius: "0 0 3px 3px",
  },
  options: {
    "--choice__size": "24px",
    "--choice-label__top-offset": "0px",
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    minWidth: 0,
    "> div": { padding: "10px 0" },
    ".ds-c-choice-wrapper": { marginTop: 0 },
  },
};

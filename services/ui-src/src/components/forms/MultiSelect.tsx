import { Box, Checkbox, Image } from "@chakra-ui/react";
import { useEffect, useId, useRef, useState } from "react";
import arrowIcon from "assets/icons/arrows/icon_arrow_up_black.svg";
import { InlineError } from "@cmsgov/design-system";
import { DropdownOptions } from "types";

interface Prop {
  label: string;
  values: string[];
  options: DropdownOptions[];
  placeholder: string;
  countLabel: string;
  onChange: (item: string[]) => void;
  errorMessage?: string;
  disabled?: boolean;
}

export const MultiSelect = ({
  label,
  values,
  options,
  countLabel,
  placeholder,
  onChange,
  errorMessage,
  disabled,
}: Prop) => {
  const id = useId();
  const multiselect = useRef<HTMLDivElement>(null);
  const returnFocus = useRef(false);
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [search, setSearch] = useState<string>("");
  const filteredValues = options.filter((option) =>
    option.label.toLowerCase().startsWith(search)
  );

  const close = () => {
    setSearch("");
    setIsOpen(false);
  };

  const onClick = () => {
    if (isOpen) {
      returnFocus.current = true;
      close();
    } else {
      setIsOpen(true);
    }
  };

  useEffect(() => {
    const clickOutOfBounds = (event: MouseEvent) => {
      if (
        event.target instanceof Node &&
        !multiselect.current?.contains(event.target)
      ) {
        close();
      }
    };

    document.addEventListener("click", clickOutOfBounds, true);
    return () => {
      document.removeEventListener("click", clickOutOfBounds, true);
    };
  }, []);

  const onChecked = (selection: string) => {
    onChange(
      values.includes(selection)
        ? values.filter((selected) => selected !== selection)
        : [...values, selection]
    );
  };

  const onSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value.toLowerCase());
  };

  const counter = () => {
    return values.filter((value) => value !== "all").length;
  };

  const field = () => {
    return isOpen ? (
      <input
        autoFocus
        className="ds-c-field"
        type="search"
        placeholder={placeholder}
        onChange={onSearch}
        value={search}
        aria-label={`Search ${countLabel.toLowerCase()} by name`}
        aria-invalid={!!errorMessage}
        aria-describedby={errorMessage ? `${id}-error` : undefined}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.preventDefault();
        }}
        disabled={disabled}
      />
    ) : (
      <input
        ref={(input) => {
          if (input && returnFocus.current) {
            input.focus();
            returnFocus.current = false;
          }
        }}
        name="multi-select"
        type="button"
        onClick={onClick}
        value={`${countLabel} (${counter()})`}
        aria-label={`${countLabel}, ${counter()} selected`}
        aria-expanded={isOpen}
        aria-invalid={!!errorMessage}
        aria-describedby={errorMessage ? `${id}-error` : undefined}
        disabled={disabled}
      />
    );
  };

  return (
    <Box
      ref={multiselect}
      sx={sx.container}
      onKeyDown={(event) => {
        if (isOpen && event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          returnFocus.current = true;
          close();
        }
      }}
    >
      <Box className="ds-c-label">{label}</Box>
      {errorMessage ? (
        <InlineError id={`${id}-error`}>{errorMessage}</InlineError>
      ) : null}
      <Box position="relative">
        <Box className="displayContainer">
          {field()}
          {search.length === 0 &&
            (isOpen ? (
              <button
                type="button"
                className="arrowButton"
                aria-label={`Close ${countLabel} options`}
                onClick={onClick}
                disabled={disabled}
              >
                <Image src={arrowIcon} alt="" />
              </button>
            ) : (
              <Image src={arrowIcon} className="closed" alt="" />
            ))}
        </Box>
        {isOpen && (
          <Box
            className="ds-c-dropdown__menu-container"
            role="group"
            aria-label={`${label} options`}
          >
            <ul className="ds-c-dropdown__menu">
              {filteredValues.map((opt) => (
                <li key={opt.value}>
                  <Checkbox
                    onChange={() => onChecked(opt.value)}
                    isChecked={values.includes(opt.value)}
                    isDisabled={disabled}
                  >
                    {opt.label}
                  </Checkbox>
                </li>
              ))}
            </ul>
          </Box>
        )}
      </Box>
    </Box>
  );
};

const sx = {
  container: {
    position: "relative",
    display: "flex",
    flexDir: "column",
    minWidth: "190px",
    ".ds-c-label": {
      marginBottom: "8px",
    },
    ".chakra-checkbox__control": {
      width: "24px",
      height: "24px",
      border: "2px solid black",
    },
    ".ds-c-dropdown__menu-container": {
      top: "100%",
      zIndex: "popover",
    },
    li: {
      paddingLeft: "10px",
      label: {
        margin: "0",
        paddingY: " 10px",
      },
    },
    ".displayContainer": {
      height: "42px",
      input: {
        background: "white",
        width: "100%",
        height: "100%",
        textAlign: "left",
        margin: "0",
        border: "2px solid black",
        borderRadius: "3px",
        padding: "8px",
        "&:disabled": {
          backgroundColor: "gray_lighter",
          borderColor: "gray_light",
        },
      },
      img: {
        width: "18px",
        "&.closed": {
          position: "absolute",
          right: "8px",
          top: "12px",
          transform: "rotate(180deg)",
          pointerEvents: "none",
        },
      },
      ".arrowButton": {
        position: "absolute",
        right: "8px",
        top: "12px",
        padding: 0,
        border: 0,
        background: "transparent",
        cursor: "pointer",
      },
    },
  },
};

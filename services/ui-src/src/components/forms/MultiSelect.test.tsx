import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { testA11y } from "utils/testing/commonTests";
import { MultiSelect } from "./MultiSelect";

const options = [
  { value: "apple", label: "Apple" },
  { value: "pear", label: "Pear" },
];

const FruitSelect = ({ includeAll = false }: { includeAll?: boolean }) => {
  const [values, setValues] = useState<string[]>([]);
  return (
    <MultiSelect
      label="Fruit"
      countLabel="Fruit"
      placeholder="Search fruit"
      options={
        includeAll ? [{ value: "all", label: "All" }, ...options] : options
      }
      values={values}
      onChange={setValues}
    />
  );
};

describe("<MultiSelect />", () => {
  testA11y(<FruitSelect />);

  it("searches and preserves selections", () => {
    render(<FruitSelect />);
    const button = screen.getByRole("button", { name: "Fruit, 0 selected" });
    button.focus();
    fireEvent.click(button);
    const search = screen.getByRole("searchbox", {
      name: "Search fruit by name",
    });
    expect(search).toHaveFocus();
    fireEvent.change(search, { target: { value: "pe" } });
    expect(
      screen.queryByRole("checkbox", { name: "Apple" })
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: "Pear" }));
    fireEvent.keyDown(search, { key: "Escape" });
    fireEvent.click(screen.getByRole("button", { name: "Fruit, 1 selected" }));
    expect(screen.getByRole("checkbox", { name: "Pear" })).toBeChecked();
    fireEvent.click(screen.getByRole("checkbox", { name: "Pear" }));
    expect(screen.getByRole("checkbox", { name: "Pear" })).not.toBeChecked();
  });

  it("excludes All from the selected count", () => {
    render(<FruitSelect includeAll />);
    fireEvent.click(screen.getByRole("button", { name: "Fruit, 0 selected" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "All" }));
    expect(screen.getByRole("checkbox", { name: "All" })).toBeChecked();
    fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Escape" });
    expect(
      screen.getByRole("button", { name: "Fruit, 0 selected" })
    ).toHaveFocus();
    fireEvent.click(screen.getByRole("button", { name: "Fruit, 0 selected" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "All" }));
    expect(screen.getByRole("checkbox", { name: "All" })).not.toBeChecked();
  });

  it("closes on an outside click and resets the search", () => {
    render(
      <>
        <FruitSelect />
        <button>Outside</button>
      </>
    );
    fireEvent.click(screen.getByRole("button", { name: "Fruit, 0 selected" }));
    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "pe" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Outside" }));
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Fruit, 0 selected" }));
    expect(screen.getByRole("searchbox")).toHaveValue("");
    expect(screen.getByRole("checkbox", { name: "Apple" })).toBeVisible();
  });

  it("can close the options with the arrow and return focus", () => {
    render(<FruitSelect />);
    fireEvent.click(screen.getByRole("button", { name: "Fruit, 0 selected" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Close Fruit options" })
    );
    expect(
      screen.getByRole("button", { name: "Fruit, 0 selected" })
    ).toHaveFocus();
  });
});

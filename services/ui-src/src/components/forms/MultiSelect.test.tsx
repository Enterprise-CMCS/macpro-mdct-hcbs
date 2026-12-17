import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { MultiSelect } from "./MultiSelect";

const options = [
  { value: "apple", label: "Apple" },
  { value: "pear", label: "Pear" },
  { value: "all", label: "Allspice" },
];

const FruitSelect = ({ selectAll = false }: { selectAll?: boolean }) => {
  const [values, setValues] = useState<string[]>([]);
  return (
    <MultiSelect
      label="Fruit"
      options={options}
      values={values}
      onChange={setValues}
      selectAll={selectAll}
    />
  );
};

describe("<MultiSelect />", () => {
  it("searches and preserves selections for arbitrary options", async () => {
    const user = userEvent.setup();
    render(<FruitSelect />);
    await user.click(screen.getByRole("button", { name: "Fruit, 0 selected" }));
    const search = screen.getByRole("searchbox", {
      name: "Search fruit by name",
    });
    expect(search).toHaveFocus();
    await user.type(search, "pe");
    expect(
      screen.queryByRole("checkbox", { name: "Apple" })
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Pear" }));
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: "Fruit, 1 selected" }));
    expect(screen.getByRole("checkbox", { name: "Pear" })).toBeChecked();
    await user.click(screen.getByRole("checkbox", { name: "Pear" }));
    expect(screen.getByRole("checkbox", { name: "Pear" })).not.toBeChecked();
  });

  it("selects and clears all options without adding All to the values", async () => {
    const user = userEvent.setup();
    render(<FruitSelect selectAll />);
    await user.click(screen.getByRole("button", { name: "Fruit, 0 selected" }));
    await user.click(screen.getByRole("checkbox", { name: "All" }));
    expect(screen.getByRole("checkbox", { name: "Apple" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Pear" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Allspice" })).toBeChecked();
    await user.click(screen.getByRole("checkbox", { name: "All" }));
    expect(screen.getByRole("checkbox", { name: "Apple" })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Pear" })).not.toBeChecked();
    expect(
      screen.getByRole("checkbox", { name: "Allspice" })
    ).not.toBeChecked();
    await user.keyboard("{Escape}");
    expect(
      screen.getByRole("button", { name: "Fruit, 0 selected" })
    ).toHaveFocus();
  });
});

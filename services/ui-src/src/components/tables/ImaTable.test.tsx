import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ImaTable } from "components";
import { ImaTableColumn, ImaTableRow } from "types";
import { testA11y } from "utils/testing/commonTests";

const columns: ImaTableColumn[] = [
  { id: "ima-description", label: "Incident Type", type: "description" },
  { id: "yes", label: "Yes", type: "answer" },
  { id: "no", label: "No", type: "answer" },
  { id: "ima-delete", label: "Delete", type: "delete" },
];

const rows: ImaTableRow[] = [
  { id: "verbal-abuse", description: "Verbal Abuse" },
  { id: "neglect", description: "Neglect", answer: "yes" },
  {
    id: "exploitation",
    description: "Exploitation",
    answer: "no",
    isNonCompliant: true,
  },
];

const onAnswerChange = vi.fn();
const onDescriptionChange = vi.fn();
const onAddRow = vi.fn();
const onDeleteRow = vi.fn();

const defaultProps = {
  caption: "Critical Incident Definitions Table",
  columns,
  rows,
  addButtonText: "Add other incident type",
  userCreatedRowLabel: "Other incident type:",
  errorMessage: "Not compliant.",
  allowUserCreatedRows: true,
  onAnswerChange,
  onDescriptionChange,
  onAddRow,
  onDeleteRow,
};

const imaTableComponent = <ImaTable {...defaultProps} />;

describe("<ImaTable />", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should render a header cell for each column", () => {
    render(
      <ImaTable
        {...defaultProps}
        rows={[
          ...rows,
          { id: "other", description: "Other type", isUserCreated: true },
        ]}
      />
    );

    expect(screen.getByRole("table")).toBeVisible();
    expect(screen.getAllByRole("columnheader")).toHaveLength(columns.length);
    for (const column of columns) {
      expect(
        screen.getByRole("columnheader", { name: column.label })
      ).toBeVisible();
    }
    expect(screen.getByRole("columnheader", { name: "Delete" })).toHaveClass(
      "ima-delete-heading"
    );
    for (const row of screen.getAllByRole("row").slice(1)) {
      expect(within(row).getAllByRole("cell").at(-1)).toHaveClass(
        "ima-delete-cell"
      );
    }
  });

  it("should hide the delete column when no user-created rows exist", () => {
    render(imaTableComponent);

    expect(screen.queryByRole("columnheader", { name: "Delete" })).toBeNull();
    expect(document.querySelector(".ima-delete-heading")).toBeNull();
  });

  it("should not mark the last column as a delete column in a wide table without one", () => {
    const wideColumns: ImaTableColumn[] = [
      columns[0],
      ...Array.from({ length: 5 }, (_, index) => ({
        id: `answer-${index}`,
        label: `Answer ${index}`,
        type: "answer" as const,
      })),
    ];
    render(
      <ImaTable
        {...defaultProps}
        columns={wideColumns}
        allowUserCreatedRows={false}
      />
    );

    expect(screen.getByRole("table")).toHaveClass("ima-table--extra-wide");
    expect(screen.getAllByRole("columnheader")).toHaveLength(6);
    expect(document.querySelector(".ima-delete-heading")).toBeNull();
  });

  it("should render the table ID used for page-specific styling", () => {
    render(
      <ImaTable {...defaultProps} tableId="investigation-referrals-table" />
    );

    expect(screen.getByRole("table")).toHaveAttribute(
      "id",
      "investigation-referrals-table"
    );
  });

  it("should not render the add button or delete column when user-created rows are not allowed", () => {
    render(
      <ImaTable
        {...defaultProps}
        allowUserCreatedRows={false}
        rows={[
          ...rows,
          { id: "other", description: "Other type", isUserCreated: true },
        ]}
      />
    );

    expect(
      screen.queryByRole("button", { name: /Add other incident type/ })
    ).toBeNull();
    expect(screen.queryByRole("columnheader", { name: "Delete" })).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Delete Other type" })
    ).toBeNull();
  });

  it("should keep header and body cell counts aligned when user-created rows are not allowed", () => {
    render(<ImaTable {...defaultProps} allowUserCreatedRows={false} />);

    expect(screen.getAllByRole("columnheader")).toHaveLength(
      columns.length - 1
    );
    const bodyRow = screen.getAllByRole("row")[1];
    expect(within(bodyRow).getAllByRole("cell")).toHaveLength(
      columns.length - 1
    );
  });

  it("should render the label and helper text above the table", () => {
    render(
      <ImaTable
        {...defaultProps}
        label="mock label"
        helperText="mock helper text"
      />
    );

    expect(screen.getByText("mock label")).toBeVisible();
    expect(screen.getByText("mock helper text")).toBeVisible();
    expect(screen.getByRole("group", { name: /mock label/ })).toContainElement(
      screen.getByRole("table")
    );
  });

  it("should omit the label and helper text when not provided", () => {
    render(imaTableComponent);

    expect(document.querySelector("legend")).toBeNull();
    expect(document.querySelector(".ds-c-hint")).toBeNull();
  });

  it("should render a row for each entry with its description", () => {
    render(imaTableComponent);

    // one header row plus one row per entry
    expect(screen.getAllByRole("row")).toHaveLength(rows.length + 1);
    for (const row of rows) {
      expect(screen.getByText(row.description)).toBeVisible();
    }
  });

  it("should check the radio matching the saved answer", () => {
    render(imaTableComponent);

    expect(
      screen.getByRole("radio", { name: "Yes for Neglect" })
    ).toBeChecked();
    expect(
      screen.getByRole("radio", { name: "No for Neglect" })
    ).not.toBeChecked();
    expect(
      screen.getByRole("radio", { name: "No for Exploitation" })
    ).toBeChecked();
  });

  it("should leave both radios unchecked when there is no answer", () => {
    render(imaTableComponent);

    expect(
      screen.getByRole("radio", { name: "Yes for Verbal Abuse" })
    ).not.toBeChecked();
    expect(
      screen.getByRole("radio", { name: "No for Verbal Abuse" })
    ).not.toBeChecked();
  });

  it("should call onAnswerChange with yes when the Yes radio is selected", async () => {
    render(imaTableComponent);

    await userEvent.click(
      screen.getByRole("radio", { name: "Yes for Verbal Abuse" })
    );

    expect(onAnswerChange).toHaveBeenCalledWith("verbal-abuse", "yes");
  });

  it("should call onAnswerChange with no when the No radio is selected", async () => {
    render(imaTableComponent);

    await userEvent.click(
      screen.getByRole("radio", { name: "No for Verbal Abuse" })
    );

    expect(onAnswerChange).toHaveBeenCalledWith("verbal-abuse", "no");
  });

  it("should render a radio for every answer column", () => {
    const multiNoColumns: ImaTableColumn[] = [
      { id: "description", label: "Incident Type", type: "description" },
      { id: "yes", label: "Yes", type: "answer" },
      {
        id: "no-some",
        label: "No, some programs",
        type: "answer",
      },
      {
        id: "no-none",
        label: "No, no programs",
        type: "answer",
      },
    ];

    render(
      <ImaTable
        {...defaultProps}
        columns={multiNoColumns}
        rows={[{ id: "verbal-abuse", description: "Verbal Abuse" }]}
      />
    );

    expect(screen.getAllByRole("radio")).toHaveLength(3);
    expect(
      screen.getByRole("columnheader", { name: "No, some programs" })
    ).toBeVisible();
    expect(
      screen.getByRole("radio", { name: "No, no programs for Verbal Abuse" })
    ).toBeVisible();
  });

  it("should show the error message for any non-compliant answer", () => {
    const multiNoColumns: ImaTableColumn[] = [
      { id: "description", label: "Incident Type", type: "description" },
      { id: "yes", label: "Yes", type: "answer" },
      {
        id: "no-some",
        label: "No, some programs",
        type: "answer",
      },
      {
        id: "no-none",
        label: "No, no programs",
        type: "answer",
      },
    ];

    render(
      <ImaTable
        {...defaultProps}
        columns={multiNoColumns}
        rows={[
          { id: "a", description: "A", answer: "yes" },
          {
            id: "b",
            description: "B",
            answer: "no-some",
            isNonCompliant: true,
          },
          {
            id: "c",
            description: "C",
            answer: "no-none",
            isNonCompliant: true,
          },
        ]}
      />
    );

    expect(screen.getAllByText("Not compliant.")).toHaveLength(2);
    for (const name of ["B", "C"]) {
      const radio = screen.getByRole("radio", { name: `Yes for ${name}` });
      const warning = within(radio.closest("tr")!).getByText("Not compliant.");
      expect(radio.getAttribute("aria-describedby")?.split(" ")).toContain(
        warning.id
      );
    }
  });

  it("should show an error message only on rows answered no", () => {
    render(imaTableComponent);

    const messages = screen.getAllByText("Not compliant.");
    expect(messages).toHaveLength(1);
    expect(messages[0].closest('[role="status"]')).toBeInTheDocument();
    expect(
      messages[0].parentElement?.querySelector('img[alt=""]')
    ).toBeInTheDocument();
  });
  it("should not show an error for a user created row answered no", () => {
    render(
      <ImaTable
        {...defaultProps}
        rows={[
          {
            id: "other",
            description: "Other type",
            answer: "no",
            isUserCreated: true,
          },
        ]}
      />
    );

    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("should render a custom error message when provided", () => {
    render(<ImaTable {...defaultProps} errorMessage="Custom error" />);

    expect(
      screen.getByText("Custom error").closest('[role="status"]')
    ).toBeInTheDocument();
  });

  it("describes non-compliant radios with the warning only while it is shown", () => {
    const { rerender } = render(imaTableComponent);

    for (const answer of ["Yes", "No"]) {
      const radio = screen.getByRole("radio", {
        name: `${answer} for Exploitation`,
      });
      expect(radio).toHaveAccessibleDescription(/^\s*Not compliant\.\s*$/);
    }
    expect(
      screen.getByRole("radio", { name: "Yes for Neglect" })
    ).not.toHaveAccessibleDescription(/Not compliant/);

    rerender(
      <ImaTable
        {...defaultProps}
        rows={rows.map((row) => ({ ...row, isNonCompliant: false }))}
      />
    );
    expect(
      screen.getByRole("radio", { name: "No for Exploitation" })
    ).not.toHaveAccessibleDescription(/Not compliant/);
    expect(screen.queryByText("Not compliant.")).not.toBeInTheDocument();

    rerender(<ImaTable {...defaultProps} errorMessage={undefined} />);
    expect(
      screen.getByRole("radio", { name: "No for Exploitation" })
    ).not.toHaveAccessibleDescription(/Not compliant/);

    rerender(
      <ImaTable
        {...defaultProps}
        rows={[{ ...rows[2], isUserCreated: true }]}
      />
    );
    expect(
      screen.getByRole("radio", { name: "No for Exploitation" })
    ).not.toHaveAccessibleDescription(/Not compliant/);
  });

  it("associates warnings with the correct table when row IDs are reused", () => {
    render(
      <>
        <div data-testid="first-table">
          <ImaTable {...defaultProps} errorMessage="First warning." />
        </div>
        <div data-testid="second-table">
          <ImaTable {...defaultProps} errorMessage="Second warning." />
        </div>
      </>
    );

    const firstRadio = within(screen.getByTestId("first-table")).getByRole(
      "radio",
      { name: "No for Exploitation" }
    );
    const secondRadio = within(screen.getByTestId("second-table")).getByRole(
      "radio",
      { name: "No for Exploitation" }
    );
    expect(firstRadio).toHaveAccessibleDescription(/^\s*First warning\.\s*$/);
    expect(secondRadio).toHaveAccessibleDescription(/^\s*Second warning\.\s*$/);
  });

  it("should call onAddRow when the add button is clicked", async () => {
    render(imaTableComponent);

    await userEvent.click(
      screen.getByRole("button", { name: "Add other incident type" })
    );

    expect(onAddRow).toHaveBeenCalledTimes(1);
  });

  it("should render an editable description for user created rows only", () => {
    render(
      <ImaTable
        {...defaultProps}
        rows={[
          ...rows,
          { id: "other", description: "Other type", isUserCreated: true },
        ]}
      />
    );

    const inputs = screen.getAllByRole("textbox", {
      name: "Other incident type:",
    });
    expect(inputs).toHaveLength(1);
    expect(inputs[0]).toHaveValue("Other type");
    expect(inputs[0]).toHaveStyle({ borderColor: "rgb(38, 38, 38)" });
    expect(screen.getByText("Other incident type:")).toBeVisible();
  });

  it("should render a user created row label when provided", () => {
    render(
      <ImaTable
        {...defaultProps}
        userCreatedRowLabel="Other type:"
        rows={[{ id: "other", description: "", isUserCreated: true }]}
      />
    );

    expect(screen.getByRole("textbox", { name: "Other type:" })).toBeVisible();
  });

  it("should call onDescriptionChange when a user created description is edited", async () => {
    render(
      <ImaTable
        {...defaultProps}
        rows={[{ id: "other", description: "", isUserCreated: true }]}
      />
    );

    await userEvent.type(
      screen.getByRole("textbox", { name: "Other incident type:" }),
      "A"
    );

    expect(onDescriptionChange).toHaveBeenCalledWith("other", "A");
  });

  it("should label the controls of a user created row without a description", () => {
    render(
      <ImaTable
        {...defaultProps}
        rows={[{ id: "other", description: "", isUserCreated: true }]}
      />
    );

    expect(
      screen.getByRole("radio", { name: "Yes for new incident type" })
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Delete new incident type" })
    ).toBeVisible();
  });

  it("should not show a required response error for a blank user created row by default", () => {
    render(
      <ImaTable
        {...defaultProps}
        rows={[{ id: "other", description: "", isUserCreated: true }]}
      />
    );

    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("should show a required response error for a blank user created row after it is blurred, instead of removing it", async () => {
    render(
      <ImaTable
        {...defaultProps}
        rows={[{ id: "other", description: "", isUserCreated: true }]}
      />
    );

    await userEvent.click(
      screen.getByRole("textbox", { name: "Other incident type:" })
    );
    await userEvent.tab();

    expect(screen.getByRole("alert")).toHaveTextContent(
      "A response is required"
    );
    expect(
      screen.getByRole("textbox", { name: "Other incident type:" })
    ).toBeVisible();
  });

  it("should not show a required response error once a user created row has a description", () => {
    render(
      <ImaTable
        {...defaultProps}
        rows={[{ id: "other", description: "Other type", isUserCreated: true }]}
      />
    );

    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("should call onDeleteRow with the row id when delete is clicked", async () => {
    render(
      <ImaTable
        {...defaultProps}
        rows={[
          ...rows,
          { id: "other", description: "Other type", isUserCreated: true },
        ]}
      />
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Delete Other type" })
    );

    expect(onDeleteRow).toHaveBeenCalledWith("other");
  });

  it("should only render a delete button on rows added by the button", () => {
    render(
      <ImaTable
        {...defaultProps}
        rows={[
          ...rows,
          { id: "other", description: "Other type", isUserCreated: true },
        ]}
      />
    );

    expect(
      screen.getByRole("button", { name: "Delete Other type" })
    ).toBeVisible();
    for (const row of rows) {
      expect(
        screen.queryByRole("button", { name: `Delete ${row.description}` })
      ).toBeNull();
    }
  });

  it("should disable all inputs when disabled", async () => {
    render(
      <ImaTable
        {...defaultProps}
        rows={[{ id: "other", description: "Other type", isUserCreated: true }]}
        disabled
      />
    );

    expect(
      screen.getByRole("radio", { name: "Yes for Other type" })
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Delete Other type" })
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Add other incident type" })
    ).toBeDisabled();

    await userEvent.click(
      screen.getByRole("button", { name: "Delete Other type" })
    );
    expect(onDeleteRow).not.toHaveBeenCalled();
  });

  testA11y(imaTableComponent);
});

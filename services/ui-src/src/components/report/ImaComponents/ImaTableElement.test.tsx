import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { ComplianceRules, ElementType, ImaTableTemplate } from "types";
import { useElementIsHidden } from "utils/state/hooks/useElementIsHidden";
import { testA11y } from "utils/testing/commonTests";
import { ImaTableElement } from "./ImaTableElement";

vi.mock("utils/state/hooks/useElementIsHidden", () => ({
  useElementIsHidden: vi.fn(() => false),
}));

const template: ImaTableTemplate = {
  id: "incident-definitions",
  type: ElementType.ImaTable,
  caption: "Critical Incident Definitions",
  label: "Critical incident types",
  columns: [
    { id: "description", label: "Incident type", type: "description" },
    { id: "yes", label: "Yes", type: "answer" },
    { id: "no", label: "No", type: "answer" },
    { id: "delete", label: "Delete", type: "delete" },
  ],
  rows: [
    { id: "abuse", description: "Abuse" },
    { id: "neglect", description: "Neglect", answer: "yes" },
  ],
  addButtonText: "Add other incident type",
  userCreatedRowLabel: "Other incident type:",
  allowUserCreatedRows: true,
  complianceRule: ComplianceRules.AnyNo,
};

const updateSpy = vi.fn();

const ImaTableElementWrapper = ({
  initialTemplate = template,
}: {
  initialTemplate?: ImaTableTemplate;
}) => {
  const [element, setElement] = useState(initialTemplate);
  const onChange = (updatedElement: Partial<ImaTableTemplate>) => {
    updateSpy(updatedElement);
    setElement({ ...element, ...updatedElement });
  };

  return <ImaTableElement element={element} updateElement={onChange} />;
};

describe("<ImaTableElement />", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should initialize from the saved answer instead of the template rows", () => {
    render(
      <ImaTableElementWrapper
        initialTemplate={{
          ...template,
          answer: [
            { id: "saved", description: "Saved incident", answer: "no" },
          ],
        }}
      />
    );

    expect(
      screen.getByRole("textbox", { name: "Other incident type:" })
    ).toHaveValue("Saved incident");
    expect(screen.queryByText("Abuse")).not.toBeInTheDocument();
    expect(
      screen.getByRole("radio", { name: "No for Saved incident" })
    ).toBeChecked();
    expect(
      screen.getByRole("button", { name: "Delete Saved incident" })
    ).toBeVisible();
  });

  it("should preserve delete controls for saved user-created rows", () => {
    render(
      <ImaTableElementWrapper
        initialTemplate={{
          ...template,
          answer: [
            {
              id: "saved-user-created",
              description: "Saved user created incident",
            },
          ],
        }}
      />
    );

    expect(
      screen.getByRole("button", { name: "Delete Saved user created incident" })
    ).toBeVisible();
    expect(screen.getByRole("columnheader", { name: "Delete" })).toBeVisible();
  });

  it("should persist a selected answer", async () => {
    render(<ImaTableElementWrapper />);

    await userEvent.click(screen.getByRole("radio", { name: "No for Abuse" }));

    expect(updateSpy).toHaveBeenLastCalledWith({
      answer: [
        {
          id: "abuse",
          description: "Abuse",
          answer: "no",
          isUserCreated: false,
          isNonCompliant: true,
        },
        {
          id: "neglect",
          description: "Neglect",
          answer: "yes",
          isUserCreated: false,
        },
      ],
    });
  });

  it("should persist a blank user-created row", async () => {
    render(<ImaTableElementWrapper />);

    await userEvent.click(
      screen.getByRole("button", { name: "Add other incident type" })
    );

    expect(updateSpy).toHaveBeenLastCalledWith({
      answer: expect.arrayContaining([
        expect.objectContaining({ description: "", isUserCreated: true }),
      ]),
    });

    await userEvent.click(
      screen.getByRole("textbox", { name: "Other incident type:" })
    );
    await userEvent.tab();

    expect(screen.getByRole("alert")).toHaveTextContent(
      "A response is required"
    );
  });

  it("should add, edit, and delete a user-created row", async () => {
    render(<ImaTableElementWrapper />);

    expect(screen.queryByRole("columnheader", { name: "Delete" })).toBeNull();
    await userEvent.click(
      screen.getByRole("button", { name: "Add other incident type" })
    );
    expect(screen.getByRole("columnheader", { name: "Delete" })).toBeVisible();

    const description = screen.getByRole("textbox", {
      name: "Other incident type:",
    });
    await userEvent.type(description, "Other");
    await userEvent.click(screen.getByRole("button", { name: "Delete Other" }));

    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "Delete" })).toBeNull();
    expect(document.querySelector(".ima-delete-heading")).toBeNull();
    expect(updateSpy).toHaveBeenLastCalledWith({
      answer: [
        {
          id: "abuse",
          description: "Abuse",
          isUserCreated: false,
        },
        {
          id: "neglect",
          description: "Neglect",
          answer: "yes",
          isUserCreated: false,
        },
      ],
    });
  });

  it("keeps the delete column while any added rows remain", async () => {
    render(<ImaTableElementWrapper />);
    const add = screen.getByRole("button", { name: "Add other incident type" });
    await userEvent.click(add);
    await userEvent.click(add);
    await userEvent.click(
      screen.getAllByRole("button", { name: "Delete new incident type" })[0]
    );
    expect(screen.getByRole("columnheader", { name: "Delete" })).toBeVisible();
    await userEvent.click(
      screen.getByRole("button", { name: "Delete new incident type" })
    );
    expect(screen.queryByRole("columnheader", { name: "Delete" })).toBeNull();
  });

  it("renders nothing when its hide condition is met", () => {
    const hideCondition = {
      controllerElementId: "investigation-referrals-question",
      answer: "no",
    };
    vi.mocked(useElementIsHidden).mockReturnValue(true);
    render(
      <ImaTableElement
        element={{ ...template, hideCondition }}
        updateElement={updateSpy}
      />
    );
    expect(useElementIsHidden).toHaveBeenCalledWith(hideCondition);
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("clears saved answers while hidden and restores template rows when shown", () => {
    const hideCondition = {
      controllerElementId: "investigation-referrals-question",
      answer: "no",
    };
    const initialTemplate = {
      ...template,
      hideCondition,
      answer: [{ id: "saved", description: "Saved incident", answer: "no" }],
    };
    vi.mocked(useElementIsHidden).mockReturnValue(true);
    const { rerender } = render(
      <ImaTableElementWrapper initialTemplate={initialTemplate} />
    );

    expect(screen.queryByRole("table")).toBeNull();
    expect(updateSpy).toHaveBeenLastCalledWith({ answer: undefined });

    vi.mocked(useElementIsHidden).mockReturnValue(false);
    rerender(<ImaTableElementWrapper initialTemplate={initialTemplate} />);

    expect(screen.getByText("Abuse")).toBeVisible();
    expect(screen.queryByText("Saved incident")).toBeNull();
    expect(
      screen.getByRole("radio", { name: "Yes for Neglect" })
    ).toBeChecked();
  });

  testA11y(<ImaTableElementWrapper />);
});

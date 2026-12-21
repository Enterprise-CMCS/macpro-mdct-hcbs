import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { useFlags } from "launchdarkly-react-client-sdk";
import { NotificationsPage } from "./NotificationsPage";
import { StateNames } from "../../../constants";
import { getReportName, ReportType } from "types/report";
import { NotificationAssignment } from "types/notification";
import {
  deleteNotificationAssignment,
  getNotificationAssignments,
  putNotificationAssignment,
} from "utils/api/requestMethods/notificationAssignments";

vi.mock("utils/api/requestMethods/notificationAssignments", () => ({
  deleteNotificationAssignment: vi.fn(),
  putNotificationAssignment: vi.fn(),
  getNotificationAssignments: vi.fn(),
}));

vi.mock("launchdarkly-react-client-sdk", () => ({
  useFlags: vi.fn(),
}));

describe("<NotificationsPage />", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getNotificationAssignments).mockResolvedValue([]);
    vi.mocked(useFlags).mockReturnValue({
      notificationsSystem: true,
      isHaReportActive: true,
    } as ReturnType<typeof useFlags>);
  });

  it("renders the notification assignment guidance", async () => {
    render(<NotificationsPage />);

    expect(
      screen.getByRole("heading", { name: "Notifications Settings" })
    ).toBeVisible();
    expect(
      screen.getByText("The notification assignments page should be used", {
        exact: false,
      })
    ).toBeVisible();

    fireEvent.click(
      screen.getByRole("button", { name: "Notification Assignments" })
    );
    await waitFor(() =>
      expect(
        screen.getByText("How to manage notification assignments:")
      ).toBeVisible()
    );
  });

  it("hides Add email when the feature is disabled", () => {
    vi.mocked(useFlags).mockReturnValue({
      notificationsSystem: false,
    } as ReturnType<typeof useFlags>);

    render(<NotificationsPage />);

    expect(
      screen.queryByRole("button", { name: "Add email" })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "States, 0 selected" })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: "- Select an option - Report Types",
      })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Clear Filters" })
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(getNotificationAssignments).not.toHaveBeenCalled();
  });

  it("lists states from constants in the state filter", async () => {
    render(<NotificationsPage />);
    await screen.findByRole("table");
    fireEvent.click(screen.getByRole("button", { name: "States, 0 selected" }));
    const options = within(
      screen.getByRole("group", { name: "States options" })
    ).getAllByRole("checkbox");
    expect(
      options.map(
        (option) => (option as HTMLInputElement).labels?.[0]?.textContent
      )
    ).toEqual(Object.values(StateNames));
  });

  it("focuses the state search and filters options without losing selections", async () => {
    render(<NotificationsPage />);
    await screen.findByRole("table");
    const button = screen.getByRole("button", { name: "States, 0 selected" });
    button.focus();
    fireEvent.click(button);
    const search = screen.getByRole("searchbox", {
      name: "Search states by name",
    });
    expect(search).toHaveFocus();
    expect(search).toHaveClass("ds-c-field");
    fireEvent.change(search, { target: { value: "ala" } });
    expect(screen.getByRole("checkbox", { name: "Alabama" })).toBeVisible();
    expect(screen.getByRole("checkbox", { name: "Alaska" })).toBeVisible();
    expect(
      screen.queryByRole("checkbox", { name: "Ohio" })
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: "Alabama" }));
    fireEvent.click(search);
    fireEvent.change(search, { target: { value: "oh" } });
    fireEvent.click(screen.getByRole("checkbox", { name: "Ohio" }));
    fireEvent.keyDown(search, { key: "Escape" });
    fireEvent.click(screen.getByRole("button", { name: "States, 2 selected" }));
    expect(
      screen.getByRole("searchbox", { name: "Search states by name" })
    ).toHaveValue("");
    expect(screen.getByRole("checkbox", { name: "Alabama" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Ohio" })).toBeChecked();
  });

  it("lists only enabled reports in the report filter", async () => {
    vi.mocked(useFlags).mockReturnValue({
      notificationsSystem: true,
      isQmsReportActive: true,
      isQipReportActive: true,
      isHaReportActive: true,
    });
    render(<NotificationsPage />);
    await screen.findByRole("table");
    fireEvent.click(
      screen.getByRole("button", { name: "- Select an option - Report Types" })
    );
    for (const type of [ReportType.QMS, ReportType.QIP, ReportType.HA]) {
      expect(
        screen.getByRole("option", {
          name: `${type}: ${getReportName(type)}`,
        })
      ).toBeInTheDocument();
    }
    for (const type of [
      ReportType.CI,
      ReportType.PCP,
      ReportType.IMA,
      ReportType.WWL,
    ]) {
      expect(
        screen.queryByRole("option", {
          name: `${type}: ${getReportName(type)}`,
        })
      ).not.toBeInTheDocument();
    }
  });

  it("selects filters and clears both selections", async () => {
    render(<NotificationsPage disabled />);
    await screen.findByRole("table");
    fireEvent.click(screen.getByRole("button", { name: "States, 0 selected" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Alabama" }));
    expect(screen.getByRole("checkbox", { name: "Alabama" })).toBeChecked();
    fireEvent.click(
      screen.getByRole("button", { name: "- Select an option - Report Types" })
    );
    fireEvent.click(
      screen.getByRole("option", { name: "HA: HCBS Access Report" })
    );
    expect(
      screen.getByRole("button", { name: "Remove Alabama filter" })
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Remove HA filter" })
    ).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Clear Filters" }));
    expect(screen.queryByLabelText("Selected filters")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "States, 0 selected" })
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "- Select an option - Report Types" })
    ).toHaveTextContent("- Select an option -");
    fireEvent.click(screen.getByRole("button", { name: "States, 0 selected" }));
    expect(screen.getByRole("checkbox", { name: "Alabama" })).not.toBeChecked();
  });

  it("adds multiple unique filter chips and removes them independently", async () => {
    vi.mocked(useFlags).mockReturnValue({
      notificationsSystem: true,
      isHaReportActive: true,
      isQipReportActive: true,
    });
    render(<NotificationsPage />);
    await screen.findByRole("table");
    fireEvent.click(screen.getByRole("button", { name: "States, 0 selected" }));
    fireEvent.click(screen.getByLabelText("Alaska"));
    fireEvent.click(screen.getByLabelText("North Carolina"));
    expect(screen.getByLabelText("Alaska")).toBeChecked();
    fireEvent.click(screen.getByLabelText("Alaska"));
    expect(screen.getByLabelText("Alaska")).not.toBeChecked();
    fireEvent.click(screen.getByLabelText("Alaska"));
    for (const report of [
      "HA: HCBS Access Report",
      "QIP: QMS Quality Improvement Plans",
    ]) {
      fireEvent.click(
        screen.getByRole("button", {
          name: "- Select an option - Report Types",
        })
      );
      fireEvent.click(screen.getByRole("option", { name: report }));
      expect(
        screen.getByRole("button", {
          name: "- Select an option - Report Types",
        })
      ).toHaveTextContent("- Select an option -");
    }
    expect(
      screen.getByRole("button", { name: "Remove Alaska filter" })
    ).toBeVisible();
    fireEvent.click(
      screen.getByRole("button", { name: "Remove Alaska filter" })
    );
    fireEvent.click(screen.getByRole("button", { name: "States, 1 selected" }));
    expect(screen.getByLabelText("Alaska")).not.toBeChecked();
    fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Escape" });
    fireEvent.click(screen.getByRole("button", { name: "Remove QIP filter" }));
    expect(
      screen.queryByRole("button", { name: "Remove Alaska filter" })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Remove QIP filter" })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Remove North Carolina filter" })
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Remove HA filter" })
    ).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Clear Filters" }));
    expect(screen.queryByLabelText("Selected filters")).not.toBeInTheDocument();
  }, 15000);

  it("matches multi-state assignments when combining state and report filters", async () => {
    const assignments: NotificationAssignment[] = [
      { email: "ha@example.com", states: ["AL"], reports: [ReportType.HA] },
      {
        email: "multi@example.com",
        states: ["AL", "OH"],
        reports: [ReportType.HA, ReportType.QIP],
      },
      { email: "ohio@example.com", states: ["OH"], reports: [ReportType.HA] },
    ];
    vi.mocked(getNotificationAssignments).mockResolvedValue(assignments);
    vi.mocked(useFlags).mockReturnValue({
      notificationsSystem: true,
      isHaReportActive: true,
      isQipReportActive: true,
    });
    render(<NotificationsPage />);
    await screen.findByRole("cell", { name: "multi@example.com" });
    fireEvent.click(screen.getByRole("button", { name: "States, 0 selected" }));
    fireEvent.click(screen.getByLabelText("Ohio"));
    fireEvent.click(
      screen.getByRole("button", { name: "- Select an option - Report Types" })
    );
    fireEvent.click(
      screen.getByRole("option", { name: "QIP: QMS Quality Improvement Plans" })
    );
    expect(screen.getByText("multi@example.com")).toBeVisible();
    expect(screen.queryByText("ha@example.com")).not.toBeInTheDocument();
    expect(screen.queryByText("ohio@example.com")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Clear Filters" }));
    expect(screen.queryByLabelText("Selected filters")).not.toBeInTheDocument();
    for (const { email } of assignments) {
      expect(screen.getByText(email)).toBeVisible();
    }
  }, 15000);

  it("opens the modal and resets the form after canceling", async () => {
    render(<NotificationsPage />);
    const addEmail = screen.getByRole("button", { name: "Add email" });
    await waitFor(() => expect(addEmail).toBeEnabled());
    fireEvent.click(addEmail);
    await waitFor(() =>
      expect(screen.getByRole("dialog", { name: "Add Email" })).toBeVisible()
    );
    fireEvent.change(screen.getByRole("textbox", { name: "Email" }), {
      target: { value: "po@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: "Add email" }));
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveValue("");
  });

  it("disables Add email for a read-only page", async () => {
    render(<NotificationsPage disabled />);
    await screen.findByRole("table");
    expect(screen.getByRole("button", { name: "Add email" })).toBeDisabled();
  });

  it("filters assignments by any selected state and report, and clears the filters", async () => {
    const assignments: NotificationAssignment[] = [
      {
        email: "alabama@example.com",
        states: ["AL"],
        reports: [ReportType.HA],
      },
      { email: "alaska@example.com", states: ["AK"], reports: [ReportType.HA] },
      { email: "qip@example.com", states: ["AL"], reports: [ReportType.QIP] },
      { email: "ohio@example.com", states: ["OH"], reports: [ReportType.HA] },
    ];
    vi.mocked(getNotificationAssignments).mockResolvedValue(assignments);
    render(<NotificationsPage />);
    await screen.findByRole("cell", { name: "alabama@example.com" });
    fireEvent.click(screen.getByRole("button", { name: "States, 0 selected" }));
    for (const state of ["Alabama", "Alaska"]) {
      fireEvent.click(screen.getByRole("checkbox", { name: state }));
    }
    expect(screen.queryByText("ohio@example.com")).not.toBeInTheDocument();
    expect(screen.getByText("qip@example.com")).toBeVisible();
    fireEvent.click(
      screen.getByRole("button", { name: "- Select an option - Report Types" })
    );
    fireEvent.click(
      screen.getByRole("option", { name: "HA: HCBS Access Report" })
    );
    expect(screen.getByText("alabama@example.com")).toBeVisible();
    expect(screen.getByText("alaska@example.com")).toBeVisible();
    expect(screen.queryByText("qip@example.com")).not.toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Remove Alabama filter" })
    );
    expect(screen.queryByText("alabama@example.com")).not.toBeInTheDocument();
    expect(screen.getByText("alaska@example.com")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Clear Filters" }));
    for (const { email } of assignments) {
      expect(screen.getByText(email)).toBeVisible();
    }
  });

  it("loads assignments with Edit and Delete available", async () => {
    const assignment: NotificationAssignment = {
      email: "po@example.com",
      states: ["AK", "NC", "OH"],
      reports: [ReportType.QIP, ReportType.IMA],
    };
    vi.mocked(getNotificationAssignments).mockResolvedValue([assignment]);
    render(<NotificationsPage />);
    expect(
      await screen.findByRole("button", { name: "Edit po@example.com" })
    ).toBeEnabled();
    expect(
      screen.getByRole("button", { name: "Delete po@example.com" })
    ).toBeEnabled();
  });

  it("deletes an assignment and removes it from the table", async () => {
    const assignments: NotificationAssignment[] = [
      { email: "alpha@example.com", states: ["AL"], reports: [ReportType.HA] },
      { email: "beta@example.com", states: ["AK"], reports: [ReportType.HA] },
    ];
    vi.mocked(getNotificationAssignments).mockResolvedValue(assignments);
    vi.mocked(deleteNotificationAssignment).mockResolvedValue(undefined);
    render(<NotificationsPage />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Delete alpha@example.com" })
    );
    expect(deleteNotificationAssignment).toHaveBeenCalledWith(
      "alpha@example.com"
    );
    await waitFor(() =>
      expect(screen.queryByText("alpha@example.com")).not.toBeInTheDocument()
    );
    expect(screen.getByText("beta@example.com")).toBeVisible();
  });

  it("shows a spinner on the Delete button while deleting", async () => {
    let finishDelete: () => void = () => {};
    vi.mocked(getNotificationAssignments).mockResolvedValue([
      { email: "po@example.com", states: ["AL"], reports: [ReportType.HA] },
    ]);
    vi.mocked(deleteNotificationAssignment).mockReturnValue(
      new Promise((resolve) => {
        finishDelete = () => resolve(undefined);
      })
    );
    render(<NotificationsPage />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Delete po@example.com" })
    );
    const deleteButton = screen.getByRole("button", {
      name: "Delete po@example.com",
    });
    expect(deleteButton).toBeDisabled();
    expect(within(deleteButton).getByText("Loading...")).toBeInTheDocument();
    finishDelete();
    await waitFor(() =>
      expect(screen.queryByText("po@example.com")).not.toBeInTheDocument()
    );
  });

  it("keeps the row and displays an error when delete fails", async () => {
    const assignment: NotificationAssignment = {
      email: "po@example.com",
      states: ["AL"],
      reports: [ReportType.HA],
    };
    vi.mocked(getNotificationAssignments).mockResolvedValue([assignment]);
    vi.mocked(deleteNotificationAssignment).mockRejectedValueOnce(
      new Error("This assignment no longer exists.")
    );
    render(<NotificationsPage />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Delete po@example.com" })
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This assignment no longer exists."
    );
    expect(screen.getByRole("cell", { name: assignment.email })).toBeVisible();
    vi.mocked(deleteNotificationAssignment).mockResolvedValue(undefined);
    fireEvent.click(
      screen.getByRole("button", { name: "Delete po@example.com" })
    );
    await waitFor(() =>
      expect(screen.queryByRole("alert")).not.toBeInTheDocument()
    );
    expect(screen.queryByText(assignment.email)).not.toBeInTheDocument();
  });

  const fillAssignment = async () => {
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Add email" })).toBeEnabled()
    );
    fireEvent.click(screen.getByRole("button", { name: "Add email" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Email" }), {
      target: { value: "po@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "States, 0 selected" }));
    fireEvent.click(await screen.findByRole("checkbox", { name: "Alabama" }));
    fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Escape" });
    fireEvent.click(
      screen.getByRole("button", { name: "Report Types, 0 selected" })
    );
    fireEvent.click(
      await screen.findByRole("menuitemcheckbox", {
        name: "HA: HCBS Access Report",
      })
    );
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Save" }));
    });
  };

  it("keeps the page and modal state selectors independent", async () => {
    render(<NotificationsPage />);
    fireEvent.click(screen.getByRole("button", { name: "States, 0 selected" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Alaska" }));
    fireEvent.keyDown(screen.getByRole("group", { name: "States options" }), {
      key: "Escape",
    });
    const addEmail = await screen.findByRole("button", { name: "Add email" });
    await waitFor(() => expect(addEmail).toBeEnabled());
    fireEvent.click(addEmail);

    const dialog = within(screen.getByRole("dialog", { name: "Add Email" }));
    fireEvent.click(dialog.getByRole("button", { name: "States, 0 selected" }));
    fireEvent.click(dialog.getByRole("checkbox", { name: "Alabama" }));
    fireEvent.click(dialog.getByRole("checkbox", { name: "Ohio" }));
    expect(dialog.getByRole("checkbox", { name: "Alabama" })).toBeChecked();
    expect(dialog.getByRole("checkbox", { name: "Ohio" })).toBeChecked();
    fireEvent.keyDown(dialog.getByRole("group", { name: "States options" }), {
      key: "Escape",
    });
    expect(
      dialog.getByRole("button", { name: "States, 2 selected" })
    ).toHaveValue("States (2)");
    fireEvent.click(dialog.getByRole("button", { name: "Cancel" }));

    fireEvent.click(screen.getByRole("button", { name: "States, 1 selected" }));
    expect(screen.getByRole("checkbox", { name: "Alaska" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Alabama" })).not.toBeChecked();
  });

  it("saves an assignment to the API, updates the table, and loads it after remounting", async () => {
    const assignment: NotificationAssignment = {
      email: "po@example.com",
      states: ["AL"],
      reports: [ReportType.HA],
    };
    vi.mocked(putNotificationAssignment).mockResolvedValue(assignment);
    const { unmount } = render(<NotificationsPage />);
    await fillAssignment();
    expect(putNotificationAssignment).toHaveBeenCalledWith(assignment);
    expect(
      await screen.findByRole("cell", { name: assignment.email })
    ).toBeVisible();
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    );
    unmount();
    vi.mocked(getNotificationAssignments).mockResolvedValue([assignment]);
    render(<NotificationsPage />);
    expect(
      await screen.findByRole("cell", { name: assignment.email })
    ).toBeVisible();
    await waitFor(() =>
      expect(
        screen.queryByText("Loading notification assignments")
      ).not.toBeInTheDocument()
    );
    expect(getNotificationAssignments).toHaveBeenCalledTimes(2);
  }, 15000);

  it("blocks adding an email that already has an assignment", async () => {
    vi.mocked(getNotificationAssignments).mockResolvedValue([
      {
        email: "po@example.com",
        states: ["AK"],
        reports: [ReportType.HA],
      },
    ]);
    render(<NotificationsPage />);
    await fillAssignment();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Use Edit to update it."
    );
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Save" })).toBeEnabled()
    );
    expect(screen.getByRole("dialog", { name: "Add Email" })).toBeVisible();
    expect(putNotificationAssignment).not.toHaveBeenCalled();
  }, 15000);

  it("keeps the modal open and displays save errors without adding a row", async () => {
    vi.mocked(putNotificationAssignment).mockRejectedValueOnce(
      new Error("Unable to save.")
    );
    render(<NotificationsPage />);
    await fillAssignment();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to save."
    );
    expect(screen.getByRole("dialog", { name: "Add Email" })).toBeVisible();
    expect(
      screen.queryByRole("cell", { name: "po@example.com" })
    ).not.toBeInTheDocument();
  }, 15000);

  it("shows loading and load failures with a retry instead of an empty table", async () => {
    vi.mocked(getNotificationAssignments).mockRejectedValueOnce(
      new Error("Unable to load.")
    );
    render(<NotificationsPage />);
    expect(
      screen.getByText("Loading notification assignments")
    ).toBeInTheDocument();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to load."
    );
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByRole("table")).toBeVisible();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("opens Edit with existing data, saves updates, and resets when adding", async () => {
    const assignment: NotificationAssignment = {
      email: "po@example.com",
      states: ["AL"],
      reports: [ReportType.HA],
    };
    const updated: NotificationAssignment = {
      ...assignment,
      states: ["AL", "AK"],
    };
    vi.mocked(getNotificationAssignments).mockResolvedValue([assignment]);
    vi.mocked(putNotificationAssignment).mockRejectedValueOnce(
      new Error("Update failed.")
    );
    render(<NotificationsPage />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Edit po@example.com" })
    );
    await waitFor(() =>
      expect(
        screen.getByRole("dialog", { name: "Edit Assignments" })
      ).toBeVisible()
    );
    fireEvent.click(screen.getByRole("button", { name: "States, 1 selected" }));
    fireEvent.click(await screen.findByRole("checkbox", { name: "Alaska" }));
    fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Escape" });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Update failed."
    );
    expect(screen.getByRole("dialog")).toBeVisible();
    vi.mocked(putNotificationAssignment).mockResolvedValue(updated);
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    );
    expect(putNotificationAssignment).toHaveBeenLastCalledWith(updated);
    expect(screen.getByRole("cell", { name: "AL, AK" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Add email" }));
    await waitFor(() =>
      expect(screen.getByRole("dialog", { name: "Add Email" })).toBeVisible()
    );
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveValue("");
  });
});

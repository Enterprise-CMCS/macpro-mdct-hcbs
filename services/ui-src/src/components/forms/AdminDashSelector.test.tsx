import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useNavigate } from "react-router-dom";
import { useFlags } from "launchdarkly-react-client-sdk";
import { ReportType } from "types";
import { testA11y } from "utils/testing/commonTests";
import { AdminDashSelector, reportOptions } from "./AdminDashSelector";

vi.mock("react-router-dom", () => ({
  useNavigate: vi.fn(),
}));

vi.mock("launchdarkly-react-client-sdk", () => ({
  useFlags: vi.fn(),
}));

describe("AdminDashSelector Component", () => {
  const mockNavigate = vi.fn();
  const allFlagsEnabled = {
    isQmsReportActive: true,
    isHaReportActive: true,
    isCiReportActive: true,
    isPcpReportActive: true,
    isImaReportActive: true,
    isHdcwcReportActive: true,
    isQipReportActive: true,
    isWwlReportActive: true,
  };

  const selectOption = async (label: RegExp, option: string) => {
    await userEvent.click(screen.getByRole("button", { name: label }));
    await userEvent.click(await screen.findByRole("option", { name: option }));
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useNavigate).mockReturnValue(mockNavigate);
    vi.mocked(useFlags).mockReturnValue(allFlagsEnabled);
  });

  it("includes every ReportType in the report options", () => {
    expect(reportOptions.map((option) => option.value).toSorted()).toEqual(
      Object.values(ReportType).toSorted()
    );
  });

  it("renders matching state and report dropdowns with no default selection", () => {
    render(<AdminDashSelector />);

    expect(
      screen.getByRole("heading", { name: "View State/Territory Reports" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Select state or territory:/ })
    ).toHaveTextContent("- Select an option -");
    expect(
      screen.getByRole("button", { name: /Select a report:/ })
    ).toHaveTextContent("- Select an option -");
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(screen.getByRole("status")).toHaveAttribute("aria-live", "polite");
    expect(
      screen.getByRole("button", { name: "Go to Report Dashboard" })
    ).toBeDisabled();
  });

  it("selects one report, announces it, and navigates once on submission", async () => {
    render(<AdminDashSelector />);
    const submit = screen.getByRole("button", {
      name: "Go to Report Dashboard",
    });

    await selectOption(/Select state or territory:/, "California");
    expect(submit).toBeDisabled();
    await selectOption(/Select a report:/, "Quality Measure Set Report (QMS)");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Selected report: Quality Measure Set Report (QMS)"
    );
    expect(submit).toBeEnabled();

    await selectOption(/Select a report:/, "Waiver Waiting List Report (WWL)");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Selected report: Waiver Waiting List Report (WWL)"
    );
    await userEvent.click(submit);
    expect(mockNavigate).toHaveBeenCalledOnce();
    expect(mockNavigate).toHaveBeenCalledWith("report/WWL/CA");
  });

  it("supports choosing a report with the keyboard", async () => {
    render(<AdminDashSelector />);
    const report = screen.getByRole("button", { name: /Select a report:/ });
    report.focus();
    await userEvent.keyboard("{Enter}{End}{Enter}");

    expect(report).toHaveTextContent("Waiver Waiting List Report (WWL)");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Selected report: Waiver Waiting List Report (WWL)"
    );
  });

  it("does not submit until both selections are valid", async () => {
    render(<AdminDashSelector />);
    const submit = screen.getByRole("button", {
      name: "Go to Report Dashboard",
    });
    const form = submit.closest("form");
    expect(form).not.toBeNull();
    if (!form) throw new Error("Missing selector form");

    await selectOption(/Select a report:/, "Quality Measure Set Report (QMS)");
    expect(submit).toBeDisabled();
    fireEvent.submit(form);
    expect(mockNavigate).not.toHaveBeenCalled();

    await selectOption(/Select state or territory:/, "California");
    expect(submit).toBeEnabled();
    await selectOption(/Select a report:/, "- Select an option -");
    expect(submit).toBeDisabled();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    fireEvent.submit(form);
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("only offers reports whose feature flags are enabled", async () => {
    vi.mocked(useFlags).mockReturnValue({
      ...allFlagsEnabled,
      isQmsReportActive: false,
      isQipReportActive: false,
    });
    render(<AdminDashSelector />);

    await userEvent.click(
      screen.getByRole("button", { name: /Select a report:/ })
    );
    const list = await screen.findByRole("listbox");
    expect(
      within(list).queryByRole("option", {
        name: "Quality Measure Set Report (QMS)",
      })
    ).not.toBeInTheDocument();
    expect(
      within(list).queryByRole("option", {
        name: "QMS Quality Improvement Plans (QMS QIP)",
      })
    ).not.toBeInTheDocument();
    expect(
      within(list).getByRole("option", {
        name: "Waiver Waiting List Report (WWL)",
      })
    ).toBeInTheDocument();
  });

  it("prevents navigation if a selected report is disabled", async () => {
    const { rerender } = render(<AdminDashSelector />);
    await selectOption(/Select state or territory:/, "California");
    await selectOption(/Select a report:/, "Quality Measure Set Report (QMS)");

    vi.mocked(useFlags).mockReturnValue({
      ...allFlagsEnabled,
      isQmsReportActive: false,
    });
    rerender(<AdminDashSelector />);

    const submit = screen.getByRole("button", {
      name: "Go to Report Dashboard",
    });
    expect(submit).toBeDisabled();
    expect(
      screen.getByRole("button", { name: /Select a report:/ })
    ).toHaveTextContent("- Select an option -");
    const form = submit.closest("form");
    if (!form) throw new Error("Missing selector form");
    fireEvent.submit(form);
    expect(mockNavigate).not.toHaveBeenCalled();

    vi.mocked(useFlags).mockReturnValue(allFlagsEnabled);
    rerender(<AdminDashSelector />);
    expect(submit).toBeDisabled();
    expect(
      screen.getByRole("button", { name: /Select a report:/ })
    ).toHaveTextContent("- Select an option -");
  });

  it("announces when no reports are enabled", () => {
    const { rerender } = render(<AdminDashSelector />);
    vi.mocked(useFlags).mockReturnValue(
      Object.fromEntries(
        Object.keys(allFlagsEnabled).map((flag) => [flag, false])
      )
    );
    rerender(<AdminDashSelector />);

    expect(
      screen.queryByRole("button", { name: /Select a report:/ })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Go to Report Dashboard" })
    ).not.toBeInTheDocument();
    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(screen.getByRole("status")).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent(
      "No reports are currently enabled."
    );
  });

  testA11y(<AdminDashSelector />);
});

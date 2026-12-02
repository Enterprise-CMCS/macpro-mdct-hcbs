import { beforeEach, describe, expect, it, vi } from "vitest";
import { sendEmail } from "./email";
import { validReport } from "../tests/mockReport";
import { sendSesEmail } from "../../libs/ses-lib";
import {
  getEmailsForReportAndState,
  scanNotificationAssignments,
} from "../../storage/notificationAssignments";
import { ElementType, ReportStatus } from "../../types/reports";
import { logger } from "../../libs/debug-lib";

vi.mock("../../libs/ses-lib");
vi.mock("../../storage/notificationAssignments");
vi.mock("../../libs/debug-lib");

describe("sendEmail", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getEmailsForReportAndState).mockResolvedValue([]);
  });

  it("should send Submitted content to the contact, submitter, and assigned CMS recipients", async () => {
    const report = structuredClone(validReport);
    report.status = ReportStatus.SUBMITTED;
    report.name = "<b>Report</b> & Name";
    report.submittedByEmail = "submitter@example.com";
    const contact = report.pages
      .find((page) => page.id === "general-info")
      ?.elements?.find((element) => element.id === "contact-email");
    if (contact?.type !== ElementType.Textbox) {
      throw new Error("Expected contact email textbox");
    }
    contact.answer = "contact@example.com";
    vi.mocked(getEmailsForReportAndState).mockResolvedValue([
      "cms@example.com",
      "submitter@example.com",
    ]);

    await sendEmail(report);

    expect(getEmailsForReportAndState).toHaveBeenCalledExactlyOnceWith(
      report.type,
      report.state
    );
    expect(scanNotificationAssignments).not.toHaveBeenCalled();
    expect(sendSesEmail).toHaveBeenCalledTimes(1);
    const email = vi.mocked(sendSesEmail).mock.calls[0][0];
    expect(email.Destination).toEqual({
      ToAddresses: [
        "contact@example.com",
        "submitter@example.com",
        "cms@example.com",
      ],
    });
    expect(email.Message?.Subject?.Data).toBe(
      `HCBS - ${report.type}: ${report.name} has been Submitted`
    );
    expect(email.Message?.Body?.Text?.Data).toBeDefined();
    expect(email.Message?.Body?.Html?.Data).toBeDefined();
  });

  it("should send In Revision content only to the report contact", async () => {
    const report = structuredClone(validReport);
    report.status = ReportStatus.IN_PROGRESS;
    report.name = "<b>Report</b> & Name";
    report.submittedByEmail = "submitter@example.com";
    const contact = report.pages
      .find((page) => page.id === "general-info")
      ?.elements?.find((element) => element.id === "contact-email");
    if (contact?.type !== ElementType.Textbox) {
      throw new Error("Expected contact email textbox");
    }
    contact.answer = "contact@example.com";
    vi.mocked(getEmailsForReportAndState).mockResolvedValue([
      "cms@example.com",
    ]);

    await sendEmail(report);

    expect(scanNotificationAssignments).not.toHaveBeenCalled();
    expect(getEmailsForReportAndState).not.toHaveBeenCalled();
    expect(sendSesEmail).toHaveBeenCalledTimes(1);
    const email = vi.mocked(sendSesEmail).mock.calls[0][0];
    expect(email.Destination).toEqual({
      ToAddresses: ["contact@example.com"],
    });
    expect(email.Message?.Subject?.Data).toBe(
      `HCBS - ${report.type}: ${report.name} status changed to In Revision`
    );
    expect(email.Message?.Body?.Text?.Data).toBeDefined();
    expect(email.Message?.Body?.Html?.Data).toBeDefined();
  });

  it("should send to the submitter when the report contact is missing", async () => {
    await sendEmail({
      ...validReport,
      status: ReportStatus.SUBMITTED,
      submittedByEmail: "submitter@example.com",
    });
    expect(sendSesEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        Destination: { ToAddresses: ["submitter@example.com"] },
      })
    );
  });

  it("should propagate lookup failures to the handler without sending", async () => {
    vi.mocked(getEmailsForReportAndState).mockRejectedValueOnce(
      new Error("Dynamo unavailable")
    );
    await expect(
      sendEmail({ ...validReport, status: ReportStatus.SUBMITTED })
    ).rejects.toThrow("Dynamo unavailable");
    expect(sendSesEmail).not.toHaveBeenCalled();
  });

  it("should not issue a send email command when no email in report", async () => {
    await sendEmail(validReport);
    expect(sendSesEmail).not.toHaveBeenCalled();
  });

  it("should exclude malformed addresses without blocking valid recipients", async () => {
    const report = structuredClone(validReport);
    report.status = ReportStatus.SUBMITTED;
    report.submittedByEmail = "submitter@example.com";
    const contact = report.pages
      .find((page) => page.id === "general-info")
      ?.elements?.find((element) => element.id === "contact-email");
    if (contact?.type !== ElementType.Textbox) {
      throw new Error("Expected contact email textbox");
    }
    contact.answer = "invalid-contact";
    vi.mocked(getEmailsForReportAndState).mockResolvedValue([
      "invalid-cms",
      "cms@example.com",
    ]);

    await sendEmail(report);

    expect(sendSesEmail).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        Destination: {
          ToAddresses: ["submitter@example.com", "cms@example.com"],
        },
      })
    );
    expect(logger.info).toHaveBeenCalledExactlyOnceWith(
      "sendEmail: sending notification",
      {
        id: report.id,
        reportType: report.type,
        state: report.state,
        status: report.status,
        recipientCount: 2,
      }
    );
    expect(logger.warn).toHaveBeenCalledTimes(2);
    expect(logger.warn).toHaveBeenCalledWith(
      "sendEmail: excluding invalid recipient email",
      { id: report.id, status: report.status }
    );
    const logs = JSON.stringify([
      ...vi.mocked(logger.info!).mock.calls,
      ...vi.mocked(logger.warn!).mock.calls,
    ]);
    expect(logs).not.toContain("submitter@example.com");
    expect(logs).not.toContain("cms@example.com");
    expect(logs).not.toContain("invalid-contact");
    expect(logs).not.toContain("invalid-cms");
    expect(logs).not.toContain(report.name);
  });

  it("should not send when every recipient address is malformed", async () => {
    await sendEmail({
      ...validReport,
      status: ReportStatus.SUBMITTED,
      submittedByEmail: "invalid-submitter",
    });
    expect(sendSesEmail).not.toHaveBeenCalled();
  });

  it("should exclude a null contact from recipients", async () => {
    const report = structuredClone(validReport);
    report.status = ReportStatus.SUBMITTED;
    const contact = report.pages
      .find((page) => page.id === "general-info")
      ?.elements?.find((element) => element.id === "contact-email");
    if (contact?.type !== ElementType.Textbox) {
      throw new Error("Expected contact email textbox");
    }
    // Stored answers can be null although the template type omits null.
    Object.assign(contact, { answer: null });

    await sendEmail(report);
    expect(sendSesEmail).not.toHaveBeenCalled();

    report.submittedByEmail = "submitter@example.com";
    await sendEmail(report);
    expect(sendSesEmail).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        Destination: { ToAddresses: ["submitter@example.com"] },
      })
    );
  });

  it("should issue a send email command when email in report", async () => {
    // any type so it doesn't complain about accessing .answer on generic PageElement
    const reportWithEmail: any = structuredClone(validReport);
    reportWithEmail.pages[1].elements[2].answer = "test@email.com";
    await sendEmail(reportWithEmail);
    expect(sendSesEmail).toHaveBeenCalledTimes(1);
  });
});

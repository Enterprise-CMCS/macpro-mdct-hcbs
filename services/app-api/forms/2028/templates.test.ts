import { describe, expect, it } from "vitest";
import { ciReportTemplate } from "./ci/ci";
import { CMIT_LIST } from "./cmit";
import { pcpReportTemplate } from "./pcp/pcp";
import { qipReportTemplate } from "./qip/qip";
import { defaultMeasures, pomMeasures } from "./qms/measureOptions";
import { qmsReportTemplate } from "./qms/qms";
import { haReportTemplate } from "./ha/ha";
import { wwlReportTemplate } from "./wwl/wwl";
import { imaReportTemplate } from "./ima/ima";
import { hdcwcReportTemplate } from "./hdcwc/hdcwc";
import {
  CheckboxTemplate,
  ComplianceRules,
  ElementType,
  ImaTableTemplate,
  PageType,
  RadioTemplate,
} from "../../types/reports";
import { INVESTIGATION_REFERRAL_TYPES } from "./ima/referralTypes";

const reportsToTest = [
  { template: qmsReportTemplate, name: "QMS" },
  { template: haReportTemplate, name: "HA" },
  { template: ciReportTemplate, name: "CI" },
  { template: qipReportTemplate, name: "QIP" },
  { template: pcpReportTemplate, name: "PCP" },
  { template: wwlReportTemplate, name: "WWL" },
  { template: imaReportTemplate, name: "IMA" },
  { template: hdcwcReportTemplate, name: "HDCWC" },
];

describe.each(reportsToTest)("Report Template: $name", ({ template }) => {
  it("should exist", () => {
    expect(template).toBeDefined();
  });

  it("should have a root page", () => {
    const root = template.pages.find((page) => page.id === "root");
    expect(root).toBeDefined();
  });

  it("should not contain duplicate page IDs", () => {
    const pageIds = template.pages.map((page) => page.id);
    const uniqueIds = pageIds.filter((x, i, a) => i === a.indexOf(x));
    expect(pageIds).toEqual(uniqueIds);
  });

  it("should have a child page for every ID referenced by a parent page", () => {
    const allPageIds = template.pages
      .filter(
        (page) =>
          page.type &&
          [PageType.Standard, PageType.ReviewSubmit].includes(page.type)
      )
      .map((page) => page.id);
    const referencedChildren = template.pages.flatMap(
      (page) => page.childPageIds ?? []
    );
    for (let childPageId of referencedChildren) {
      expect(allPageIds).toContain(childPageId);
    }
  });

  describe("Measure Templates", () => {
    it("should all have UIDs which exist in the CMIT list", () => {
      const existingUids = CMIT_LIST.map((cmitInfo) => cmitInfo.uid);
      for (let measure of defaultMeasures) {
        expect(existingUids).toContain(measure.uid);
      }
      for (let measure of pomMeasures) {
        expect(existingUids).toContain(measure.uid);
      }
    });
  });
});

describe("HA service type sections", () => {
  it.each(["hapch-1", "hapch-2"])(
    "%s should hide the checkbox divider until any service is selected",
    (pageId) => {
      const elements = haReportTemplate.pages.find(
        (page) => page.id === pageId
      )!.elements!;
      const checkboxIndex = elements.findIndex(
        (element) => element.id === "service-types-checkbox"
      );
      expect(elements[checkboxIndex + 1]).toEqual({
        type: ElementType.Divider,
        id: "service-types-divider",
        hideCondition: {
          controllerElementId: "service-types-checkbox",
          answerExcludes: [
            "homemaker",
            "home-health-aide",
            "personal-care",
            "habilitation",
          ],
        },
      });
    }
  );

  it.each(["hapch-1", "hapch-2"])(
    "%s should have unique element IDs so each section's fields are independent",
    (pageId) => {
      const page = haReportTemplate.pages.find((page) => page.id === pageId)!;
      const ids = page.elements!.map((element) => element.id);
      expect(ids).toEqual([...new Set(ids)]);
    }
  );
});

describe("HA sampling methodology", () => {
  it.each(["hapch-1", "hapch-2"])(
    "has a distinct sampling question within each %s rate, not at page level",
    (pageId) => {
      const page = haReportTemplate.pages.find((item) => item.id === pageId);
      const elements = page?.elements ?? [];
      const rates = elements.filter(
        (element) => element.type === ElementType.PerformanceNdr
      );
      expect(rates).toHaveLength(4);
      expect(
        elements.some((element) =>
          element.id.includes("state-sampling-methodology")
        )
      ).toBe(false);

      const ids: string[] = [];
      for (const rate of rates) {
        expect(rate.children?.map((child) => child.type)).toEqual([
          ElementType.SubHeader,
          ElementType.Radio,
        ]);
        for (const child of rate.children ?? []) {
          expect(child.id.startsWith(`${rate.id}-`)).toBe(true);
          ids.push(child.id);
          if (child.type === ElementType.Radio) {
            expect(child.required).toBe(true);
            expect(
              child.choices.some((choice) => choice.checkedChildren?.length)
            ).toBe(true);
            for (const choice of child.choices) {
              for (const field of choice.checkedChildren ?? []) {
                expect(field.id.startsWith(`${rate.id}-`)).toBe(true);
                ids.push(field.id);
              }
            }
          }
        }
      }
      expect(new Set(ids).size).toBe(ids.length);
    }
  );
});

describe("IMA Investigation Referrals", () => {
  const page = imaReportTemplate.pages.find(
    ({ id }) => id === "investigation-referrals"
  )!;

  const mainQuestion = page.elements!.find(
    ({ id }) => id === "investigation-referrals-question"
  ) as RadioTemplate;

  it("should not mark No as non-compliant", () => {
    expect(mainQuestion).toMatchObject({
      type: ElementType.Radio,
      clickAction: "clearHiddenElements",
    });
    expect(mainQuestion).not.toHaveProperty("nonCompliantOn");
  });

  it("configures the referral table's rows, answer columns, compliance rule, and No-hide condition", () => {
    const table = page.elements!.find(
      ({ id }) => id === "investigation-referrals-table"
    ) as ImaTableTemplate;

    expect(table).toMatchObject({
      id: "investigation-referrals-table",
      type: ElementType.ImaTable,
      complianceRule: ComplianceRules.AnyPartialOrAllNotReferred,
      hideCondition: {
        controllerElementId: mainQuestion.id,
        answer: "no",
      },
    });
    expect(table.rows).toEqual(INVESTIGATION_REFERRAL_TYPES);
    expect(
      table.columns.filter(({ type }) => type === "answer").map(({ id }) => id)
    ).toEqual([
      "not-referred",
      "no-info-shared",
      "status-only",
      "resolution-only",
      "both",
    ]);
    expect(mainQuestion.required).toBe(true);
    expect(
      mainQuestion.choices.find(({ value }) => value === "no")!.checkedChildren
    ).toBeUndefined();
  });

  it("places the required follow-up after the table, hidden when No is selected", () => {
    const followUp = page.elements!.find(
      ({ id }) => id === "investigation-referrals-follow-up"
    ) as RadioTemplate;

    expect(followUp).toMatchObject({
      id: "investigation-referrals-follow-up",
      type: ElementType.Radio,
      required: true,
      hideCondition: {
        controllerElementId: mainQuestion.id,
        answer: "no",
      },
    });
    expect(followUp.choices.map(({ value }) => value)).toEqual(["yes", "no"]);
    expect(
      followUp.choices.find(({ value }) => value === "no")!.checkedChildren
    ).toBeUndefined();

    const entities = followUp.choices.find(({ value }) => value === "yes")!
      .checkedChildren![0] as CheckboxTemplate;

    expect(entities).toMatchObject({
      id: "investigation-referrals-entities",
      type: ElementType.Checkbox,
      required: true,
    });
    expect(entities.choices.map(({ value }) => value)).toEqual([
      "provider-licensing-credentialing",
      "provider-screening-enrollment-suspension-termination",
      "abuse-registry-agency",
      "adult-protective-services",
      "child-protective-services",
      "medicaid-fraud-control-unit",
      "neighboring-states",
      "state-medicaid-agency",
      "operating-agency",
      "other-entity",
    ]);
  });

  it("uses the referral table to control the non-compliance elements", () => {
    for (const id of [
      "divider",
      "noncompliance-justification",
      "timeline-justification",
    ]) {
      expect(page.elements!.find((element) => element.id === id)).toMatchObject(
        {
          showWhenNonCompliant: ["investigation-referrals-table"],
        }
      );
    }
    expect(
      page.elements!.find(({ id }) => id === "compliance-alert")
    ).toMatchObject({
      controllerElementId: ["investigation-referrals-table"],
    });
    for (const id of [
      "noncompliance-justification",
      "timeline-justification",
    ]) {
      expect(page.elements!.find((element) => element.id === id)).toMatchObject(
        {
          type: ElementType.TextAreaField,
          required: true,
        }
      );
    }
  });
});

describe("IMA non-compliant radio warnings", () => {
  const electronicInfoPage = imaReportTemplate.pages.find(
    ({ id }) => id === "electronic-info-system"
  )!;
  const infoSystemQuestion = electronicInfoPage.elements!.find(
    ({ id }) => id === "info-systems-question-1"
  ) as RadioTemplate;
  const securityComplianceQuestion = infoSystemQuestion.choices
    .find(({ value }) => value === "yes")!
    .checkedChildren!.find(
      ({ id }) => id === "info-systems-question-1-security-compliance"
    ) as RadioTemplate;
  const separateInvestigationsPage = imaReportTemplate.pages.find(
    ({ id }) => id === "separate-investigations"
  )!;
  const separateInvestigationsQuestion =
    separateInvestigationsPage.elements!.find(
      ({ id }) => id === "separate-investigations-question-1"
    ) as RadioTemplate;

  it("uses warning treatment for every radio that marks No as non-compliant", () => {
    for (const question of [
      infoSystemQuestion,
      securityComplianceQuestion,
      separateInvestigationsQuestion,
    ]) {
      expect(question).toMatchObject({
        nonCompliantOn: "no",
        nonCompliantVariant: "warning",
      });
    }
  });
});

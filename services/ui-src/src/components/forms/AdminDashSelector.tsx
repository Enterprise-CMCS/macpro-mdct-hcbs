import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Button,
  Flex,
  Heading,
  Text,
  VisuallyHidden,
} from "@chakra-ui/react";
import { Dropdown, DropdownChangeObject } from "@cmsgov/design-system";
import { useFlags } from "launchdarkly-react-client-sdk";
import { DropdownOptions, ReportType } from "types";
import { StateNames } from "../../constants";

type ReportOption = {
  value: ReportType;
  label: string;
  flagName?: string;
};

// Listed alphabetically, shows up on admin page.
export const reportOptions: ReportOption[] = [
  {
    value: ReportType.CI,
    label: "Critical Incident Report (CI)",
    flagName: "isCiReportActive",
  },
  {
    value: ReportType.HA,
    label: "HCBS Access Report (HA)",
    flagName: "isHaReportActive",
  },
  {
    value: ReportType.HDCWC,
    label: "HCBS Direct Care Worker Compensation Report (HDCWC)",
    flagName: "isHdcwcReportActive",
  },
  {
    value: ReportType.IMA,
    label: "Incident Management Assessments (IMA)",
    flagName: "isImaReportActive",
  },
  {
    value: ReportType.PCP,
    label: "Person-Centered Planning Report (PCP)",
    flagName: "isPcpReportActive",
  },
  {
    value: ReportType.QIP,
    label: "QMS Quality Improvement Plans (QMS QIP)",
    flagName: "isQipReportActive",
  },
  {
    value: ReportType.QMS,
    label: "Quality Measure Set Report (QMS)",
    flagName: "isQmsReportActive",
  },
  {
    value: ReportType.WWL,
    label: "Waiver Waiting List Report (WWL)",
    flagName: "isWwlReportActive",
  },
];

const buildStates = (): DropdownOptions[] => {
  const dropdownStates: DropdownOptions[] = Object.entries(StateNames).map(
    ([abbr, name]) => ({ label: name, value: abbr })
  );
  return [
    {
      label: "- Select an option -",
      value: "",
    },
    ...dropdownStates,
  ];
};

const dropdownStates = buildStates();
const emptyOption = { label: "- Select an option -", value: "" };

export const AdminDashSelector = () => {
  const [selectedState, setSelectedState] = useState<string>("");
  const [selectedReport, setSelectedReport] = useState<string>("");
  const flags = useFlags();
  const navigate = useNavigate();

  const reportChoices = reportOptions
    .filter((option) => !option.flagName || flags?.[option.flagName])
    .map(({ label, value }) => ({ label, value }));
  const dropdownReports = [emptyOption, ...reportChoices];
  const activeReport = reportChoices.find(
    (option) => option.value === selectedReport
  );
  const reportSelectionMessage = activeReport
    ? `Selected report: ${activeReport.label}`
    : "";

  useEffect(() => {
    if (selectedReport && !activeReport) {
      setSelectedReport("");
    }
  }, [selectedReport, activeReport]);

  const handleStateChange = (event: DropdownChangeObject) => {
    setSelectedState(event.target.value);
  };

  const handleReportChange = (event: DropdownChangeObject) => {
    setSelectedReport(event.target.value);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (selectedState && activeReport) {
      navigate(`report/${activeReport.value}/${selectedState}`);
    }
  };

  return (
    <Box sx={sx.container}>
      <Heading as="h1" sx={sx.headerText}>
        View State/Territory Reports
      </Heading>

      <form onSubmit={handleSubmit}>
        <Dropdown
          name="state"
          id="state"
          label="Select state or territory:"
          options={dropdownStates}
          onChange={handleStateChange}
          value={selectedState}
        />
        <Flex sx={sx.navigationButton} flexDirection="column" gap="2rem">
          {reportChoices.length > 0 && (
            <Dropdown
              name="report"
              id="report"
              label="Select a report:"
              options={dropdownReports}
              onChange={handleReportChange}
              value={activeReport?.value ?? ""}
            />
          )}
          {reportChoices.length > 0 ? (
            <Button type="submit" disabled={!selectedState || !activeReport}>
              Go to Report Dashboard
            </Button>
          ) : (
            <Text aria-hidden="true">No reports are currently enabled.</Text>
          )}
        </Flex>
        <VisuallyHidden role="status" aria-live="polite">
          {reportChoices.length === 0
            ? "No reports are currently enabled."
            : reportSelectionMessage}
        </VisuallyHidden>
      </form>
    </Box>
  );
};

const sx = {
  container: {
    paddingBottom: "200px",
  },
  headerText: {
    fontSize: "heading_3xl",
    fontWeight: "heading_3xl",
    paddingBottom: "1.5rem",
  },
  navigationButton: {
    padding: "1.5rem 0 2rem 0",
  },
};

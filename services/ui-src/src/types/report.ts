import { AlertTypes, StateAbbr } from "./other";

export enum ReportType {
  QMS = "QMS",
  HA = "HA",
  CI = "CI",
  PCP = "PCP",
  IMA = "IMA",
  QIP = "QIP",
  WWL = "WWL",
  HDCWC = "HDCWC",
}

export const isReportType = (
  reportType: string | undefined
): reportType is ReportType => {
  return Object.values(ReportType).includes(reportType as ReportType);
};

export const getReportName = (type: string | undefined) => {
  switch (type) {
    case ReportType.QMS:
      return "Quality Measure Set Report";
    case ReportType.HA:
      return "HCBS Access Report";
    case ReportType.CI:
      return "Critical Incident Report";
    case ReportType.PCP:
      return "Person-Centered Planning Report";
    case ReportType.IMA:
      return "Incident Management Assessments";
    case ReportType.QIP:
      return "QMS Quality Improvement Plans";
    case ReportType.WWL:
      return "Waiver Waiting List Report";
    case ReportType.HDCWC:
      return "HCBS Direct Care Worker Compensation Reports";
    default:
      return "";
  }
};

export enum ReportStatus {
  NOT_STARTED = "Not started",
  IN_PROGRESS = "In progress",
  SUBMITTED = "Submitted",
}

export enum PageStatus {
  NOT_STARTED = "Not started",
  IN_PROGRESS = "In progress",
  COMPLETE = "Complete",
}

export type ReportMeasureConfig = {
  measureLookup: {
    defaultMeasures: MeasureOptions[];
    pomMeasures: MeasureOptions[];
  };
  measureTemplates: Record<MeasureTemplateName, MeasurePageTemplate>;
};

export type ReportBase = {
  type: ReportType;
  year: number;
  pages: (
    | ParentPageTemplate
    | FormPageTemplate
    | MeasurePageTemplate
    | ReviewSubmitTemplate
  )[];
  /** Appears only in QIP. Used to generate Measure Target pages. */
  measureTargetMapping?: MeasureTargetMapping;
};
export type ReportWithMeasuresTemplate = ReportBase & ReportMeasureConfig;

export interface Report extends ReportBase, ReportOptions {
  id?: string;
  name: string;
  state: StateAbbr;
  created?: number;
  lastEdited?: number;
  lastEditedBy?: string;
  lastEditedByEmail?: string;
  submitted?: number;
  submissionDates?: { submitted: number }[];
  submittedBy?: string;
  submittedByEmail?: string;
  status: ReportStatus;
  submissionCount: number;
  archived: boolean;
}

export type LiteReport = Omit<Report, "pages">;

export type PageTemplate =
  | ParentPageTemplate
  | FormPageTemplate
  | MeasurePageTemplate
  | ReviewSubmitTemplate;

export type ParentPageTemplate = {
  id: PageId;
  childPageIds: PageId[];
  navTitle?: undefined;
  tabTitle?: undefined;
  submittedTabTitle?: undefined;
  type?: undefined;
  elements?: undefined;
  sidebar?: undefined;
  hideNavButtons?: undefined;
  isExtraWide?: undefined;
};

export interface PageData {
  parent: string;
  childPageIds: string[];
  index: number;
}

export type FormPageTemplate = {
  id: PageId;
  navTitle: string;
  tabTitle?: string;
  submittedTabTitle?: string;
  type: PageType;
  status?: PageStatus;
  elements: PageElement[];
  sidebar?: boolean;
  hideNavButtons?: boolean;
  isExtraWide?: boolean;
  childPageIds?: PageId[];
};

export interface ReviewSubmitTemplate extends FormPageTemplate {
  submittedView: PageElement[];
}

export const isReviewSubmitPage = (
  page: PageTemplate
): page is ReviewSubmitTemplate => {
  return page.type === PageType.ReviewSubmit && "submittedView" in page;
};

export interface MeasurePageTemplate extends FormPageTemplate {
  cmit?: number;
  cmitId: string;
  required?: boolean;
  substitutable?: string;
  dependentPages?: DependentPageInfo[];
  cmitInfo?: CMIT;
}

export const isMeasureTemplate = (
  element: PageTemplate
): element is FormPageTemplate => {
  return element.type === PageType.Measure;
};

export const isFormPageTemplate = (
  page: PageTemplate
): page is FormPageTemplate => {
  return (page as FormPageTemplate).navTitle != undefined;
};

export const isMeasurePageTemplate = (
  page: PageTemplate
): page is MeasurePageTemplate => {
  return page.type === PageType.Measure;
};

export type PageId = string;

export enum PageType {
  Standard = "standard",
  Modal = "modal",
  Measure = "measure",
  MeasureResults = "measureResults",
  ReviewSubmit = "reviewSubmit",
}

export enum ElementType {
  Header = "header",
  SubHeader = "subHeader",
  SubHeaderMeasure = "subHeaderMeasure",
  NestedHeading = "nestedHeading",
  Textbox = "textbox",
  NumberField = "numberField",
  TextAreaField = "textAreaField",
  Date = "date",
  DateRange = "dateRange",
  Dropdown = "dropdown",
  Accordion = "accordion",
  Paragraph = "paragraph",
  Radio = "radio",
  Checkbox = "checkbox",
  ButtonLink = "buttonLink",
  QmsMeasureTable = "qmsMeasureTable",
  QipMeasureTable = "qipMeasureTable",
  MeasureResultsNavigationTable = "measureResultsNavigationTable",
  StatusTable = "statusTable",
  MeasureDetails = "measureDetails",
  MeasureFooter = "measureFooter",
  QipMeasureTargetFooter = "qipMeasureTargetFooter",
  LengthOfStayRate = "lengthOfStay",
  ReadmissionRate = "readmissionRate",
  MultiCategoryNdr = "multiCategoryNdr",
  MultiRateNdr = "multiRateNdr",
  Ndr = "ndr",
  PerformanceNdr = "performanceNdr",
  StatusAlert = "statusAlert",
  Divider = "divider",
  SubmissionParagraph = "submissionParagraph",
  ListInput = "listInput",
  EligibilityTable = "eligibilityTable",
  KeyActivityTable = "keyActivityTable",
  ImaTable = "imaTable",
  ComplianceAlert = "complianceAlert",
}

export type PageElement =
  | HeaderTemplate
  | SubHeaderTemplate
  | SubHeaderMeasureTemplate
  | NestedHeadingTemplate
  | TextboxTemplate
  | NumberFieldTemplate
  | TextAreaBoxTemplate
  | DateTemplate
  | DateRangeTemplate
  | DropdownTemplate
  | AccordionTemplate
  | ParagraphTemplate
  | RadioTemplate
  | CheckboxTemplate
  | ButtonLinkTemplate
  | QmsMeasureTableTemplate
  | QipMeasureTableTemplate
  | MeasureResultsNavigationTableTemplate
  | StatusTableTemplate
  | MeasureDetailsTemplate
  | MeasureFooterTemplate
  | QipMeasureTargetFooterTemplate
  | LengthOfStayRateTemplate
  | ReadmissionRateTemplate
  | MultiCategoryNdrTemplate
  | MultiRateNdrTemplate
  | NdrTemplate
  | PerformanceNdrTemplate
  | StatusAlertTemplate
  | DividerTemplate
  | ListInputTemplate
  | SubmissionParagraphTemplate
  | EligibilityTableTemplate
  | KeyActivityTableTemplate
  | ImaTableTemplate
  | ComplianceAlertTemplate;

export type HideCondition = { controllerElementId: string } & (
  | { answer: string }
  | { answerExcludes: string[] }
);

export enum HeaderIcon {
  Check = "check",
}

export type HeaderTemplate = {
  type: ElementType.Header;
  id: string;
  text: string;
  icon?: HeaderIcon;
};

export type SubHeaderTemplate = {
  type: ElementType.SubHeader;
  id: string;
  text: string;
  helperText?: string;
  hideCondition?: HideCondition;
};

export type SubHeaderMeasureTemplate = {
  type: ElementType.SubHeaderMeasure;
  id: string;
};

export type NestedHeadingTemplate = {
  type: ElementType.NestedHeading;
  id: string;
  text: string;
  helperText?: string;
};

export type ParagraphTemplate = {
  type: ElementType.Paragraph;
  id: string;
  title?: string;
  text: string;
  weight?: string;
};

export type StatusAlertTemplate = {
  type: ElementType.StatusAlert;
  id: string;
  title: string;
  text: string;
  status: AlertTypes;
};

export type ComplianceAlertTemplate = {
  type: ElementType.ComplianceAlert;
  id: string;
  title: string;
  text: string;
  status: AlertTypes;
  /** IDs of the elements whose answers determine compliance. */
  controllerElementId: string[];
};

export type TextboxTemplate = {
  type: ElementType.Textbox;
  id: string;
  label: string;
  helperText?: string;
  answer?: string;
  required: boolean;
  hideCondition?: HideCondition;
};

export type NumberFieldTemplate = {
  type: ElementType.NumberField;
  id: string;
  label: string;
  helperText?: string;
  answer?: number;
  required: boolean;
  hideCondition?: never;
};

export type TextAreaBoxTemplate = {
  type: ElementType.TextAreaField;
  id: string;
  label: string;
  helperText?: string;
  wordLimit?: number;
  answer?: string;
  hideCondition?: HideCondition;
  showWhenNonCompliant?: string[];
  required: boolean;
};

export type DateTemplate = {
  type: ElementType.Date;
  id: string;
  label: string;
  helperText?: string;
  dateFormat?: "MMDDYYYY" | "MMYYYY";
  answer?: string;
  required: boolean;
};

export type DateRangeTemplate = {
  type: ElementType.DateRange;
  id: string;
  labels: {
    top: string;
    start: string;
    end: string;
  };
  helperText: string;
  startHelperText?: string;
  endHelperText?: string;
  dateFormat?: "MMDDYYYY" | "MMYYYY";
  answer: {
    start: string;
    end?: string;
  };
  required: boolean;
  endDateRequired?: boolean;
};

export type DropdownTemplate = {
  type: ElementType.Dropdown;
  id: string;
  label: string;
  options: ChoiceTemplate[];
  helperText?: string;
  answer?: string;
  required: boolean;
};

export type DividerTemplate = {
  type: ElementType.Divider;
  id: string;
  showWhenNonCompliant?: string[];
  hideCondition?: HideCondition;
};

export type SubmissionParagraphTemplate = {
  type: ElementType.SubmissionParagraph;
  id: string;
};

export type AccordionTemplate = {
  type: ElementType.Accordion;
  id: string;
  label: string;
  value: string;
};

export type QmsMeasureTableTemplate = {
  type: ElementType.QmsMeasureTable;
  id: string;
  caption: string;
  measureDisplay: "required" | "optional";
};

export type QipMeasureTableTemplate = {
  id: string;
  type: ElementType.QipMeasureTable;
  caption: string;
  answer?: {
    /** The ID of the corresponding page in this QIP. Unique within this report. */
    pageId: string;
    /** The display name of the measure being targeted for improvement. */
    measureName: string;
    /** Mapping from rate ID to the value copied from QMS, if any. */
    originalValues?: Record<string, number>;
  }[];
};

/**
 * Indicates which measures may be chosen for Quality Improvement Plans.
 * Contains enough information to populate the measure target template pages.
 * Used only within QIP reports.
 *
 * Note: This type def is shaped a bit oddly, such that TS can guarantee that
 * any measure with includedInQms will also have qmsPageId and qmsElementId.
 */
export type MeasureTargetMapping = ({
  /** The name as it will be displayed to the user, in various places. */
  measureName: string;
  /**
   * An identifier unique within `report.measureTargetMapping`.
   * Used as the value in a dropdown list, in order to tie back to this object.
   *
   * These identifiers may be official & meaningful (like `LTSS-1`)
   * or invented for this purpose (like `CAHPS-CHOOSE`).
   */
  measureId: string;
} & (
  | {
      /**
       * Indicates that the measure is collected by the QMS report,
       * and therefore that a baseline value _may_ be found there.
       */
      includedInQms: true;
      deliveryMethods: {
        [deliveryMethodId: string]: { qmsPageId: string };
      };
      rates: {
        label: string;
        id: string;
        qmsElementId: string;
      }[];
    }
  | {
      /** Indicates that the measure is not collected by the QMS report. */
      includedInQms: false;
      deliveryMethods: {
        [deliveryMethodId: string]: {};
      };
      rates: {
        label: string;
        id: string;
      }[];
    }
))[];

/** Payload of a request to PATCH addQipTargetPage. */
export type MeasureTargetInfo = {
  measureId: string;
  qmsReportId?: string;
  deliveryMethods: string[];
  rates: string[];
};

export type ImaTableColumn = {
  id: string;
  label: string;
  type: "description" | "answer" | "delete";
};

export type ImaTableRow = {
  id: string;
  description: string;
  answer?: string;
  isUserCreated?: boolean;
  isNonCompliant?: boolean;
};

export const ComplianceRules = {
  AnyNo: "any-no",
  AnyNonYes: "any-non-yes",
  AllNo: "all-no",
  AllNotReferred: "all-not-referred",
  // TODO: not yet used by any table. See IMA doc II.D.2/II.E.2.
  AnyRelevantRowMatchesValue: "any-relevant-row-matches-value",
  // TODO: not yet used by any table. See IMA doc II.F.2.
  AnyPartialOrAllNotReferred: "any-partial-or-all-not-referred",
} as const;
export type ComplianceRule =
  (typeof ComplianceRules)[keyof typeof ComplianceRules];

export type ImaTableTemplate = {
  type: ElementType.ImaTable;
  id: string;
  caption: string;
  label?: string;
  helperText?: string;
  addButtonText?: string;
  userCreatedRowLabel?: string;
  errorMessage?: string;
  allowUserCreatedRows?: boolean;
  columns: ImaTableColumn[];
  rows: ImaTableRow[];
  answer?: ImaTableRow[];
  complianceRule: ComplianceRule;
  hideCondition?: HideCondition;
};

export type EligibilityTableItem = {
  title: string;
  description: string;
  recheck: string;
  frequency: string;
  eligibilityUpdate: string;
};
export type EligibilityTableTemplate = {
  type: ElementType.EligibilityTable;
  id: string;
  caption: string;
  fieldLabels: {
    title: string;
    description: string;
    recheck: string;
    frequency: string;
    eligibilityUpdate: string;
  };
  modalInstructions: string;
  frequencyOptions: { label: string; value: string }[];
  answer?: EligibilityTableItem[];
};

export type KeyActivityItem = {
  id: string;
  title: string;
  completionDate?: string;
};

export type KeyActivityTableTemplate = {
  type: ElementType.KeyActivityTable;
  id: string;
  caption: string;
  required: boolean;
  answer?: KeyActivityItem[];
};

export type MeasureResultsNavigationTableTemplate = {
  type: ElementType.MeasureResultsNavigationTable;
  id: string;
  measureDisplay: "quality";
  hideCondition?: HideCondition;
};

export type StatusTableTemplate = {
  type: ElementType.StatusTable;
  id: string;
  to: PageId;
};

export type RadioTemplate = {
  type: ElementType.Radio;
  id: string;
  label: string;
  choices: ChoiceTemplate[];
  helperText?: string;
  answer?: string;
  required: boolean;
  hideCondition?: HideCondition;
  clickAction?: string;
  nonCompliantOn?: string;
  nonCompliantVariant?: "warning";
};

export type CheckboxTemplate = {
  type: ElementType.Checkbox;
  id: string;
  label: string;
  choices: ChoiceTemplate[];
  helperText?: string;
  answer?: string[];
  emptyAlertTitle?: string;
  emptyAlertDescription?: string;
  required: boolean;
  clickAction?: string;
};

export type ButtonLinkTemplate = {
  type: ElementType.ButtonLink;
  id: string;
  label?: string;
  to?: PageId;
  style?: string;
};

export type ListInputTemplate = {
  type: ElementType.ListInput;
  id: string;
  label: string;
  fieldLabel: string;
  helperText?: string;
  buttonText: string;
  answer?: string[];
  required: boolean;
};

export type MeasureDetailsTemplate = {
  type: ElementType.MeasureDetails;
  id: string;
};

export type MeasureFooterTemplate = {
  type: ElementType.MeasureFooter;
  id: string;
  prevTo?: string;
  nextTo?: string;
  completeMeasure?: boolean;
  completeSection?: boolean;
  clear?: boolean;
};

export type QipMeasureTargetFooterTemplate = {
  type: ElementType.QipMeasureTargetFooter;
  id: string;
  returnTo: string;
};

export const LengthOfStayFieldNames = {
  actualCount: "actualCount",
  denominator: "denominator",
  expectedCount: "expectedCount",
  populationRate: "populationRate",
  actualRate: "actualRate",
  expectedRate: "expectedRate",
  adjustedRate: "adjustedRate",
} as const;

export type LengthOfStayField =
  (typeof LengthOfStayFieldNames)[keyof typeof LengthOfStayFieldNames];

export type LengthOfStayHint = {
  actualCountHint?: string;
  denominatorHint?: string;
  expectedCountHint?: string;
  populationRateHint?: string;
  actualRateHint?: string;
  expectedRateHint?: string;
  adjustedRateHint?: string;
};

export type LengthOfStayRateTemplate = {
  id: string;
  type: ElementType.LengthOfStayRate;
  labels: Record<LengthOfStayField, string>;
  hintText?: LengthOfStayHint;
  answer?: Record<LengthOfStayField, number | undefined>;
  required: boolean;
  errors?: Record<LengthOfStayField, string>;
};

export const ReadmissionRateFieldNames = {
  stayCount: "stayCount",
  obsReadmissionCount: "obsReadmissionCount",
  obsReadmissionRate: "obsReadmissionRate",
  expReadmissionCount: "expReadmissionCount",
  expReadmissionRate: "expReadmissionRate",
  obsExpRatio: "obsExpRatio",
  beneficiaryCount: "beneficiaryCount",
  outlierCount: "outlierCount",
  outlierRate: "outlierRate",
} as const;

export type ReadmissionRateField =
  (typeof ReadmissionRateFieldNames)[keyof typeof ReadmissionRateFieldNames];

export type ReadmissionRateTemplate = {
  id: string;
  type: ElementType.ReadmissionRate;
  labels: Record<ReadmissionRateField, string>;
  hintText: Record<ReadmissionRateField, string>;
  answer?: Record<ReadmissionRateField, number | undefined>;
  required: boolean;
  errors?: Record<ReadmissionRateField, string>;
};

export type RateType = {
  id: string;
  numerator: number | undefined;
  rate: number | undefined;
};

export type RateData = {
  numerator: number | undefined;
  denominator: number | undefined;
  rate: number | undefined;
};

export type RateSetData = {
  denominator: number | undefined;
  rates: RateType[];
};

export type RateHints = {
  hintNumerator?: string;
  hintDenominator?: string;
  hintRate?: string;
};

export type CategoryHints = RateHints & { categoryId: string };

export type Assessment = {
  label: string;
  id: string;
  hints?: RateHints;
  categoryHints?: CategoryHints[];
};

export type NdrCategory = {
  label: string;
  id: string;
  autoCalc?: boolean;
  hintRate?: string;
};

export type MultiCategoryNdrTemplate = {
  id: string;
  type: ElementType.MultiCategoryNdr;
  assessments: Assessment[];
  categories: NdrCategory[];
  multiplier?: number;
  answer?: RateSetData[];
  required: boolean;
};

export type MultiRateNdrTemplate = {
  id: string;
  type: ElementType.MultiRateNdr;
  label?: string;
  hint?: string;
  helperText?: string;
  assessments: Assessment[];
  answer?: RateSetData;
  required: boolean;
};

export type NdrTemplate = {
  id: string;
  type: ElementType.Ndr;
  label: string;
  hintText?: {
    numeratorHint?: string;
    denominatorHint?: string;
    rateHint?: string;
  };
  answer?: RateData;
  required: boolean;
};

export type PerformanceNdrTemplate = {
  id: string;
  type: ElementType.PerformanceNdr;
  label?: string;
  answer?: RateData;
  hintText?: {
    numHint?: string;
    denomHint?: string;
    rateHint?: string;
  };
  required: boolean;
  multiplier?: number;
  displayRateAsPercent?: boolean;
  minPerformanceLevel?: number;
  conditionalChildren?: PageElement[];
  hideCondition?: HideCondition;
  children?: (SubHeaderTemplate | RadioTemplate)[];
};

export type ChoiceTemplate = {
  label: string;
  value: string;
  checked?: boolean;
  checkedChildren?: PageElement[];
};

export enum DeliverySystem {
  FFS = "FFS",
  MLTSS = "MLTSS",
}

export enum DataSource {
  CaseRecordManagement = "CaseRecordManagement",
  Administrative = "Administrative",
  Hybrid = "Hybrid",
  RecordReview = "RecordReview",
  Survey = "Survey",
}

export enum MeasureSteward {
  CMS,
  CQL,
}

export enum MeasureSpecification {
  CMS = "CMS",
  HEDIS = "HEDIS",
  CQL = "CQL",
}

export interface ReportOptions {
  name: string;
  year: number;
  options: {
    cahps?: boolean;
    "cahps-period"?: string;
    nciidd?: boolean;
    "nciidd-period"?: string;
    nciad?: boolean;
    "nciad-period"?: string;
    pom?: boolean;
    "pom-period"?: string;
  };
}

export interface CMIT {
  cmit: number;
  name: string;
  uid: string;
  deliverySystem: DeliverySystem[];
  measureSteward: string;
  measureSpecification: MeasureSpecification[];
  dataSource: DataSource;
}
export interface DependentPageInfo {
  key: string;
  linkText: string;
  template: MeasureTemplateName;
}

export interface MeasureOptions {
  cmit: number;
  uid: string;
  required: boolean;
  measureTemplate: MeasureTemplateName;
  dependentPages: DependentPageInfo[];
}

export enum MeasureTemplateName {
  // required measures
  "LTSS-1" = "LTSS-1",
  "LTSS-2" = "LTSS-2",
  "LTSS-6" = "LTSS-6",
  "LTSS-7" = "LTSS-7",
  "LTSS-8" = "LTSS-8",
  "FFS-1" = "FFS-1",
  "FFS-2" = "FFS-2",
  "FFS-6" = "FFS-6",
  "FFS-7" = "FFS-7",
  "FFS-8" = "FFS-8",
  "MLTSS-1" = "MLTSS-1",
  "MLTSS-2" = "MLTSS-2",
  "MLTSS-6" = "MLTSS-6",
  "MLTSS-7" = "MLTSS-7",
  "MLTSS-8" = "MLTSS-8",
  // optional measures
  "MLTSS" = "MLTSS",
  "LTSS-3" = "LTSS-3",
  "LTSS-4" = "LTSS-4",
  "MLTSS-5" = "MLTSS-5",
  "FASI-1" = "FASI-1",
  "FASI-2" = "FASI-2",
  "HCBS-10" = "HCBS-10",
  "FFS-3" = "FFS-3",
  "FFS-4" = "FFS-4",
  "MLTSS-3" = "MLTSS-3",
  "MLTSS-4" = "MLTSS-4",
  "FFS-FASI-1" = "FFS-FASI-1",
  "FFS-FASI-2" = "FFS-FASI-2",
  "MLTSS-FASI-1" = "MLTSS-FASI-1",
  "MLTSS-FASI-2" = "MLTSS-FASI-2",
  // unique
  "MLTSS-DM" = "MLTSS-DM",
  "MLTSS-5-PT1" = "MLTSS-5-PT1",
  "MLTSS-5-PT2" = "MLTSS-5-PT2",
  "MLTSS-HCBS-10" = "MLTSS-HCBS-10",
  // pom measures
  "POM-1" = "POM-1",
  "POM-2" = "POM-2",
  "POM-3" = "POM-3",
  "POM-4" = "POM-4",
  "POM-5" = "POM-5",
  "POM-6" = "POM-6",
  "POM-7" = "POM-7",
  "FFS-POM-1" = "FFS-POM-1",
  "FFS-POM-2" = "FFS-POM-2",
  "FFS-POM-3" = "FFS-POM-3",
  "FFS-POM-4" = "FFS-POM-4",
  "FFS-POM-5" = "FFS-POM-5",
  "FFS-POM-6" = "FFS-POM-6",
  "FFS-POM-7" = "FFS-POM-7",
  "MLTSS-POM-1" = "MLTSS-POM-1",
  "MLTSS-POM-2" = "MLTSS-POM-2",
  "MLTSS-POM-3" = "MLTSS-POM-3",
  "MLTSS-POM-4" = "MLTSS-POM-4",
  "MLTSS-POM-5" = "MLTSS-POM-5",
  "MLTSS-POM-6" = "MLTSS-POM-6",
  "MLTSS-POM-7" = "MLTSS-POM-7",
}

/**
 * Instructs Typescript to complain if it detects that this function may be reachable.
 * Useful for the default branch of a switch statement that verifiably covers every case.
 */
export const assertExhaustive = (_: never): void => {};

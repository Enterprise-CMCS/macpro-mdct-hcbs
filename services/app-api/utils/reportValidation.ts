import {
  array,
  boolean,
  lazy,
  mixed,
  number,
  object,
  Schema,
  string,
} from "yup";
import {
  Report,
  ReportStatus,
  ReportType,
  PageType,
  ElementType,
  PageElement,
  ReportOptions,
  assertExhaustive,
  ComplianceRules,
} from "../types/reports";
import { error } from "./constants";

const hideConditionSchema = object()
  .shape({
    controllerElementId: string().required(),
    answer: string().notRequired(),
    answerExcludes: array().of(string().required()).notRequired(),
  })
  .test(
    "exclusive-answer-condition",
    "A hide condition must specify either answer or answerExcludes, but not both.",
    (value) =>
      value === undefined ||
      (value.answer !== undefined) !== (value.answerExcludes !== undefined)
  )
  .notRequired()
  .default(undefined);

const headerTemplateSchema = object().shape({
  type: string().required().matches(new RegExp(ElementType.Header)),
  id: string().required(),
  text: string().required(),
  icon: string().notRequired(),
});

const subHeaderTemplateSchema = object().shape({
  type: string().required().matches(new RegExp(ElementType.SubHeader)),
  id: string().required(),
  text: string().required(),
  helperText: string().notRequired(),
  hideCondition: hideConditionSchema,
});

const subHeaderMeasureSchema = object().shape({
  type: string().required().matches(new RegExp(ElementType.SubHeaderMeasure)),
  id: string().required(),
});

const nestedHeadingTemplateSchema = object().shape({
  type: string().required().matches(new RegExp(ElementType.NestedHeading)),
  id: string().required(),
  text: string().required(),
  helperText: string().notRequired(),
});

const paragraphTemplateSchema = object().shape({
  type: string().required().matches(new RegExp(ElementType.Paragraph)),
  id: string().required(),
  text: string().required(),
  title: string().notRequired(),
  weight: string().notRequired(),
});

const textboxTemplateSchema = object().shape({
  type: string().required().matches(new RegExp(ElementType.Textbox)),
  id: string().required(),
  label: string().required(),
  helperText: string().notRequired(),
  answer: string()
    .notRequired()
    .when("id", {
      is: "contact-email",
      // oxlint-disable-next-line unicorn/no-thenable
      then: (schema) => schema.email("Invalid contact email address"),
    }),
  required: boolean().required(),
  hideCondition: hideConditionSchema,
});

const listInputTemplateSchema = object().shape({
  type: string().required().matches(new RegExp(ElementType.ListInput)),
  id: string().required(),
  label: string().required(),
  fieldLabel: string().required(),
  helperText: string().notRequired(),
  buttonText: string().required(),
  answer: array().of(string()).notRequired(),
  required: boolean().required(),
});

const numberFieldTemplateSchema = object().shape({
  type: string().required().matches(new RegExp(ElementType.NumberField)),
  id: string().required(),
  label: string().required(),
  helperText: string().notRequired(),
  answer: number().notRequired(),
  required: boolean().required(),
});

const textAreaTemplateSchema = object().shape({
  type: string().required().matches(new RegExp(ElementType.TextAreaField)),
  id: string().required(),
  label: string().required(),
  helperText: string().notRequired(),
  wordLimit: number().notRequired(),
  answer: string().notRequired(),
  hideCondition: hideConditionSchema,
  showWhenNonCompliant: array().of(string().required()).notRequired(),
  required: boolean().required(),
});

const dateTemplateSchema = object().shape({
  type: string().required().matches(new RegExp(ElementType.Date)),
  id: string().required(),
  label: string().required(),
  helperText: string().notRequired(),
  dateFormat: string().oneOf(["MMDDYYYY", "MMYYYY"]).notRequired(),
  answer: string().notRequired(),
  required: boolean().required(),
});

const dateRangeTemplateSchema = object().shape({
  type: string().required().matches(new RegExp(ElementType.DateRange)),
  id: string().required(),
  labels: object()
    .shape({
      top: string().required(),
      start: string().required(),
      end: string().required(),
    })
    .required(),
  helperText: string().required(),
  startHelperText: string().notRequired(),
  endHelperText: string().notRequired(),
  dateFormat: string().oneOf(["MMDDYYYY", "MMYYYY"]).notRequired(),
  answer: object()
    .shape({
      start: string().defined(), // required to be present, but may be empty string
      end: string().notRequired(),
    })
    .notRequired(),
  required: boolean().required(),
  endDateRequired: boolean().notRequired(),
});

const dropdownTemplateSchema = object().shape({
  type: string().required().matches(new RegExp(ElementType.Dropdown)),
  id: string().required(),
  label: string().required(),
  helperText: string().required(),
  options: array().of(
    object().shape({
      label: string().required(),
      value: string().required(),
      checked: boolean().notRequired(),
      checkedChildren: lazy(() => array().of(pageElementSchema).notRequired()),
    })
  ),
  answer: string().notRequired(),
  required: boolean().required(),
});

const accordionTemplateSchema = object().shape({
  type: string().required().matches(new RegExp(ElementType.Accordion)),
  id: string().required(),
  label: string().required(),
  value: string().required(),
});

const pageElementSchema = lazy((value: PageElement): Schema => {
  if (!value.type) {
    throw new Error("Missing type field on page element");
  }
  switch (value.type) {
    case ElementType.Header:
      return headerTemplateSchema;
    case ElementType.SubHeader:
      return subHeaderTemplateSchema;
    case ElementType.SubHeaderMeasure:
      return subHeaderMeasureSchema;
    case ElementType.NestedHeading:
      return nestedHeadingTemplateSchema;
    case ElementType.Paragraph:
      return paragraphTemplateSchema;
    case ElementType.Textbox:
      return textboxTemplateSchema;
    case ElementType.TextAreaField:
      return textAreaTemplateSchema;
    case ElementType.NumberField:
      return numberFieldTemplateSchema;
    case ElementType.Date:
      return dateTemplateSchema;
    case ElementType.DateRange:
      return dateRangeTemplateSchema;
    case ElementType.Dropdown:
      return dropdownTemplateSchema;
    case ElementType.Accordion:
      return accordionTemplateSchema;
    case ElementType.Radio:
      return radioTemplateSchema;
    case ElementType.Checkbox:
      return checkboxTemplateSchema;
    case ElementType.ButtonLink:
      return buttonLinkTemplateSchema;
    case ElementType.QmsMeasureTable:
      return measureTableTemplateSchema;
    case ElementType.QipMeasureTable:
      return qipMeasureTableTemplateSchema;
    case ElementType.ImaTable:
      return imaTableTemplateSchema;
    case ElementType.MeasureResultsNavigationTable:
      return measureResultsNavigationTableTemplateSchema;
    case ElementType.StatusTable:
      return statusTableTemplateSchema;
    case ElementType.MeasureDetails:
      return measureDetailsTemplateSchema;
    case ElementType.MeasureFooter:
      return measureFooterSchema;
    case ElementType.QipMeasureTargetFooter:
      return qipMeasureTargetFooterSchema;
    case ElementType.LengthOfStayRate:
      return lengthOfStayRateSchema;
    case ElementType.ReadmissionRate:
      return ReadmissionRateSchema;
    case ElementType.MultiCategoryNdr:
      return multiCategoryNdrSchema;
    case ElementType.MultiRateNdr:
      return multiRateNdrSchema;
    case ElementType.Ndr:
      return ndrRateSchema;
    case ElementType.PerformanceNdr:
      return performanceNdrSchema;
    case ElementType.StatusAlert:
      return statusAlertSchema;
    case ElementType.ComplianceAlert:
      return complianceAlertSchema;
    case ElementType.Divider:
      return dividerSchema;
    case ElementType.SubmissionParagraph:
      return submissionParagraphSchema;
    case ElementType.EligibilityTable:
      return eligibilityTableSchema;
    case ElementType.KeyActivityTable:
      return keyActivityTableSchema;
    case ElementType.ListInput:
      return listInputTemplateSchema;
    default:
      assertExhaustive(value);
      throw new Error("Page Element type is not valid");
  }
});

const radioTemplateSchema = object().shape({
  type: string().required().matches(new RegExp(ElementType.Radio)),
  id: string().required(),
  label: string().required(),
  helperText: string().notRequired(),
  choices: array().of(
    object().shape({
      label: string().required(),
      value: string().required(),
      checked: boolean().notRequired(),
      checkedChildren: lazy(() => array().of(pageElementSchema).notRequired()),
    })
  ),
  answer: string().notRequired(),
  required: boolean().required(),
  clickAction: string().notRequired(),
  hideCondition: hideConditionSchema,
  nonCompliantOn: string().notRequired(),
  nonCompliantVariant: string().oneOf(["warning"]).notRequired(),
});

const checkboxTemplateSchema = object().shape({
  type: string().required().matches(new RegExp(ElementType.Checkbox)),
  id: string().required(),
  label: string().required(),
  helperText: string().notRequired(),
  choices: array().of(
    object().shape({
      label: string().required(),
      value: string().required(),
      checked: boolean().notRequired(),
      checkedChildren: lazy(() => array().of(pageElementSchema).notRequired()),
    })
  ),
  answer: array().of(string()).notRequired(),
  emptyAlertTitle: string().notRequired(),
  emptyAlertDescription: string().notRequired(),
  required: boolean().required(),
  clickAction: string().notRequired(),
});

const buttonLinkTemplateSchema = object().shape({
  type: string().required().matches(new RegExp(ElementType.ButtonLink)),
  id: string().required(),
  label: string().optional(),
  to: string().optional(),
  style: string().optional(),
});

const dividerSchema = object().shape({
  type: string().required().matches(new RegExp(ElementType.Divider)),
  id: string().required(),
  showWhenNonCompliant: array().of(string().required()).notRequired(),
  hideCondition: hideConditionSchema,
});

const submissionParagraphSchema = object().shape({
  type: string()
    .required()
    .matches(new RegExp(ElementType.SubmissionParagraph)),
  id: string().required(),
});

const measureTableTemplateSchema = object().shape({
  type: string().required().matches(new RegExp(ElementType.QmsMeasureTable)),
  id: string().required(),
  measureDisplay: string().oneOf(["required", "optional"]).required(),
  caption: string().required(),
});

const qipMeasureTableTemplateSchema = object().shape({
  type: string().required().matches(new RegExp(ElementType.QipMeasureTable)),
  id: string().required(),
  caption: string().required(),
  answer: array()
    .of(
      object().shape({
        pageId: string().required(),
        measureName: string().required(),
        originalValues: mixed().notRequired(),
      })
    )
    .notRequired(),
});

const imaTableTemplateSchema = object().shape({
  type: string().required().matches(new RegExp(ElementType.ImaTable)),
  id: string().required(),
  caption: string().required(),
  label: string().notRequired(),
  helperText: string().notRequired(),
  addButtonText: string().notRequired(),
  userCreatedRowLabel: string().notRequired(),
  errorMessage: string().notRequired(),
  allowUserCreatedRows: boolean().notRequired(),
  columns: array()
    .of(
      object().shape({
        id: string().required(),
        label: string().required(),
        type: string().oneOf(["description", "answer", "delete"]).required(),
      })
    )
    .required(),
  rows: array()
    .of(
      object().shape({
        id: string().required(),
        description: string().required(),
        answer: string().notRequired(),
        isUserCreated: boolean().notRequired(),
        isNonCompliant: boolean().notRequired(),
      })
    )
    .required(),
  answer: array()
    .of(
      object().shape({
        id: string().required(),
        description: string().defined(),
        answer: string().notRequired(),
        isUserCreated: boolean().notRequired(),
        isNonCompliant: boolean().notRequired(),
      })
    )
    .notRequired(),
  complianceRule: string().oneOf(Object.values(ComplianceRules)).required(),
  hideCondition: hideConditionSchema,
});

const eligibilityTableSchema = object().shape({
  type: string().required().matches(new RegExp(ElementType.EligibilityTable)),
  id: string().required(),
  caption: string().required(),
  fieldLabels: object().shape({
    title: string().required(),
    description: string().required(),
    recheck: string().required(),
    frequency: string().required(),
    eligibilityUpdate: string().required(),
  }),
  modalInstructions: string().required(),
  frequencyOptions: array()
    .of(
      object().shape({
        label: string().required(),
        value: string().required(),
      })
    )
    .required(),
  answer: array()
    .of(
      object().shape({
        title: string().required(),
        description: string().required(),
        recheck: string().required(),
        frequency: string().notRequired(),
        eligibilityUpdate: string().required(),
      })
    )
    .notRequired(),
});

const keyActivityTableSchema = object().shape({
  type: string().required().matches(new RegExp(ElementType.KeyActivityTable)),
  id: string().required(),
  caption: string().required(),
  required: boolean().required(),
  answer: array()
    .of(
      object().shape({
        id: string().required(),
        title: string().required(),
        completionDate: string().notRequired(),
      })
    )
    .notRequired(),
});

const measureResultsNavigationTableTemplateSchema = object().shape({
  type: string()
    .required()
    .matches(new RegExp(ElementType.MeasureResultsNavigationTable)),
  id: string().required(),
  measureDisplay: string().required("quality"),
  hideCondition: object()
    .shape({
      controllerElementId: string().required(),
      answer: string().required(),
    })
    .notRequired()
    .default(undefined),
});

const statusTableTemplateSchema = object().shape({
  type: string().required().matches(new RegExp(ElementType.StatusTable)),
  id: string().required(),
  to: string().required(),
});

const measureDetailsTemplateSchema = object().shape({
  type: string().required().matches(new RegExp(ElementType.MeasureDetails)),
  id: string().required(),
});

const measureFooterSchema = object().shape({
  type: string().required().matches(new RegExp(ElementType.MeasureFooter)),
  id: string().required(),
  prevTo: string().notRequired(),
  nextTo: string().notRequired(),
  completeMeasure: boolean().notRequired(),
  completeSection: boolean().notRequired(),
  clear: boolean().notRequired(),
});

const qipMeasureTargetFooterSchema = object().shape({
  type: string()
    .required()
    .matches(new RegExp(ElementType.QipMeasureTargetFooter)),
  id: string().required(),
  returnTo: string().required(),
});

const lengthOfStayRateSchema = object().shape({
  type: string().required().matches(new RegExp(ElementType.LengthOfStayRate)),
  id: string().required(),
  labels: object().shape({
    actualCount: string().required(),
    denominator: string().required(),
    expectedCount: string().required(),
    populationRate: string().required(),
    actualRate: string().required(),
    expectedRate: string().required(),
    adjustedRate: string().required(),
  }),
  hintText: object()
    .shape({
      actualCountHint: string().notRequired(),
      denominatorHint: string().notRequired(),
      expectedCountHint: string().notRequired(),
      populationRateHint: string().notRequired(),
      actualRateHint: string().notRequired(),
      expectedRateHint: string().notRequired(),
      adjustedRateHint: string().notRequired(),
    })
    .notRequired(),
  required: boolean().required(),
  answer: object()
    .shape({
      actualCount: number().notRequired(),
      denominator: number().notRequired(),
      expectedCount: number().notRequired(),
      populationRate: number().notRequired(),
      actualRate: number().notRequired(),
      expectedRate: number().notRequired(),
      adjustedRate: number().notRequired(),
    })
    .notRequired(),
});

const ReadmissionRateSchema = object().shape({
  type: string().required().matches(new RegExp(ElementType.ReadmissionRate)),
  id: string().required(),
  labels: object().shape({
    stayCount: string().required(),
    obsReadmissionCount: string().required(),
    obsReadmissionRate: string().required(),
    expReadmissionCount: string().required(),
    expReadmissionRate: string().required(),
    obsExpRatio: string().required(),
    beneficiaryCount: string().required(),
    outlierCount: string().required(),
    outlierRate: string().required(),
  }),
  hintText: object()
    .shape({
      stayCount: string().required(),
      obsReadmissionCount: string().required(),
      obsReadmissionRate: string().required(),
      expReadmissionCount: string().required(),
      expReadmissionRate: string().required(),
      obsExpRatio: string().required(),
      beneficiaryCount: string().required(),
      outlierCount: string().required(),
      outlierRate: string().required(),
    })
    .required(),
  required: boolean().required(),
  answer: object()
    .shape({
      stayCount: number().notRequired(),
      obsReadmissionCount: number().notRequired(),
      obsReadmissionRate: number().notRequired(),
      expReadmissionCount: number().notRequired(),
      expReadmissionRate: number().notRequired(),
      obsExpRatio: number().notRequired(),
      beneficiaryCount: number().notRequired(),
      outlierCount: number().notRequired(),
      outlierRate: number().notRequired(),
    })
    .notRequired(),
});

const multiCategoryNdrSchema = object().shape({
  type: string().required().matches(new RegExp(ElementType.MultiCategoryNdr)),
  id: string().required(),
  assessments: array()
    .of(
      object().shape({
        id: string().required(),
        label: string().required(),
        hints: object()
          .shape({
            hintNumerator: string().notRequired(),
            hintDenominator: string().notRequired(),
            hintRate: string().notRequired(),
          })
          .notRequired(),
        categoryHints: array()
          .of(
            object().shape({
              categoryId: string().required(),
              hintNumerator: string().notRequired(),
              hintDenominator: string().notRequired(),
              hintRate: string().notRequired(),
            })
          )
          .notRequired(),
      })
    )
    .required(),
  categories: array()
    .of(
      object().shape({
        id: string().required(),
        label: string().required(),
        autoCalc: boolean().notRequired(),
        hintRate: string().notRequired(),
      })
    )
    .required(),
  required: boolean().required(),
  multiplier: number().notRequired(),
  answer: array()
    .of(
      object().shape({
        denominator: number().notRequired(),
        rates: array().of(
          object().shape({
            id: string().required(),
            numerator: number().notRequired(),
            rate: number().notRequired(),
          })
        ),
      })
    )
    .notRequired(),
});

const multiRateNdrSchema = object().shape({
  type: string().required().matches(new RegExp(ElementType.MultiRateNdr)),
  id: string().required(),
  hint: string().notRequired(),
  label: string().notRequired(),
  helperText: string().notRequired(),
  assessments: array()
    .of(
      object().shape({
        id: string().required(),
        label: string().required(),
        hints: object()
          .shape({
            hintNumerator: string().notRequired(),
            hintDenominator: string().notRequired(),
            hintRate: string().notRequired(),
          })
          .notRequired(),
      })
    )
    .required(),
  required: boolean().required(),
  answer: object()
    .shape({
      denominator: number().notRequired(),
      rates: array().of(
        object().shape({
          id: string().required(),
          numerator: number().notRequired(),
          rate: number().notRequired(),
        })
      ),
    })
    .notRequired(),
});

const ndrRateSchema = object().shape({
  type: string().required().matches(new RegExp(ElementType.Ndr)),
  id: string().required(),
  label: string().required(),
  required: boolean().required(),
  hintText: object()
    .shape({
      numeratorHint: string().notRequired(),
      denominatorHint: string().notRequired(),
      rateHint: string().notRequired(),
    })
    .notRequired(),
  answer: object()
    .shape({
      numerator: number().notRequired(),
      denominator: number().notRequired(),
      rate: number().notRequired(),
    })
    .notRequired(),
});

const performanceNdrChildSchema = lazy((value: PageElement): Schema => {
  switch (value?.type) {
    case ElementType.SubHeader:
      return subHeaderTemplateSchema;
    case ElementType.Radio:
      return radioTemplateSchema;
    default:
      return mixed().test(
        "performance-ndr-child",
        "Unsupported PerformanceNdr child type",
        () => false
      );
  }
});

const performanceNdrSchema = object().shape({
  type: string().required().matches(new RegExp(ElementType.PerformanceNdr)),
  id: string().required(),
  label: string().notRequired(),
  required: boolean().required(),
  answer: object()
    .shape({
      numerator: number().notRequired(),
      denominator: number().notRequired(),
      rate: number().notRequired(),
    })
    .notRequired(),
  hintText: object()
    .shape({
      numHint: string().notRequired(),
      denomHint: string().notRequired(),
      rateHint: string().notRequired(),
    })
    .notRequired(),
  multiplier: number().notRequired(),
  displayRateAsPercent: boolean().notRequired(),
  minPerformanceLevel: number().notRequired(),
  conditionalChildren: lazy(() => array().of(pageElementSchema).notRequired()),
  hideCondition: hideConditionSchema,
  children: array().of(performanceNdrChildSchema).notRequired(),
});

const parentPageTemplateSchema = object().shape({
  id: string().required(),
  childPageIds: array().of(string()).required(),
});

const statusAlertSchema = object().shape({
  type: string().required().matches(new RegExp(ElementType.StatusAlert)),
  id: string().required(),
  title: string().required(),
  text: string().required(),
  status: string().required(),
});

const complianceAlertSchema = object().shape({
  type: string().required().matches(new RegExp(ElementType.ComplianceAlert)),
  id: string().required(),
  title: string().required(),
  text: string().required(),
  status: string().required(),
  controllerElementId: array().of(string().required()).required(),
});

const formPageTemplateSchema = object().shape({
  id: string().required(),
  navTitle: string().required(),
  type: mixed<PageType>().oneOf(Object.values(PageType)).required(),
  status: string().notRequired(),
  tabTitle: string().notRequired(),
  submittedTabTitle: string().notRequired(),
  elements: array().of(pageElementSchema).required(),
  sidebar: boolean().notRequired(),
  hideNavButtons: boolean().notRequired(),
  childPageIds: array().of(string()).notRequired(),
});

const cmitInfoSchema = object().shape({
  cmit: number().required(),
  name: string().required(),
  uid: string().required(),
  measureSteward: string().required(),
  measureSpecification: array().of(string()).required(),
  deliverySystem: array().of(string()).notRequired(),
  dataSource: string().required(),
});

const dependentPageInfoSchema = object().shape({
  key: string().required(),
  linkText: string().required(),
  template: string().required(),
});

// MeasurePageTemplate extends FormPageTemplate
const measurePageTemplateSchema = formPageTemplateSchema.shape({
  cmit: number().notRequired(),
  cmitId: string().notRequired(),
  required: boolean().notRequired(),
  substitutable: string().notRequired(),
  dependentPages: array()
    .of(dependentPageInfoSchema)
    .notRequired()
    .default(undefined),
  cmitInfo: cmitInfoSchema.notRequired().default(undefined),
});

const reviewSubmitTemplateSchema = formPageTemplateSchema.shape({
  submittedView: array().of(pageElementSchema).required(),
});

const periodValidator = (fieldName: string) =>
  string().when(fieldName, ([value], schema) =>
    value === true
      ? schema.required().matches(/^\d{4}$/, "Must be a 4-digit year")
      : schema.notRequired()
  );

const optionsSchema = object().shape({
  cahps: boolean().notRequired(),
  "cahps-period": periodValidator("cahps"),
  nciidd: boolean().notRequired(),
  "nciidd-period": periodValidator("nciidd"),
  nciad: boolean().notRequired(),
  "nciad-period": periodValidator("nciad"),
  pom: boolean().notRequired(),
  "pom-period": periodValidator("pom"),
});

const measureTargetMappingSchema = array(
  object().shape({
    measureName: string().required(),
    measureId: string().required(),
    includedInQms: boolean().required(),
    deliveryMethods: object().shape({
      FFS: object()
        .shape({
          qmsPageId: string().notRequired(),
        })
        .required(),
      MLTSS: object()
        .shape({
          qmsPageId: string().notRequired(),
        })
        .required(),
    }),
    rates: array(
      object().shape({
        label: string().required(),
        id: string().required(),
        qmsElementId: string().notRequired(),
      })
    ),
  })
).notRequired();

/**
 * This schema is meant to represent the pages field in the ReportTemplate type.
 * The following yup `lazy` function is building up the union type:
 * `(ParentPageTemplate | FormPageTemplate | MeasurePageTemplate)[]`
 * and outputs the correct type in the union based on various fields
 * on the page object that gets passed through.
 */
const pagesSchema = array()
  .of(
    lazy((pageObject) => {
      if (!pageObject.type) {
        if (pageObject.id && pageObject.childPageIds) {
          return parentPageTemplateSchema;
        } else {
          throw new Error(
            "Type missing on pageObject and id or childPageIds missing"
          );
        }
      } else {
        switch (pageObject.type) {
          case PageType.ReviewSubmit:
            return reviewSubmitTemplateSchema;
          case PageType.Measure:
            return measurePageTemplateSchema;
          default:
            return formPageTemplateSchema;
        }
      }
    })
  )
  .required();

export const isReportOptions = (
  obj: object | undefined
): obj is ReportOptions => {
  const reportOptionsValidationSchema = object()
    .shape({
      name: string().required(),
      year: number().required(),
      options: optionsSchema.required().noUnknown(),
    })
    .required()
    .noUnknown();

  return reportOptionsValidationSchema.isValidSync(obj, {
    stripUnknown: false,
    strict: true,
  });
};

const reportValidateSchema = object().shape({
  id: string().notRequired(),
  state: string().required(),
  created: number().notRequired(),
  lastEdited: number().notRequired(),
  lastEditedBy: string().required(),
  lastEditedByEmail: string().notRequired(),
  submitted: number().notRequired(),
  submissionDates: array()
    .of(
      object().shape({
        submitted: number().notRequired(),
      })
    )
    .notRequired(),
  submittedBy: string().notRequired(),
  submittedByEmail: string().notRequired(),
  status: mixed<ReportStatus>().oneOf(Object.values(ReportStatus)).required(),
  name: string().required(),
  type: mixed<ReportType>().oneOf(Object.values(ReportType)).required(),
  year: number().required(),
  submissionCount: number().required(),
  archived: boolean().required(),
  options: optionsSchema,
  pages: pagesSchema,
  measureTargetMapping: measureTargetMappingSchema,
});

// Can add more editable fields here in the future
const reportEditValidateSchema = object().shape({
  name: string().notRequired(),
});

export const validateReportPayload = async (payload: object | undefined) => {
  if (!payload) {
    throw new Error(error.MISSING_DATA);
  }

  const validatedPayload = await reportValidateSchema.validate(payload, {
    stripUnknown: true,
  });

  return validatedPayload as Report;
};

export const validateReportEditPayload = async (
  payload: object | undefined
) => {
  if (!payload) {
    throw new Error(error.MISSING_DATA);
  }

  const validatedPayload = await reportEditValidateSchema.validate(payload, {
    stripUnknown: true,
  });

  return validatedPayload as Partial<Report>;
};

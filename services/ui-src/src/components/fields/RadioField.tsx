import React, { useState, useEffect, useContext } from "react";
import { Box, Image, Text, useDisclosure } from "@chakra-ui/react";
import { PageElementProps } from "components/report/Elements";
import { ChoiceTemplate, PageElement, RadioTemplate, ReportType } from "types";
import { parseHtml, useStore } from "utils";
import { ChoiceList as CmsdsChoiceList } from "@cmsgov/design-system";
import { Page } from "components/report/Page";
import { ChoiceProps } from "@cmsgov/design-system/dist/react-components/types/ChoiceList/ChoiceList";
import { useElementIsHidden } from "utils/state/hooks/useElementIsHidden";
import { ReportAutosaveContext } from "components/report/ReportAutosaveProvider";
import { Modal } from "components";
import errorIcon from "assets/icons/status/icon_status_alert.svg";
import warningIcon from "assets/icons/alert/icon_warning_brown.svg";

const clearNestedAnswers = <T extends PageElement>(element: T): T => {
  const cleared = { ...element } as T;

  if ("answer" in cleared) {
    cleared.answer = undefined;
  }

  if ("choices" in cleared && Array.isArray(cleared.choices)) {
    cleared.choices = cleared.choices.map((choice) => ({
      ...choice,
      checkedChildren: choice.checkedChildren?.map(clearNestedAnswers),
    }));
  }

  if ("checkedChildren" in cleared && Array.isArray(cleared.checkedChildren)) {
    cleared.checkedChildren = cleared.checkedChildren.map(clearNestedAnswers);
  }

  if (
    "conditionalChildren" in cleared &&
    Array.isArray(cleared.conditionalChildren)
  ) {
    cleared.conditionalChildren =
      cleared.conditionalChildren.map(clearNestedAnswers);
  }

  return cleared;
};

const clearChoiceData = (choices: ChoiceTemplate[]): ChoiceTemplate[] =>
  choices.map((choice) => ({
    ...choice,
    checkedChildren: choice.checkedChildren?.map(clearNestedAnswers),
  }));

const formatChoices = (
  choices: ChoiceTemplate[],
  answer: string | undefined,
  updateElement: (element: Partial<RadioTemplate>) => void
): ChoiceProps[] => {
  return choices.map((choice, choiceIndex) => {
    if (!choice.checkedChildren) {
      return {
        ...choice,
        checked: choice.value === answer,
        checkedChildren: [],
      };
    }

    const setCheckedChildren = (checkedChildren: PageElement[]) => {
      updateElement({
        choices: [
          ...choices.slice(0, choiceIndex),
          { ...choice, checkedChildren },
          ...choices.slice(choiceIndex + 1),
        ],
      });
    };

    const checkedChildren =
      choice.value === answer
        ? [
            <Box key="radio-sub-page" sx={sx.children}>
              <Page
                id="radio-children"
                setElements={setCheckedChildren}
                elements={choice.checkedChildren}
              />
            </Box>,
          ]
        : [];

    return {
      ...choice,
      checkedChildren,
      checked: choice.value === answer,
    };
  });
};

const hintTextColor = (clickAction?: string) => {
  switch (clickAction) {
    case "qmReportingChange":
    case "qmDeliveryMethodChange":
      return "palette.warn_darkest";
    default:
      return "palette.gray_dark";
  }
};

export const RadioField = (props: PageElementProps<RadioTemplate>) => {
  const radio = props.element;
  const {
    clearMeasure,
    changeDeliveryMethods,
    clearHiddenElements,
    currentPageId,
    report,
  } = useStore();
  const { autosave } = useContext(ReportAutosaveContext);

  const initialDisplayValue = formatChoices(
    radio.choices,
    radio.answer,
    props.updateElement
  );
  const [displayValue, setDisplayValue] = useState(initialDisplayValue);
  const hideElement = useElementIsHidden(radio.hideCondition);
  const [eventToBeConfirmed, setEventToBeConfirmed] = useState<
    React.ChangeEvent<HTMLInputElement> | undefined
  >();

  // Need to listen to prop updates from the parent for events like a measure clear
  useEffect(() => {
    setDisplayValue(
      formatChoices(radio.choices, radio.answer, props.updateElement)
    );
  }, [radio.choices, radio.answer]);

  const {
    isOpen: radioModalIsOpen,
    onOpen: radioModalOnOpenHandler,
    onClose: radioModalOnCloseHandler,
  } = useDisclosure();

  const modalConfirmHandler = () => {
    onChangeHandler(eventToBeConfirmed as React.ChangeEvent<HTMLInputElement>);
    modalCloseCustomHandler();
  };

  const modalCloseCustomHandler = () => {
    setEventToBeConfirmed(undefined);
    radioModalOnCloseHandler();
  };

  // OnChange handles setting the visual of the radio on click, outside the normal blur
  const onChangeHandler = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const value = event.target.value;
    if (
      radio.clickAction === "qmDeliveryMethodChange" &&
      radio.answer &&
      eventToBeConfirmed === undefined
    ) {
      setEventToBeConfirmed(event);
      radioModalOnOpenHandler();
      return;
    }

    const clearedChoices = clearChoiceData(radio.choices);
    const newDisplayValue = formatChoices(
      clearedChoices,
      value,
      props.updateElement
    );
    setDisplayValue(newDisplayValue);

    props.updateElement({ answer: value, choices: clearedChoices });

    if (!radio.clickAction || !currentPageId) {
      return;
    }

    switch (radio.clickAction) {
      case "clearHiddenElements":
        clearHiddenElements(currentPageId, radio.id);
        autosave();
        return;
      case "qmReportingChange":
        if (value === "no") {
          clearMeasure(currentPageId, { [radio.id]: value });
          autosave();
        }
        return;
      case "qmDeliveryMethodChange":
        changeDeliveryMethods(currentPageId, value);
        autosave();
        return;
    }
  };

  const labelText = radio.label ? parseHtml(radio.label) : "";
  const showNonCompliantMessage =
    radio.answer !== undefined && radio.answer === radio.nonCompliantOn;
  const isNonCompliantWarning = radio.nonCompliantVariant === "warning";
  const nonCompliantColor = isNonCompliantWarning
    ? "palette.warn_darkest"
    : "palette.error";

  const parsedHint = (
    // This is as="span" because it is inside a CMSDS Hint, which is a <p>.
    <Box as="span" color={hintTextColor(radio.clickAction)}>
      {radio.helperText && parseHtml(radio.helperText)}
      {showNonCompliantMessage && (
        <Box
          as="span"
          role={isNonCompliantWarning ? "status" : "alert"}
          display="inline-flex"
          alignItems="center"
          gap="0.25rem"
          color={nonCompliantColor}
          marginTop="0.25rem"
        >
          <Image
            src={isNonCompliantWarning ? warningIcon : errorIcon}
            alt=""
            boxSize="1rem"
          />
          <Text as="span" color={nonCompliantColor} fontSize="body_sm">
            Not compliant.
          </Text>
        </Box>
      )}
    </Box>
  );

  if (hideElement) {
    return null;
  }
  return (
    <Box sx={report?.type === ReportType.IMA ? sx.imaRadioQuestion : undefined}>
      <CmsdsChoiceList
        name={radio.id}
        type={"radio"}
        label={labelText || ""}
        choices={displayValue}
        hint={parsedHint}
        onChange={onChangeHandler}
        {...props}
      />
      <Modal
        modalDisclosure={{
          isOpen: radioModalIsOpen,
          onClose: modalCloseCustomHandler,
        }}
        onConfirmHandler={modalConfirmHandler}
        content={{
          heading: "Are you sure?",
          subheading:
            "Warning: Changing this response will clear any data previously entered in the corresponding delivery system measure results sections.",
          actionButtonText: "Yes",
          closeButtonText: "No",
        }}
      ></Modal>
    </Box>
  );
};

const sx = {
  imaRadioQuestion: {
    ".ds-c-fieldset > .ds-c-label": {
      maxWidth: "685px",
    },
  },
  children: {
    padding: "0 0 0 22px",
    border: "4px #0071BC solid",
    borderWidth: "0 0 0 4px",
    margin: "0 0 0 14px",
    "input:not(.ds-c-choice)": {
      width: "240px",
    },
    textarea: {
      maxWidth: "460px",
    },
  },
};

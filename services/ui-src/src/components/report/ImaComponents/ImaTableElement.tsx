import { useEffect, useState } from "react";
import { ImaTable } from "components";
import { ImaTableRow, ImaTableTemplate } from "types";
import { isImaTableNonCompliant } from "utils/state/reportLogic/compliance";
import { useElementIsHidden } from "utils/state/hooks/useElementIsHidden";
import { PageElementProps } from "../Elements";

const identifyUserCreatedRows = (
  tableRows: ImaTableRow[],
  templateRows: ImaTableRow[]
) => {
  const templateRowIds = new Set(templateRows.map((row) => row.id));

  return tableRows.map((row) => {
    if (row.isUserCreated !== undefined) return row;

    return {
      ...row,
      isUserCreated: !templateRowIds.has(row.id),
    };
  });
};

export const ImaTableElement = (props: PageElementProps<ImaTableTemplate>) => {
  const { element, updateElement, disabled = false } = props;
  const {
    id,
    caption,
    columns,
    label,
    helperText,
    addButtonText,
    userCreatedRowLabel,
    errorMessage,
    allowUserCreatedRows,
    hideCondition,
  } = element;

  const [rows, setRows] = useState<ImaTableRow[]>(() =>
    identifyUserCreatedRows(
      structuredClone(element.answer ?? element.rows),
      element.rows
    )
  );

  const hideElement = useElementIsHidden(hideCondition);

  useEffect(() => {
    if (hideElement) {
      setRows(
        identifyUserCreatedRows(structuredClone(element.rows), element.rows)
      );
    }
  }, [hideElement, element.rows]);

  useEffect(() => {
    if (hideElement && element.answer !== undefined) {
      updateElement({ answer: undefined });
    }
  }, [hideElement, element.answer, updateElement]);

  if (hideElement) return null;

  const save = (updatedRows: ImaTableRow[]) => {
    const { nonCompliantRowIds } = isImaTableNonCompliant({
      ...element,
      answer: updatedRows,
    });
    const nonCompliantIds = new Set(nonCompliantRowIds);
    const rowsWithCompliance = updatedRows.map((row) => ({
      ...row,
      isNonCompliant: nonCompliantIds.has(row.id) || undefined,
    }));

    setRows(rowsWithCompliance);
    updateElement({ answer: rowsWithCompliance });
  };

  const onAnswerChange = (rowId: string, columnId: string) => {
    save(
      rows.map((row) => (row.id === rowId ? { ...row, answer: columnId } : row))
    );
  };

  const onDescriptionChange = (rowId: string, description: string) => {
    save(rows.map((row) => (row.id === rowId ? { ...row, description } : row)));
  };

  const onAddRow = () => {
    save([
      ...rows,
      { id: crypto.randomUUID(), description: "", isUserCreated: true },
    ]);
  };

  const onDeleteRow = (rowId: string) => {
    save(rows.filter((row) => row.id !== rowId));
  };

  return (
    <ImaTable
      {...{
        tableId: id,
        caption,
        columns,
        rows,
        label,
        helperText,
        addButtonText,
        userCreatedRowLabel,
        errorMessage,
        allowUserCreatedRows,
        disabled,
        onAnswerChange,
        onDescriptionChange,
        onAddRow,
        onDeleteRow,
      }}
    />
  );
};

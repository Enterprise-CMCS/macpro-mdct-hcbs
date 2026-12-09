import React from "react";
import { Box, Flex, SystemStyleObject } from "@chakra-ui/react";

export const PageTemplate = ({
  type = "standard",
  children,
  sxOverride,
  beforeContent,
}: Props) => {
  return (
    <section>
      <Box sx={{ ...sx.contentBox, ...sxOverride }} className={type}>
        <Flex
          sx={sx.contentFlex}
          className={`contentFlex ${type}`}
          gap="spacer4"
        >
          {beforeContent}
          {type === "dashboard" ? (
            <Flex sx={sx.dashboardContent} gap="spacer4">
              {children}
            </Flex>
          ) : (
            children
          )}
        </Flex>
      </Box>
    </section>
  );
};

interface Props {
  type?: "standard" | "report" | "dashboard";
  children: React.ReactNode;
  sxOverride?: SystemStyleObject;
  beforeContent?: React.ReactNode;
}

const sx = {
  contentBox: {
    "&.standard": {
      flexShrink: "0",
    },
    "&.report, &.dashboard": {
      height: "100%",
    },
  },
  contentFlex: {
    flexDirection: "column",
    "&.standard": {
      maxWidth: "basicPageWidth",
      marginY: "spacer7",
      marginX: "auto",
    },
    "&.report, &.dashboard": {
      height: "100%",
    },
    "&.dashboard": {
      maxWidth: "appMax",
      marginTop: "spacer4",
      marginBottom: "spacer7",
    },
    ".mobile &": {
      marginY: "spacer5",
    },
  },
  dashboardContent: {
    flexDirection: "column",
    width: "100%",
    maxWidth: "55.25rem",
    marginX: "auto",
  },
};

export const styles = {
  global: {
    body: {
      color: "palette.base",
    },
    textarea: {
      fieldSizing: "content",
      // need min-height because fieldSizing overrides the rows attribute
      minHeight: "82px",
    },
    '[role="menuitemcheckbox"], [role="menuitemradio"]': {
      _hover: {
        backgroundColor: "palette.primary_lightest",
        color: "palette.base",
      },
      "&[aria-checked='true'], &[aria-checked='true']:hover": {
        backgroundColor: "palette.primary",
        color: "palette.white",
      },
    },
  },
};

import { ReactNode } from "react";
import {
  Box,
  Button,
  Flex,
  Heading,
  Image,
  Modal as ChakraModal,
  ModalBody,
  ModalContent,
  ModalContentProps,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Spinner,
} from "@chakra-ui/react";
import closeIcon from "assets/icons/close/icon_close_primary.svg";
import { useBreakpoint } from "utils";

export const Modal = ({
  modalDisclosure,
  content,
  onConfirmHandler,
  submitting,
  formId,
  children,
  disableConfirm,
  footer,
  contentContainerProps,
}: Props) => {
  const { isMobile } = useBreakpoint();

  return (
    <ChakraModal
      isOpen={modalDisclosure.isOpen}
      onClose={modalDisclosure.onClose}
      preserveScrollBarGap={true}
      size={isMobile ? "sm" : "md"}
    >
      <ModalOverlay />
      <ModalContent containerProps={contentContainerProps}>
        <ModalHeader>
          <Heading as="h1" sx={sx.modalHeaderText}>
            {content.heading}
          </Heading>
        </ModalHeader>
        {content.subheading && <Box>{content.subheading}</Box>}
        <Flex sx={sx.modalCloseContainer}>
          <Button
            leftIcon={<Image src={closeIcon} alt="Close" />}
            variant="link"
            onClick={modalDisclosure.onClose}
            fontWeight="bold"
          >
            Close
          </Button>
        </Flex>
        <ModalBody>{children}</ModalBody>
        {footer ?? (
          <ModalFooter>
            {formId && (
              <Button
                sx={sx.action}
                form={formId}
                type="submit"
                disabled={disableConfirm}
              >
                {submitting ? <Spinner size="md" /> : content.actionButtonText}
              </Button>
            )}
            {onConfirmHandler && (
              <Button
                sx={sx.action}
                onClick={() => onConfirmHandler()}
                disabled={disableConfirm}
              >
                {submitting ? <Spinner size="md" /> : content.actionButtonText}
              </Button>
            )}
            {content.closeButtonText && (
              <Button
                sx={sx.close}
                variant="link"
                onClick={modalDisclosure.onClose}
              >
                {content.closeButtonText}
              </Button>
            )}
          </ModalFooter>
        )}
      </ModalContent>
    </ChakraModal>
  );
};

interface Props {
  modalDisclosure: {
    isOpen: boolean;
    onClose: () => void;
  };
  content: {
    heading: string;
    subheading?: ReactNode;
    actionButtonText: string | ReactNode;
    closeButtonText?: string;
  };
  submitting?: boolean;
  onConfirmHandler?: () => void;
  disableConfirm?: boolean;
  formId?: string;
  children?: ReactNode;
  footer?: ReactNode;
  contentContainerProps?: ModalContentProps["containerProps"];
}

const sx = {
  modalHeaderText: {
    fontSize: "heading_2xl",
    fontWeight: "heading_2xl",
  },
  modalCloseContainer: {
    position: "absolute",
    right: "spacer4",
  },
  action: {
    minWidth: "10rem",
    span: {
      "&.ds-c-spinner": {
        marginLeft: 0,
      },
    },
    ".mobile &": {
      fontSize: "body_sm",
    },
  },
  close: {
    fontWeight: "bold",
    padding: "0 spacer2",
    ".mobile &": {
      fontSize: "body_sm",
      marginRight: "0",
    },
  },
};

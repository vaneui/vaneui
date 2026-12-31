import type { ButtonProps } from "../button/ButtonProps";
import type { MaxWProps } from "../props";

/** Button's props but the link, loading and `maxW` ones. The defaults are in ThemeProvider `modal.closeButton`. */
export type ModalCloseButtonProps = Omit<ButtonProps, 'href' | 'as' | 'tag' | 'loading' | keyof MaxWProps>;

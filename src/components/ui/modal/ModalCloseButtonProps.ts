import type { ButtonProps } from "../button/ButtonProps";

/** Button's props without the link and loading ones. The defaults are in ThemeProvider `modal.closeButton`. */
export type ModalCloseButtonProps = Omit<ButtonProps, 'href' | 'as' | 'tag' | 'loading'>;

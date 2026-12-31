import { forwardRef } from 'react';
import type { ImgProps } from "./ImgProps";
import { useTheme } from "../../themeContext";
import { themedElement } from "../../themedComponent";
import { defaultImgTheme } from "./defaultImgTheme";

export const Img = forwardRef<HTMLImageElement, ImgProps>(
  function Img(props, ref) {
    const theme = useTheme();

    return themedElement(theme?.img ?? defaultImgTheme, props, ref);
  }
);

Img.displayName = 'Img';

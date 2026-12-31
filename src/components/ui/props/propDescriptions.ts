// Generated from the JSDoc of the prop interfaces. Do not edit: run `npm run props:generate`.

export interface PropDescription {
  description: string;
}

export interface CategoryDescription {
  name: string;
  description: string;
  props: Record<string, PropDescription>;
}

export const PropDescriptions: Record<string, CategoryDescription> = {
  "disabled": {
    "name": "Disabled",
    "description": "Disabled state: dimmed, with a not-allowed cursor. A Tooltip around it still opens, but a click does nothing.",
    "props": {
      "disabled": {
        "description": "Disable the component: it is dimmed, shows a not-allowed cursor and takes no clicks"
      }
    }
  },
  "readOnly": {
    "name": "Read Only",
    "description": "Read-only state: a gray field with its text at full strength, and a default cursor.",
    "props": {
      "readOnly": {
        "description": "Show the value without letting it change: a gray field whose text can still be selected and submitted"
      }
    }
  },
  "alignSelf": {
    "name": "Align Self",
    "description": "Alignment of this item across its flex or grid parent (align-self), whatever the parent's align-items.",
    "props": {
      "alignSelfAuto": {
        "description": "Use the parent's align-items value (align-self: auto)"
      },
      "alignSelfStart": {
        "description": "Align this item to the start of the cross axis (align-self: flex-start)"
      },
      "alignSelfEnd": {
        "description": "Align this item to the end of the cross axis (align-self: flex-end)"
      },
      "alignSelfCenter": {
        "description": "Center this item on the cross axis (align-self: center)"
      },
      "alignSelfStretch": {
        "description": "Stretch this item to fill the cross axis (align-self: stretch)"
      },
      "alignSelfBaseline": {
        "description": "Align this item to its baseline (align-self: baseline)"
      }
    }
  },
  "appearance": {
    "name": "Appearance",
    "description": "Appearance props for controlling component colors",
    "props": {
      "primary": {
        "description": "Primary color appearance (neutral ink, the main text color)"
      },
      "secondary": {
        "description": "Secondary color appearance (neutral gray, a step quieter than primary)"
      },
      "tertiary": {
        "description": "Tertiary color appearance (softer neutral gray, a step quieter than secondary)"
      },
      "accent": {
        "description": "Accent color appearance (blue)"
      },
      "success": {
        "description": "Success color appearance (green)"
      },
      "danger": {
        "description": "Danger color appearance (red)"
      },
      "warning": {
        "description": "Warning color appearance (amber)"
      },
      "info": {
        "description": "Info color appearance (cyan)"
      },
      "inheritAppearance": {
        "description": "Take the colors of the component around it, instead of an appearance of its own"
      }
    }
  },
  "aspect": {
    "name": "Aspect",
    "description": "Aspect ratio props",
    "props": {
      "aspectSquare": {
        "description": "Square box (aspect-ratio: 1 / 1)"
      },
      "aspectVideo": {
        "description": "Video box (aspect-ratio: 16 / 9)"
      },
      "aspectAuto": {
        "description": "The content's own ratio (aspect-ratio: auto)"
      }
    }
  },
  "autosize": {
    "name": "Autosize",
    "description": "Autosize prop for the Textarea, Input and Select",
    "props": {
      "autosize": {
        "description": "Size the field from its content (field-sizing): a Textarea in height, an Input or Select in width"
      }
    }
  },
  "blur": {
    "name": "Blur",
    "description": "Blur props for controlling backdrop blur effect",
    "props": {
      "backdropBlur": {
        "description": "Blur what is behind the component by --overlay-blur, 4px by default (= `backdrop-blur-(--overlay-blur)`)"
      },
      "noBackdropBlur": {
        "description": "Disable backdrop blur effect"
      }
    }
  },
  "border": {
    "name": "Border",
    "description": "Border props. Sides add up (borderT and borderL give both), and noBorder removes them all.",
    "props": {
      "border": {
        "description": "Enable border on all sides"
      },
      "borderT": {
        "description": "Enable border on top"
      },
      "borderB": {
        "description": "Enable border on bottom"
      },
      "borderL": {
        "description": "Enable border on left"
      },
      "borderR": {
        "description": "Enable border on right"
      },
      "borderX": {
        "description": "Enable border on left and right"
      },
      "borderY": {
        "description": "Enable border on top and bottom"
      },
      "borderStart": {
        "description": "Enable border on the inline-start side (left in LTR, right in RTL)"
      },
      "borderEnd": {
        "description": "Enable border on the inline-end side (right in LTR, left in RTL)"
      },
      "noBorder": {
        "description": "Disable all borders"
      }
    }
  },
  "breakpoint": {
    "name": "Breakpoint",
    "description": "Breakpoint props for responsive layout changes",
    "props": {
      "mobileStack": {
        "description": "Stack into a column at mobile width and below (max-mobile: 48rem)"
      },
      "tabletStack": {
        "description": "Stack into a column at tablet width and below (max-tablet: 64rem)"
      },
      "laptopStack": {
        "description": "Stack into a column at laptop width and below, below 1280px (max-desktop: 80rem)"
      },
      "desktopStack": {
        "description": "Deprecated. Use `laptopStack`. The same prop under its old name."
      }
    }
  },
  "control": {
    "name": "Control",
    "description": "Which form control a Field renders itself; omit all of them to pass the control as a child.",
    "props": {
      "textInput": {
        "description": "Render a text input (the default control kind); pair with `type` for a specific input type"
      },
      "textarea": {
        "description": "Render a multi-line textarea"
      },
      "select": {
        "description": "Render a select; pass the options as children"
      },
      "checkbox": {
        "description": "Render a checkbox, laid out inline with its label"
      },
      "switch": {
        "description": "Render a switch, laid out inline with its label"
      },
      "radioGroup": {
        "description": "Render a radio group; pass the radios as children"
      },
      "radiogroup": {
        "description": "Deprecated. Use `radioGroup`. The same prop under its old name."
      }
    }
  },
  "cursor": {
    "name": "Cursor",
    "description": "Cursor props for controlling cursor appearance",
    "props": {
      "cursorPointer": {
        "description": "Pointer cursor - indicates clickable element"
      },
      "cursorDefault": {
        "description": "Default cursor - standard arrow"
      },
      "cursorNotAllowed": {
        "description": "Not-allowed cursor - indicates disabled state"
      },
      "cursorNone": {
        "description": "No cursor - hides the cursor"
      },
      "cursorText": {
        "description": "Text cursor - indicates selectable text"
      },
      "cursorMove": {
        "description": "Move cursor - indicates draggable element"
      },
      "cursorWait": {
        "description": "Wait cursor - indicates loading/processing"
      }
    }
  },
  "display": {
    "name": "Display",
    "description": "Display props for controlling CSS display property",
    "props": {
      "inline": {
        "description": "Inline display - flows with text"
      },
      "block": {
        "description": "Block display - takes full width, new line"
      },
      "inlineBlock": {
        "description": "Inline-block display - inline but with block properties"
      },
      "flex": {
        "description": "Flex display - flexbox container"
      },
      "inlineFlex": {
        "description": "Inline-flex display - inline flexbox container"
      },
      "grid": {
        "description": "Grid display - CSS grid container"
      },
      "inlineGrid": {
        "description": "Inline-grid display - inline grid container"
      },
      "contents": {
        "description": "Contents display - element's box is removed, children display as if parent didn't exist"
      },
      "table": {
        "description": "Table display - behaves like table element"
      },
      "tableCell": {
        "description": "Table-cell display - behaves like td element"
      },
      "hidden": {
        "description": "Hidden display - element is not visible"
      }
    }
  },
  "divided": {
    "name": "Divided",
    "description": "Divided prop: 1px lines between the children instead of a gap (Grid, Row, Col, Stack)",
    "props": {
      "divided": {
        "description": "Draw 1px divider-colored lines between the children instead of the gap (a Grid also draws them around its cells)"
      }
    }
  },
  "dot": {
    "name": "Dot",
    "description": "Badge status dot prop",
    "props": {
      "dot": {
        "description": "Status dot before the text, in the text color; with no children only the dot shows"
      }
    }
  },
  "flexDirection": {
    "name": "Flex Direction",
    "description": "Flex direction props for controlling flex layout direction",
    "props": {
      "row": {
        "description": "Flex direction row (horizontal)"
      },
      "column": {
        "description": "Flex direction column (vertical)"
      },
      "rowReverse": {
        "description": "Flex direction row-reverse"
      },
      "columnReverse": {
        "description": "Flex direction column-reverse"
      }
    }
  },
  "flex": {
    "name": "Flex",
    "description": "How a flex item grows and shrinks along its parent's main axis. One value at a time.",
    "props": {
      "flex1": {
        "description": "Take up remaining space (= `flex-1`, i.e. `flex: 1 1 0%`)"
      },
      "flexAuto": {
        "description": "Grow but respect intrinsic size (= `flex-auto`, i.e. `flex: 1 1 auto`)"
      },
      "flexNone": {
        "description": "Don't grow and don't shrink (= `flex-none`, i.e. `flex: none`)"
      }
    }
  },
  "focusVisible": {
    "name": "Focus Visible",
    "description": "Focus visible props for controlling focus-visible outlines",
    "props": {
      "focusVisible": {
        "description": "The focus ring of the appearance, drawn on keyboard focus"
      },
      "noFocusVisible": {
        "description": "No ring of the library: the browser draws its own on keyboard focus"
      }
    }
  },
  "fontFamily": {
    "name": "Font Family",
    "description": "Font family props for controlling text font",
    "props": {
      "fontSans": {
        "description": "Sans-serif font family, the default of most components (emits font-sans)"
      },
      "fontSerif": {
        "description": "Serif font family (emits font-serif)"
      },
      "fontMono": {
        "description": "Monospace font family (emits font-mono)"
      },
      "fontHeading": {
        "description": "Heading font family, sans by default and set with --font-heading (emits font-heading)"
      }
    }
  },
  "fontStyle": {
    "name": "Font Style",
    "description": "Font style props for controlling text style",
    "props": {
      "italic": {
        "description": "Italic font style"
      },
      "notItalic": {
        "description": "Not italic (normal) font style"
      }
    }
  },
  "fontVariantNumeric": {
    "name": "Font Variant Numeric",
    "description": "Digit spacing (font-variant-numeric). Inherited, so on a Table or a Card it reaches the text inside.",
    "props": {
      "tabularNums": {
        "description": "Give every digit the same width, so numbers in a column or a live counter line up and do not shift"
      },
      "proportionalNums": {
        "description": "Use the font's own digit widths (undoes tabularNums set on an ancestor)"
      }
    }
  },
  "fontWeight": {
    "name": "Font Weight",
    "description": "Font weight props for controlling text weight",
    "props": {
      "fontThin": {
        "description": "Thin font weight (100), emits font-thin"
      },
      "fontExtralight": {
        "description": "Extra light font weight (200), emits font-extralight"
      },
      "fontLight": {
        "description": "Light font weight (300), emits font-light"
      },
      "fontNormal": {
        "description": "Normal font weight (400), emits font-normal"
      },
      "fontMedium": {
        "description": "Medium font weight (500), emits font-medium"
      },
      "fontSemibold": {
        "description": "Semibold font weight (600), emits font-semibold"
      },
      "fontBold": {
        "description": "Bold font weight (700), emits font-bold"
      },
      "fontExtrabold": {
        "description": "Extra bold font weight (800), emits font-extrabold"
      },
      "fontBlack": {
        "description": "Black font weight (900), emits font-black"
      }
    }
  },
  "gap": {
    "name": "Gap",
    "description": "Gap props for controlling spacing between children",
    "props": {
      "gap": {
        "description": "Enable gap spacing between children, at the component's size"
      },
      "gapXs": {
        "description": "Extra-small gap, whatever the component's size"
      },
      "gapSm": {
        "description": "Small gap, whatever the component's size"
      },
      "gapMd": {
        "description": "Medium gap, whatever the component's size"
      },
      "gapLg": {
        "description": "Large gap, whatever the component's size"
      },
      "gapXl": {
        "description": "Extra-large gap, whatever the component's size"
      },
      "noGap": {
        "description": "Disable gap spacing"
      }
    }
  },
  "glide": {
    "name": "Glide",
    "description": "Row and Col glide prop",
    "props": {
      "glide": {
        "description": "One pill slides to the NavLink under the pointer or keyboard focus and rests on the current one"
      }
    }
  },
  "gridColumns": {
    "name": "Grid Columns",
    "description": "Grid columns props: how the column count changes with the width (Grid2-6)",
    "props": {
      "noCollapse": {
        "description": "Keep the column count at every width: no drop to fewer columns below 1024px and 768px"
      },
      "autoFit": {
        "description": "As many columns as fit, each at least --grid-min wide (12rem), up to the grid's count"
      }
    }
  },
  "height": {
    "name": "Height",
    "description": "Height props for controlling component height",
    "props": {
      "hFit": {
        "description": "Set height to fit-content"
      },
      "hFull": {
        "description": "Set height to 100%"
      },
      "hAuto": {
        "description": "Set height to auto"
      },
      "hScreen": {
        "description": "Set height to 100vh (viewport height), removes max-height constraint"
      },
      "hDvh": {
        "description": "Height of 100dvh, the visible viewport as a phone's browser bars come and go, with no max-height"
      }
    }
  },
  "hide": {
    "name": "Hide",
    "description": "Hide props. They carry `show` and `skeleton` too, as every list with `hide` takes both.",
    "props": {
      "mobileHide": {
        "description": "Hide element on mobile devices and below (max-mobile: 48rem)"
      },
      "tabletHide": {
        "description": "Hide element on tablet devices and below (max-tablet: 64rem)"
      },
      "laptopHide": {
        "description": "Hide element on laptop devices and below, below 1280px (max-desktop: 80rem)"
      },
      "desktopHide": {
        "description": "Deprecated. Use `laptopHide`. The same prop under its old name."
      }
    }
  },
  "hoverable": {
    "name": "Hoverable",
    "description": "Table hoverable prop",
    "props": {
      "hoverable": {
        "description": "The body row under the pointer takes a hover background"
      }
    }
  },
  "indicator": {
    "name": "Indicator",
    "description": "A line that marks the active item, with no layout shift: a bar inside it, or on a sharp item its edge.",
    "props": {
      "indicatorStart": {
        "description": "Marks the active item at its start: on a sharp item a 1px rail turns into a 2px mark, on any other a 3px bar."
      },
      "indicatorBottom": {
        "description": "Marks the active item at its bottom: a 2px bar, on the edge of a sharp item, under the label of any other."
      }
    }
  },
  "inheritBg": {
    "name": "Inherit Bg",
    "description": "Deprecated: these props do nothing. A component without a surface shows what is behind it.",
    "props": {
      "inheritBg": {
        "description": "Deprecated. Does nothing: a component without a surface shows what is behind it."
      },
      "noInheritBg": {
        "description": "Deprecated. Does nothing, as inheritBg does."
      }
    }
  },
  "inheritBorder": {
    "name": "Inherit Border",
    "description": "Deprecated: these props do nothing. A border has the color of its appearance.",
    "props": {
      "inheritBorder": {
        "description": "Deprecated. Does nothing: a border has the color of its appearance."
      },
      "noInheritBorder": {
        "description": "Deprecated. Does nothing, as inheritBorder does."
      }
    }
  },
  "inheritColor": {
    "name": "Inherit Color",
    "description": "Take the text color from the typography around it.",
    "props": {
      "inheritColor": {
        "description": "Inherit text color from parent via CSS variable cascade (suppresses data-appearance emission)"
      },
      "noInheritColor": {
        "description": "Keep own text color; do not inherit from parent"
      }
    }
  },
  "inheritSize": {
    "name": "Inherit Size",
    "description": "Take the font size and line height from the typography around it.",
    "props": {
      "inheritSize": {
        "description": "Inherit font-size and line-height from the nearest parent typography element"
      },
      "noInheritSize": {
        "description": "Keep own font-size; do not inherit from parent"
      }
    }
  },
  "items": {
    "name": "Items",
    "description": "Items props for controlling flex item alignment (align-items)",
    "props": {
      "itemsStart": {
        "description": "Align items to start (top/left)"
      },
      "itemsEnd": {
        "description": "Align items to end (bottom/right)"
      },
      "itemsCenter": {
        "description": "Align items to center"
      },
      "itemsBaseline": {
        "description": "Align items to baseline"
      },
      "itemsStretch": {
        "description": "Stretch items to fill container"
      }
    }
  },
  "justify": {
    "name": "Justify",
    "description": "Justify props for controlling flex content alignment (justify-content)",
    "props": {
      "justifyStart": {
        "description": "Pack items toward the start of the main axis"
      },
      "justifyEnd": {
        "description": "Pack items toward the end of the main axis"
      },
      "justifyCenter": {
        "description": "Center items along the main axis"
      },
      "justifyBetween": {
        "description": "Distribute items with space between them"
      },
      "justifyAround": {
        "description": "Distribute items with space around them"
      },
      "justifyEvenly": {
        "description": "Distribute items with equal space around them"
      },
      "justifyStretch": {
        "description": "Lay items out from the start, as justifyStart does; in a grid it stretches the auto-sized columns"
      },
      "justifyBaseline": {
        "description": "Deprecated. It does nothing: the items stay at the start. To line up their text use `itemsBaseline`."
      }
    }
  },
  "justifySelf": {
    "name": "Justify Self",
    "description": "Alignment of this item along the line of its grid area (justify-self).",
    "props": {
      "justifySelfAuto": {
        "description": "Use the parent's justify-items value (justify-self: auto)"
      },
      "justifySelfStart": {
        "description": "Align this item to the start of the inline axis (justify-self: start)"
      },
      "justifySelfEnd": {
        "description": "Align this item to the end of the inline axis (justify-self: end)"
      },
      "justifySelfCenter": {
        "description": "Center this item on the inline axis (justify-self: center)"
      },
      "justifySelfStretch": {
        "description": "Stretch this item to fill the inline axis (justify-self: stretch)"
      }
    }
  },
  "letterSpacing": {
    "name": "Letter Spacing",
    "description": "Letter spacing props for controlling text tracking",
    "props": {
      "trackingTighter": {
        "description": "Tighter letter spacing (-0.05em)"
      },
      "trackingTight": {
        "description": "Tight letter spacing (-0.025em)"
      },
      "trackingNormal": {
        "description": "Normal letter spacing (0)"
      },
      "trackingWide": {
        "description": "Wide letter spacing (0.025em)"
      },
      "trackingWider": {
        "description": "Wider letter spacing (0.05em)"
      },
      "trackingWidest": {
        "description": "Widest letter spacing (0.1em)"
      }
    }
  },
  "listPosition": {
    "name": "List Position",
    "description": "Where a list's markers sit: `listInside` in the line of the text, `listOutside` before it.",
    "props": {
      "listInside": {
        "description": "Place list markers inside the content area (emits list-inside)"
      },
      "listOutside": {
        "description": "Hang list markers outside the content area (emits list-outside)"
      }
    }
  },
  "listStyle": {
    "name": "List Style",
    "description": "The marker of a <List>. Set one: with several the first in ComponentKeys.listStyle wins.",
    "props": {
      "listDisc": {
        "description": "Filled bullet, the default for unordered lists (emits list-disc)"
      },
      "listDecimal": {
        "description": "Arabic numerals, the default for ordered lists (emits list-decimal)"
      },
      "listCircle": {
        "description": "Hollow circle, the usual marker of a second-level unordered list (emits list-[circle])"
      },
      "listSquare": {
        "description": "Filled square, the usual marker of a third-level unordered list (emits list-[square])"
      },
      "listLowerAlpha": {
        "description": "Lowercase letters a, b, c, the usual marker of a second-level ordered list (emits list-[lower-alpha])"
      },
      "listLowerRoman": {
        "description": "Lowercase roman numerals i, ii, iii, the usual marker of a third-level ordered list (emits list-[lower-roman])"
      }
    }
  },
  "margin": {
    "name": "Margin",
    "description": "Margin props. The value follows the component's size, like the gap.",
    "props": {
      "margin": {
        "description": "Enable margin on all sides"
      },
      "marginX": {
        "description": "Enable only horizontal (inline) margin"
      },
      "marginY": {
        "description": "Enable only vertical (block) margin"
      },
      "marginT": {
        "description": "Enable only top margin"
      },
      "marginB": {
        "description": "Enable only bottom margin"
      },
      "noMargin": {
        "description": "Disable margin (reset to 0)"
      }
    }
  },
  "clampHeight": {
    "name": "Clamp Height",
    "description": "Height limit of a floating component by its size, 12rem at xs to 28rem at xl (--max-height).",
    "props": {
      "clampHeight": {
        "description": "Cap the whole box at its size's --max-height. A Popup scrolls there anyway, a Menu only where its room ends."
      }
    }
  },
  "maxW": {
    "name": "Max W",
    "description": "Maximum width by name, whatever the component's size. Next to `wFull` it fills a narrower parent.",
    "props": {
      "maxWXs": {
        "description": "At most 20rem (320px) wide"
      },
      "maxWSm": {
        "description": "At most 24rem (384px) wide"
      },
      "maxWMd": {
        "description": "At most 28rem (448px) wide: a sign-in card, a short form"
      },
      "maxWLg": {
        "description": "At most 32rem (512px) wide"
      },
      "maxWXl": {
        "description": "At most 36rem (576px) wide"
      },
      "maxWProse": {
        "description": "About 80 characters of the component's own text wide at most: a line that reads well"
      }
    }
  },
  "minH": {
    "name": "Min H",
    "description": "Minimum height of a box.",
    "props": {
      "minHDvh": {
        "description": "At least as tall as the visible viewport (min-height: 100dvh), and taller when the content is"
      }
    }
  },
  "minW": {
    "name": "Min W",
    "description": "Minimum width of a flex or grid item.",
    "props": {
      "minW0": {
        "description": "Let the box shrink below its content's width (min-width: 0), so long text inside can truncate or wrap"
      }
    }
  },
  "constrainWidth": {
    "name": "Constrain Width",
    "description": "Minimum width of a floating component by its size (--popup-min-w).",
    "props": {
      "constrainWidth": {
        "description": "Constrain to a size-dependent minimum width (uses --popup-min-w CSS variable)"
      }
    }
  },
  "mobileCols": {
    "name": "Mobile Cols",
    "description": "Columns of a Grid2-6 below 768px, in place of its own.",
    "props": {
      "mobileCols1": {
        "description": "One column below 768px"
      },
      "mobileCols2": {
        "description": "Two columns below 768px"
      },
      "mobileCols3": {
        "description": "Three columns below 768px"
      }
    }
  },
  "multiple": {
    "name": "Multiple",
    "description": "Accordion multiple prop",
    "props": {
      "multiple": {
        "description": "Several items can be open at once; by default opening one closes the others"
      }
    }
  },
  "objectFit": {
    "name": "Object Fit",
    "description": "Object fit props for controlling image/video sizing within container",
    "props": {
      "objectCover": {
        "description": "Cover - image covers container, may be cropped"
      },
      "objectContain": {
        "description": "Contain - image fits inside container, may have letterboxing"
      },
      "objectFill": {
        "description": "Fill - image stretches to fill container"
      },
      "objectNone": {
        "description": "None - image displays at natural size"
      },
      "objectScaleDown": {
        "description": "Scale down - like contain, but never scales up"
      }
    }
  },
  "orientation": {
    "name": "Orientation",
    "description": "Direction of a component that can be horizontal or vertical, such as Divider.",
    "props": {
      "horizontal": {
        "description": "Display as a horizontal line (default)"
      },
      "vertical": {
        "description": "Display as a vertical line instead of horizontal"
      }
    }
  },
  "overflow": {
    "name": "Overflow",
    "description": "Overflow props for controlling content overflow behavior",
    "props": {
      "overflowAuto": {
        "description": "Auto overflow - show scrollbars if needed"
      },
      "overflowHidden": {
        "description": "Hidden overflow - clip content without scrollbars"
      },
      "overflowClip": {
        "description": "Clip overflow - hard clip without scrollbars"
      },
      "overflowVisible": {
        "description": "Visible overflow - content extends beyond bounds"
      },
      "overflowScroll": {
        "description": "Scroll overflow - always show scrollbars"
      },
      "overflowXAuto": {
        "description": "Auto overflow on X-axis only"
      },
      "overflowYAuto": {
        "description": "Auto overflow on Y-axis only"
      },
      "overflowXHidden": {
        "description": "Hidden overflow on X-axis only"
      },
      "overflowYHidden": {
        "description": "Hidden overflow on Y-axis only"
      },
      "overflowXClip": {
        "description": "Clip overflow on X-axis only"
      },
      "overflowYClip": {
        "description": "Clip overflow on Y-axis only"
      },
      "overflowXVisible": {
        "description": "Visible overflow on X-axis only"
      },
      "overflowYVisible": {
        "description": "Visible overflow on Y-axis only"
      },
      "overflowXScroll": {
        "description": "Scroll overflow on X-axis only"
      },
      "overflowYScroll": {
        "description": "Scroll overflow on Y-axis only"
      }
    }
  },
  "padding": {
    "name": "Padding",
    "description": "Padding props for controlling internal spacing",
    "props": {
      "padding": {
        "description": "Enable internal padding"
      },
      "paddingX": {
        "description": "Enable only horizontal padding"
      },
      "paddingY": {
        "description": "Enable only vertical padding"
      },
      "noPadding": {
        "description": "Disable internal padding"
      }
    }
  },
  "placement": {
    "name": "Placement",
    "description": "Placement props for positioning floating elements relative to their anchor",
    "props": {
      "placeTop": {
        "description": "Position above anchor, centered horizontally"
      },
      "placeTopStart": {
        "description": "Position above anchor, aligned to start (left)"
      },
      "placeTopEnd": {
        "description": "Position above anchor, aligned to end (right)"
      },
      "placeBottom": {
        "description": "Position below anchor, centered horizontally"
      },
      "placeBottomStart": {
        "description": "Position below anchor, aligned to start (left)"
      },
      "placeBottomEnd": {
        "description": "Position below anchor, aligned to end (right)"
      },
      "placeLeft": {
        "description": "Position to the left of anchor, centered vertically"
      },
      "placeLeftStart": {
        "description": "Position to the left of anchor, aligned to top"
      },
      "placeLeftEnd": {
        "description": "Position to the left of anchor, aligned to bottom"
      },
      "placeRight": {
        "description": "Position to the right of anchor, centered vertically"
      },
      "placeRightStart": {
        "description": "Position to the right of anchor, aligned to top"
      },
      "placeRightEnd": {
        "description": "Position to the right of anchor, aligned to bottom"
      }
    }
  },
  "pointerEvents": {
    "name": "Pointer Events",
    "description": "Pointer events props for controlling element interactivity",
    "props": {
      "pointerEventsNone": {
        "description": "Disable pointer events - clicks pass through the element"
      },
      "pointerEventsAuto": {
        "description": "Enable pointer events (default browser behavior)"
      }
    }
  },
  "position": {
    "name": "Position",
    "description": "Position props for controlling CSS position property",
    "props": {
      "relative": {
        "description": "Relative positioning"
      },
      "absolute": {
        "description": "Absolute positioning"
      },
      "fixed": {
        "description": "Fixed positioning"
      },
      "sticky": {
        "description": "Sticky positioning at the top edge; set --sticky-top to stick below a fixed header"
      },
      "static": {
        "description": "Static positioning"
      }
    }
  },
  "resize": {
    "name": "Resize",
    "description": "Resize props for the Textarea handle",
    "props": {
      "resizeY": {
        "description": "Resize handle drags vertically (the default)"
      },
      "resizeX": {
        "description": "Resize handle drags horizontally"
      },
      "resize": {
        "description": "Resize handle drags in both directions"
      },
      "resizeNone": {
        "description": "No resize handle"
      }
    }
  },
  "responsiveSizing": {
    "name": "Responsive Sizing",
    "description": "Responsive prop for enabling breakpoint-specific sizing",
    "props": {
      "responsiveSizing": {
        "description": "Enable responsive sizing - uses breakpoint-specific classes for font size, padding, and gap"
      }
    }
  },
  "responsiveWidth": {
    "name": "Responsive Width",
    "description": "Responsive width props: full width below a breakpoint, keeping the base width above it",
    "props": {
      "mobileWFull": {
        "description": "Set width to 100% on mobile, below 768px (max-mobile: 48rem)"
      },
      "tabletWFull": {
        "description": "Set width to 100% on tablet and below, below 1024px (max-tablet: 64rem)"
      },
      "laptopWFull": {
        "description": "Set width to 100% on laptop and below, below 1280px (max-desktop: 80rem)"
      },
      "desktopWFull": {
        "description": "Deprecated. Use `laptopWFull`. The same prop under its old name."
      }
    }
  },
  "ring": {
    "name": "Ring",
    "description": "Ring props for the always-on inset ring. Not the focus indicator: that is focusVisible.",
    "props": {
      "insetRing": {
        "description": "Enable the inset ring (emits ring-inset)"
      },
      "noInsetRing": {
        "description": "Disable the inset ring"
      }
    }
  },
  "scrollFade": {
    "name": "Scroll Fade",
    "description": "Scroll fade prop for scroll boxes",
    "props": {
      "scrollFade": {
        "description": "Fade the edges of a scroll box where more content is scrolled away. The box needs a height and overflow"
      }
    }
  },
  "scrollHighlight": {
    "name": "Scroll Highlight",
    "description": "Mark scroll highlight prop",
    "props": {
      "scrollHighlight": {
        "description": "Sweep the highlight in as the mark scrolls into view; in full without scroll-driven animations"
      }
    }
  },
  "scrollProgress": {
    "name": "Scroll Progress",
    "description": "Progress scroll indicator prop",
    "props": {
      "scrollProgress": {
        "description": "Fill with the page scroll, from empty to full. Decorative, and hidden without scroll-driven animations"
      }
    }
  },
  "scrollShadow": {
    "name": "Scroll Shadow",
    "description": "Scroll shadow prop for layout components",
    "props": {
      "scrollShadow": {
        "description": "Fade a shadow in over the first 32px of page scroll, for a sticky header (scroll-driven animations only)"
      }
    }
  },
  "shadow": {
    "name": "Shadow",
    "description": "Shadow props for controlling drop shadows",
    "props": {
      "shadow": {
        "description": "Enable drop shadow at the component's size"
      },
      "shadowXs": {
        "description": "Extra-small drop shadow, whatever the component's size"
      },
      "shadowSm": {
        "description": "Small drop shadow, whatever the component's size"
      },
      "shadowMd": {
        "description": "Medium drop shadow, whatever the component's size"
      },
      "shadowLg": {
        "description": "Large drop shadow, whatever the component's size"
      },
      "shadowXl": {
        "description": "Extra-large drop shadow, whatever the component's size"
      },
      "noShadow": {
        "description": "Disable drop shadow"
      }
    }
  },
  "shape": {
    "name": "Shape",
    "description": "Shape props for controlling component border radius",
    "props": {
      "rounded": {
        "description": "Round corners at the plain radius of the size"
      },
      "pill": {
        "description": "Fully rounded corners (circular)"
      },
      "sharp": {
        "description": "No rounded corners (square)"
      },
      "squircle": {
        "description": "Smooth corners (`corner-shape: squircle`), most components' default; exactly `rounded` where not supported"
      }
    }
  },
  "show": {
    "name": "Show",
    "description": "Show props: show an element only below a breakpoint, the reverse of the hide props",
    "props": {
      "mobileShow": {
        "description": "Show element only on mobile, below 768px (hidden from 48rem up)"
      },
      "tabletShow": {
        "description": "Show element only on tablet and below, below 1024px (hidden from 64rem up)"
      },
      "laptopShow": {
        "description": "Show element only on laptop and below, below 1280px (hidden from 80rem up)"
      },
      "desktopShow": {
        "description": "Deprecated. Use `laptopShow`. The same prop under its old name."
      }
    }
  },
  "shrink": {
    "name": "Shrink",
    "description": "Lets a flex item shrink or not, on its own, so it can be combined with `flex1` or `flexAuto`.",
    "props": {
      "noShrink": {
        "description": "Prevent the flex item from shrinking below its content size (= `shrink-0`)"
      }
    }
  },
  "size": {
    "name": "Size",
    "description": "Size props for controlling component dimensions",
    "props": {
      "xs": {
        "description": "Extra small size"
      },
      "sm": {
        "description": "Small size"
      },
      "md": {
        "description": "Medium size"
      },
      "lg": {
        "description": "Large size"
      },
      "xl": {
        "description": "Extra large size"
      }
    }
  },
  "skeleton": {
    "name": "Skeleton",
    "description": "Skeleton prop: the loading placeholder state",
    "props": {
      "skeleton": {
        "description": "Show as a loading placeholder in its own size and shape, with every component inside it"
      }
    }
  },
  "srOnly": {
    "name": "Sr Only",
    "description": "Visually hidden prop",
    "props": {
      "srOnly": {
        "description": "Hide visually and keep for screen readers. On a Label around its control only the text is hidden"
      }
    }
  },
  "validity": {
    "name": "Validity",
    "description": "Validity of a form control. For success or warning use the appearance props.",
    "props": {
      "invalid": {
        "description": "Mark the field invalid (red border/ring), layered over any appearance"
      }
    }
  },
  "striped": {
    "name": "Striped",
    "description": "Table striped prop",
    "props": {
      "striped": {
        "description": "Body rows on alternating backgrounds"
      }
    }
  },
  "strongBorder": {
    "name": "Strong Border",
    "description": "Strong border prop: the border takes the appearance's strong (focus) color",
    "props": {
      "strongBorder": {
        "description": "Paint the border in the appearance's strong color instead of its soft one"
      }
    }
  },
  "tabletCols": {
    "name": "Tablet Cols",
    "description": "Columns of a Grid2-6 below 1024px, in place of its own. A phone shows no more than these.",
    "props": {
      "tabletCols1": {
        "description": "One column below 1024px"
      },
      "tabletCols2": {
        "description": "Two columns below 1024px. A phone keeps the grid's own count when that is lower."
      },
      "tabletCols3": {
        "description": "Three columns below 1024px. A phone keeps the grid's own count when that is lower."
      },
      "tabletCols4": {
        "description": "Four columns below 1024px. A phone keeps the grid's own count when that is lower."
      }
    }
  },
  "textAlign": {
    "name": "Text Align",
    "description": "Text alignment props for controlling text position",
    "props": {
      "textLeft": {
        "description": "Align text to left (physical side, does not flip under RTL)"
      },
      "textCenter": {
        "description": "Align text to center"
      },
      "textRight": {
        "description": "Align text to right (physical side, does not flip under RTL)"
      },
      "textJustify": {
        "description": "Justify text"
      },
      "textStart": {
        "description": "Align text to the reading-direction start (left in LTR, right in RTL)"
      },
      "textEnd": {
        "description": "Align text to the reading-direction end (right in LTR, left in RTL)"
      }
    }
  },
  "textDecoration": {
    "name": "Text Decoration",
    "description": "Text decoration props for controlling text underline/strikethrough",
    "props": {
      "underline": {
        "description": "Add underline decoration below text"
      },
      "lineThrough": {
        "description": "Add strikethrough/line-through decoration across text"
      },
      "noUnderline": {
        "description": "Remove every text decoration: underline, line-through and overline (text-decoration: none)"
      },
      "overline": {
        "description": "Add overline decoration above text"
      }
    }
  },
  "textRole": {
    "name": "Text Role",
    "description": "Text roles (Text only): one prop for a use of body text. A prop of the same category next to it wins.",
    "props": {
      "lead": {
        "description": "Intro paragraph under a heading: large secondary text (lg secondary)"
      },
      "label": {
        "description": "Short name above or beside a value: small medium-weight text (sm fontMedium)"
      },
      "caption": {
        "description": "Fine print, a timestamp or a note under an image: extra-small secondary text (xs secondary)"
      },
      "metric": {
        "description": "A KPI figure: extra-large semibold text with tabular digits (xl fontSemibold tabularNums)"
      }
    }
  },
  "textTransform": {
    "name": "Text Transform",
    "description": "Text transform props for controlling text case",
    "props": {
      "uppercase": {
        "description": "Transform text to uppercase"
      },
      "lowercase": {
        "description": "Transform text to lowercase"
      },
      "capitalize": {
        "description": "Capitalize first letter of each word"
      },
      "normalCase": {
        "description": "Normal text case (no transformation)"
      }
    }
  },
  "textWrap": {
    "name": "Text Wrap",
    "description": "Line breaking of text (text-wrap).",
    "props": {
      "textBalance": {
        "description": "Even out the line lengths of a heading or a short paragraph (text-wrap: balance)"
      },
      "textPretty": {
        "description": "Avoid a lone word on the last line of a paragraph (text-wrap: pretty)"
      }
    }
  },
  "transition": {
    "name": "Transition",
    "description": "Transition props for controlling animation effects",
    "props": {
      "transition": {
        "description": "Enable smooth transitions between states"
      },
      "noTransition": {
        "description": "Disable transitions for instant state changes"
      }
    }
  },
  "transparent": {
    "name": "Transparent",
    "description": "Transparent prop for disabling background color",
    "props": {
      "transparent": {
        "description": "Disable background color - makes component background transparent"
      }
    }
  },
  "truncate": {
    "name": "Truncate",
    "description": "Truncate props for controlling text overflow with ellipsis",
    "props": {
      "truncate": {
        "description": "Single line truncation with ellipsis"
      },
      "lineClamp2": {
        "description": "Truncate at 2 lines with ellipsis"
      },
      "lineClamp3": {
        "description": "Truncate at 3 lines with ellipsis"
      },
      "lineClamp4": {
        "description": "Truncate at 4 lines with ellipsis"
      },
      "lineClamp5": {
        "description": "Truncate at 5 lines with ellipsis"
      },
      "noTruncate": {
        "description": "Remove truncation"
      }
    }
  },
  "variant": {
    "name": "Variant",
    "description": "Variant props for controlling component style variations",
    "props": {
      "filled": {
        "description": "Solid background with contrasting text. A Label, List, MenuLabel, Caption or Spinner paints none."
      },
      "outline": {
        "description": "A light surface with a line around it and text in the appearance color"
      },
      "ghost": {
        "description": "Ghost variant - transparent background, no border, appearance-colored text, tinted hover background"
      }
    }
  },
  "verticalAlign": {
    "name": "Vertical Align",
    "description": "Vertical alignment of table cells. Set on a Table, section or row it reaches every cell; a cell's own wins.",
    "props": {
      "alignTop": {
        "description": "Align cell content to the top of the row (the default)"
      },
      "alignMiddle": {
        "description": "Center cell content vertically in the row"
      },
      "alignBottom": {
        "description": "Align cell content to the bottom of the row"
      },
      "alignBaseline": {
        "description": "Align the first text line of the cells in a row on one baseline"
      }
    }
  },
  "whitespace": {
    "name": "Whitespace",
    "description": "Whitespace props for controlling text wrapping behavior",
    "props": {
      "whitespaceNowrap": {
        "description": "No wrap - text stays on single line"
      },
      "whitespaceNormal": {
        "description": "Normal wrapping - default browser behavior"
      },
      "whitespacePre": {
        "description": "Preserve whitespace and line breaks"
      },
      "whitespacePreWrap": {
        "description": "Preserve whitespace, wrap text"
      },
      "whitespacePreLine": {
        "description": "Preserve line breaks, collapse spaces, wrap text"
      },
      "whitespaceBreakSpaces": {
        "description": "Preserve whitespace incl. trailing spaces, wrap text (white-space: break-spaces)"
      }
    }
  },
  "width": {
    "name": "Width",
    "description": "Width props for controlling component width",
    "props": {
      "wFull": {
        "description": "Set width to 100%"
      },
      "wFit": {
        "description": "Set width to fit-content"
      },
      "wAuto": {
        "description": "Set width to auto"
      },
      "wScreen": {
        "description": "Set width to 100vw (viewport width), removes max-width constraint"
      }
    }
  },
  "wordBreak": {
    "name": "Word Break",
    "description": "Word break props for controlling how text breaks to prevent overflow",
    "props": {
      "breakNormal": {
        "description": "Reset breaking - overflow-wrap and word-break normal"
      },
      "breakWords": {
        "description": "Break long words to prevent overflow - overflow-wrap: break-word"
      },
      "breakAll": {
        "description": "Break between any two characters - word-break: break-all"
      },
      "breakKeep": {
        "description": "Do not break CJK text - word-break: keep-all"
      }
    }
  },
  "wrap": {
    "name": "Wrap",
    "description": "Wrap props for controlling flex wrapping behavior",
    "props": {
      "flexWrap": {
        "description": "Allow flex items to wrap to new lines when container is too narrow"
      },
      "flexNowrap": {
        "description": "Force flex items to stay on single line (may overflow)"
      },
      "flexNoWrap": {
        "description": "Deprecated. Use `flexNowrap`. The same prop under its old name."
      },
      "flexWrapReverse": {
        "description": "Wrap flex items in reverse order (last items wrap first)"
      }
    }
  }
};

export function getPropDescription(category: string, prop: string): string | undefined {
  return PropDescriptions[category]?.props[prop]?.description;
}

export function getCategoryDescription(category: string): string | undefined {
  return PropDescriptions[category]?.description;
}

export function getCategoryName(category: string): string | undefined {
  return PropDescriptions[category]?.name;
}
